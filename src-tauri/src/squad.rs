use std::fs;
use std::path::{Path, PathBuf};
use uuid::Uuid;

use crate::models::{CoverageItem, Squad, SquadAnalysis, SquadMemberResolved, SquadMemberSlot};
use crate::repository::EncyclopediaRepo;

pub struct SquadManager {
    storage_path: Option<PathBuf>,
    squads: Vec<Squad>,
}

impl SquadManager {
    pub fn load(repo: &EncyclopediaRepo, storage_dir: Option<PathBuf>) -> Self {
        let storage_path = storage_dir.map(|d| {
            let _ = fs::create_dir_all(&d);
            d.join("squads_v2.json")
        });

        let squads = storage_path
            .as_deref()
            .and_then(Self::read_from_disk)
            .filter(|list| !list.is_empty())
            .unwrap_or_else(|| Self::default_squads(repo));

        let mgr = Self {
            storage_path,
            squads,
        };
        mgr.persist();
        mgr
    }

    fn read_from_disk(path: &Path) -> Option<Vec<Squad>> {
        let content = fs::read_to_string(path).ok()?;
        serde_json::from_str(&content).ok()
    }

    fn persist(&self) {
        if let Some(ref path) = self.storage_path {
            if let Ok(json) = serde_json::to_string_pretty(&self.squads) {
                let _ = fs::write(path, json);
            }
        }
    }

    pub fn list_analyzed(&self, repo: &EncyclopediaRepo) -> Vec<SquadAnalysis> {
        self.squads
            .iter()
            .map(|sq| analyze_squad(sq, repo))
            .collect()
    }

    pub fn upsert_squad(&mut self, mut squad: Squad, repo: &EncyclopediaRepo) -> SquadAnalysis {
        if squad.id.trim().is_empty() {
            squad.id = Uuid::new_v4().to_string();
        }
        // Cap at 5 members (authentic Sanguo2 squad limit) and deduplicate general_ids
        let mut seen = Vec::new();
        squad.members.retain(|m| {
            if seen.contains(&m.general_id) || seen.len() >= 5 {
                false
            } else {
                seen.push(m.general_id);
                true
            }
        });
        // Ensure leader is in squad if members exist
        if let Some(lid) = squad.leader_id {
            if !squad.members.iter().any(|m| m.general_id == lid) {
                squad.leader_id = squad.members.first().map(|m| m.general_id);
            }
        } else {
            squad.leader_id = squad.members.first().map(|m| m.general_id);
        }

        if let Some(existing) = self.squads.iter_mut().find(|s| s.id == squad.id) {
            *existing = squad.clone();
        } else {
            self.squads.push(squad.clone());
        }
        self.persist();
        analyze_squad(&squad, repo)
    }

    pub fn delete_squad(&mut self, squad_id: &str) -> bool {
        let before = self.squads.len();
        self.squads.retain(|s| s.id != squad_id);
        if self.squads.len() != before {
            self.persist();
            true
        } else {
            false
        }
    }

    pub fn reset_defaults(&mut self, repo: &EncyclopediaRepo) -> Vec<SquadAnalysis> {
        self.squads = Self::default_squads(repo);
        self.persist();
        self.list_analyzed(repo)
    }

    fn default_squads(repo: &EncyclopediaRepo) -> Vec<Squad> {
        let make = |name: &str, member_names: &[&str], formation_id: Option<i32>, notes: &str, tags: &[&str]| {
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
                Some(3), // 锥形阵
                "天下至强武力突击集团，关张赵神鬼破阵，黄忠远程压制。",
                &["武力突击", "蜀汉名将"],
            ),
            make(
                "卧龙凤雏·奇门神机",
                &["诸葛亮", "庞统", "姜维", "魏延", "徐庶"],
                Some(5), // 玄襄阵
                "恢复技力、伏兵班阵、天地无用、生疗续航全覆盖的终极全能队。",
                &["军师奇谋", "终极全能"],
            ),
            make(
                "魏武·五子良将",
                &["张辽", "乐进", "于禁", "张郃", "徐晃"],
                Some(1), // 方形阵
                "稳健行军，破阵斩将，攻守兼备的魏武中坚前锋。",
                &["攻守均衡", "魏国名将"],
            ),
            make(
                "江东·周郎火神",
                &["周瑜", "陆逊", "吕蒙", "太史慈", "甘宁"],
                Some(4), // 雁形阵
                "烈火旋灯、神火怒张、绝命弓矢与军师恢复技力兼备的江东精锐。",
                &["火攻清兵", "东吴都督"],
            ),
            make(
                "天下无双·飞将鬼神",
                &["吕布", "张辽", "高顺", "陈宫", "貂蝉"],
                Some(8), // 冲锋阵
                "吕布神鬼乱舞与鬼哭神号极限斩将，陈宫貂蝉补足谋略与续航。",
                &["单挑斩将", "群雄精锐"],
            ),
        ]
    }
}

pub fn analyze_squad(squad: &Squad, repo: &EncyclopediaRepo) -> SquadAnalysis {
    let mut resolved = Vec::new();
    for slot in &squad.members {
        if let Some(general) = repo.get_general(slot.general_id) {
            let weapon = slot.weapon_id.and_then(|id| repo.get_item(id)).cloned();
            let horse = slot.horse_id.and_then(|id| repo.get_item(id)).cloned();
            let book = slot.book_id.and_then(|id| repo.get_item(id)).cloned();

            let str_b: i32 = [&weapon, &horse, &book]
                .iter()
                .filter_map(|o| o.as_ref())
                .map(|i| i.str_bonus as i32)
                .sum();
            let int_b: i32 = [&weapon, &horse, &book]
                .iter()
                .filter_map(|o| o.as_ref())
                .map(|i| i.int_bonus as i32)
                .sum();
            let hp_b: i32 = [&weapon, &horse, &book]
                .iter()
                .filter_map(|o| o.as_ref())
                .map(|i| i.hp_bonus as i32)
                .sum();
            let mp_b: i32 = [&weapon, &horse, &book]
                .iter()
                .filter_map(|o| o.as_ref())
                .map(|i| i.mp_bonus as i32)
                .sum();
            let spd_b: i32 = [&weapon, &horse, &book]
                .iter()
                .filter_map(|o| o.as_ref())
                .map(|i| i.speed_bonus as i32)
                .sum();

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
            synergy_color: "#706657".to_string(),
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
        .map(|m| m.general.potential.overall_score as f64)
        .sum::<f64>()
        / count
        * 10.0)
        .round()
        / 10.0;

    let providers_for = |pred: &dyn Fn(&str) -> bool| -> Vec<String> {
        resolved
            .iter()
            .filter(|m| m.general.skill_tree.iter().any(|s| pred(&s.skill_name)))
            .map(|m| m.general.name.clone())
            .collect()
    };

    let ambush = providers_for(&|n| n.contains("伏兵") || n.contains("后伏"));
    let hp_regen = providers_for(&|n| n.contains("生疗") || n.contains("体疗") || n.contains("命疗") || n.contains("恢复体力") || n.contains("增加体力"));
    let mp_regen = providers_for(&|n| n.contains("恢复技力") || n.contains("增加技力") || n.contains("保留气力"));
    let god_aoe = providers_for(&|n| {
        n.contains("鬼哭神号") || n.contains("天地无用") || n.contains("狂雷天牢") || n.contains("天地狂雷")
            || n.contains("烈火旋灯") || n.contains("神火旋灯") || n.contains("神剑闪华") || n.contains("黄龙天翔")
    });
    let duel = providers_for(&|n| {
        n.contains("神鬼乱舞") || n.contains("鬼哭神号") || n.contains("落日弓") || n.contains("落月弓") || n.contains("御飞刀")
    });
    let tactics = providers_for(&|n| {
        n.contains("金蝉脱壳") || n.contains("封武将技") || n.contains("十面埋伏") || n.contains("离间计") || n.contains("后选出阵")
    });

    let coverage = vec![
        CoverageItem { key: "ambush".into(), label: "伏兵奇袭".into(), covered: !ambush.is_empty(), providers: ambush.clone() },
        CoverageItem { key: "mp_regen".into(), label: "技力续航".into(), covered: !mp_regen.is_empty(), providers: mp_regen.clone() },
        CoverageItem { key: "hp_regen".into(), label: "体力恢复".into(), covered: !hp_regen.is_empty(), providers: hp_regen.clone() },
        CoverageItem { key: "god_aoe".into(), label: "清兵大招".into(), covered: !god_aoe.is_empty(), providers: god_aoe.clone() },
        CoverageItem { key: "duel".into(), label: "单挑斩将".into(), covered: !duel.is_empty(), providers: duel.clone() },
        CoverageItem { key: "tactics".into(), label: "战略奇谋".into(), covered: !tactics.is_empty(), providers: tactics.clone() },
    ];

    let mut score = 0;
    if avg_force >= 90.0 { score += 26; } else if avg_force >= 80.0 { score += 18; } else if avg_force >= 70.0 { score += 10; }
    if avg_intellect >= 90.0 { score += 26; } else if avg_intellect >= 80.0 { score += 20; } else if avg_intellect >= 70.0 { score += 14; } else if avg_intellect >= 60.0 { score += 8; }
    if avg_force.max(avg_intellect) >= 88.0 { score += 8; }

    if !ambush.is_empty() { score += 16; }
    if !mp_regen.is_empty() { score += 14; }
    if !hp_regen.is_empty() { score += 10; }
    if !god_aoe.is_empty() { score += 10; }
    if !duel.is_empty() { score += 6; }
    if !tactics.is_empty() { score += 6; }
    if avg_potential >= 85.0 { score += 10; } else if avg_potential >= 75.0 { score += 6; }
    let synergy_score = score.clamp(10, 100);

    let (synergy_grade, synergy_color, synergy_comment) = if synergy_score >= 88 {
        ("无双·SSS", "#FFD700", "绝顶神兵梯队：攻防、伏兵与技力续航浑然一体，横扫千军。")
    } else if synergy_score >= 74 {
        ("精锐·SS", "#FF7A30", "铁血主力阵容：战力均衡且核心战技齐备，攻坚破城首选。")
    } else if synergy_score >= 56 {
        ("中坚·S", "#3DA5D9", "扎实中坚梯队：适合驻防要冲或协同主力双线推进。")
    } else {
        ("辅翼·A", "#A89E8C", "常规守备连队：核心神技略有欠缺，建议补入军师或伏兵将领。")
    };

    let mut suggestions = Vec::new();
    if resolved.len() < 5 {
        suggestions.push(format!("当前编队 {}/5 人，还可继续征召 {} 位将领补强阵容。", resolved.len(), 5 - resolved.len()));
    }
    if mp_regen.is_empty() {
        suggestions.push("缺少「恢复技力」军师，连战易蓝量吃紧（推荐：诸葛亮、郭嘉、司马懿、庞统、周瑜）。".to_string());
    }
    if ambush.is_empty() {
        suggestions.push("缺少「伏兵系」武将，阵地战兵力反制较弱（推荐：诸葛亮、姜维、陆逊、张辽、甘宁）。".to_string());
    }
    if hp_regen.is_empty() {
        suggestions.push("缺少「体疗/生疗/恢复体力」续航，持续单挑容错较低。".to_string());
    }
    if suggestions.is_empty() {
        suggestions.push("阵容六维战技全部覆盖，无明显短板！".to_string());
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
