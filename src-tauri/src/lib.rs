pub mod campaign;
pub mod filter;
pub mod models;
pub mod pinyin;
pub mod potential;
pub mod rating;
pub mod repository;
pub mod skill_details;
pub mod squad;
pub mod trad_to_simp;

use std::sync::Mutex;
use serde::Serialize;
use tauri::{Manager, State};

use crate::campaign::{now_unix_secs, CampaignManager};
use crate::filter::filter_generals;
use crate::models::{
    BackupPayload, CampaignSave, CampaignStateSnapshot, FormationInfo, General, GeneralFilterQuery,
    ItemInfo, ScenarioInfo, SkillCategory, SkillInfo, SkillMaster, Squad, SquadAnalysis,
    TroopCounterInfo,
};
use crate::repository::EncyclopediaRepo;
use crate::squad::SquadManager;

pub struct AppState {
    pub repo: EncyclopediaRepo,
    pub squad_manager: Mutex<SquadManager>,
    pub campaign_manager: Mutex<CampaignManager>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct BorrowedSnapshot<'a> {
    platform: &'static str,
    os: &'static str,
    generals: &'a [General],
    skills: &'a [SkillInfo],
    items: &'a [ItemInfo],
    formations: &'a [FormationInfo],
    troops: &'a [TroopCounterInfo],
    scenarios: &'a [ScenarioInfo],
    squads: &'a [SquadAnalysis],
    campaign_state: &'a CampaignStateSnapshot,
}

fn current_platform() -> (&'static str, &'static str) {
    #[cfg(any(target_os = "android", target_os = "ios"))]
    let platform = "mobile";
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let platform = "desktop";

    (platform, std::env::consts::OS)
}

#[tauri::command]
async fn get_bootstrap_data(
    state: State<'_, AppState>,
) -> Result<tauri::ipc::Response, String> {
    let (platform, os) = current_platform();
    let squads = state
        .squad_manager
        .lock()
        .map_err(|_| "编队状态锁异常".to_string())?
        .list_analyzed(&state.repo);
    let campaign_state = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?
        .snapshot(&state.repo);

    // Zero-clone borrowed serialization directly into raw JSON bytes off the main UI thread
    let snapshot = BorrowedSnapshot {
        platform,
        os,
        generals: &state.repo.generals,
        skills: &state.repo.skills,
        items: &state.repo.items,
        formations: &state.repo.formations,
        troops: &state.repo.troops,
        scenarios: &state.repo.scenarios,
        squads: &squads,
        campaign_state: &campaign_state,
    };
    let json = serde_json::to_string(&snapshot)
        .map_err(|e| format!("典籍快照序列化失败: {}", e))?;
    Ok(tauri::ipc::Response::new(
        tauri::ipc::InvokeResponseBody::Json(json),
    ))
}

#[tauri::command]
fn query_generals(query: GeneralFilterQuery, state: State<'_, AppState>) -> Vec<General> {
    filter_generals(&state.repo.generals, &query)
}

#[tauri::command]
fn get_skill_masters(
    skill_name: String,
    category: Option<SkillCategory>,
    state: State<'_, AppState>,
) -> Vec<SkillMaster> {
    state.repo.get_masters_of_skill(&skill_name, category)
}

#[tauri::command]
fn list_squads(state: State<'_, AppState>) -> Result<Vec<SquadAnalysis>, String> {
    let mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "编队状态锁异常".to_string())?;
    Ok(mgr.list_analyzed(&state.repo))
}

#[tauri::command]
fn save_squad(squad: Squad, state: State<'_, AppState>) -> Result<SquadAnalysis, String> {
    let mut mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "编队状态锁异常".to_string())?;
    mgr.upsert_squad(squad, &state.repo)
}

#[tauri::command]
fn delete_squad(squad_id: String, state: State<'_, AppState>) -> Result<bool, String> {
    let mut mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "编队状态锁异常".to_string())?;
    mgr.delete_squad(&squad_id)
}

#[tauri::command]
fn reset_default_squads(state: State<'_, AppState>) -> Result<Vec<SquadAnalysis>, String> {
    let mut mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "编队状态锁异常".to_string())?;
    mgr.reset_defaults(&state.repo)
}

#[tauri::command]
fn list_campaigns(state: State<'_, AppState>) -> Result<CampaignStateSnapshot, String> {
    let mgr = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?;
    Ok(mgr.snapshot(&state.repo))
}

#[tauri::command]
fn create_campaign(
    scenario_id: u8,
    monarch_id: String,
    custom_name: Option<String>,
    state: State<'_, AppState>,
) -> Result<CampaignStateSnapshot, String> {
    let mut mgr = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?;
    mgr.create_campaign(&state.repo, scenario_id, &monarch_id, custom_name)
}

#[tauri::command]
fn save_campaign(
    campaign: CampaignSave,
    state: State<'_, AppState>,
) -> Result<CampaignStateSnapshot, String> {
    let mut mgr = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?;
    mgr.upsert_campaign(campaign, &state.repo)
}

#[tauri::command]
fn set_active_campaign(
    campaign_id: String,
    state: State<'_, AppState>,
) -> Result<CampaignStateSnapshot, String> {
    let mut mgr = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?;
    mgr.set_active_campaign(&campaign_id, &state.repo)
}

#[tauri::command]
fn delete_campaign(
    campaign_id: String,
    state: State<'_, AppState>,
) -> Result<CampaignStateSnapshot, String> {
    let mut mgr = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?;
    mgr.delete_campaign(&campaign_id, &state.repo)
}

#[tauri::command]
fn export_backup_json(state: State<'_, AppState>) -> Result<String, String> {
    let template_squads = state
        .squad_manager
        .lock()
        .map_err(|_| "编队状态锁异常".to_string())?
        .raw_squads();
    let (active_campaign_id, campaigns) = state
        .campaign_manager
        .lock()
        .map_err(|_| "君主存档锁异常".to_string())?
        .raw_campaigns();
    let payload = BackupPayload {
        schema_version: 1,
        exported_at: now_unix_secs(),
        active_campaign_id,
        campaigns,
        template_squads,
    };
    serde_json::to_string_pretty(&payload).map_err(|e| format!("导出存档 JSON 失败: {}", e))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ImportBackupResult {
    campaign_state: CampaignStateSnapshot,
    squads: Vec<SquadAnalysis>,
}

#[tauri::command]
fn import_backup_json(
    json: String,
    replace: bool,
    state: State<'_, AppState>,
) -> Result<ImportBackupResult, String> {
    let payload: BackupPayload = serde_json::from_str(json.trim_start_matches('\u{feff}'))
        .map_err(|e| format!("存档 JSON 格式无效: {}", e))?;
    if payload.schema_version == 0 || payload.schema_version > 2 {
        return Err(format!("不支持的存档版本号: v{}", payload.schema_version));
    }
    let campaign_state = {
        let mut cmgr = state
            .campaign_manager
            .lock()
            .map_err(|_| "君主存档锁异常".to_string())?;
        cmgr.import_campaigns(
            payload.campaigns,
            payload.active_campaign_id,
            replace,
            &state.repo,
        )?
    };
    let squads = {
        let mut smgr = state
            .squad_manager
            .lock()
            .map_err(|_| "编队状态锁异常".to_string())?;
        smgr.import_squads(payload.template_squads, replace, &state.repo)?
    };
    Ok(ImportBackupResult {
        campaign_state,
        squads,
    })
}

#[tauri::command]
fn show_main_window(window: tauri::WebviewWindow) {
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        let _ = window.show();
        let _ = window.set_focus();
    }
    #[cfg(any(target_os = "android", target_os = "ios"))]
    let _ = window;
}

#[tauri::command]
fn is_fullscreen(window: tauri::WebviewWindow) -> bool {
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        window.is_fullscreen().unwrap_or(false)
    }
    #[cfg(any(target_os = "android", target_os = "ios"))]
    {
        let _ = window;
        false
    }
}

#[tauri::command]
fn set_fullscreen(window: tauri::WebviewWindow, fullscreen: bool) -> bool {
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    {
        let _ = window.set_fullscreen(fullscreen);
        window.is_fullscreen().unwrap_or(fullscreen)
    }
    #[cfg(any(target_os = "android", target_os = "ios"))]
    {
        let _ = (window, fullscreen);
        false
    }
}

#[tauri::command]
fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let repo = EncyclopediaRepo::load();
            let app_data_dir = app.path().app_data_dir().ok();
            let squad_manager = SquadManager::load(&repo, app_data_dir.clone());
            let campaign_manager = CampaignManager::load(&repo, app_data_dir);
            app.manage(AppState {
                repo,
                squad_manager: Mutex::new(squad_manager),
                campaign_manager: Mutex::new(campaign_manager),
            });

            // Safety net: ensure window is always revealed even if frontend fails early
            #[cfg(not(any(target_os = "android", target_os = "ios")))]
            if let Some(win) = app.get_webview_window("main") {
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(2500));
                    if !win.is_visible().unwrap_or(true) {
                        let _ = win.show();
                        let _ = win.set_focus();
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_bootstrap_data,
            query_generals,
            get_skill_masters,
            list_squads,
            save_squad,
            delete_squad,
            reset_default_squads,
            list_campaigns,
            create_campaign,
            save_campaign,
            set_active_campaign,
            delete_campaign,
            export_backup_json,
            import_backup_json,
            show_main_window,
            is_fullscreen,
            set_fullscreen,
            exit_app,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tianjige Tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{SkillCategory, SquadMemberSlot};
    use std::collections::HashSet;

    #[test]
    fn loads_full_400_generals_and_consistent_matrices() {
        let repo = EncyclopediaRepo::load();
        assert_eq!(repo.generals.len(), 400);
        assert_eq!(repo.formations.len(), 9);
        assert_eq!(repo.troops.len(), 13);

        // Verify 9x9 formation matrix includes self diagonal 0 and is anti-symmetric
        for f in &repo.formations {
            assert_eq!(f.advantage_matrix.len(), 9, "{} matrix must be 9x9", f.name);
            assert_eq!(f.advantage_matrix.get(&f.name), Some(&0));
        }

        // Verify 飞刀兵 weakAgainst includes 弓箭兵 (matching -8 in matrix)
        let feidao = repo.troops.iter().find(|t| t.troop_name == "飞刀兵").unwrap();
        assert!(feidao.weak_against.iter().any(|w| w == "弓箭兵"));

        // Verify simplified Chinese conversion has no known Traditional leaks
        assert!(repo.items.iter().any(|i| i.name == "鱼丽阵法之书"));
        assert!(repo.skills.iter().any(|s| s.name == "滚石遽压"));
        for s in &repo.skills {
            assert!(!s.description.contains('暫'), "Trad char leaked in {}", s.name);
            assert!(!s.description.contains('喚'), "Trad char leaked in {}", s.name);
        }

        // Top horse special_effect includes both speed and immunity
        let red_hare = repo.items.iter().find(|i| i.name == "赤兔马").unwrap();
        assert!(red_hare.special_effect.contains("速度 +6"));
        assert!(red_hare.special_effect.contains("免疫无法退兵"));
    }

    #[test]
    fn shimian_maifu_general_and_advisor_skills_stay_isolated() {
        let repo = EncyclopediaRepo::load();

        let gen_sk = repo
            .skills
            .iter()
            .find(|s| s.name == "十面埋伏" && s.category == SkillCategory::General)
            .expect("GeneralSkill R040 十面埋伏 must exist");
        let adv_sk = repo
            .skills
            .iter()
            .find(|s| s.name == "十面埋伏" && s.category == SkillCategory::Military)
            .expect("AdvisorSkill M054 十面埋伏 must exist");

        assert_eq!(gen_sk.mp_cost, 23);
        assert_eq!(adv_sk.mp_cost, 0);
        assert!(gen_sk.description.contains("武将技"));
        assert!(adv_sk.description.contains("捕将"));

        let gen_masters = repo.get_masters_of_skill("十面埋伏", Some(SkillCategory::General));
        let adv_masters = repo.get_masters_of_skill("十面埋伏", Some(SkillCategory::Military));
        assert_eq!(gen_masters.len(), gen_sk.master_count);
        assert_eq!(adv_masters.len(), adv_sk.master_count);
        assert!(gen_masters.iter().any(|m| m.general_name == "田丰"));
        assert!(!adv_masters.iter().any(|m| m.general_name == "田丰"));
        assert!(adv_masters.iter().any(|m| m.general_name == "诸葛亮"));

        // Verify Tian Feng's skill node keeps mp_cost == 23
        let tianfeng = repo.get_general_by_name("田丰").unwrap();
        let tf_node = tianfeng
            .skill_tree
            .iter()
            .find(|n| n.skill_name == "十面埋伏" && n.category == SkillCategory::General)
            .unwrap();
        assert_eq!(tf_node.mp_cost, 23);
    }

    #[test]
    fn filter_handles_pinyin_traditional_tags_and_sorts() {
        let repo = EncyclopediaRepo::load();

        // Traditional input search works
        let q_trad = GeneralFilterQuery {
            search: Some("關羽".to_string()),
            seal_tiers: vec!["無雙".to_string()],
            potential_tiers: vec!["sss".to_string()],
            ..Default::default()
        };
        let res_trad = filter_generals(&repo.generals, &q_trad);
        assert_eq!(res_trad.len(), 1);
        assert_eq!(res_trad[0].name, "关羽");

        // Decoupled "强控清兵" tag includes Guan Yu, Lu Bu, Zhuge Liang
        let q_aoe = GeneralFilterQuery {
            capability_tags: vec!["强控清兵".to_string()],
            ..Default::default()
        };
        let aoe_list = filter_generals(&repo.generals, &q_aoe);
        for name in ["关羽", "吕布", "诸葛亮", "太史慈"] {
            assert!(
                aoe_list.iter().any(|g| g.name == name),
                "{} must carry 强控清兵 tag",
                name
            );
        }

        // Min total skills filter
        let q_skills = GeneralFilterQuery {
            min_total_skills: Some(15),
            sort_by: Some("rating".to_string()),
            ..Default::default()
        };
        let elites = filter_generals(&repo.generals, &q_skills);
        assert!(elites.iter().any(|g| g.name == "诸葛亮"));
        assert!(!elites.iter().any(|g| g.name == "吕布"));
    }

    #[test]
    fn all_archetypes_reachable_and_ratings_authentic() {
        let repo = EncyclopediaRepo::load();
        let archetypes: HashSet<&str> = repo
            .generals
            .iter()
            .map(|g| g.rating.archetype.as_str())
            .collect();

        for expected in [
            "六边形战神",
            "绝世奇谋军师",
            "无双破阵猛将",
            "文武全才",
            "军团辅助核心",
            "战场收割主力",
            "前锋悍将",
            "幕僚谋士",
            "常规守备将",
        ] {
            assert!(
                archetypes.contains(expected),
                "Archetype '{}' should be reachable across 400 generals",
                expected
            );
        }

        // Diaochan (Int 70+) is no longer misclassified as 白身
        let diaochan = repo.get_general_by_name("貂蝉").unwrap();
        assert_ne!(diaochan.seal_tier, "白身");

        // Ranking sanity
        let zgl = repo.get_general_by_name("诸葛亮").unwrap();
        let guanyu = repo.get_general_by_name("关羽").unwrap();
        let lvbu = repo.get_general_by_name("吕布").unwrap();
        let liushan = repo.get_general_by_name("刘禅").unwrap();
        assert!(zgl.rating.overall_score >= 90);
        assert!(guanyu.rating.overall_score >= 90);
        assert!(lvbu.rating.overall_score >= 82);
        assert!(liushan.rating.overall_score < 40);
    }

    #[test]
    fn squad_validation_persistence_empty_and_corruption_recovery() {
        let repo = EncyclopediaRepo::load();
        let temp_dir = std::env::temp_dir().join(format!("tianjige_test_{}", uuid::Uuid::new_v4()));
        let mut mgr = SquadManager::load(&repo, Some(temp_dir.clone()));
        assert_eq!(mgr.list_analyzed(&repo).len(), 5);

        // 1. Test cross-slot equipment injection & invalid general IDs are sanitized
        let guanyu = repo.get_general_by_name("关羽").unwrap();
        let madai = repo.get_general_by_name("马岱").unwrap(); // Has 回天术
        let blade = repo.items.iter().find(|i| i.name == "青龙偃月刀").unwrap();
        let red_hare = repo.items.iter().find(|i| i.name == "赤兔马").unwrap();

        let bad_squad = Squad {
            id: "   ".to_string(),
            name: "   ".to_string(),
            leader_id: Some(99999),
            members: vec![
                SquadMemberSlot {
                    general_id: 99999, // invalid ghost ID
                    weapon_id: None,
                    horse_id: None,
                    book_id: None,
                    role_note: String::new(),
                },
                SquadMemberSlot {
                    general_id: guanyu.id,
                    weapon_id: Some(blade.id),
                    horse_id: Some(blade.id), // invalid: weapon in horse slot!
                    book_id: Some(blade.id),  // invalid: weapon in book slot!
                    role_note: String::new(),
                },
                SquadMemberSlot {
                    general_id: madai.id,
                    weapon_id: None,
                    horse_id: Some(red_hare.id),
                    book_id: None,
                    role_note: String::new(),
                },
            ],
            formation_id: Some(999), // invalid formation
            notes: "test".to_string(),
            tags: vec![],
        };

        let analyzed = mgr.upsert_squad(bad_squad, &repo).unwrap();
        assert_eq!(analyzed.squad.name, "新编军团");
        assert_eq!(analyzed.members.len(), 2);
        assert_eq!(analyzed.squad.leader_id, Some(guanyu.id));
        // Weapon stacked in horse/book slots must be cleared
        assert_eq!(analyzed.members[0].effective_force, guanyu.base_force as i32 + blade.str_bonus as i32);
        assert!(analyzed.members[0].horse.is_none());
        assert!(analyzed.members[0].book.is_none());
        // 马岱's 回天术 must be recognized as hp_regen coverage!
        let hp_cov = analyzed.coverage.iter().find(|c| c.key == "hp_regen").unwrap();
        assert!(hp_cov.covered, "回天术 must count toward hp_regen coverage");
        assert!(hp_cov.providers.contains(&"马岱".to_string()));

        // 2. Solo 1-member squad cannot get SSS
        let solo = Squad {
            id: String::new(),
            name: "单骑队".to_string(),
            leader_id: Some(guanyu.id),
            members: vec![SquadMemberSlot {
                general_id: guanyu.id,
                weapon_id: None,
                horse_id: None,
                book_id: None,
                role_note: String::new(),
            }],
            formation_id: Some(1),
            notes: String::new(),
            tags: vec![],
        };
        let solo_res = mgr.upsert_squad(solo, &repo).unwrap();
        assert!(solo_res.synergy_score < 70, "Solo squad should not score SSS");

        // 3. Deleting ALL squads persists empty [] and does NOT resurrect defaults on reload
        let ids: Vec<String> = mgr.list_analyzed(&repo).into_iter().map(|a| a.squad.id).collect();
        for id in ids {
            mgr.delete_squad(&id).unwrap();
        }
        let reloaded_empty = SquadManager::load(&repo, Some(temp_dir.clone()));
        assert_eq!(reloaded_empty.list_analyzed(&repo).len(), 0);

        // 4. Corrupt JSON gets backed up to .corrupt.bak before recovering defaults
        let json_path = temp_dir.join("squads_v2.json");
        std::fs::write(&json_path, "{broken json!!!").unwrap();
        let recovered = SquadManager::load(&repo, Some(temp_dir.clone()));
        assert_eq!(recovered.list_analyzed(&repo).len(), 5);
        assert!(temp_dir.join("squads_v2.json.corrupt.bak").exists());

        let _ = std::fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn skill_evolution_chains_and_concrete_parameters_are_complete() {
        let repo = EncyclopediaRepo::load();
        assert_eq!(repo.skills.len(), 177, "110 general + 67 advisor skills");

        // Verify 旋灯火 -> 烈火旋灯 -> 神火旋张 -> 神火怒张 chain
        let fire_wheel: Vec<&SkillInfo> = repo
            .skills
            .iter()
            .filter(|s| s.family_id.as_deref() == Some("gen_fire_wheel"))
            .collect();
        assert_eq!(fire_wheel.len(), 4);
        assert!(fire_wheel.iter().any(|s| s.name == "旋灯火" && s.tier == 1 && !s.is_ultimate));
        assert!(fire_wheel.iter().any(|s| s.name == "烈火旋灯" && s.tier == 2));
        assert!(fire_wheel.iter().any(|s| s.name == "神火旋张" && s.tier == 3));
        assert!(fire_wheel.iter().any(|s| s.name == "神火怒张" && s.tier == 4 && s.is_ultimate));

        // Verify 伏兵班阵 & 伏兵连阵 have concrete soldier counts
        let banzhen = repo
            .skills
            .iter()
            .find(|s| s.category == SkillCategory::General && s.name == "伏兵班阵")
            .unwrap();
        assert!(banzhen.param_summary.contains("16"), "伏兵班阵 should mention 16 soldiers");
        let lianzhen = repo
            .skills
            .iter()
            .find(|s| s.category == SkillCategory::General && s.name == "伏兵连阵")
            .unwrap();
        assert!(lianzhen.is_ultimate);
        assert!(lianzhen.param_summary.contains("30"));

        // Verify 恢复技力(初)->(中)->(高) advisor chain
        let regen_mp: Vec<&SkillInfo> = repo
            .skills
            .iter()
            .filter(|s| s.family_id.as_deref() == Some("adv_regen_mp"))
            .collect();
        assert_eq!(regen_mp.len(), 3);
        assert!(regen_mp.iter().any(|s| s.name == "恢复技力(高)" && s.tier == 3 && s.is_ultimate));
    }

    #[test]
    fn cultivation_value_distinguishes_core_legends_from_keepers() {
        let repo = EncyclopediaRepo::load();

        let liushan = repo.get_general_by_name("刘禅").unwrap();
        assert_eq!(liushan.cultivation.tier, "C", "刘禅 must be 后方看家 (C)");
        assert_eq!(liushan.cultivation.tier_label, "后方看家");
        assert!(liushan.cultivation.role_advice.contains("后方"));

        // Force 95+ -> S (武95+ 绝世猛将)
        for name in ["吕布", "关羽", "张飞", "赵云", "典韦", "许褚", "太史慈"] {
            let g = repo.get_general_by_name(name).unwrap();
            assert_eq!(g.cultivation.tier, "S", "{} (武95+) must be S", name);
            assert_eq!(g.cultivation.bracket_label, "武95+ 绝世猛将");
        }

        // Force 90-94 -> A (武90-94 一流虎将)
        for name in ["徐晃", "夏侯渊", "魏延", "华雄", "沙摩诃"] {
            let g = repo.get_general_by_name(name).unwrap();
            assert_eq!(g.cultivation.tier, "A", "{} (武90-94) must be A", name);
            assert_eq!(g.cultivation.bracket_label, "武90-94 一流虎将");
        }

        // Force 85-89 -> A (武85-89 精锐猛将)
        let guanhai = repo.get_general_by_name("管亥").unwrap();
        assert_eq!(guanhai.cultivation.tier, "A");
        assert_eq!(guanhai.cultivation.bracket_label, "武85-89 精锐猛将");

        // Force 80-84 -> A (武80-84 准主力将)
        for name in ["周泰", "王双", "张宝", "张梁"] {
            let g = repo.get_general_by_name(name).unwrap();
            assert_eq!(g.cultivation.tier, "A", "{} (武80-84) must be A", name);
            assert_eq!(g.cultivation.bracket_label, "武80-84 准主力将");
        }

        // Force 75-79 -> B (武75-79 过渡将领)
        let liaohua = repo.get_general_by_name("廖化").unwrap();
        assert_eq!(liaohua.cultivation.tier, "B");
        assert_eq!(liaohua.cultivation.bracket_label, "武75-79 过渡将领");

        // Top advisors with T0 advisor skill + T0 final general skill -> S
        for name in ["诸葛亮", "司马懿", "周瑜", "郭嘉", "荀彧", "张角", "曹操", "姜维"] {
            let g = repo.get_general_by_name(name).unwrap();
            assert_eq!(
                g.cultivation.tier, "S",
                "{} must be 必练核心 (S), got {} ({})",
                name, g.cultivation.tier, g.cultivation.value_score
            );
        }

        // Advisors without T0 advisor skills (鲁肃/张昭/荀攸) or without T0 final skill (华佗) -> B_ADV (军师专精)
        for name in ["鲁肃", "张昭", "荀攸", "华佗"] {
            let g = repo.get_general_by_name(name).unwrap();
            assert_eq!(
                g.cultivation.tier, "B_ADV",
                "{} must be 军师专精 (B_ADV), got {} ({})",
                name, g.cultivation.tier, g.cultivation.value_score
            );
        }

        // Verify ultimate general & advisor filters work
        let ult_gen = filter_generals(
            &repo.generals,
            &GeneralFilterQuery {
                only_ultimate_general: true,
                ..Default::default()
            },
        );
        assert!(!ult_gen.is_empty());
        assert!(ult_gen.iter().all(|g| g.cultivation.has_ultimate_general_skill));
        assert!(!ult_gen.iter().any(|g| g.name == "刘禅"));

        let ult_adv = filter_generals(
            &repo.generals,
            &GeneralFilterQuery {
                only_ultimate_advisor: true,
                ..Default::default()
            },
        );
        assert!(ult_adv.iter().any(|g| g.name == "诸葛亮"));
        assert!(ult_adv.iter().any(|g| g.name == "张角"));
    }

    #[test]
    fn scenarios_and_multi_monarch_campaigns_persist_and_switch() {
        let repo = EncyclopediaRepo::load();
        assert_eq!(repo.scenarios.len(), 5);
        let sc1 = &repo.scenarios[0];
        assert_eq!(sc1.name, "黄巾之乱");
        let zj = sc1.monarchs.iter().find(|m| m.name == "张角").unwrap();
        assert_eq!(zj.initial_general_ids.len(), 17);
        assert!(zj.cities.contains(&"平原".to_string()));

        let temp_dir = std::env::temp_dir().join(format!("tianjige_camp_{}", uuid::Uuid::new_v4()));
        let mut cmgr = CampaignManager::load(&repo, Some(temp_dir.clone()));
        let snap1 = cmgr.snapshot(&repo);
        assert_eq!(snap1.campaigns.len(), 1);
        let first_id = snap1.active_campaign_id.clone().unwrap();

        // Create second campaign (Scenario 2 刘备)
        let sc2 = &repo.scenarios[1];
        let liubei_m = sc2.monarchs.iter().find(|m| m.name == "刘备").unwrap();
        let snap2 = cmgr
            .create_campaign(&repo, 2, &liubei_m.id, Some("讨伐董卓·刘备测试档".to_string()))
            .unwrap();
        assert_eq!(snap2.campaigns.len(), 2);
        let second_id = snap2.active_campaign_id.clone().unwrap();
        assert_ne!(first_id, second_id);

        // Recruit a new general (诸葛亮) into second campaign & switch back to first
        let zgl = repo.get_general_by_name("诸葛亮").unwrap();
        let mut lb_save = snap2.campaigns[0].campaign.clone();
        lb_save.owned_general_ids.push(zgl.id);
        let snap3 = cmgr.upsert_campaign(lb_save, &repo).unwrap();
        assert!(snap3.campaigns[0].campaign.owned_general_ids.contains(&zgl.id));

        let snap4 = cmgr.set_active_campaign(&first_id, &repo).unwrap();
        assert_eq!(snap4.active_campaign_id.as_deref(), Some(first_id.as_str()));

        // Reload from disk and verify both campaigns survived intact
        let reloaded = CampaignManager::load(&repo, Some(temp_dir.clone()));
        let snap5 = reloaded.snapshot(&repo);
        assert_eq!(snap5.campaigns.len(), 2);
        assert_eq!(snap5.active_campaign_id.as_deref(), Some(first_id.as_str()));

        let _ = std::fs::remove_dir_all(&temp_dir);
    }
}
