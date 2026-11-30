import type {
  CoverageItem,
  FormationInfo,
  General,
  ItemInfo,
  SkillCategory,
  Squad,
  SquadAnalysis,
  SquadMemberResolved,
  SquadMemberSlot,
} from "../../types/encyclopedia";

const STORAGE_KEY = "tianjige_web_squads_v2";
const MAX_MEMBERS = 5;

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `sq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function makeDefaultSquadsWeb(generals: General[]): Squad[] {
  const byName = new Map(generals.map((g) => [g.name, g]));
  const build = (
    name: string,
    names: string[],
    formationId: number,
    notes: string,
    tags: string[]
  ): Squad => {
    const members: SquadMemberSlot[] = names
      .map((n) => byName.get(n))
      .filter((g): g is General => g != null)
      .map((g) => ({
        generalId: g.id,
        weaponId: null,
        horseId: null,
        bookId: null,
        roleNote: "",
      }));
    return {
      id: makeUuid(),
      name,
      leaderId: members[0]?.generalId ?? null,
      members,
      formationId,
      notes,
      tags,
    };
  };

  return [
    build("蜀汉·五虎上将", ["关羽", "张飞", "赵云", "马超", "黄忠"], 3, "顶尖武力突击集团：关羽鬼哭神号、张飞神鬼乱舞、马超伏兵与黄忠远程压制。", ["武力突击", "蜀汉名将"]),
    build("卧龙凤雏·奇门神机", ["诸葛亮", "庞统", "姜维", "魏延", "徐庶"], 5, "诸葛亮天地无用+封武将技，庞统恢复技力(高)续航，姜维文武双全收割。", ["军师奇谋", "终极全能"]),
    build("魏武·五子良将", ["张辽", "乐进", "于禁", "张郃", "徐晃"], 1, "攻守兼备的魏武主力前锋，张郃伏兵连阵配合张辽强力清兵破阵。", ["攻守均衡", "魏国名将"]),
    build("江东·周郎火神", ["周瑜", "陆逊", "吕蒙", "太史慈", "甘宁"], 4, "陆逊恢复技力(高)配太史慈后伏军阵+回天术，周瑜炎龙绝杀横扫全场。", ["火攻清兵", "东吴都督"]),
    build("天下无双·飞将鬼神", ["吕布", "张辽", "高顺", "陈宫", "貂蝉"], 8, "吕布神鬼乱舞与鬼哭神号极限斩将，陈宫貂蝉补足谋略与续航。", ["单挑斩将", "群雄精锐"]),
  ];
}

export function sanitizeSquadWeb(
  squad: Squad,
  generalsById: Map<number, General>,
  itemsById: Map<number, ItemInfo>,
  formations: FormationInfo[]
): Squad {
  const id = squad.id?.trim() || makeUuid();
  const name = (squad.name?.trim() || "新编军团").slice(0, 48);
  const notes = (squad.notes || "").slice(0, 240);
  const validFormation = formations.some((f) => f.id === squad.formationId)
    ? squad.formationId
    : formations[0]?.id ?? 1;

  const seen = new Set<number>();
  const members: SquadMemberSlot[] = [];
  for (const slot of Array.isArray(squad.members) ? squad.members : []) {
    if (members.length >= MAX_MEMBERS) break;
    if (!generalsById.has(slot.generalId) || seen.has(slot.generalId)) continue;
    seen.add(slot.generalId);

    const wItem = slot.weaponId ? itemsById.get(slot.weaponId) : null;
    const hItem = slot.horseId ? itemsById.get(slot.horseId) : null;
    const bItem = slot.bookId ? itemsById.get(slot.bookId) : null;

    members.push({
      generalId: slot.generalId,
      weaponId: wItem?.category === "weapon" ? wItem.id : null,
      horseId: hItem?.category === "horse" ? hItem.id : null,
      bookId: bItem?.category === "book" ? bItem.id : null,
      roleNote: (slot.roleNote || "").slice(0, 32),
    });
  }

  const leaderId =
    squad.leaderId != null && members.some((m) => m.generalId === squad.leaderId)
      ? squad.leaderId
      : members[0]?.generalId ?? null;

  return {
    id,
    name,
    leaderId,
    members,
    formationId: validFormation,
    notes,
    tags: Array.isArray(squad.tags) ? squad.tags : [],
  };
}

export function loadSquadsFromStorage(
  generals: General[],
  generalsById: Map<number, General>,
  itemsById: Map<number, ItemInfo>,
  formations: FormationInfo[]
): Squad[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const defaults = makeDefaultSquadsWeb(generals);
      saveSquadsToStorage(defaults);
      return defaults;
    }
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((sq) =>
        sanitizeSquadWeb(sq as Squad, generalsById, itemsById, formations)
      );
    }
  } catch {
    // Corrupt localStorage -> recover defaults cleanly
  }
  const defaults = makeDefaultSquadsWeb(generals);
  saveSquadsToStorage(defaults);
  return defaults;
}

export function saveSquadsToStorage(squads: Squad[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(squads));
  } catch {
    // Ignore storage quota errors in preview
  }
}

export function analyzeSquadWeb(
  squad: Squad,
  generalsById: Map<number, General>,
  itemsById: Map<number, ItemInfo>
): SquadAnalysis {
  const members: SquadMemberResolved[] = [];

  for (const slot of squad.members) {
    const g = generalsById.get(slot.generalId);
    if (!g) continue;
    const weapon = slot.weaponId ? itemsById.get(slot.weaponId) ?? null : null;
    const horse = slot.horseId ? itemsById.get(slot.horseId) ?? null : null;
    const book = slot.bookId ? itemsById.get(slot.bookId) ?? null : null;
    const validW = weapon?.category === "weapon" ? weapon : null;
    const validH = horse?.category === "horse" ? horse : null;
    const validB = book?.category === "book" ? book : null;

    let strB = 0, intB = 0, hpB = 0, mpB = 0, spdB = 0;
    for (const eq of [validW, validH, validB]) {
      if (!eq) continue;
      strB += eq.strBonus;
      intB += eq.intBonus;
      hpB += eq.hpBonus;
      mpB += eq.mpBonus;
      spdB += eq.speedBonus;
    }

    members.push({
      slot,
      general: g,
      weapon: validW,
      horse: validH,
      book: validB,
      effectiveForce: g.baseForce + strB,
      effectiveIntellect: g.baseIntellect + intB,
      effectiveHp: g.baseHp + hpB,
      effectiveMp: g.baseMp + mpB,
      speedBonus: spdB,
    });
  }

  if (members.length === 0) {
    return {
      squad,
      members,
      totalForce: 0,
      avgForce: 0,
      totalIntellect: 0,
      avgIntellect: 0,
      avgPotential: 0,
      synergyScore: 0,
      synergyGrade: "未成军",
      synergyColor: "#A39683",
      synergyComment: "空编队，请征召最多 5 位名将入伍。",
      coverage: [
        { key: "ambush", label: "伏兵奇袭", covered: false, providers: [] },
        { key: "mp_regen", label: "技力续航", covered: false, providers: [] },
        { key: "hp_regen", label: "体力恢复", covered: false, providers: [] },
        { key: "god_aoe", label: "清兵大招", covered: false, providers: [] },
        { key: "duel", label: "单挑斩将", covered: false, providers: [] },
        { key: "tactics", label: "战略奇谋", covered: false, providers: [] },
      ],
      suggestions: ["至少征召 1 名主将开启编队分析"],
    };
  }

  const totalForce = members.reduce((s, m) => s + m.effectiveForce, 0);
  const totalIntellect = members.reduce((s, m) => s + m.effectiveIntellect, 0);
  const avgForce = Math.round((totalForce / members.length) * 10) / 10;
  const avgIntellect = Math.round((totalIntellect / members.length) * 10) / 10;
  const avgPotential =
    Math.round(
      (members.reduce((s, m) => s + m.general.rating.overallScore, 0) /
        members.length) *
        10
    ) / 10;

  const prov = (fn: (cat: SkillCategory, n: string) => boolean) =>
    members
      .filter((m) => m.general.skillTree.some((s) => fn(s.category, s.skillName)))
      .map((m) => m.general.name);

  const ambush = prov((c, n) => c === "general" && (n.includes("伏兵") || n.includes("后伏")));
  const hp = prov(
    (c, n) =>
      (c === "general" && (n.includes("回天") || n.includes("命疗"))) ||
      (c === "military" && (n.includes("恢复体力") || n.includes("增加体力")))
  );
  const mp = prov(
    (c, n) =>
      c === "military" &&
      (n.includes("恢复技力") || n.includes("增加技力") || n.includes("保留气力"))
  );
  const aoe = prov(
    (c, n) =>
      c === "general" &&
      ["鬼哭神号", "天地无用", "狂雷天牢", "炎龙绝杀", "烈火旋灯", "神火旋张", "神剑闪华", "黄龙天翔", "大地狂啸", "冰岚刃舞"].some((k) => n.includes(k))
  );
  const duel = prov(
    (c, n) =>
      c === "general" &&
      ["神鬼乱舞", "鬼哭神号", "狂雷天牢", "落日弓", "落月弓", "御飞刀"].some((k) => n.includes(k))
  );
  const tactics = prov(
    (c, n) =>
      c === "military" &&
      ["金蝉脱壳", "封武将技", "十面埋伏", "离间计", "后选出阵"].some((k) => n.includes(k))
  );

  const coverage: CoverageItem[] = [
    { key: "ambush", label: "伏兵奇袭", covered: ambush.length > 0, providers: ambush },
    { key: "mp_regen", label: "技力续航", covered: mp.length > 0, providers: mp },
    { key: "hp_regen", label: "体力恢复", covered: hp.length > 0, providers: hp },
    { key: "god_aoe", label: "清兵大招", covered: aoe.length > 0, providers: aoe },
    { key: "duel", label: "单挑斩将", covered: duel.length > 0, providers: duel },
    { key: "tactics", label: "战略奇谋", covered: tactics.length > 0, providers: tactics },
  ];

  let rawScore = 0;
  rawScore += avgForce >= 90 ? 24 : avgForce >= 80 ? 17 : avgForce >= 70 ? 10 : 0;
  rawScore += avgIntellect >= 90 ? 24 : avgIntellect >= 80 ? 19 : avgIntellect >= 70 ? 13 : avgIntellect >= 60 ? 7 : 0;
  if (Math.max(avgForce, avgIntellect) >= 88) rawScore += 8;
  if (ambush.length) rawScore += 15;
  if (mp.length) rawScore += 14;
  if (hp.length) rawScore += 10;
  if (aoe.length) rawScore += 10;
  if (duel.length) rawScore += 6;
  if (tactics.length) rawScore += 6;
  rawScore += avgPotential >= 85 ? 10 : avgPotential >= 75 ? 6 : 0;

  const sizeFactor =
    members.length === 1 ? 0.55 : members.length === 2 ? 0.72 : members.length === 3 ? 0.85 : members.length === 4 ? 0.94 : 1.0;
  const synergyScore = Math.max(10, Math.min(100, Math.round(rawScore * sizeFactor)));

  const [synergyGrade, synergyColor, synergyComment] =
    synergyScore >= 88
      ? ["无双·SSS", "#FFD700", "绝顶神兵梯队：攻防、伏兵与技力续航浑然一体，横扫千军。"]
      : synergyScore >= 74
        ? ["精锐·SS", "#FF8547", "铁血主力阵容：战力均衡且核心战技齐备，攻坚破城首选。"]
        : synergyScore >= 56
          ? ["中坚·S", "#4DB2F0", "扎实中坚梯队：适合驻防要冲或协同主力双线推进。"]
          : ["辅翼·A", "#C5B9A3", "常规守备连队：编制尚未齐整或核心神技有所欠缺，建议继续补强。"];

  const suggestions: string[] = [];
  if (members.length < MAX_MEMBERS) {
    suggestions.push(`当前编队 ${members.length}/5 人，还可继续征召 ${MAX_MEMBERS - members.length} 位将领补强协同评分。`);
  }
  if (!mp.length) suggestions.push("缺少「恢复技力」军师，连战易蓝量吃紧（推荐：司马懿、郭嘉、庞统、陆逊、邓艾）。");
  if (!ambush.length) suggestions.push("缺少「伏兵系」武将，阵地战兵力反制较弱（推荐：曹操、司马懿、太史慈、曹仁、张郃）。");
  if (!hp.length) suggestions.push("缺少「回天术/命疗术/恢复体力」续航，持续单挑容错较低。");
  if (!aoe.length) suggestions.push("缺少高阶清兵大招，遭遇大兵团推进时清场偏慢。");
  if (!duel.length) suggestions.push("缺少强力单挑斩将技（如神鬼乱舞、狂雷天牢、落日弓）。");
  if (!tactics.length) suggestions.push("缺少战略奇谋军师技（如封武将技、金蝉脱壳、十面埋伏、后选出阵）。");
  if (suggestions.length === 0) suggestions.push("满编 5 将且六维战技全部覆盖，无明显短板！");

  return {
    squad,
    members,
    totalForce,
    avgForce,
    totalIntellect,
    avgIntellect,
    avgPotential,
    synergyScore,
    synergyGrade,
    synergyColor,
    synergyComment,
    coverage,
    suggestions,
  };
}
