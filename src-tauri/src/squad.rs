use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use uuid::Uuid;

use crate::models::{
    CoverageItem, ItemCategory, SkillCategory, Squad, SquadAnalysis, SquadMemberResolved,
    SquadMemberSlot,
};
use crate::repository::EncyclopediaRepo;

const MAX_SQUADS: usize = 64;
const MAX_MEMBERS_PER_SQUAD: usize = 5;

pub struct SquadManager {
    storage_path: Option<PathBuf>,
    squads: Vec<Squad>,
}

enum DiskLoadResult {
    Loaded(Vec<Squad>),
    NotFound,
    Corrupt,
}

impl SquadManager {
    pub fn load(repo: &EncyclopediaRepo, storage_dir: Option<PathBuf>) -> Self {
        let storage_path = storage_dir.map(|d| {
            let _ = fs::create_dir_all(&d);
            d.join("squads_v2.json")
        });

        let (squads, should_seed_disk) = match storage_path.as_deref() {
            Some(path) => match Self::read_from_disk(path) {
                DiskLoadResult::Loaded(mut list) => {
                    for sq in &mut list {
                        sanitize_squad(sq, repo);
                    }
                    (list, false)
                }
                DiskLoadResult::NotFound => (Self::default_squads(repo), true),
                DiskLoadResult::Corrupt => {
                    // Preserve corrupt user file as backup before recovering defaults
                    let backup = path.with_extension("json.corrupt.bak");
                    let _ = fs::rename(path, backup);
                    (Self::default_squads(repo), true)
                }
            },
            None => (Self::default_squads(repo), false),
        };

        let mgr = Self {
            storage_path,
            squads,
        };
        if should_seed_disk {
            let _ = mgr.persist();
        }
        mgr
    }

    fn read_from_disk(path: &Path) -> DiskLoadResult {
        match fs::read_to_string(path) {
            Ok(content) => match serde_json::from_str::<Vec<Squad>>(&content) {
                Ok(list) => DiskLoadResult::Loaded(list),
                Err(_) => DiskLoadResult::Corrupt,
            },
            Err(e) if e.kind() == ErrorKind::NotFound => DiskLoadResult::NotFound,
            Err(_) => DiskLoadResult::Corrupt,
        }
    }

    /// Atomic write via temp file + rename, propagating I/O errors to callers.
    fn persist(&self) -> Result<(), String> {
        let Some(ref path) = self.storage_path else {
            return Ok(());
        };
        let json = serde_json::to_string_pretty(&self.squads)
            .map_err(|e| format!("序列化编队失败: {}", e))?;
        let tmp_path = path.with_extension(format!("tmp.{}", Uuid::new_v4()));
        fs::write(&tmp_path, json).map_err(|e| format!("写入临时编队文件失败: {}", e))?;
        if let Err(e) = fs::rename(&tmp_path, path) {
            // Fallback on Windows when destination exists and rename fails
            let _ = fs::remove_file(path);
            fs::rename(&tmp_path, path).map_err(|_| {
                let _ = fs::remove_file(&tmp_path);
                format!("保存编队文件失败: {}", e)
            })?;
        }
        Ok(())
    }

    pub fn list_analyzed(&self, repo: &EncyclopediaRepo) -> Vec<SquadAnalysis> {
        self.squads
            .iter()
            .map(|sq| analyze_squad(sq, repo))
            .collect()
    }

    pub fn raw_squads(&self) -> Vec<Squad> {
        self.squads.clone()
    }

    pub fn import_squads(
        &mut self,
        incoming: Vec<Squad>,
        replace: bool,
        repo: &EncyclopediaRepo,
    ) -> Result<Vec<SquadAnalysis>, String> {
        let mut sanitized: Vec<Squad> = Vec::new();
        for mut sq in incoming {
            sanitize_squad(&mut sq, repo);
            if !sanitized.iter().any(|s| s.id == sq.id) {
                sanitized.push(sq);
            }
            if sanitized.len() >= MAX_SQUADS {
                break;
            }
        }

        let prev = self.squads.clone();
        if replace {
            self.squads = sanitized;
        } else {
            for sq in sanitized {
                if let Some(pos) = self.squads.iter().position(|x| x.id == sq.id) {
                    self.squads[pos] = sq;
                } else if self.squads.len() < MAX_SQUADS {
                    self.squads.push(sq);
                }
            }
        }

        if let Err(e) = self.persist() {
            self.squads = prev;
            return Err(e);
        }
        Ok(self.list_analyzed(repo))
    }

    pub fn upsert_squad(
        &mut self,
        mut squad: Squad,
        repo: &EncyclopediaRepo,
    ) -> Result<SquadAnalysis, String> {
        sanitize_squad(&mut squad, repo);

        if let Some(existing) = self.squads.iter_mut().find(|s| s.id == squad.id) {
            *existing = squad.clone();
        } else {
            if self.squads.len() >= MAX_SQUADS {
                return Err(format!("编队数量已达上限（最多 {} 支）", MAX_SQUADS));
            }
            self.squads.push(squad.clone());
        }
        self.persist()?;
        Ok(analyze_squad(&squad, repo))
    }

    pub fn delete_squad(&mut self, squad_id: &str) -> Result<bool, String> {
        let before = self.squads.len();
        self.squads.retain(|s| s.id != squad_id);
        if self.squads.len() != before {
            self.persist()?;
            Ok(true)
        } else {
            Ok(false)
        }
    }

    pub fn reset_defaults(&mut self, repo: &EncyclopediaRepo) -> Result<Vec<SquadAnalysis>, String> {
        self.squads = Self::default_squads(repo);
        self.persist()?;
        Ok(self.list_analyzed(repo))
    }

    fn default_squads(repo: &EncyclopediaRepo) -> Vec<Squad> {
        let make = |name: &str,
                    member_names: &[&str],
                    formation_id: Option<i32>,
                    notes: &str,
                    tags: &[&str]| {
            let members: Vec<SquadMemberSlot> = member_names
                .iter()
                .filter_map(|n| repo.get_general_by_name(n))
                .map(|g| SquadMemberSlot {
                    general_id: g.id,
                    weapon_id: None,
                    horse_id: None,
                    book_id: None,
                    role_note: String::new(),
                })
                .collect();
            let leader_id = members.first().map(|m| m.general_id);
            Squad {
                id: Uuid::new_v4().to_string(),
                name: name.to_string(),
                leader_id,
                members,
                formation_id,
                notes: notes.to_string(),
                tags: tags.iter().map(|t| t.to_string()).collect(),
            }
        };

        vec![
            make(
                "蜀汉·五虎上将",
                &["关羽", "张飞", "赵云", "马超", "黄忠"],
                Some(3),
                "顶尖武力突击集团：关羽鬼哭神号、张飞神鬼乱舞、马超伏兵与黄忠远程压制。",
                &["武力突击", "蜀汉名将"],
            ),
            make(
                "卧龙凤雏·奇门神机",
                &["诸葛亮", "庞统", "姜维", "魏延", "徐庶"],
                Some(5),
                "诸葛亮天地无用+封武将技，庞统恢复技力(高)续航，姜维文武双全收割。",
                &["军师奇谋", "终极全能"],
            ),
            make(
                "魏武·五子良将",
                &["张辽", "乐进", "于禁", "张郃", "徐晃"],
                Some(1),
                "攻守兼备的魏武主力前锋，张郃伏兵连阵配合张辽强力清兵破阵。",
                &["攻守均衡", "魏国名将"],
            ),
            make(
                "江东·周郎火神",
                &["周瑜", "陆逊", "吕蒙", "太史慈", "甘宁"],
                Some(4),
                "陆逊恢复技力(高)配太史慈后伏军阵+回天术，周瑜炎龙绝杀横扫全场。",
                &["火攻清兵", "东吴都督"],
            ),
            make(
                "天下无双·飞将鬼神",
                &["吕布", "张辽", "高顺", "陈宫", "貂蝉"],
                Some(8),
                "吕布神鬼乱舞与鬼哭神号极限斩将，陈宫貂蝉补足谋略与续航。",
                &["单挑斩将", "群雄精锐"],
            ),
        ]
    }
}

/// Validates and normalizes squad invariants (both on disk load and IPC upsert):
/// - Trims id/name, assigns UUID or fallback name when empty
/// - Drops invalid general_ids BEFORE deduplicating and capping at 5
/// - Enforces ItemCategory per slot (Weapon / Horse / Book)
/// - Validates formation_id against repo.formations
/// - Reconciles leader_id to always point to an active member (or None)
pub fn sanitize_squad(squad: &mut Squad, repo: &EncyclopediaRepo) {
    squad.id = squad.id.trim().to_string();
    if squad.id.is_empty() {
        squad.id = Uuid::new_v4().to_string();
    }

    squad.name = squad.name.trim().chars().take(48).collect();
    if squad.name.is_empty() {
        squad.name = "新编军团".to_string();
    }
    squad.notes = squad.notes.chars().take(240).collect();

    if let Some(fid) = squad.formation_id {
        if !repo.formations.iter().any(|f| f.id == fid) {
            squad.formation_id = repo.formations.first().map(|f| f.id);
        }
    }

    let mut seen: Vec<i32> = Vec::with_capacity(MAX_MEMBERS_PER_SQUAD);
    let mut cleaned: Vec<SquadMemberSlot> = Vec::with_capacity(MAX_MEMBERS_PER_SQUAD);
    for mut slot in squad.members.drain(..) {
        if seen.len() >= MAX_MEMBERS_PER_SQUAD {
            break;
        }
        if repo.get_general(slot.general_id).is_none() || seen.contains(&slot.general_id) {
            continue;
        }
        seen.push(slot.general_id);

        if let Some(wid) = slot.weapon_id {
            if repo
                .get_item(wid)
                .map(|i| i.category != ItemCategory::Weapon)
                .unwrap_or(true)
            {
                slot.weapon_id = None;
            }
        }
        if let Some(hid) = slot.horse_id {
            if repo
                .get_item(hid)
                .map(|i| i.category != ItemCategory::Horse)
                .unwrap_or(true)
            {
                slot.horse_id = None;
            }
        }
        if let Some(bid) = slot.book_id {
            if repo
                .get_item(bid)
                .map(|i| i.category != ItemCategory::Book)
                .unwrap_or(true)
            {
                slot.book_id = None;
            }
        }
        slot.role_note = slot.role_note.chars().take(32).collect();
        cleaned.push(slot);
    }
    squad.members = cleaned;

    if let Some(lid) = squad.leader_id {
        if !squad.members.iter().any(|m| m.general_id == lid) {
            squad.leader_id = squad.members.first().map(|m| m.general_id);
        }
    } else {
        squad.leader_id = squad.members.first().map(|m| m.general_id);
    }
}

pub fn analyze_squad(squad: &Squad, repo: &EncyclopediaRepo) -> SquadAnalysis {
    let mut resolved = Vec::new();
    for slot in &squad.members {
        if let Some(general) = repo.get_general(slot.general_id) {
            let weapon = slot
                .weapon_id
                .and_then(|id| repo.get_item(id))
                .filter(|i| i.category == ItemCategory::Weapon)
                .cloned();
            let horse = slot
                .horse_id
                .and_then(|id| repo.get_item(id))
                .filter(|i| i.category == ItemCategory::Horse)
                .cloned();
            let book = slot
                .book_id
                .and_then(|id| repo.get_item(id))
                .filter(|i| i.category == ItemCategory::Book)
                .cloned();

            let (mut str_b, mut int_b, mut hp_b, mut mp_b, mut spd_b) = (0, 0, 0, 0, 0);
            for item in [&weapon, &horse, &book].into_iter().flatten() {
                str_b += item.str_bonus as i32;
                int_b += item.int_bonus as i32;
                hp_b += item.hp_bonus as i32;
                mp_b += item.mp_bonus as i32;
                spd_b += item.speed_bonus as i32;
            }

            resolved.push(SquadMemberResolved {
                slot: slot.clone(),
                general: general.clone(),
                weapon,
                horse,
                book,
                effective_force: general.base_force as i32 + str_b,
                effective_intellect: general.base_intellect as i32 + int_b,
                effective_hp: general.base_hp as i32 + hp_b,
                effective_mp: general.base_mp as i32 + mp_b,
                speed_bonus: spd_b,
            });
        }
    }

    if resolved.is_empty() {
        return SquadAnalysis {
            squad: squad.clone(),
            members: resolved,
            total_force: 0,
            avg_force: 0.0,
            total_intellect: 0,
            avg_intellect: 0.0,
            avg_potential: 0.0,
            synergy_score: 0,
            synergy_grade: "未成军".to_string(),
            synergy_color: "#A39683".to_string(),
            synergy_comment: "空编队，请征召最多 5 位名将入伍。".to_string(),
            coverage: default_empty_coverage(),
            suggestions: vec!["至少征召 1 名主将开启编队分析".to_string()],
        };
    }

    let count = resolved.len() as f64;
    let total_force: i32 = resolved.iter().map(|m| m.effective_force).sum();
    let total_intellect: i32 = resolved.iter().map(|m| m.effective_intellect).sum();
    let avg_force = (total_force as f64 / count * 10.0).round() / 10.0;
    let avg_intellect = (total_intellect as f64 / count * 10.0).round() / 10.0;
    let avg_potential = (resolved
        .iter()
        .map(|m| m.general.rating.overall_score as f64)
        .sum::<f64>()
        / count
        * 10.0)
        .round()
        / 10.0;

    let providers_for = |pred: &dyn Fn(SkillCategory, &str) -> bool| -> Vec<String> {
        resolved
            .iter()
            .filter(|m| {
                m.general
                    .skill_tree
                    .iter()
                    .any(|s| pred(s.category, &s.skill_name))
            })
            .map(|m| m.general.name.clone())
            .collect()
    };

    let ambush = providers_for(&|cat, n| {
        cat == SkillCategory::General && (n.contains("伏兵") || n.contains("后伏"))
    });
    let hp_regen = providers_for(&|cat, n| {
        (cat == SkillCategory::General && (n.contains("回天") || n.contains("命疗")))
            || (cat == SkillCategory::Military
                && (n.contains("恢复体力") || n.contains("增加体力")))
    });
    let mp_regen = providers_for(&|cat, n| {
        cat == SkillCategory::Military
            && (n.contains("恢复技力") || n.contains("增加技力") || n.contains("保留气力"))
    });
    let god_aoe = providers_for(&|cat, n| {
        cat == SkillCategory::General
            && (n.contains("鬼哭神号")
                || n.contains("天地无用")
                || n.contains("狂雷天牢")
                || n.contains("炎龙绝杀")
                || n.contains("烈火旋灯")
                || n.contains("神火旋张")
                || n.contains("神剑闪华")
                || n.contains("黄龙天翔")
                || n.contains("大地狂啸")
                || n.contains("冰岚刃舞"))
    });
    let duel = providers_for(&|cat, n| {
        cat == SkillCategory::General
            && (n.contains("神鬼乱舞")
                || n.contains("鬼哭神号")
                || n.contains("狂雷天牢")
                || n.contains("落日弓")
                || n.contains("落月弓")
                || n.contains("御飞刀"))
    });
    let tactics = providers_for(&|cat, n| {
        cat == SkillCategory::Military
            && (n.contains("金蝉脱壳")
                || n.contains("封武将技")
                || n.contains("十面埋伏")
                || n.contains("离间计")
                || n.contains("后选出阵"))
    });

    let coverage = vec![
        CoverageItem { key: "ambush".into(), label: "伏兵奇袭".into(), covered: !ambush.is_empty(), providers: ambush.clone() },
        CoverageItem { key: "mp_regen".into(), label: "技力续航".into(), covered: !mp_regen.is_empty(), providers: mp_regen.clone() },
        CoverageItem { key: "hp_regen".into(), label: "体力恢复".into(), covered: !hp_regen.is_empty(), providers: hp_regen.clone() },
        CoverageItem { key: "god_aoe".into(), label: "清兵大招".into(), covered: !god_aoe.is_empty(), providers: god_aoe.clone() },
        CoverageItem { key: "duel".into(), label: "单挑斩将".into(), covered: !duel.is_empty(), providers: duel.clone() },
        CoverageItem { key: "tactics".into(), label: "战略奇谋".into(), covered: !tactics.is_empty(), providers: tactics.clone() },
    ];

    let mut raw_score = 0;
    if avg_force >= 90.0 { raw_score += 24; } else if avg_force >= 80.0 { raw_score += 17; } else if avg_force >= 70.0 { raw_score += 10; }
    if avg_intellect >= 90.0 { raw_score += 24; } else if avg_intellect >= 80.0 { raw_score += 19; } else if avg_intellect >= 70.0 { raw_score += 13; } else if avg_intellect >= 60.0 { raw_score += 7; }
    if avg_force.max(avg_intellect) >= 88.0 { raw_score += 8; }

    if !ambush.is_empty() { raw_score += 15; }
    if !mp_regen.is_empty() { raw_score += 14; }
    if !hp_regen.is_empty() { raw_score += 10; }
    if !god_aoe.is_empty() { raw_score += 10; }
    if !duel.is_empty() { raw_score += 6; }
    if !tactics.is_empty() { raw_score += 6; }
    if avg_potential >= 85.0 { raw_score += 10; } else if avg_potential >= 75.0 { raw_score += 6; }

    // Scale by squad completeness so a 1-member solo squad cannot reach SSS
    let size_factor = match resolved.len() {
        1 => 0.55,
        2 => 0.72,
        3 => 0.85,
        4 => 0.94,
        _ => 1.0,
    };
    let synergy_score = ((raw_score as f64) * size_factor).round() as i32;
    let synergy_score = synergy_score.clamp(10, 100);

    let (synergy_grade, synergy_color, synergy_comment) = if synergy_score >= 88 {
        ("无双·SSS", "#FFD700", "绝顶神兵梯队：攻防、伏兵与技力续航浑然一体，横扫千军。")
    } else if synergy_score >= 74 {
        ("精锐·SS", "#FF8547", "铁血主力阵容：战力均衡且核心战技齐备，攻坚破城首选。")
    } else if synergy_score >= 56 {
        ("中坚·S", "#4DB2F0", "扎实中坚梯队：适合驻防要冲或协同主力双线推进。")
    } else {
        ("辅翼·A", "#C5B9A3", "常规守备连队：编制尚未齐整或核心神技有所欠缺，建议继续补强。")
    };

    let mut suggestions = Vec::new();
    if resolved.len() < MAX_MEMBERS_PER_SQUAD {
        suggestions.push(format!(
            "当前编队 {}/5 人，还可继续征召 {} 位将领补强协同评分。",
            resolved.len(),
            MAX_MEMBERS_PER_SQUAD - resolved.len()
        ));
    }
    if mp_regen.is_empty() {
        suggestions.push("缺少「恢复技力」军师，连战易蓝量吃紧（推荐：司马懿、郭嘉、庞统、陆逊、邓艾）。".to_string());
    }
    if ambush.is_empty() {
        suggestions.push("缺少「伏兵系」武将，阵地战兵力反制较弱（推荐：曹操、司马懿、太史慈、曹仁、张郃）。".to_string());
    }
    if hp_regen.is_empty() {
        suggestions.push("缺少「回天术/命疗术/恢复体力」续航，持续单挑容错较低。".to_string());
    }
    if god_aoe.is_empty() {
        suggestions.push("缺少高阶清兵大招，遭遇大兵团推进时清场偏慢。".to_string());
    }
    if duel.is_empty() {
        suggestions.push("缺少强力单挑斩将技（如神鬼乱舞、狂雷天牢、落日弓）。".to_string());
    }
    if tactics.is_empty() {
        suggestions.push("缺少战略奇谋军师技（如封武将技、金蝉脱壳、十面埋伏、后选出阵）。".to_string());
    }
    if suggestions.is_empty() {
        suggestions.push("满编 5 将且六维战技全部覆盖，无明显短板！".to_string());
    }

    SquadAnalysis {
        squad: squad.clone(),
        members: resolved,
        total_force,
        avg_force,
        total_intellect,
        avg_intellect,
        avg_potential,
        synergy_score,
        synergy_grade: synergy_grade.to_string(),
        synergy_color: synergy_color.to_string(),
        synergy_comment: synergy_comment.to_string(),
        coverage,
        suggestions,
    }
}

fn default_empty_coverage() -> Vec<CoverageItem> {
    [
        ("ambush", "伏兵奇袭"),
        ("mp_regen", "技力续航"),
        ("hp_regen", "体力恢复"),
        ("god_aoe", "清兵大招"),
        ("duel", "单挑斩将"),
        ("tactics", "战略奇谋"),
    ]
    .iter()
    .map(|(k, l)| CoverageItem {
        key: k.to_string(),
        label: l.to_string(),
        covered: false,
        providers: vec![],
    })
    .collect()
}
