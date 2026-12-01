use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SkillCategory {
    General,
    Military,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillTreeNode {
    pub level: u8,
    pub skill_id: i32,
    pub skill_name: String,
    pub category: SkillCategory,
    pub mp_cost: u8,
    pub description: String,
    pub damage_detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneralPotential {
    pub overall_score: i32,
    pub tier: String,
    pub tier_badge: String,
    pub tier_color: String,
    pub star_rating: f64,
    pub max_skill_level: u8,
    pub late_game_score: i32,
    pub skill_kit_score: i32,
    pub attribute_score: i32,
    pub versatility_score: i32,
    pub growth_stage: String,
    pub growth_comment: String,
    pub highlight_badges: Vec<String>,
    pub tactical_comment: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneralRating {
    pub overall_score: i32,
    pub grade: String,
    pub grade_color: String,
    pub archetype: String,
    pub summary: String,
    pub general_skill_count: u8,
    pub advisor_skill_count: u8,
    pub total_skill_count: u8,
    pub force_score: i32,
    pub intellect_score: i32,
    pub general_skill_score: i32,
    pub advisor_skill_score: i32,
    pub skill_capacity_score: i32,
    pub growth_score: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct General {
    pub id: i32,
    pub name: String,
    pub traditional_name: String,
    pub pinyin: String,
    pub seal_tier: String,
    pub base_force: u8,
    pub base_intellect: u8,
    pub base_hp: u16,
    pub base_mp: u16,
    pub loyal: u8,
    pub avatar_url: String,
    pub skill_tree: Vec<SkillTreeNode>,
    pub potential: GeneralPotential,
    pub rating: GeneralRating,
    pub capability_tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillMaster {
    pub general_id: i32,
    pub general_name: String,
    pub seal_tier: String,
    pub base_force: u8,
    pub base_intellect: u8,
    pub learn_level: u8,
    pub avatar_url: String,
    pub potential_tier: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillInfo {
    pub id: i32,
    pub code: String,
    pub name: String,
    pub category: SkillCategory,
    pub mp_cost: u8,
    pub power: i32,
    pub attack: i32,
    pub wise_level: u8,
    pub proficiency_level: i32,
    pub description: String,
    pub damage_detail: String,
    pub effect_tags: Vec<String>,
    pub master_count: usize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum ItemCategory {
    Weapon,
    Horse,
    Book,
    TroopSeal,
    FormationBook,
    Treasure,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ItemInfo {
    pub id: i32,
    pub name: String,
    pub category: ItemCategory,
    pub category_label: String,
    pub req_level: u8,
    pub str_bonus: i16,
    pub int_bonus: i16,
    pub speed_bonus: i16,
    pub hp_bonus: i16,
    pub mp_bonus: i16,
    pub loyal_bonus: i16,
    pub description: String,
    pub special_effect: String,
    pub icon_url: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FormationInfo {
    pub id: i32,
    pub name: String,
    pub short_name: String,
    pub group: String,
    pub center_gravity: String,
    pub advantages: String,
    pub disadvantages: String,
    pub description: String,
    pub advantage_matrix: HashMap<String, i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TroopCounterInfo {
    pub troop_name: String,
    pub short_name: String,
    pub category: u8,
    pub category_name: String,
    pub category_color: String,
    pub strong_against: Vec<String>,
    pub weak_against: Vec<String>,
    pub advantage_matrix: HashMap<String, i32>,
    pub characteristics: String,
    pub chant_quote: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GeneralFilterQuery {
    pub search: Option<String>,
    #[serde(default)]
    pub seal_tiers: Vec<String>,
    #[serde(default)]
    pub potential_tiers: Vec<String>,
    #[serde(default)]
    pub growth_stages: Vec<String>,
    #[serde(default)]
    pub capability_tags: Vec<String>,
    #[serde(default)]
    pub match_all_tags: bool,
    pub required_skill: Option<String>,
    pub min_force: Option<u8>,
    pub max_force: Option<u8>,
    pub min_intellect: Option<u8>,
    pub max_intellect: Option<u8>,
    pub min_max_skill_level: Option<u8>,
    pub min_total_skills: Option<u8>,
    pub min_rating: Option<i32>,
    pub sort_by: Option<String>,
    #[serde(default)]
    pub sort_asc: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SquadMemberSlot {
    pub general_id: i32,
    pub weapon_id: Option<i32>,
    pub horse_id: Option<i32>,
    pub book_id: Option<i32>,
    #[serde(default)]
    pub role_note: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Squad {
    pub id: String,
    pub name: String,
    pub leader_id: Option<i32>,
    pub members: Vec<SquadMemberSlot>,
    pub formation_id: Option<i32>,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SquadMemberResolved {
    pub slot: SquadMemberSlot,
    pub general: General,
    pub weapon: Option<ItemInfo>,
    pub horse: Option<ItemInfo>,
    pub book: Option<ItemInfo>,
    pub effective_force: i32,
    pub effective_intellect: i32,
    pub effective_hp: i32,
    pub effective_mp: i32,
    pub speed_bonus: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CoverageItem {
    pub key: String,
    pub label: String,
    pub covered: bool,
    pub providers: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SquadAnalysis {
    pub squad: Squad,
    pub members: Vec<SquadMemberResolved>,
    pub total_force: i32,
    pub avg_force: f64,
    pub total_intellect: i32,
    pub avg_intellect: f64,
    pub avg_potential: f64,
    pub synergy_score: i32,
    pub synergy_grade: String,
    pub synergy_color: String,
    pub synergy_comment: String,
    pub coverage: Vec<CoverageItem>,
    pub suggestions: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EncyclopediaSnapshot {
    pub platform: String,
    pub os: String,
    pub generals: Vec<General>,
    pub skills: Vec<SkillInfo>,
    pub items: Vec<ItemInfo>,
    pub formations: Vec<FormationInfo>,
    pub troops: Vec<TroopCounterInfo>,
    pub squads: Vec<SquadAnalysis>,
}
