export type SkillCategory = "general" | "military";

export interface SkillTreeNode {
  level: number;
  skillId: number;
  skillName: string;
  category: SkillCategory;
  mpCost: number;
  description: string;
  damageDetail: string;
  isUltimate: boolean;
  familyName?: string | null;
}

export type CultivationTierCode = "S" | "A" | "B_ADV" | "B" | "C";

export interface CultivationProfile {
  valueScore: number;
  tier: CultivationTierCode | string;
  tierLabel: string;
  bracketLabel: string;
  tierColor: string;
  roleAdvice: string;
  hasUltimateGeneralSkill: boolean;
  hasUltimateAdvisorSkill: boolean;
  ultimateSkills: string[];
  skillValueScore: number;
  growthValueScore: number;
  statValueScore: number;
  utilityValueScore: number;
}

export interface GeneralPotential {
  overallScore: number;
  tier: string;
  tierBadge: string;
  tierColor: string;
  starRating: number;
  maxSkillLevel: number;
  lateGameScore: number;
  skillKitScore: number;
  attributeScore: number;
  versatilityScore: number;
  growthStage: string;
  growthComment: string;
  highlightBadges: string[];
  tacticalComment: string;
}

export interface GeneralRating {
  overallScore: number;
  grade: string;
  gradeColor: string;
  archetype: string;
  summary: string;
  generalSkillCount: number;
  advisorSkillCount: number;
  totalSkillCount: number;
  forceScore: number;
  intellectScore: number;
  generalSkillScore: number;
  advisorSkillScore: number;
  skillCapacityScore: number;
  growthScore: number;
}

export interface General {
  id: number;
  name: string;
  traditionalName: string;
  pinyin: string;
  sealTier: string;
  baseForce: number;
  baseIntellect: number;
  baseHp: number;
  baseMp: number;
  loyal: number;
  avatarUrl: string;
  skillTree: SkillTreeNode[];
  potential: GeneralPotential;
  rating: GeneralRating;
  cultivation: CultivationProfile;
  capabilityTags: string[];
}

export interface SkillMaster {
  generalId: number;
  generalName: string;
  sealTier: string;
  baseForce: number;
  baseIntellect: number;
  learnLevel: number;
  avatarUrl: string;
  potentialTier: string;
}

export interface SkillInfo {
  id: number;
  code: string;
  name: string;
  category: SkillCategory;
  mpCost: number;
  power: number;
  attack: number;
  wiseLevel: number;
  proficiencyLevel: number;
  description: string;
  damageDetail: string;
  paramSummary: string;
  effectTags: string[];
  familyId?: string | null;
  familyName?: string | null;
  tier: number;
  maxTier: number;
  isUltimate: boolean;
  masterCount: number;
}

export type ItemCategory =
  | "weapon"
  | "horse"
  | "book"
  | "troopSeal"
  | "formationBook"
  | "treasure";

export interface ItemInfo {
  id: number;
  name: string;
  category: ItemCategory;
  categoryLabel: string;
  reqLevel: number;
  strBonus: number;
  intBonus: number;
  speedBonus: number;
  hpBonus: number;
  mpBonus: number;
  loyalBonus: number;
  description: string;
  specialEffect: string;
  iconUrl: string;
}

export interface FormationInfo {
  id: number;
  name: string;
  shortName: string;
  group: string;
  centerGravity: string;
  advantages: string;
  disadvantages: string;
  description: string;
  advantageMatrix: Record<string, number>;
}

export interface TroopCounterInfo {
  troopName: string;
  shortName: string;
  category: number;
  categoryName: string;
  categoryColor: string;
  strongAgainst: string[];
  weakAgainst: string[];
  advantageMatrix: Record<string, number>;
  characteristics: string;
  chantQuote: string;
}

export interface GeneralFilterQuery {
  search?: string;
  sealTiers: string[];
  potentialTiers: string[];
  cultivationTiers: string[];
  onlyUltimateGeneral: boolean;
  onlyUltimateAdvisor: boolean;
  growthStages: string[];
  capabilityTags: string[];
  matchAllTags: boolean;
  requiredSkill?: string;
  minForce?: number;
  maxForce?: number;
  minIntellect?: number;
  maxIntellect?: number;
  minMaxSkillLevel?: number;
  minTotalSkills?: number;
  minRating?: number;
  sortBy: string;
  sortAsc: boolean;
}

export interface SquadMemberSlot {
  generalId: number;
  weaponId?: number | null;
  horseId?: number | null;
  bookId?: number | null;
  roleNote: string;
}

export interface Squad {
  id: string;
  name: string;
  leaderId?: number | null;
  members: SquadMemberSlot[];
  formationId?: number | null;
  notes: string;
  tags: string[];
}

export interface SquadMemberResolved {
  slot: SquadMemberSlot;
  general: General;
  weapon?: ItemInfo | null;
  horse?: ItemInfo | null;
  book?: ItemInfo | null;
  effectiveForce: number;
  effectiveIntellect: number;
  effectiveHp: number;
  effectiveMp: number;
  speedBonus: number;
}

export interface CoverageItem {
  key: string;
  label: string;
  covered: boolean;
  providers: string[];
}

export interface SquadAnalysis {
  squad: Squad;
  members: SquadMemberResolved[];
  totalForce: number;
  avgForce: number;
  totalIntellect: number;
  avgIntellect: number;
  avgPotential: number;
  synergyScore: number;
  synergyGrade: string;
  synergyColor: string;
  synergyComment: string;
  coverage: CoverageItem[];
  suggestions: string[];
}

export interface ScenarioInitialAssignment {
  generalId: number;
  city: string;
}

export interface ScenarioMonarch {
  id: string;
  section: string;
  name: string;
  monarchGeneralId?: number | null;
  flagNum: number;
  cities: string[];
  initialGeneralIds: number[];
  initialAssignments: ScenarioInitialAssignment[];
}

export interface ScenarioInfo {
  id: number;
  name: string;
  year: number;
  description: string;
  monarchs: ScenarioMonarch[];
}

export interface CampaignSave {
  id: string;
  name: string;
  scenarioId: number;
  scenarioName: string;
  scenarioYear: number;
  monarchId: string;
  monarchName: string;
  monarchGeneralId?: number | null;
  cities: string[];
  ownedGeneralIds: number[];
  generalNotes: Record<string, string>;
  squads: Squad[];
  updatedAt: number;
}

export interface CampaignAnalysis {
  campaign: CampaignSave;
  analyzedSquads: SquadAnalysis[];
}

export interface CampaignStateSnapshot {
  activeCampaignId?: string | null;
  campaigns: CampaignAnalysis[];
}

export interface ImportBackupResult {
  campaignState: CampaignStateSnapshot;
  squads: SquadAnalysis[];
}

export interface EncyclopediaSnapshot {
  platform: "desktop" | "mobile";
  os: string;
  generals: General[];
  skills: SkillInfo[];
  items: ItemInfo[];
  formations: FormationInfo[];
  troops: TroopCounterInfo[];
  scenarios: ScenarioInfo[];
  squads: SquadAnalysis[];
  campaignState: CampaignStateSnapshot;
}

export type NavTab =
  | "campaigns"
  | "generals"
  | "skills"
  | "tactics"
  | "items"
  | "squads";

export const DEFAULT_GENERAL_FILTER: GeneralFilterQuery = {
  search: "",
  sealTiers: [],
  potentialTiers: [],
  cultivationTiers: [],
  onlyUltimateGeneral: false,
  onlyUltimateAdvisor: false,
  growthStages: [],
  capabilityTags: [],
  matchAllTags: true,
  requiredSkill: "",
  minForce: 0,
  maxForce: 100,
  minIntellect: 0,
  maxIntellect: 100,
  minMaxSkillLevel: 1,
  minTotalSkills: 1,
  minRating: 0,
  sortBy: "cultivation",
  sortAsc: false,
};
