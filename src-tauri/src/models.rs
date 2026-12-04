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
    pub is_ultimate: bool,
    pub family_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CultivationProfile {
    pub value_score: i32,
    /// "S" | "A" | "B_ADV" | "B" | "C"
    pub tier: String,
    /// "必练核心" | "主力培养" | "军师专精" | "前期过渡" | "后方看家"
    pub tier_label: String,
    /// Explicit bracket tag e.g. "武95+ 绝世猛将" / "武90-94 一流虎将" / "绝顶军师"
    pub bracket_label: String,
    pub tier_color: String,
    pub role_advice: String,
    pub has_ultimate_general_skill: bool,
    pub has_ultimate_advisor_skill: bool,
    pub ultimate_skills: Vec<String>,
    pub skill_value_score: i32,
    pub growth_value_score: i32,
    pub stat_value_score: i32,
    pub utility_value_score: i32,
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
    pub cultivation: CultivationProfile,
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
    pub param_summary: String,
    pub effect_tags: Vec<String>,
    pub family_id: Option<String>,
    pub family_name: Option<String>,
    pub tier: u8,
    pub max_tier: u8,
    pub is_ultimate: bool,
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
    pub cultivation_tiers: Vec<String>,
    #[serde(default)]
    pub only_ultimate_general: bool,
    #[serde(default)]
    pub only_ultimate_advisor: bool,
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
pub struct ScenarioInitialAssignment {
    pub general_id: i32,
    pub city: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScenarioMonarch {
    pub id: String,
    pub section: String,
    pub name: String,
    pub monarch_general_id: Option<i32>,
    pub flag_num: i32,
    pub cities: Vec<String>,
    pub initial_general_ids: Vec<i32>,
    #[serde(default)]
    pub initial_assignments: Vec<ScenarioInitialAssignment>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScenarioInfo {
    pub id: u8,
    pub name: String,
    pub year: u16,
    pub description: String,
    pub monarchs: Vec<ScenarioMonarch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CampaignSave {
    pub id: String,
    pub name: String,
    pub scenario_id: u8,
    pub scenario_name: String,
    pub scenario_year: u16,
    pub monarch_id: String,
    pub monarch_name: String,
    pub monarch_general_id: Option<i32>,
    pub cities: Vec<String>,
    pub owned_general_ids: Vec<i32>,
    #[serde(default)]
    pub general_notes: HashMap<String, String>,
    #[serde(default)]
    pub squads: Vec<Squad>,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CampaignAnalysis {
    pub campaign: CampaignSave,
    pub analyzed_squads: Vec<SquadAnalysis>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CampaignStateSnapshot {
    pub active_campaign_id: Option<String>,
    pub campaigns: Vec<CampaignAnalysis>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupPayload {
    pub schema_version: u32,
    pub exported_at: u64,
    pub active_campaign_id: Option<String>,
    pub campaigns: Vec<CampaignSave>,
    pub template_squads: Vec<Squad>,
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
    pub scenarios: Vec<ScenarioInfo>,
    pub squads: Vec<SquadAnalysis>,
    pub campaign_state: CampaignStateSnapshot,
}
