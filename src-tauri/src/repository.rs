use std::collections::HashMap;
use serde::Deserialize;

use crate::models::{
    FormationInfo, General, ItemCategory, ItemInfo, ScenarioInfo, SkillCategory, SkillInfo,
    SkillMaster, SkillTreeNode, TroopCounterInfo,
};
use crate::pinyin::get_pinyin_index;
use crate::potential::{evaluate_cultivation, evaluate_potential};
use crate::rating::evaluate_general_rating;
use crate::skill_details::{enrich_skill, SkillRawMetrics};
use crate::trad_to_simp::to_simplified;

const GENERALS_JSON: &str = include_str!("../../data/Generals.json");
const GENERAL_SKILLS_JSON: &str = include_str!("../../data/GeneralSkills.json");
const ADVISOR_SKILLS_JSON: &str = include_str!("../../data/AdvisorSkills.json");
const FORMATIONS_JSON: &str = include_str!("../../data/Formations.json");
const WEAPONS_JSON: &str = include_str!("../../data/Weapons.json");
const HORSES_JSON: &str = include_str!("../../data/Horses.json");
const BOOKS_JSON: &str = include_str!("../../data/Books.json");
const JEWELRY_JSON: &str = include_str!("../../data/Jewelry.json");
const SCENARIOS_JSON: &str = include_str!("../../data/Scenarios.json");

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct RawGeneralSkillEntry {
    level: u8,
    skill_id: i32,
    name: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct RawGeneral {
    sequence: i32,
    name: String,
    str: u8,
    int: u8,
    base_hp: u16,
    base_mp: u16,
    loyal: u8,
    #[serde(default)]
    general_skill_tree: Vec<RawGeneralSkillEntry>,
    #[serde(default)]
    advisor_skill_tree: Vec<RawGeneralSkillEntry>,
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct RawGeneralSkill {
    sequence: i32,
    #[serde(default)]
    code: String,
    name: String,
    mp: u8,
    power: i32,
    attack: i32,
    #[serde(default)]
    note: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct RawAdvisorSkill {
    sequence: i32,
    name: String,
    #[serde(default)]
    wise_level: u8,
    #[serde(default)]
    level: i32,
}

#[derive(Deserialize)]
#[serde(rename_all = "PascalCase")]
struct RawItem {
    sequence: i32,
    name: String,
    #[serde(rename = "Type")]
    item_type: String,
    level: u8,
    str: i16,
    int: i16,
    speed: i16,
    max_hp: i16,
    max_mp: i16,
    loyal: i16,
    #[serde(default)]
    description: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawFormationsRoot {
    formations: Vec<RawFormation>,
    troop_counters: Vec<RawTroopCounter>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawFormation {
    id: i32,
    name: String,
    center_gravity: String,
    advantages: String,
    disadvantages: String,
    description: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct RawTroopCounter {
    troop_name: String,
    category: u8,
    strong_against: Vec<String>,
    weak_against: Vec<String>,
    advantage_matrix: HashMap<String, i32>,
    #[serde(default)]
    characteristics: String,
    #[serde(default)]
    chant_quote: String,
}

pub struct EncyclopediaRepo {
    pub generals: Vec<General>,
    pub generals_by_id: HashMap<i32, usize>,
    pub generals_by_name: HashMap<String, usize>,
    pub skills: Vec<SkillInfo>,
    /// Keyed by (SkillCategory, simplified_skill_name) to avoid collisions like `十面埋伏` (R040 vs M054).
    pub skill_masters: HashMap<(SkillCategory, String), Vec<SkillMaster>>,
    pub items: Vec<ItemInfo>,
    pub items_by_id: HashMap<i32, usize>,
    pub formations: Vec<FormationInfo>,
    pub troops: Vec<TroopCounterInfo>,
    pub scenarios: Vec<ScenarioInfo>,
}

impl EncyclopediaRepo {
    pub fn load() -> Self {
        let mut skills = Self::load_skills();
        let skills_by_key: HashMap<(SkillCategory, String), &SkillInfo> = skills
            .iter()
            .map(|s| ((s.category, s.name.clone()), s))
            .collect();

        let generals = Self::load_generals(&skills_by_key);

        let mut generals_by_id = HashMap::with_capacity(generals.len());
        let mut generals_by_name = HashMap::with_capacity(generals.len());
        for (idx, g) in generals.iter().enumerate() {
            generals_by_id.insert(g.id, idx);
            generals_by_name.insert(g.name.clone(), idx);
        }

        // Inverted index: (category, skill_name) -> Vec<SkillMaster> sorted by learn_level asc, (force+int) desc
        let mut skill_masters: HashMap<(SkillCategory, String), Vec<SkillMaster>> = HashMap::new();
        for g in &generals {
            for node in &g.skill_tree {
                skill_masters
                    .entry((node.category, node.skill_name.clone()))
                    .or_default()
                    .push(SkillMaster {
                        general_id: g.id,
                        general_name: g.name.clone(),
                        seal_tier: g.seal_tier.clone(),
                        base_force: g.base_force,
                        base_intellect: g.base_intellect,
                        learn_level: node.level,
                        avatar_url: g.avatar_url.clone(),
                        potential_tier: g.rating.grade.clone(),
                    });
            }
        }
        for list in skill_masters.values_mut() {
            list.sort_by(|a, b| {
                a.learn_level.cmp(&b.learn_level).then_with(|| {
                    (b.base_force as u16 + b.base_intellect as u16)
                        .cmp(&(a.base_force as u16 + a.base_intellect as u16))
                })
            });
        }

        for s in &mut skills {
            s.master_count = skill_masters
                .get(&(s.category, s.name.clone()))
                .map(|v| v.len())
                .unwrap_or(0);
        }

        let items = Self::load_items();
        let items_by_id: HashMap<i32, usize> =
            items.iter().enumerate().map(|(i, it)| (it.id, i)).collect();

        let (formations, troops) = Self::load_formations_and_troops();
        let scenarios: Vec<ScenarioInfo> =
            serde_json::from_str(SCENARIOS_JSON.trim_start_matches('\u{feff}'))
                .expect("parse Scenarios.json");

        Self {
            generals,
            generals_by_id,
            generals_by_name,
            skills,
            skill_masters,
            items,
            items_by_id,
            formations,
            troops,
            scenarios,
        }
    }

    pub fn get_general(&self, id: i32) -> Option<&General> {
        self.generals_by_id.get(&id).and_then(|&i| self.generals.get(i))
    }

    pub fn get_general_by_name(&self, name: &str) -> Option<&General> {
        let simp = to_simplified(name);
        self.generals_by_name
            .get(&simp)
            .or_else(|| self.generals_by_name.get(name))
            .and_then(|&i| self.generals.get(i))
    }

    pub fn get_item(&self, id: i32) -> Option<&ItemInfo> {
        self.items_by_id.get(&id).and_then(|&i| self.items.get(i))
    }

    pub fn get_masters_of_skill(
        &self,
        skill_name: &str,
        category: Option<SkillCategory>,
    ) -> Vec<SkillMaster> {
        let simp = to_simplified(skill_name.trim());
        if let Some(cat) = category {
            return self
                .skill_masters
                .get(&(cat, simp))
                .cloned()
                .unwrap_or_default();
        }
        // Fallback when category omitted: check General first, then Military
        if let Some(list) = self.skill_masters.get(&(SkillCategory::General, simp.clone())) {
            return list.clone();
        }
        self.skill_masters
            .get(&(SkillCategory::Military, simp))
            .cloned()
            .unwrap_or_default()
    }

    fn load_skills() -> Vec<SkillInfo> {
        let raw_general: Vec<RawGeneralSkill> =
            serde_json::from_str(GENERAL_SKILLS_JSON.trim_start_matches('\u{feff}'))
                .expect("parse GeneralSkills.json");
        let raw_advisor: Vec<RawAdvisorSkill> =
            serde_json::from_str(ADVISOR_SKILLS_JSON.trim_start_matches('\u{feff}'))
                .expect("parse AdvisorSkills.json");

        let mut list = Vec::with_capacity(raw_general.len() + raw_advisor.len());

        for r in raw_general {
            let name = to_simplified(&r.name);
            let note = to_simplified(&r.note);
            let enriched = enrich_skill(&SkillRawMetrics {
                skill_name: &name,
                category: SkillCategory::General,
                raw_note: &note,
                mp_cost: r.mp,
                power: r.power,
                attack: r.attack,
                wise_level: 0,
                proficiency_level: 0,
            });
            list.push(SkillInfo {
                id: r.sequence,
                code: r.code,
                name,
                category: SkillCategory::General,
                mp_cost: r.mp,
                power: r.power,
                attack: r.attack,
                wise_level: 0,
                proficiency_level: 0,
                description: enriched.description,
                damage_detail: enriched.damage_detail,
                param_summary: enriched.param_summary,
                effect_tags: enriched.effect_tags,
                family_id: enriched.family_id,
                family_name: enriched.family_name,
                tier: enriched.tier,
                max_tier: enriched.max_tier,
                is_ultimate: enriched.is_ultimate,
                master_count: 0,
            });
        }

        for r in raw_advisor {
            let name = to_simplified(&r.name);
            let enriched = enrich_skill(&SkillRawMetrics {
                skill_name: &name,
                category: SkillCategory::Military,
                raw_note: "",
                mp_cost: 0,
                power: 0,
                attack: 0,
                wise_level: r.wise_level,
                proficiency_level: r.level,
            });
            list.push(SkillInfo {
                id: r.sequence + 1000,
                code: format!("M{:03}", r.sequence),
                name,
                category: SkillCategory::Military,
                mp_cost: 0,
                power: 0,
                attack: 0,
                wise_level: r.wise_level,
                proficiency_level: r.level,
                description: enriched.description,
                damage_detail: enriched.damage_detail,
                param_summary: enriched.param_summary,
                effect_tags: enriched.effect_tags,
                family_id: enriched.family_id,
                family_name: enriched.family_name,
                tier: enriched.tier,
                max_tier: enriched.max_tier,
                is_ultimate: enriched.is_ultimate,
                master_count: 0,
            });
        }

        list
    }

    fn load_generals(skills_by_key: &HashMap<(SkillCategory, String), &SkillInfo>) -> Vec<General> {
        let raw_generals: Vec<RawGeneral> =
            serde_json::from_str(GENERALS_JSON.trim_start_matches('\u{feff}'))
                .expect("parse Generals.json");

        let mut result = Vec::with_capacity(raw_generals.len());
        for raw in raw_generals {
            let name = to_simplified(&raw.name);
            let pinyin = get_pinyin_index(&name).to_string();

            // Symmetric seal classification: compare dominant stat within each tier
            let seal_tier = if raw.str >= 95 && raw.str >= raw.int {
                "无双"
            } else if raw.int >= 95 {
                "谋主"
            } else if raw.str >= 85 && raw.str >= raw.int {
                "良将"
            } else if raw.int >= 85 {
                "谋士"
            } else if raw.str >= 70 || raw.int >= 70 {
                "裨将"
            } else {
                "白身"
            }
            .to_string();

            let mut skill_tree: Vec<SkillTreeNode> = Vec::new();
            for gs in raw.general_skill_tree {
                let sname = to_simplified(&gs.name);
                let info = skills_by_key.get(&(SkillCategory::General, sname.clone()));
                skill_tree.push(SkillTreeNode {
                    level: gs.level,
                    skill_id: gs.skill_id,
                    skill_name: sname,
                    category: SkillCategory::General,
                    mp_cost: info.map(|s| s.mp_cost).unwrap_or(20),
                    description: info
                        .map(|s| s.description.clone())
                        .unwrap_or_else(|| "武将战技".to_string()),
                    damage_detail: info.map(|s| s.damage_detail.clone()).unwrap_or_default(),
                    is_ultimate: info.map(|s| s.is_ultimate).unwrap_or(false),
                    family_name: info.and_then(|s| s.family_name.clone()),
                });
            }
            for as_ in raw.advisor_skill_tree {
                let sname = to_simplified(&as_.name);
                let info = skills_by_key.get(&(SkillCategory::Military, sname.clone()));
                skill_tree.push(SkillTreeNode {
                    level: as_.level,
                    skill_id: as_.skill_id + 1000,
                    skill_name: sname,
                    category: SkillCategory::Military,
                    mp_cost: 0,
                    description: info
                        .map(|s| s.description.clone())
                        .unwrap_or_else(|| "战前军师技".to_string()),
                    damage_detail: info.map(|s| s.damage_detail.clone()).unwrap_or_default(),
                    is_ultimate: info.map(|s| s.is_ultimate).unwrap_or(false),
                    family_name: info.and_then(|s| s.family_name.clone()),
                });
            }
            skill_tree.sort_by_key(|a| a.level);

            let (potential, capability_tags) = evaluate_potential(raw.str, raw.int, &skill_tree);
            let rating = evaluate_general_rating(
                raw.str,
                raw.int,
                raw.base_hp,
                raw.base_mp,
                &skill_tree,
            );
            let cultivation = evaluate_cultivation(
                raw.str,
                raw.int,
                raw.base_hp,
                raw.base_mp,
                &skill_tree,
            );

            result.push(General {
                id: raw.sequence,
                name,
                traditional_name: raw.name,
                pinyin,
                seal_tier,
                base_force: raw.str,
                base_intellect: raw.int,
                base_hp: raw.base_hp,
                base_mp: raw.base_mp,
                loyal: raw.loyal,
                avatar_url: format!("/avatars/{}.png", raw.sequence),
                skill_tree,
                potential,
                rating,
                cultivation,
                capability_tags,
            });
        }
        result
    }

    fn load_items() -> Vec<ItemInfo> {
        let mut items = Vec::new();
        for (json, default_cat) in [
            (WEAPONS_JSON, ItemCategory::Weapon),
            (HORSES_JSON, ItemCategory::Horse),
            (BOOKS_JSON, ItemCategory::Book),
            (JEWELRY_JSON, ItemCategory::Treasure),
        ] {
            let raw_list: Vec<RawItem> =
                serde_json::from_str(json.trim_start_matches('\u{feff}'))
                    .expect("parse items json");
            for r in raw_list {
                let name = to_simplified(&r.name);
                let mut desc = to_simplified(&r.description);

                let category = match r.item_type.as_str() {
                    "JEWEL_WEAPON" => ItemCategory::Weapon,
                    "JEWEL_HORSE" => ItemCategory::Horse,
                    "JEWEL_THING" => ItemCategory::Book,
                    _ => {
                        if name.contains("兵符") {
                            ItemCategory::TroopSeal
                        } else if name.contains("阵法之书") {
                            ItemCategory::FormationBook
                        } else {
                            default_cat
                        }
                    }
                };

                let category_label = match category {
                    ItemCategory::Weapon => "武器",
                    ItemCategory::Horse => "马匹",
                    ItemCategory::Book => "书籍",
                    ItemCategory::TroopSeal => "兵符",
                    ItemCategory::FormationBook => "阵法书",
                    ItemCategory::Treasure => "赏赐珍宝",
                }
                .to_string();

                // Reconcile Books.json description text with actual numeric Int bonus
                if category == ItemCategory::Book && r.int > 0 {
                    desc = format!("智力上升 {} 点（实装数值，使用等级 {}）。", r.int, r.level);
                }

                let mut parts: Vec<String> = Vec::new();
                if r.str > 0 { parts.push(format!("武力 +{}", r.str)); }
                if r.int > 0 { parts.push(format!("智力 +{}", r.int)); }
                if r.speed > 0 { parts.push(format!("速度 +{}", r.speed)); }
                if r.max_hp > 0 { parts.push(format!("体力 +{}", r.max_hp)); }
                if r.max_mp > 0 { parts.push(format!("技力 +{}", r.max_mp)); }
                if r.loyal > 0 { parts.push(format!("忠诚 +{}", r.loyal)); }
                if desc.contains("无法退兵无效") {
                    parts.push("免疫无法退兵".to_string());
                }
                let special_effect = if parts.is_empty() {
                    desc.clone()
                } else {
                    parts.join(" · ")
                };

                items.push(ItemInfo {
                    id: r.sequence,
                    name,
                    category,
                    category_label,
                    req_level: r.level,
                    str_bonus: r.str,
                    int_bonus: r.int,
                    speed_bonus: r.speed,
                    hp_bonus: r.max_hp,
                    mp_bonus: r.max_mp,
                    loyal_bonus: r.loyal,
                    description: desc,
                    special_effect,
                    icon_url: format!("/items/{}.png", r.sequence),
                });
            }
        }
        items
    }

    fn load_formations_and_troops() -> (Vec<FormationInfo>, Vec<TroopCounterInfo>) {
        let root: RawFormationsRoot =
            serde_json::from_str(FORMATIONS_JSON.trim_start_matches('\u{feff}'))
                .expect("parse Formations.json");

        let formation_matrix = official_formation_matrix();
        let formations = root
            .formations
            .into_iter()
            .map(|f| {
                let group = if f.center_gravity.contains("平头阵") {
                    "平头阵"
                } else if f.center_gravity.contains("凹头阵") {
                    "凹头阵"
                } else {
                    "尖头阵"
                }
                .to_string();
                let short_name = f.name.replace('阵', "");
                let matrix = formation_matrix
                    .get(f.name.as_str())
                    .cloned()
                    .unwrap_or_default();
                FormationInfo {
                    id: f.id,
                    name: f.name,
                    short_name,
                    group,
                    center_gravity: f.center_gravity,
                    advantages: f.advantages,
                    disadvantages: f.disadvantages,
                    description: f.description,
                    advantage_matrix: matrix,
                }
            })
            .collect();

        let troops = root
            .troop_counters
            .into_iter()
            .map(|t| {
                let (cat_name, cat_color) = match t.category {
                    1 => ("长兵器", "#4A90E2"),
                    2 => ("短兵器", "#E06A3B"),
                    3 => ("远程兵", "#48C774"),
                    _ => ("特种兵", "#D4A359"),
                };
                let short_name = t.troop_name.replace(['兵', '贼'], "");
                let chant = if t.chant_quote.is_empty() {
                    troop_chant(&t.troop_name).to_string()
                } else {
                    t.chant_quote
                };
                let chars = if t.characteristics.is_empty() {
                    troop_characteristics(&t.troop_name).to_string()
                } else {
                    t.characteristics
                };
                TroopCounterInfo {
                    troop_name: t.troop_name,
                    short_name,
                    category: t.category,
                    category_name: cat_name.to_string(),
                    category_color: cat_color.to_string(),
                    strong_against: t.strong_against,
                    weak_against: t.weak_against,
                    advantage_matrix: t.advantage_matrix,
                    characteristics: chars,
                    chant_quote: chant,
                }
            })
            .collect();

        (formations, troops)
    }
}

fn official_formation_matrix() -> HashMap<&'static str, HashMap<String, i32>> {
    let rows: [(&str, [(&str, i32); 8]); 9] = [
        ("方形阵", [("圆形阵", 7), ("锥形阵", -18), ("雁形阵", 19), ("玄襄阵", 13), ("鱼丽阵", -6), ("钩形阵", 23), ("冲锋阵", -23), ("箭矢阵", -15)]),
        ("圆形阵", [("方形阵", -7), ("锥形阵", -12), ("雁形阵", 22), ("玄襄阵", 21), ("鱼丽阵", 6), ("钩形阵", 12), ("冲锋阵", -24), ("箭矢阵", -18)]),
        ("锥形阵", [("方形阵", 18), ("圆形阵", 12), ("雁形阵", -19), ("玄襄阵", -11), ("鱼丽阵", 25), ("钩形阵", -25), ("冲锋阵", -7), ("箭矢阵", 6)]),
        ("雁形阵", [("方形阵", -19), ("圆形阵", -22), ("锥形阵", 19), ("玄襄阵", -5), ("鱼丽阵", -11), ("钩形阵", 3), ("冲锋阵", 15), ("箭矢阵", 20)]),
        ("玄襄阵", [("方形阵", -13), ("圆形阵", -21), ("锥形阵", 11), ("雁形阵", 5), ("鱼丽阵", -18), ("钩形阵", -6), ("冲锋阵", 24), ("箭矢阵", 19)]),
        ("鱼丽阵", [("方形阵", 6), ("圆形阵", -6), ("锥形阵", -25), ("雁形阵", 11), ("玄襄阵", 18), ("钩形阵", 23), ("冲锋阵", -10), ("箭矢阵", -17)]),
        ("钩形阵", [("方形阵", -23), ("圆形阵", -12), ("锥形阵", 25), ("雁形阵", -3), ("玄襄阵", 6), ("鱼丽阵", -23), ("冲锋阵", 14), ("箭矢阵", 15)]),
        ("冲锋阵", [("方形阵", 23), ("圆形阵", 24), ("锥形阵", 7), ("雁形阵", -15), ("玄襄阵", -24), ("鱼丽阵", 10), ("钩形阵", -14), ("箭矢阵", -12)]),
        ("箭矢阵", [("方形阵", 15), ("圆形阵", 18), ("锥形阵", -6), ("雁形阵", -20), ("玄襄阵", -19), ("鱼丽阵", 17), ("钩形阵", -15), ("冲锋阵", 12)]),
    ];
    let mut map = HashMap::new();
    for (name, pairs) in rows {
        let mut inner = HashMap::with_capacity(9);
        inner.insert(name.to_string(), 0);
        for (target, val) in pairs {
            inner.insert(target.to_string(), val);
        }
        map.insert(name, inner);
    }
    map
}

fn troop_chant(name: &str) -> &'static str {
    match name {
        "长枪兵" => "长枪刺步勇无双，远避飞矢莫当弓。",
        "朴刀兵" => "朴刀坚盾逼弓弩，最惧长枪大刀劈。",
        "大刀兵" => "大刀对女是短板，重劈藤甲与长枪。",
        "弓箭兵" => "远克长枪近畏刀，百步穿杨箭如雨。",
        "弩兵" => "弩兵全能很能干，碰到飞弓就完蛋。",
        "飞刀兵" => "飞刀爆的链锤惨，远避藤甲近身斩。",
        "武斗兵" => "武斗不惧锤和缒，近破飞弓震敌胆。",
        "蛮族兵" => "蛮勇扑杀破飞弓，正规枪阵最难攻。",
        "藤甲兵" => "藤甲坚韧箭难透，生克飞弓莫对枪。",
        "铁锤兵" => "铁锤砸碎重盾甲，长刃回旋防破防。",
        "链锤兵" => "铁索挥舞破长兵，最怕飞刀爆得惨。",
        "黄巾兵" => "黄巾只克女飞蛮，正规军阵势如破竹。",
        "女兵" => "女兵轻捷克大刀，飞刀弓矢亦难当。",
        _ => "兵无常势，水无常形；因敌制胜，存乎一心。",
    }
}

fn troop_characteristics(name: &str) -> &'static str {
    match name {
        "长枪兵" => "攻击距离较远，正面刺杀完克短兵器（藤甲+66%、武斗+60%、蛮族+49%、朴刀+42%），但受弓弩远程箭雨克制(-58%)。",
        "朴刀兵" => "配有坚木圆盾，格挡率高，近身强破远程（飞刀+47%、弓箭+44%），但面对长枪(-42%)与大刀(-58%)劣势明显。",
        "大刀兵" => "劈砍范围宽、威压极强，完克藤甲(+68%)与黄巾(+68%)，但对女兵(-43%)为天然短板，且惧怕弓箭齐射(-66%)。",
        "弓箭兵" => "超远距离抛射，长兵器克星（大刀+66%、长枪+58%、链锤+54%），但被朴刀、藤甲、武斗近身则伤亡惨重。",
        "弩兵" => "泛用性极强的穿透远程，对绝大多数地面兵种占优，但与弓箭(-32%)、飞刀(-56%)对射处于下风。",
        "飞刀兵" => "中距特种投掷兵，强破大刀(+64%)、弩兵(+56%)、长枪(+53%)与链锤(+48%)，极怕高防贴身藤甲(-67%)与武斗(-55%)。",
        "武斗兵" => "高敏捷格斗兵，接敌极快，破弓箭(+56%)、飞刀(+55%)与铁锤(+42%)，但正面被大刀(-63%)与长枪(-60%)克制。",
        "蛮族兵" => "体质强健血量厚重，撕扯远程表现优异（飞刀+39%、弓箭+36%），但被黄巾(-62%)与长枪(-49%)克制。",
        "藤甲兵" => "高防刀盾特种步兵，完克飞刀(+67%)与弓箭(+54%)，但面对大刀(-68%)、长枪(-66%)与链锤(-65%)严重受创。",
        "铁锤兵" => "重型破甲兵，沉重钝击克制藤甲(+64%)与朴刀(+51%)，但攻速偏慢，受弓箭(-47%)、武斗(-42%)与飞刀(-39%)克制。",
        "链锤兵" => "范围回旋攻击，克制藤甲(+65%)与朴刀(+47%)，但被弓箭(-54%)与飞刀(-48%)克制。",
        "黄巾兵" => "属性平庸的乱军，仅克制蛮族(+62%)、女兵(+56%)与飞刀(+24%)，面对其他正规军全线劣势。",
        "女兵" => "身形轻捷闪避极高，天然克制大刀兵(+43%)，对飞刀(+32%)与弓箭(+29%)占优，但血薄防低。",
        _ => "三国常规作战兵种，需善用相克之道取胜。",
    }
}
