import type {
  CultivationProfile,
  GeneralPotential,
  GeneralRating,
  SkillTreeNode,
} from "../../types/encyclopedia";

export function evaluatePotentialWeb(
  str: number,
  intVal: number,
  tree: SkillTreeNode[]
): { potential: GeneralPotential; capabilityTags: string[] } {
  const maxLv = tree.reduce((m, s) => Math.max(m, s.level), 1);
  const badges: string[] = [];
  const capTags: string[] = [];
  const hasGen = (kw: string) =>
    tree.some((s) => s.category === "general" && s.skillName.includes(kw));
  const hasAdv = (kw: string) =>
    tree.some((s) => s.category === "military" && s.skillName.includes(kw));

  let late = 3;
  let growthStage = "早期封顶";
  let growthComment = `早期封顶：最高技能仅 Lv.${maxLv}，前期过渡适用。`;
  if (maxLv >= 40) {
    late = 32;
    growthStage = "大后期绝顶";
    growthComment = `终极成长：技能上限高达 Lv.${maxLv}，大后期觉醒终极神技，群英巅峰。`;
    badges.push("Lv.40+绝学");
    capTags.push("终极成长");
  } else if (maxLv >= 36) {
    late = 26;
    growthStage = "后期栋梁";
    growthComment = `持久成长：最高技能达 Lv.${maxLv}，中后期持续提升战力。`;
    badges.push("后期栋梁");
  } else if (maxLv >= 30) {
    late = 18;
    growthStage = "中坚主力";
    growthComment = `稳健成长：技能成长至 Lv.${maxLv}，实战主力骨干。`;
  } else if (maxLv >= 26) {
    late = 9;
    growthStage = "中期停滞";
    growthComment = `中期断档：技能于 Lv.${maxLv} 封顶（28级前后无新技能），后期培养潜力偏低。`;
    badges.push("Lv.28停滞");
  } else {
    badges.push("早期封顶");
  }
  late = Math.min(35, late + Math.min(3, Math.floor(tree.length / 4)));

  let kit = 0;
  if (hasGen("伏兵连阵") || hasGen("后伏军阵") || hasGen("后伏兵阵")) {
    kit += 14;
    badges.push("精锐伏兵");
    capTags.push("伏兵系");
  } else if (hasGen("伏兵") || hasGen("后伏")) {
    kit += 10;
    badges.push("伏兵奇袭");
    capTags.push("伏兵系");
  }

  if (hasGen("回天术") || hasAdv("恢复体力(高)")) {
    kit += 11;
    badges.push("回天续航");
    capTags.push("恢复体力");
  } else if (hasGen("命疗术") || hasAdv("恢复体力") || hasAdv("增加体力")) {
    kit += 7;
    badges.push("体力续航");
    capTags.push("恢复体力");
  }

  if (hasAdv("恢复技力")) {
    kit += 11;
    badges.push("技力源泉");
    capTags.push("恢复技力");
  } else if (hasAdv("增加技力(高)") || hasAdv("保留气力") || hasAdv("快速集气")) {
    kit += 6;
    badges.push("法力聚气");
  }
  if (hasAdv("快速集气")) capTags.push("快速集气");
  if (hasAdv("保留气力")) capTags.push("保留气力");

  const hasUlt = hasGen("鬼哭神号") || hasGen("天地无用");
  const hasTopCombat =
    hasGen("狂雷天牢") ||
    hasGen("神鬼乱舞") ||
    hasGen("烈火旋灯") ||
    hasGen("炎龙绝杀") ||
    hasGen("黄龙天翔") ||
    hasGen("大地狂啸") ||
    hasGen("冰岚刃舞");
  const hasAoe =
    hasGen("神火怒张") ||
    hasGen("神火旋张") ||
    hasGen("炎龙杀阵") ||
    hasGen("炎龙怒涛") ||
    hasGen("分身斩") ||
    hasGen("剑轮舞") ||
    hasGen("神剑闪华");

  if (hasUlt) {
    kit += 12;
    badges.push("灭世神技");
    capTags.push("终极必杀");
  } else if (hasTopCombat) {
    kit += 9;
    badges.push("强控清兵");
  } else if (hasAoe) {
    kit += 6;
    badges.push("横扫千军");
  }
  if (hasTopCombat || hasAoe) capTags.push("强控清兵");

  if (hasAdv("金蝉脱壳")) { kit += 6; badges.push("绝命脱壳"); capTags.push("金蝉脱壳"); }
  if (hasAdv("离间计")) { kit += 5; badges.push("离间策反"); capTags.push("离间计"); }
  if (hasAdv("封武将技")) { kit += 6; badges.push("封印奇谋"); capTags.push("封武将技"); }
  if (hasAdv("十面埋伏") || hasAdv("劝降")) capTags.push("捕将劝降");
  if (hasAdv("增加经验")) capTags.push("练级辅助");
  if (hasAdv("强化士兵") || hasAdv("强化武将")) capTags.push("强化增益");
  kit = Math.min(35, kit);

  const fs = str >= 95 ? 13 : str >= 88 ? 11 : str >= 80 ? 9 : str >= 70 ? 6 : str >= 55 ? 3 : 1;
  const is_ = intVal >= 95 ? 12 : intVal >= 88 ? 10 : intVal >= 80 ? 8 : intVal >= 70 ? 6 : intVal >= 55 ? 3 : 1;
  const attr = Math.min(25, Math.max(Math.max(fs, is_) * 2, fs + is_));

  let vers = 0;
  if ((str >= 80 && intVal >= 70) || (str >= 70 && intVal >= 80)) {
    vers += 3;
    badges.push("文武双全");
    capTags.push("文武双全");
  } else if (str >= 90) {
    vers += 2;
    badges.push("万人之敌");
  } else if (intVal >= 90) {
    vers += 2;
    badges.push("算无遗策");
  }
  if (tree.length >= 14) vers += 2;
  else if (tree.length >= 11) vers += 1;
  vers = Math.min(5, vers);

  const overall = Math.max(15, Math.min(100, late + kit + attr + vers));
  const [tier, tierBadge, tierColor, starRating, tacticalComment] =
    overall >= 88
      ? ["SSS", "绝世·SSS", "#FFD700", 5.0, `终极名将！技能上限 Lv.${maxLv}，神技配置登峰造极，定国安邦之柱石。`]
      : overall >= 76
        ? ["SS", "核心·SS", "#FF8547", 4.5, `军团中坚砥柱！成长至 Lv.${maxLv}，攻守兼备，征战破城核心主力。`]
        : overall >= 64
          ? ["S", "中坚·S", "#4DB2F0", 4.0, `良才善战！技能实用且成长至 Lv.${maxLv}，可独当一面或任精锐副将。`]
          : overall >= 50
            ? ["A", "平庸·A", "#C5B9A3", 3.0, `前期过渡将领。技能止步 Lv.${maxLv}，宜于守备城池或二线策应。`]
            : ["B", "驽钝·B", "#A39683", 2.0, `潜质偏低。技能上限仅 Lv.${maxLv}，适合初期巡城运粮或内政搜索。`];

  return {
    potential: {
      overallScore: overall,
      tier,
      tierBadge,
      tierColor,
      starRating,
      maxSkillLevel: maxLv,
      lateGameScore: late,
      skillKitScore: kit,
      attributeScore: attr,
      versatilityScore: vers,
      growthStage,
      growthComment,
      highlightBadges: badges.slice(0, 4),
      tacticalComment,
    },
    capabilityTags: Array.from(new Set(capTags)).sort(),
  };
}

export function evaluateGeneralRatingWeb(
  baseForce: number,
  baseIntellect: number,
  baseHp: number,
  baseMp: number,
  tree: SkillTreeNode[]
): GeneralRating {
  const genSkills = tree.filter((s) => s.category === "general");
  const advSkills = tree.filter((s) => s.category === "military");
  const generalSkillCount = genSkills.length;
  const advisorSkillCount = advSkills.length;
  const totalSkillCount = generalSkillCount + advisorSkillCount;
  const maxLv = tree.reduce((m, s) => Math.max(m, s.level), 1);

  const forceScore = Math.max(1, Math.min(100, baseForce));
  const intellectScore = Math.max(1, Math.min(100, baseIntellect));

  let generalSkillScore = 10;
  if (genSkills.length > 0) {
    const hasG = (kw: string) => genSkills.some((s) => s.skillName.includes(kw));
    let pts = Math.min(24, genSkills.length * 3);
    if (hasG("鬼哭神号") || hasG("天地无用")) pts += 32;
    else if (["神鬼乱舞", "狂雷天牢", "炎龙绝杀", "黄龙天翔", "大地狂啸", "冰岚刃舞"].some(hasG)) pts += 26;
    else if (["烈火旋灯", "神火旋张", "神火怒张", "神剑闪华", "炎龙怒涛", "炎龙杀阵", "火牛烈崩", "日月轮斩", "五岳华斩", "连弩狂涛"].some(hasG)) pts += 20;
    else if (genSkills.some((s) => s.level >= 30)) pts += 12;
    else pts += 5;

    let depth = 0;
    if (hasG("伏兵连阵") || hasG("后伏军阵")) depth += 18;
    else if (hasG("伏兵排阵") || hasG("后伏兵阵")) depth += 14;
    else if (hasG("伏兵班阵") || hasG("后伏连兵")) depth += 10;
    else if (hasG("伏兵组阵")) depth += 7;

    if (hasG("回天术")) depth += 12;
    else if (hasG("命疗术")) depth += 7;

    const eliteKws = ["神鬼乱舞", "狂雷天牢", "炎龙绝杀", "烈火旋灯", "神火旋张", "神火怒张", "日月轮斩", "神剑闪华", "炎龙怒涛", "炎龙杀阵", "黄龙天翔", "大地狂啸", "冰岚刃舞", "火牛烈崩", "分身斩", "剑轮舞", "连弩狂涛", "太极华阵", "龙炮灭杀", "三圣华斩", "五岳华斩", "五雷轰顶", "落日弓", "御飞刀"];
    depth += Math.min(24, genSkills.filter((s) => eliteKws.some((k) => s.skillName.includes(k))).length * 7);
    depth += Math.min(12, genSkills.filter((s) => s.level >= 28).length * 4);
    generalSkillScore = Math.max(14, Math.min(100, pts + Math.min(44, depth)));
  }

  let advisorSkillScore = 10;
  if (advSkills.length > 0) {
    const hasA = (kw: string) => advSkills.some((s) => s.skillName.includes(kw));
    let pts = Math.round((advSkills.length / 8) * 26);
    const highCount = advSkills.filter((s) =>
      ["(高)", "封武将技", "金蝉脱壳", "十面埋伏", "后选出阵", "化解计策"].some((k) => s.skillName.includes(k))
    ).length;
    pts += Math.min(28, highCount * 7);

    let strat = 0;
    if (hasA("恢复技力(高)")) strat += 22;
    else if (hasA("恢复技力(中)")) strat += 17;
    else if (hasA("恢复技力(初)")) strat += 12;
    else if (hasA("增加技力(高)")) strat += 14;
    else if (hasA("增加技力")) strat += 8;

    if (hasA("封武将技")) strat += 12;
    if (hasA("金蝉脱壳")) strat += 10;
    if (hasA("十面埋伏")) strat += 9;
    if (hasA("后选出阵")) strat += 7;
    if (hasA("化解计策") || hasA("离间计(高)")) strat += 6;
    else if (hasA("离间计") || hasA("劝降")) strat += 3;

    if (hasA("保留气力(高)") || hasA("快速集气(高)") || hasA("减缓集气(高)")) strat += 10;
    else if (hasA("保留气力") || hasA("快速集气") || hasA("减缓集气")) strat += 6;
    if (hasA("恢复体力(高)") || hasA("增加体力(高)")) strat += 9;
    else if (hasA("恢复体力") || hasA("增加体力")) strat += 5;
    if (hasA("增加经验(高)") || hasA("强化士兵(高)") || hasA("强化武将(高)")) strat += 7;
    else if (hasA("增加经验") || hasA("强化士兵") || hasA("强化武将")) strat += 4;
    advisorSkillScore = Math.max(12, Math.min(100, pts + Math.min(46, strat)));
  }

  const skillCapacityScore = Math.max(12, Math.min(100, Math.round((generalSkillCount / 8) * 52 + (advisorSkillCount / 8) * 48)));
  const lvScore = maxLv >= 40 ? 86 : maxLv >= 38 ? 81 : maxLv >= 35 ? 73 : maxLv >= 32 ? 63 : maxLv >= 29 ? 50 : maxLv >= 26 ? 36 : maxLv >= 22 ? 24 : 15;
  const hpBonus = Math.max(0, Math.min(7, Math.floor((Math.max(0, baseHp - 75) * 7) / 10)));
  const mpBonus = Math.max(0, Math.min(7, Math.floor((Math.max(0, baseMp - 34) * 7) / 11)));
  const growthScore = Math.max(15, Math.min(100, lvScore + hpBonus + mpBonus));

  const balanced = Math.round(forceScore * 0.18 + intellectScore * 0.18 + generalSkillScore * 0.22 + advisorSkillScore * 0.20 + skillCapacityScore * 0.11 + growthScore * 0.11);
  const warrior = Math.round(forceScore * 0.34 + generalSkillScore * 0.36 + growthScore * 0.15 + skillCapacityScore * 0.08 + intellectScore * 0.04 + advisorSkillScore * 0.03);
  const strategist = Math.round(intellectScore * 0.31 + advisorSkillScore * 0.32 + generalSkillScore * 0.16 + skillCapacityScore * 0.11 + growthScore * 0.08 + forceScore * 0.02);
  const bonus = forceScore >= 85 && intellectScore >= 85 && generalSkillScore >= 80 && totalSkillCount >= 14 ? 3 : totalSkillCount >= 15 && maxLv >= 39 ? 2 : 0;
  const overallScore = Math.max(15, Math.min(99, Math.max(balanced, warrior, strategist) + bonus));

  const [grade, gradeColor] =
    overallScore >= 90 ? ["SSS", "#FFD700"]
    : overallScore >= 82 ? ["SS", "#FF8547"]
    : overallScore >= 73 ? ["S", "#4DB2F0"]
    : overallScore >= 62 ? ["A", "#7CE8A8"]
    : overallScore >= 48 ? ["B", "#C5B9A3"]
    : ["C", "#ABA08D"];

  const archetype =
    forceScore >= 85 && intellectScore >= 85 && totalSkillCount >= 14 ? "六边形战神"
    : intellectScore >= 90 && intellectScore >= forceScore + 12 && advisorSkillScore >= 65 ? "绝世奇谋军师"
    : forceScore >= 92 && forceScore >= intellectScore + 15 && generalSkillScore >= 68 ? "无双破阵猛将"
    : forceScore >= 78 && intellectScore >= 78 ? "文武全才"
    : advisorSkillScore >= 70 && intellectScore >= forceScore ? "军团辅助核心"
    : generalSkillScore >= 68 && forceScore >= intellectScore ? "战场收割主力"
    : forceScore >= 76 && forceScore >= intellectScore ? "前锋悍将"
    : intellectScore >= 76 ? "幕僚谋士"
    : "常规守备将";

  return {
    overallScore, grade, gradeColor, archetype,
    summary: `定位「${archetype}」· 可习武技 ${generalSkillCount}/8、军技 ${advisorSkillCount}/8（共 ${totalSkillCount}/16 技，封顶 Lv.${maxLv}）。`,
    generalSkillCount, advisorSkillCount, totalSkillCount,
    forceScore, intellectScore, generalSkillScore, advisorSkillScore, skillCapacityScore, growthScore,
  };
}

const T0_ADV_SKILLS = [
  "恢复技力(高)", "恢复技力(中)", "恢复体力(高)", "封武将技", "十面埋伏", "金蝉脱壳",
];
const T1_ADV_SKILLS = [
  "恢复技力(初)", "恢复体力(中)", "恢复体力(初)", "增加技力(高)", "增加体力(高)",
  "离间计(高)", "保留气力(高)", "快速集气(高)", "减缓集气(高)", "强化武将(高)",
  "强化士兵(高)", "混乱敌军(高)", "增加经验(高)",
];
const T0_FINAL_GEN_SKILLS = [
  "鬼哭神号", "天地无用", "狂雷天牢", "炎龙绝杀", "大地狂啸", "炎墙烈烧",
  "五雷轰顶", "神鬼乱舞", "十面埋伏", "后伏军阵", "伏兵连阵", "炬石炼狱",
  "神火怒张", "火牛烈崩", "五岳华斩", "冰岚刃舞", "日月轮斩",
];
const UTILITY_B_GEN_SKILLS = [
  "回天术", "伏兵连阵", "后伏军阵", "伏兵排阵", "后伏兵阵",
];

const STRONG_GEN_SET = new Set([
  "伏兵排阵", "伏兵班阵", "伏兵组阵", "后伏兵阵", "后伏连兵", "命疗术",
  "烈火旋灯", "神火旋张", "炎龙杀阵", "炎龙怒涛", "五雷轰顶", "雷光焦狱",
  "日月轮斩", "三圣华斩", "分身斩", "神剑闪", "地泉鲸浪", "龙炮灭杀",
  "火牛群舞", "茅刺遍地", "生死门", "八卦奇阵", "炬石轰", "连弩狂涛",
  "连弩激射", "落日弓", "剑轮舞", "集火柱", "八门金锁", "三日月斩", "冰柱群锋",
]);

const STRONG_ADV_SET = new Set([
  "恢复技力(中)", "恢复技力(初)", "恢复体力(中)", "恢复体力(初)",
  "保留气力(中)", "快速集气(中)", "减缓集气(中)", "离间计(中)",
  "增加技力(中)", "增加体力(中)", "增加经验(中)", "后选出阵", "乱阵",
]);

export function evaluateCultivationWeb(
  baseForce: number,
  baseIntellect: number,
  baseHp: number,
  baseMp: number,
  tree: SkillTreeNode[]
): CultivationProfile {
  const maxLv = tree.reduce((m, s) => Math.max(m, s.level), 1);
  const genSkills = tree.filter((s) => s.category === "general");
  const advSkills = tree.filter((s) => s.category === "military");
  const genCnt = genSkills.length;
  const advCnt = advSkills.length;
  const totalSkills = genCnt + advCnt;

  const finalGenName =
    genSkills.reduce<SkillTreeNode | null>(
      (best, cur) => (!best || cur.level >= best.level ? cur : best),
      null
    )?.skillName ?? "无";

  const ultimateSkills: string[] = [];
  let ultGenCount = 0;
  let ultAdvCount = 0;
  let strongGenCount = 0;
  let strongAdvCount = 0;

  for (const node of tree) {
    if (node.isUltimate) {
      if (!ultimateSkills.includes(node.skillName)) ultimateSkills.push(node.skillName);
      if (node.category === "general") ultGenCount++;
      else ultAdvCount++;
    } else if (node.category === "general") {
      if (STRONG_GEN_SET.has(node.skillName)) strongGenCount++;
    } else if (STRONG_ADV_SET.has(node.skillName)) {
      strongAdvCount++;
    }
  }

  const hasGen = (kw: string) => genSkills.some((s) => s.skillName.includes(kw));
  const hasAdv = (kw: string) => advSkills.some((s) => s.skillName.includes(kw));

  const t0AdvHits = advSkills
    .filter((s) => T0_ADV_SKILLS.some((kw) => s.skillName.includes(kw)))
    .map((s) => s.skillName);
  const hasT0Adv = t0AdvHits.length > 0;
  const hasT1Adv = advSkills.some((s) => T1_ADV_SKILLS.some((kw) => s.skillName.includes(kw)));
  const hasT0Gen = genSkills.some((s) => T0_FINAL_GEN_SKILLS.some((kw) => s.skillName.includes(kw)));
  const hasUtilGen = genSkills.some((s) => UTILITY_B_GEN_SKILLS.some((kw) => s.skillName.includes(kw)));

  const hasSupreme = hasGen("鬼哭神号") || hasGen("天地无用");
  let gPts = Math.min(18, ultGenCount * 9) + Math.min(14, strongGenCount * 3.5);
  if (hasGen("伏兵") || hasGen("后伏")) gPts += 4;
  if (hasGen("回天术")) gPts += 3;
  else if (hasGen("命疗术")) gPts += 2;

  let aPts = Math.min(18, ultAdvCount * 7) + Math.min(10, strongAdvCount * 3);
  if (hasAdv("恢复技力")) aPts += 5;
  if (hasAdv("十面埋伏") || hasAdv("封武将技") || hasAdv("恢复体力(高)")) aPts += 4;

  const skillValueScore = Math.max(
    0,
    Math.min(40, Math.round(Math.max(gPts, aPts) + Math.min(gPts, aPts) * 0.45) + (hasSupreme ? 14 : 0))
  );

  const levelPts = maxLv >= 40 ? 16 : maxLv >= 36 ? 14 : maxLv >= 32 ? 10 : maxLv >= 29 ? 6 : maxLv >= 26 ? 2 : 0;
  const specSlots = Math.max(genCnt, advCnt);
  let slotPts = specSlots >= 8 ? 7 : specSlots >= 7 ? 6 : specSlots >= 6 ? 4 : specSlots >= 5 ? 2 : 0;
  if (totalSkills >= 13) slotPts += 2;
  else if (totalSkills >= 10) slotPts += 1;
  const growthValueScore = Math.min(25, levelPts + slotPts);

  const warriorStat = baseForce * 0.24 + Math.min(3.0, Math.max(0, baseHp - 72) * 0.25);
  const advisorStat = baseIntellect * 0.23 + Math.min(3.0, Math.max(0, baseMp - 32) * 0.25);
  const dualStat = (baseForce + baseIntellect) * 0.13;
  const statValueScore = Math.max(4, Math.min(25, Math.round(Math.max(warriorStat, advisorStat, dualStat))));

  let utility = 0;
  if (baseForce >= 95 || (baseIntellect >= 90 && hasT0Adv && hasT0Gen)) utility += 5;
  else if (baseForce >= 85 || hasT0Adv) utility += 3;
  else if (baseForce >= 80 || hasT1Adv) utility += 2;

  const hasAmbush = hasGen("伏兵") || hasGen("后伏");
  const hasSustain = hasGen("回天术") || hasGen("命疗术") || hasAdv("恢复体力") || hasAdv("恢复技力");
  if (hasAmbush && hasSustain) utility += 4;
  else if (ultGenCount > 0 && ultAdvCount > 0) utility += 3;
  else if (ultGenCount > 0 || ultAdvCount > 0) utility += 2;
  const utilityValueScore = Math.min(10, utility);

  const isAdvisorTrack = baseIntellect >= 80 && baseIntellect > baseForce;
  const warriorKitBonus = (hasT0Gen ? 1 : 0) + (hasAmbush || hasT0Adv || maxLv >= 37 ? 1 : 0);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  let tier = "C";
  let tierLabel = "后方看家";
  let bracketLabel = "后方看家";
  let tierColor = "#9A8F7D";
  let valueScore = clamp(Math.floor(Math.max(baseForce, baseIntellect) / 3) + totalSkills * 2, 10, 41);
  let roleAdvice = `武力 ${baseForce} / 智力 ${baseIntellect}（低于 75 档且无核心军师技或特技，上限 Lv.${maxLv}），到手建议直接后方内政搜索或运粮。`;

  if (baseForce >= 95) {
    const bonus = (hasSupreme ? 3 : hasT0Gen ? 2 : 0) + (baseIntellect >= 80 ? 2 : hasAmbush ? 1 : 0);
    tier = "S";
    tierLabel = "必练核心";
    bracketLabel = "武95+ 绝世猛将";
    tierColor = "#FFD700";
    valueScore = clamp(91 + (baseForce - 95) + bonus, 91, 100);
    roleAdvice = `武力 ${baseForce} 跻身 95+ 绝世猛将档（8技满槽·终技【${finalGenName}】Lv.${maxLv}），无条件投入最高经验与神兵担纲一队核心。`;
  } else if (isAdvisorTrack && hasT0Adv && hasT0Gen) {
    const isCommander = baseForce >= 80;
    const intBonus = clamp(Math.floor(Math.max(0, baseIntellect - 88) / 2), 0, 6);
    const kitBonus = (hasSupreme ? 3 : 1) + (t0AdvHits.length >= 2 ? 2 : 0) + (isCommander ? 2 : 0);
    tier = "S";
    tierLabel = "必练核心";
    bracketLabel = isCommander ? "文武统帅" : "绝顶军师";
    tierColor = "#FFD700";
    valueScore = clamp(88 + intBonus + kitBonus, 88, 99);
    roleAdvice = `智力 ${baseIntellect} 手握核心军师技【${t0AdvHits.slice(0, 2).join("、")}】且终技觉醒【${finalGenName}】（Lv.${maxLv}），兼顾中军续航/奇谋与前线清场，必练核心。`;
  } else if (baseForce >= 90) {
    tier = "A";
    tierLabel = "主力培养";
    bracketLabel = "武90-94 一流虎将";
    tierColor = "#FF8547";
    valueScore = clamp(80 + (baseForce - 90) + warriorKitBonus, 80, 86);
    roleAdvice = `武力 ${baseForce} 属 90–94 一流虎将档（终技【${finalGenName}】Lv.${maxLv}），前线破阵斩将主力，值得长期重点培养。`;
  } else if (baseForce >= 85) {
    tier = "A";
    tierLabel = "主力培养";
    bracketLabel = "武85-89 精锐猛将";
    tierColor = "#FF8547";
    valueScore = clamp(73 + (baseForce - 85) + warriorKitBonus, 73, 79);
    roleAdvice = `武力 ${baseForce} 属 85–89 精锐猛将档（终技【${finalGenName}】Lv.${maxLv}），可稳定编入主力军团担纲前锋或强力副将。`;
  } else if (baseForce >= 80) {
    tier = "A";
    tierLabel = "主力培养";
    bracketLabel = "武80-84 准主力将";
    tierColor = "#FF8547";
    valueScore = clamp(66 + (baseForce - 80) + warriorKitBonus, 66, 72);
    roleAdvice = `武力 ${baseForce} 跨过 80+ 主力门槛（终技【${finalGenName}】Lv.${maxLv}），成长扎实，可作为主力梯队长期出战培养。`;
  } else if (isAdvisorTrack && hasT0Adv) {
    const intBonus = clamp(Math.floor(Math.max(0, baseIntellect - 80) / 3), 0, 6);
    tier = "B_ADV";
    tierLabel = "军师专精";
    bracketLabel = "核心军师";
    tierColor = "#4DB2F0";
    valueScore = clamp(68 + intBonus + Math.min(2, t0AdvHits.length) * 2, 68, 78);
    roleAdvice = `智力 ${baseIntellect} 坐拥顶级军师技【${t0AdvHits.slice(0, 2).join("、")}】，虽缺灭世级终极武技，但坐镇中军挂军师极香。`;
  } else if (isAdvisorTrack && hasT1Adv) {
    const intBonus = clamp(Math.floor(Math.max(0, baseIntellect - 80) / 3), 0, 6);
    const genBonus = hasT0Gen ? 4 : maxLv >= 36 ? 2 : 0;
    tier = "B_ADV";
    tierLabel = "军师专精";
    bracketLabel = "辅助军师";
    tierColor = "#4DB2F0";
    valueScore = clamp(56 + intBonus + genBonus, 56, 67);
    roleAdvice = `智力 ${baseIntellect} 且具实用控气/强化军师技（终武【${finalGenName}】Lv.${maxLv}），无回体回技等顶配军师技，宜专职中军辅助。`;
  } else if (baseForce >= 75) {
    const extra = (hasAmbush ? 3 : 0) + (hasUtilGen || hasAdv("恢复技力") ? 2 : maxLv >= 31 ? 1 : 0);
    tier = "B";
    tierLabel = "前期过渡";
    bracketLabel = "武75-79 过渡将领";
    tierColor = "#7CE8A8";
    valueScore = clamp(46 + (baseForce - 75) + extra, 46, 55);
    roleAdvice = `武力 ${baseForce} 属 75–79 前期过渡档（最高 Lv.${maxLv}·终技【${finalGenName}】），开荒期颇为顺手，中后期转二队或守城。`;
  } else if (hasT0Adv || hasUtilGen || (baseIntellect >= 80 && maxLv >= 33)) {
    tier = "B";
    tierLabel = "前期过渡";
    bracketLabel = "特技过渡";
    tierColor = "#7CE8A8";
    valueScore = clamp(42 + (hasT0Adv ? 6 : 3) + (maxLv >= 32 ? 3 : 0), 42, 52);
    roleAdvice = `武力虽低于 75，但凭实用特技（最高 Lv.${maxLv}·终技【${finalGenName}】）具备前中期工具人价值，后期可转守城。`;
  }

  return {
    valueScore,
    tier,
    tierLabel,
    bracketLabel,
    tierColor,
    roleAdvice,
    hasUltimateGeneralSkill: ultGenCount > 0,
    hasUltimateAdvisorSkill: ultAdvCount > 0,
    ultimateSkills,
    skillValueScore,
    growthValueScore,
    statValueScore,
    utilityValueScore,
  };
}
