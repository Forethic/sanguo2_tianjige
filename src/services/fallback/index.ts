import rawGenerals from "../../../data/Generals.json";
import rawGeneralSkills from "../../../data/GeneralSkills.json";
import rawAdvisorSkills from "../../../data/AdvisorSkills.json";
import rawFormationsRoot from "../../../data/Formations.json";
import rawWeapons from "../../../data/Weapons.json";
import rawHorses from "../../../data/Horses.json";
import rawBooks from "../../../data/Books.json";
import rawJewelry from "../../../data/Jewelry.json";
import rawScenarios from "../../../data/Scenarios.json";

import type {
  CampaignSave,
  CampaignStateSnapshot,
  EncyclopediaSnapshot,
  FormationInfo,
  General,
  GeneralFilterQuery,
  ImportBackupResult,
  ItemCategory,
  ItemInfo,
  ScenarioInfo,
  SkillCategory,
  SkillInfo,
  SkillMaster,
  SkillTreeNode,
  Squad,
  SquadAnalysis,
  TroopCounterInfo,
} from "../../types/encyclopedia";
import { toSimplified } from "./tradToSimp";
import { getPinyinIndex } from "./pinyin";
import { enrichSkillWeb } from "./skillEnrich";
import {
  evaluateCultivationWeb,
  evaluateGeneralRatingWeb,
  evaluatePotentialWeb,
} from "./rating";
import { filterGeneralsLocal } from "../generalFilter";
import {
  analyzeSquadWeb,
  loadSquadsFromStorage,
  makeDefaultSquadsWeb,
  sanitizeSquadWeb,
  saveSquadsToStorage,
} from "./squadEngine";

interface RawSkillEntry { Level: number; SkillId: number; Name: string }
interface RawGeneralRow {
  Sequence: number; Name: string; Str: number; Int: number;
  BaseHp: number; BaseMp: number; Loyal: number;
  GeneralSkillTree?: RawSkillEntry[]; AdvisorSkillTree?: RawSkillEntry[];
}
interface RawGeneralSkillRow { Sequence: number; Code?: string; Name: string; Mp: number; Power: number; Attack: number; Note?: string }
interface RawAdvisorSkillRow { Sequence: number; Name: string; WiseLevel?: number; Level?: number }
interface RawItemRow {
  Sequence: number; Name: string; Type: string; Level: number;
  Str: number; Int: number; Speed: number; MaxHp: number; MaxMp: number; Loyal: number;
  Description?: string;
}

const FORMATION_MATRIX: Record<string, Record<string, number>> = {
  方形阵: { 方形阵: 0, 圆形阵: 7, 锥形阵: -18, 雁形阵: 19, 玄襄阵: 13, 鱼丽阵: -6, 钩形阵: 23, 冲锋阵: -23, 箭矢阵: -15 },
  圆形阵: { 方形阵: -7, 圆形阵: 0, 锥形阵: -12, 雁形阵: 22, 玄襄阵: 21, 鱼丽阵: 6, 钩形阵: 12, 冲锋阵: -24, 箭矢阵: -18 },
  锥形阵: { 方形阵: 18, 圆形阵: 12, 锥形阵: 0, 雁形阵: -19, 玄襄阵: -11, 鱼丽阵: 25, 钩形阵: -25, 冲锋阵: -7, 箭矢阵: 6 },
  雁形阵: { 方形阵: -19, 圆形阵: -22, 锥形阵: 19, 雁形阵: 0, 玄襄阵: -5, 鱼丽阵: -11, 钩形阵: 3, 冲锋阵: 15, 箭矢阵: 20 },
  玄襄阵: { 方形阵: -13, 圆形阵: -21, 锥形阵: 11, 雁形阵: 5, 玄襄阵: 0, 鱼丽阵: -18, 钩形阵: -6, 冲锋阵: 24, 箭矢阵: 19 },
  鱼丽阵: { 方形阵: 6, 圆形阵: -6, 锥形阵: -25, 雁形阵: 11, 玄襄阵: 18, 鱼丽阵: 0, 钩形阵: 23, 冲锋阵: -10, 箭矢阵: -17 },
  钩形阵: { 方形阵: -23, 圆形阵: -12, 锥形阵: 25, 雁形阵: -3, 玄襄阵: 6, 鱼丽阵: -23, 钩形阵: 0, 冲锋阵: 14, 箭矢阵: 15 },
  冲锋阵: { 方形阵: 23, 圆形阵: 24, 锥形阵: 7, 雁形阵: -15, 玄襄阵: -24, 鱼丽阵: 10, 钩形阵: -14, 冲锋阵: 0, 箭矢阵: -12 },
  箭矢阵: { 方形阵: 15, 圆形阵: 18, 锥形阵: -6, 雁形阵: -20, 玄襄阵: -19, 鱼丽阵: 17, 钩形阵: -15, 冲锋阵: 12, 箭矢阵: 0 },
};

const skillKey = (cat: SkillCategory, name: string) => `${cat}:${name}`;

const CAMPAIGN_STORAGE_KEY = "tianjige_campaigns_v1";

let cached: {
  generals: General[];
  generalsById: Map<number, General>;
  skills: SkillInfo[];
  skillMasters: Map<string, SkillMaster[]>;
  items: ItemInfo[];
  itemsById: Map<number, ItemInfo>;
  formations: FormationInfo[];
  troops: TroopCounterInfo[];
  scenarios: ScenarioInfo[];
  squads: Squad[];
  activeCampaignId: string | null;
  campaigns: CampaignSave[];
} | null = null;

function initCache() {
  if (cached) return cached;

  const skills: SkillInfo[] = [];
  const skillsByKey = new Map<string, SkillInfo>();

  for (const r of rawGeneralSkills as RawGeneralSkillRow[]) {
    const name = toSimplified(r.Name);
    const note = toSimplified(r.Note || "");
    const enr = enrichSkillWeb(name, "general", note, r.Mp, r.Power, r.Attack, 0, 0);
    const info: SkillInfo = {
      id: r.Sequence,
      code: r.Code || `R${String(r.Sequence).padStart(3, "0")}`,
      name,
      category: "general",
      mpCost: r.Mp,
      power: r.Power,
      attack: r.Attack,
      wiseLevel: 0,
      proficiencyLevel: 0,
      description: enr.description,
      damageDetail: enr.damageDetail,
      paramSummary: enr.paramSummary,
      effectTags: enr.effectTags,
      familyId: enr.familyId,
      familyName: enr.familyName,
      tier: enr.tier,
      maxTier: enr.maxTier,
      isUltimate: enr.isUltimate,
      masterCount: 0,
    };
    skills.push(info);
    skillsByKey.set(skillKey("general", name), info);
  }

  for (const r of rawAdvisorSkills as RawAdvisorSkillRow[]) {
    const name = toSimplified(r.Name);
    const enr = enrichSkillWeb(name, "military", "", 0, 0, 0, r.WiseLevel || 0, r.Level || 0);
    const info: SkillInfo = {
      id: r.Sequence + 1000,
      code: `M${String(r.Sequence).padStart(3, "0")}`,
      name,
      category: "military",
      mpCost: 0,
      power: 0,
      attack: 0,
      wiseLevel: r.WiseLevel || 0,
      proficiencyLevel: r.Level || 0,
      description: enr.description,
      damageDetail: enr.damageDetail,
      paramSummary: enr.paramSummary,
      effectTags: enr.effectTags,
      familyId: enr.familyId,
      familyName: enr.familyName,
      tier: enr.tier,
      maxTier: enr.maxTier,
      isUltimate: enr.isUltimate,
      masterCount: 0,
    };
    skills.push(info);
    skillsByKey.set(skillKey("military", name), info);
  }

  const generals: General[] = (rawGenerals as RawGeneralRow[]).map((raw) => {
    const name = toSimplified(raw.Name);
    const sealTier =
      raw.Str >= 95 && raw.Str >= raw.Int ? "无双"
      : raw.Int >= 95 ? "谋主"
      : raw.Str >= 85 && raw.Str >= raw.Int ? "良将"
      : raw.Int >= 85 ? "谋士"
      : raw.Str >= 70 || raw.Int >= 70 ? "裨将"
      : "白身";

    const tree: SkillTreeNode[] = [
      ...(raw.GeneralSkillTree || []).map((gs) => {
        const sn = toSimplified(gs.Name);
        const si = skillsByKey.get(skillKey("general", sn));
        return {
          level: gs.Level,
          skillId: gs.SkillId,
          skillName: sn,
          category: "general" as const,
          mpCost: si?.mpCost ?? 20,
          description: si?.description ?? "武将战技",
          damageDetail: si?.damageDetail ?? "",
          isUltimate: si?.isUltimate ?? false,
          familyName: si?.familyName ?? null,
        };
      }),
      ...(raw.AdvisorSkillTree || []).map((as_) => {
        const sn = toSimplified(as_.Name);
        const si = skillsByKey.get(skillKey("military", sn));
        return {
          level: as_.Level,
          skillId: as_.SkillId + 1000,
          skillName: sn,
          category: "military" as const,
          mpCost: 0,
          description: si?.description ?? "战前军师技",
          damageDetail: si?.damageDetail ?? "",
          isUltimate: si?.isUltimate ?? false,
          familyName: si?.familyName ?? null,
        };
      }),
    ].sort((a, b) => a.level - b.level);

    const { potential, capabilityTags } = evaluatePotentialWeb(raw.Str, raw.Int, tree);
    const rating = evaluateGeneralRatingWeb(raw.Str, raw.Int, raw.BaseHp, raw.BaseMp, tree);
    const cultivation = evaluateCultivationWeb(raw.Str, raw.Int, raw.BaseHp, raw.BaseMp, tree);
    return {
      id: raw.Sequence,
      name,
      traditionalName: raw.Name,
      pinyin: getPinyinIndex(name),
      sealTier,
      baseForce: raw.Str,
      baseIntellect: raw.Int,
      baseHp: raw.BaseHp,
      baseMp: raw.BaseMp,
      loyal: raw.Loyal,
      avatarUrl: `/avatars/${raw.Sequence}.png`,
      skillTree: tree,
      potential,
      rating,
      cultivation,
      capabilityTags,
    };
  });

  const generalsById = new Map(generals.map((g) => [g.id, g]));

  const skillMasters = new Map<string, SkillMaster[]>();
  for (const g of generals) {
    for (const node of g.skillTree) {
      const k = skillKey(node.category, node.skillName);
      const arr = skillMasters.get(k) ?? [];
      arr.push({
        generalId: g.id,
        generalName: g.name,
        sealTier: g.sealTier,
        baseForce: g.baseForce,
        baseIntellect: g.baseIntellect,
        learnLevel: node.level,
        avatarUrl: g.avatarUrl,
        potentialTier: g.rating.grade,
      });
      skillMasters.set(k, arr);
    }
  }
  for (const [k, list] of skillMasters.entries()) {
    list.sort(
      (a, b) =>
        a.learnLevel - b.learnLevel ||
        b.baseForce + b.baseIntellect - (a.baseForce + a.baseIntellect)
    );
    const sk = skillsByKey.get(k);
    if (sk) sk.masterCount = list.length;
  }

  const parseItems = (arr: RawItemRow[], defCat: ItemCategory): ItemInfo[] =>
    arr.map((r) => {
      const name = toSimplified(r.Name);
      let desc = toSimplified(r.Description || "");
      let category: ItemCategory = defCat;
      if (r.Type === "JEWEL_WEAPON") category = "weapon";
      else if (r.Type === "JEWEL_HORSE") category = "horse";
      else if (r.Type === "JEWEL_THING") category = "book";
      else if (name.includes("兵符")) category = "troopSeal";
      else if (name.includes("阵法之书")) category = "formationBook";

      if (category === "book" && r.Int > 0) {
        desc = `智力上升 ${r.Int} 点（实装数值，使用等级 ${r.Level}）。`;
      }

      const labels: Record<ItemCategory, string> = {
        weapon: "武器", horse: "马匹", book: "书籍", troopSeal: "兵符", formationBook: "阵法书", treasure: "赏赐珍宝",
      };
      const parts: string[] = [];
      if (r.Str > 0) parts.push(`武力 +${r.Str}`);
      if (r.Int > 0) parts.push(`智力 +${r.Int}`);
      if (r.Speed > 0) parts.push(`速度 +${r.Speed}`);
      if (r.MaxHp > 0) parts.push(`体力 +${r.MaxHp}`);
      if (r.MaxMp > 0) parts.push(`技力 +${r.MaxMp}`);
      if (r.Loyal > 0) parts.push(`忠诚 +${r.Loyal}`);
      if (desc.includes("无法退兵无效")) parts.push("免疫无法退兵");

      return {
        id: r.Sequence,
        name,
        category,
        categoryLabel: labels[category],
        reqLevel: r.Level,
        strBonus: r.Str,
        intBonus: r.Int,
        speedBonus: r.Speed,
        hpBonus: r.MaxHp,
        mpBonus: r.MaxMp,
        loyalBonus: r.Loyal,
        description: desc,
        specialEffect: parts.length ? parts.join(" · ") : desc,
        iconUrl: `/items/${r.Sequence}.png`,
      };
    });

  const items = [
    ...parseItems(rawWeapons as RawItemRow[], "weapon"),
    ...parseItems(rawHorses as RawItemRow[], "horse"),
    ...parseItems(rawBooks as RawItemRow[], "book"),
    ...parseItems(rawJewelry as RawItemRow[], "treasure"),
  ];
  const itemsById = new Map(items.map((i) => [i.id, i]));

  const formations: FormationInfo[] = rawFormationsRoot.formations.map((f) => ({
    ...f,
    shortName: f.name.replace("阵", ""),
    group: f.centerGravity.includes("平头阵")
      ? "平头阵"
      : f.centerGravity.includes("凹头阵")
        ? "凹头阵"
        : "尖头阵",
    advantageMatrix: FORMATION_MATRIX[f.name] ?? {},
  }));

  const troops: TroopCounterInfo[] = rawFormationsRoot.troopCounters.map((t) => ({
    ...t,
    shortName: t.troopName.replace("兵", "").replace("贼", ""),
    categoryName:
      t.category === 1 ? "长兵器" : t.category === 2 ? "短兵器" : t.category === 3 ? "远程兵" : "特种兵",
    categoryColor:
      t.category === 1 ? "#4A90E2" : t.category === 2 ? "#E06A3B" : t.category === 3 ? "#48C774" : "#D4A359",
  }));

  const scenarios = rawScenarios as ScenarioInfo[];
  const squads = loadSquadsFromStorage(generals, generalsById, itemsById, formations);

  let activeCampaignId: string | null = null;
  let campaigns: CampaignSave[] = [];
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { activeCampaignId?: string | null; campaigns?: CampaignSave[] };
      if (Array.isArray(parsed.campaigns)) {
        campaigns = parsed.campaigns;
        activeCampaignId = parsed.activeCampaignId ?? campaigns[0]?.id ?? null;
      }
    }
  } catch {
    // Ignore storage parse error
  }
  if (campaigns.length === 0) {
    const starter = buildWebCampaign(scenarios, generalsById, 1, "king02_张角");
    if (starter) {
      campaigns = [starter];
      activeCampaignId = starter.id;
    }
  }

  cached = {
    generals,
    generalsById,
    skills,
    skillMasters,
    items,
    itemsById,
    formations,
    troops,
    scenarios,
    squads,
    activeCampaignId,
    campaigns,
  };
  return cached;
}

function buildWebCampaign(
  scenarios: ScenarioInfo[],
  generalsById: Map<number, General>,
  scenarioId: number,
  monarchId: string,
  customName?: string
): CampaignSave | null {
  const sc = scenarios.find((s) => s.id === scenarioId);
  const mon = sc?.monarchs.find((m) => m.id === monarchId || m.name === monarchId);
  if (!sc || !mon) return null;
  const owned = mon.initialGeneralIds.filter((id) => generalsById.has(id));
  const ranked = [...owned].sort(
    (a, b) =>
      (generalsById.get(b)?.cultivation.valueScore ?? 0) -
      (generalsById.get(a)?.cultivation.valueScore ?? 0)
  );
  const starterMembers = ranked.slice(0, 5).map((gid) => ({
    generalId: gid,
    weaponId: null,
    horseId: null,
    bookId: null,
    roleNote: "",
  }));
  return {
    id: `camp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: customName?.trim() || `${sc.name} · ${mon.name}`,
    scenarioId: sc.id,
    scenarioName: sc.name,
    scenarioYear: sc.year,
    monarchId: mon.id,
    monarchName: mon.name,
    monarchGeneralId: mon.monarchGeneralId ?? null,
    cities: [...mon.cities],
    ownedGeneralIds: owned,
    generalNotes: {},
    squads: [
      {
        id: `sq-${Date.now()}`,
        name: `${mon.name} · 主战一队`,
        leaderId: starterMembers[0]?.generalId ?? null,
        members: starterMembers,
        formationId: 1,
        notes: `${sc.name}（${sc.year}年）开局按培养价值整编的首发主力。`,
        tags: [sc.name, mon.name],
      },
    ],
    updatedAt: Math.floor(Date.now() / 1000),
  };
}

function persistWebCampaigns(db: NonNullable<typeof cached>) {
  try {
    window.localStorage.setItem(
      CAMPAIGN_STORAGE_KEY,
      JSON.stringify({
        activeCampaignId: db.activeCampaignId,
        campaigns: db.campaigns,
      })
    );
  } catch {
    // Ignore quota errors
  }
}

function makeCampaignSnapshotWeb(db: NonNullable<typeof cached>): CampaignStateSnapshot {
  if (!db.campaigns.some((c) => c.id === db.activeCampaignId)) {
    db.activeCampaignId = db.campaigns[0]?.id ?? null;
  }
  return {
    activeCampaignId: db.activeCampaignId,
    campaigns: db.campaigns.map((c) => ({
      campaign: c,
      analyzedSquads: c.squads.map((sq) => analyzeSquadWeb(sq, db.generalsById, db.itemsById)),
    })),
  };
}

export const webFallbackApi = {
  async getBootstrapData(): Promise<EncyclopediaSnapshot> {
    const db = initCache();
    return {
      // Always report "desktop" in web preview so viewport width drives responsive layout dynamically
      platform: "desktop",
      os: "web-preview",
      generals: db.generals,
      skills: db.skills,
      items: db.items,
      formations: db.formations,
      troops: db.troops,
      scenarios: db.scenarios,
      squads: db.squads.map((s) => analyzeSquadWeb(s, db.generalsById, db.itemsById)),
      campaignState: makeCampaignSnapshotWeb(db),
    };
  },

  async queryGenerals(query: GeneralFilterQuery): Promise<General[]> {
    const db = initCache();
    return filterGeneralsLocal(db.generals, query);
  },

  async getSkillMasters(skillName: string, category?: SkillCategory): Promise<SkillMaster[]> {
    const db = initCache();
    const simp = toSimplified(skillName.trim());
    if (category) {
      return db.skillMasters.get(skillKey(category, simp)) ?? [];
    }
    return (
      db.skillMasters.get(skillKey("general", simp)) ??
      db.skillMasters.get(skillKey("military", simp)) ??
      []
    );
  },

  async saveSquad(squad: Squad): Promise<SquadAnalysis> {
    const db = initCache();
    const clean = sanitizeSquadWeb(squad, db.generalsById, db.itemsById, db.formations);
    const idx = db.squads.findIndex((s) => s.id === clean.id);
    if (idx >= 0) db.squads[idx] = clean;
    else db.squads.push(clean);
    saveSquadsToStorage(db.squads);
    return analyzeSquadWeb(clean, db.generalsById, db.itemsById);
  },

  async deleteSquad(squadId: string): Promise<boolean> {
    const db = initCache();
    const before = db.squads.length;
    db.squads = db.squads.filter((s) => s.id !== squadId);
    saveSquadsToStorage(db.squads);
    return db.squads.length !== before;
  },

  async resetDefaultSquads(): Promise<SquadAnalysis[]> {
    const db = initCache();
    db.squads = makeDefaultSquadsWeb(db.generals);
    saveSquadsToStorage(db.squads);
    return db.squads.map((s) => analyzeSquadWeb(s, db.generalsById, db.itemsById));
  },

  async createCampaign(
    scenarioId: number,
    monarchId: string,
    customName?: string
  ): Promise<CampaignStateSnapshot> {
    const db = initCache();
    const created = buildWebCampaign(db.scenarios, db.generalsById, scenarioId, monarchId, customName);
    if (!created) throw new Error("未找到对应的历史时期或君主数据");
    db.campaigns.unshift(created);
    db.activeCampaignId = created.id;
    persistWebCampaigns(db);
    return makeCampaignSnapshotWeb(db);
  },

  async saveCampaign(campaign: CampaignSave): Promise<CampaignStateSnapshot> {
    const db = initCache();
    const next: CampaignSave = {
      ...campaign,
      updatedAt: Math.floor(Date.now() / 1000),
      squads: campaign.squads.map((sq) =>
        sanitizeSquadWeb(sq, db.generalsById, db.itemsById, db.formations)
      ),
    };
    const idx = db.campaigns.findIndex((c) => c.id === next.id);
    if (idx >= 0) db.campaigns[idx] = next;
    else {
      db.campaigns.unshift(next);
      db.activeCampaignId = next.id;
    }
    persistWebCampaigns(db);
    return makeCampaignSnapshotWeb(db);
  },

  async setActiveCampaign(campaignId: string): Promise<CampaignStateSnapshot> {
    const db = initCache();
    db.activeCampaignId = campaignId;
    persistWebCampaigns(db);
    return makeCampaignSnapshotWeb(db);
  },

  async deleteCampaign(campaignId: string): Promise<CampaignStateSnapshot> {
    const db = initCache();
    db.campaigns = db.campaigns.filter((c) => c.id !== campaignId);
    persistWebCampaigns(db);
    return makeCampaignSnapshotWeb(db);
  },

  async exportBackupJson(): Promise<string> {
    const db = initCache();
    return JSON.stringify(
      {
        schemaVersion: 1,
        exportedAt: Math.floor(Date.now() / 1000),
        activeCampaignId: db.activeCampaignId,
        campaigns: db.campaigns,
        templateSquads: db.squads,
      },
      null,
      2
    );
  },

  async importBackupJson(json: string, replace: boolean): Promise<ImportBackupResult> {
    const db = initCache();
    const parsed = JSON.parse(json) as {
      schemaVersion?: number;
      activeCampaignId?: string | null;
      campaigns?: CampaignSave[];
      templateSquads?: Squad[];
    };
    if (!parsed || typeof parsed.schemaVersion !== "number") {
      throw new Error("存档 JSON 格式无效");
    }
    const incomingCamps = Array.isArray(parsed.campaigns) ? parsed.campaigns : [];
    const incomingSquads = Array.isArray(parsed.templateSquads)
      ? parsed.templateSquads.map((s) =>
          sanitizeSquadWeb(s, db.generalsById, db.itemsById, db.formations)
        )
      : [];

    if (replace) {
      db.campaigns = incomingCamps;
      db.activeCampaignId = parsed.activeCampaignId ?? incomingCamps[0]?.id ?? null;
      db.squads = incomingSquads;
    } else {
      for (const c of incomingCamps) {
        const idx = db.campaigns.findIndex((x) => x.id === c.id);
        if (idx >= 0) db.campaigns[idx] = c;
        else db.campaigns.push(c);
      }
      for (const s of incomingSquads) {
        const idx = db.squads.findIndex((x) => x.id === s.id);
        if (idx >= 0) db.squads[idx] = s;
        else db.squads.push(s);
      }
    }
    persistWebCampaigns(db);
    saveSquadsToStorage(db.squads);
    return {
      campaignState: makeCampaignSnapshotWeb(db),
      squads: db.squads.map((s) => analyzeSquadWeb(s, db.generalsById, db.itemsById)),
    };
  },
};
