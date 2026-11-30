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
use tauri::{Manager, State};

use crate::filter::filter_generals;
use crate::models::{
    EncyclopediaSnapshot, General, GeneralFilterQuery, SkillMaster, Squad, SquadAnalysis,
};
use crate::repository::EncyclopediaRepo;
use crate::squad::SquadManager;

pub struct AppState {
    pub repo: EncyclopediaRepo,
    pub squad_manager: Mutex<SquadManager>,
}

fn current_platform() -> (&'static str, &'static str) {
    #[cfg(any(target_os = "android", target_os = "ios"))]
    let platform = "mobile";
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    let platform = "desktop";

    (platform, std::env::consts::OS)
}

#[tauri::command]
fn get_bootstrap_data(state: State<'_, AppState>) -> EncyclopediaSnapshot {
    let (platform, os) = current_platform();
    let squads = state
        .squad_manager
        .lock()
        .map(|mgr| mgr.list_analyzed(&state.repo))
        .unwrap_or_default();

    EncyclopediaSnapshot {
        platform: platform.to_string(),
        os: os.to_string(),
        generals: state.repo.generals.clone(),
        skills: state.repo.skills.clone(),
        items: state.repo.items.clone(),
        formations: state.repo.formations.clone(),
        troops: state.repo.troops.clone(),
        squads,
    }
}

#[tauri::command]
fn query_generals(query: GeneralFilterQuery, state: State<'_, AppState>) -> Vec<General> {
    filter_generals(&state.repo.generals, &query)
}

#[tauri::command]
fn get_skill_masters(skill_name: String, state: State<'_, AppState>) -> Vec<SkillMaster> {
    state.repo.get_masters_of_skill(&skill_name)
}

#[tauri::command]
fn list_squads(state: State<'_, AppState>) -> Vec<SquadAnalysis> {
    state
        .squad_manager
        .lock()
        .map(|mgr| mgr.list_analyzed(&state.repo))
        .unwrap_or_default()
}

#[tauri::command]
fn save_squad(squad: Squad, state: State<'_, AppState>) -> Result<SquadAnalysis, String> {
    let mut mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "Squad lock poisoned".to_string())?;
    Ok(mgr.upsert_squad(squad, &state.repo))
}

#[tauri::command]
fn delete_squad(squad_id: String, state: State<'_, AppState>) -> Result<bool, String> {
    let mut mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "Squad lock poisoned".to_string())?;
    Ok(mgr.delete_squad(&squad_id))
}

#[tauri::command]
fn reset_default_squads(state: State<'_, AppState>) -> Result<Vec<SquadAnalysis>, String> {
    let mut mgr = state
        .squad_manager
        .lock()
        .map_err(|_| "Squad lock poisoned".to_string())?;
    Ok(mgr.reset_defaults(&state.repo))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let repo = EncyclopediaRepo::load();
            let app_data_dir = app.path().app_data_dir().ok();
            let squad_manager = SquadManager::load(&repo, app_data_dir);
            app.manage(AppState {
                repo,
                squad_manager: Mutex::new(squad_manager),
            });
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
        ])
        .run(tauri::generate_context!())
        .expect("error while running Tianjige Tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::models::{ItemCategory, SkillCategory, SquadMemberSlot};

    #[test]
    fn loads_full_400_generals_and_all_encyclopedia_domains() {
        let repo = EncyclopediaRepo::load();
        assert_eq!(repo.generals.len(), 400, "Must load all 400 Sanguo2 generals");
        assert!(repo.skills.iter().any(|s| s.category == SkillCategory::General));
        assert!(repo.skills.iter().any(|s| s.category == SkillCategory::Military));
        assert_eq!(repo.formations.len(), 9, "Must load 9 official formations");
        assert_eq!(repo.troops.len(), 13, "Must load 13 official troops");
        assert!(repo.items.iter().any(|i| i.category == ItemCategory::Weapon));
        assert!(repo.items.iter().any(|i| i.category == ItemCategory::Horse));
        assert!(repo.items.iter().any(|i| i.category == ItemCategory::Book));
        assert!(repo.items.iter().any(|i| i.category == ItemCategory::TroopSeal));
        assert!(repo.items.iter().any(|i| i.category == ItemCategory::FormationBook));
        assert!(repo.items.iter().any(|i| i.category == ItemCategory::Treasure));
    }

    #[test]
    fn pinyin_and_multi_dimensional_filter_works() {
        let repo = EncyclopediaRepo::load();

        // Pinyin search "tsc" -> 太史慈
        let q = GeneralFilterQuery {
            search: Some("tsc".to_string()),
            ..Default::default()
        };
        let res = filter_generals(&repo.generals, &q);
        assert!(res.iter().any(|g| g.name == "太史慈"));

        // Pinyin search "gy" -> 关羽
        let q2 = GeneralFilterQuery {
            search: Some("gy".to_string()),
            min_force: Some(95),
            ..Default::default()
        };
        let res2 = filter_generals(&repo.generals, &q2);
        assert_eq!(res2.len(), 1);
        assert_eq!(res2[0].name, "关羽");

        // Multi-tag AND filter: 伏兵系 + 恢复技力
        let q3 = GeneralFilterQuery {
            capability_tags: vec!["伏兵系".to_string(), "恢复技力".to_string()],
            match_all_tags: true,
            ..Default::default()
        };
        let res3 = filter_generals(&repo.generals, &q3);
        assert!(!res3.is_empty(), "Should find elite generals with both Ambush and MP Regen");
        assert!(res3.iter().all(|g| {
            g.capability_tags.contains(&"伏兵系".to_string())
                && g.capability_tags.contains(&"恢复技力".to_string())
        }));

        // Multi-tag AND filter for Zhuge Liang: 封武将技 + 终极必杀
        let q4 = GeneralFilterQuery {
            capability_tags: vec!["封武将技".to_string(), "终极必杀".to_string()],
            match_all_tags: true,
            ..Default::default()
        };
        let res4 = filter_generals(&repo.generals, &q4);
        assert!(res4.iter().any(|g| g.name == "诸葛亮"));
    }

    #[test]
    fn skill_reverse_lookup_and_squad_analysis_work() {
        let repo = EncyclopediaRepo::load();
        let masters = repo.get_masters_of_skill("鬼哭神号");
        assert!(!masters.is_empty(), "鬼哭神号 should have masters");
        assert!(masters.iter().any(|m| m.general_name == "吕布"));

        let mut mgr = SquadManager::load(&repo, None);
        let initial = mgr.list_analyzed(&repo);
        assert_eq!(initial.len(), 5, "Should create 5 default classic squads");

        let guanyu = repo.get_general_by_name("关羽").unwrap();
        let zgl = repo.get_general_by_name("诸葛亮").unwrap();
        let red_hare = repo.items.iter().find(|i| i.name == "赤兔马").unwrap();

        let custom = Squad {
            id: String::new(),
            name: "测试精锐队".to_string(),
            leader_id: Some(guanyu.id),
            members: vec![
                SquadMemberSlot {
                    general_id: guanyu.id,
                    weapon_id: None,
                    horse_id: Some(red_hare.id),
                    book_id: None,
                    role_note: "先锋".to_string(),
                },
                SquadMemberSlot {
                    general_id: zgl.id,
                    weapon_id: None,
                    horse_id: None,
                    book_id: None,
                    role_note: "军师".to_string(),
                },
            ],
            formation_id: Some(1),
            notes: "测试".to_string(),
            tags: vec!["自建".to_string()],
        };

        let analyzed = mgr.upsert_squad(custom, &repo);
        assert_eq!(analyzed.members.len(), 2);
        assert_eq!(analyzed.members[0].speed_bonus, 6);
        assert!(analyzed.synergy_score >= 80);
        assert!(mgr.delete_squad(&analyzed.squad.id));
    }

    #[test]
    fn six_axis_general_rating_produces_authentic_rankings() {
        let repo = EncyclopediaRepo::load();
        let names = [
            "姜维", "关羽", "吕布", "诸葛亮", "司马懿", "周瑜", "赵云", "张辽", "太史慈",
            "郭嘉", "曹操", "陆逊", "刘备", "潘凤", "刘禅",
        ];
        for n in names {
            let g = repo.get_general_by_name(n).unwrap();
            let r = &g.rating;
            println!(
                "{}: 总评={}({}) [{}] 技能={}+{}(共{}) | 武={} 智={} 武技={} 军技={} 容量={} 成长={}",
                g.name,
                r.overall_score,
                r.grade,
                r.archetype,
                r.general_skill_count,
                r.advisor_skill_count,
                r.total_skill_count,
                r.force_score,
                r.intellect_score,
                r.general_skill_score,
                r.advisor_skill_score,
                r.skill_capacity_score,
                r.growth_score
            );
            assert!((15..=99).contains(&r.overall_score));
            assert_eq!(
                r.total_skill_count,
                r.general_skill_count + r.advisor_skill_count
            );
        }

        let lvbu = repo.get_general_by_name("吕布").unwrap();
        let guanyu = repo.get_general_by_name("关羽").unwrap();
        let zgl = repo.get_general_by_name("诸葛亮").unwrap();
        let liushan = repo.get_general_by_name("刘禅").unwrap();

        // Top legends must score significantly higher than Liu Shan
        assert!(lvbu.rating.overall_score >= 82);
        assert!(guanyu.rating.overall_score >= 90);
        assert!(zgl.rating.overall_score >= 90);
        assert!(liushan.rating.overall_score < 40);

        // Filtering by min_total_skills >= 15 should include Guan Yu / Zhuge Liang and exclude Lu Bu (9)
        let q = GeneralFilterQuery {
            min_total_skills: Some(15),
            sort_by: Some("rating".to_string()),
            ..Default::default()
        };
        let elites = filter_generals(&repo.generals, &q);
        assert!(elites.iter().any(|g| g.name == "诸葛亮"));
        assert!(!elites.iter().any(|g| g.name == "吕布"));
    }
}
