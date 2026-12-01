export type SkillCategory = "general" | "military";

export interface SkillTreeNode {
  level: number;
  skillId: number;
  skillName: string;
  category: SkillCategory;
  mpCost: number;
  description: string;
  damageDetail: string;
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
  effectTags: string[];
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

export interface EncyclopediaSnapshot {
  platform: "desktop" | "mobile";
  os: string;
  generals: General[];
  skills: SkillInfo[];
  items: ItemInfo[];
  formations: FormationInfo[];
  troops: TroopCounterInfo[];
  squads: SquadAnalysis[];
}

export type NavTab = "generals" | "skills" | "tactics" | "items" | "squads";

export const DEFAULT_GENERAL_FILTER: GeneralFilterQuery = {
  search: "",
  sealTiers: [],
  potentialTiers: [],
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
  sortBy: "rating",
  sortAsc: false,
};
