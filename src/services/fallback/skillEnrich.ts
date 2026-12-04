import type { SkillCategory } from "../../types/encyclopedia";

interface WebSkillMeta {
  familyId?: string;
  familyName?: string;
  tier: number;
  maxTier: number;
  isUltimate: boolean;
  paramHint: string;
  desc: string;
  tags: string[];
}

const GEN_FAMILIES: Array<{
  id: string;
  name: string;
  members: Array<{
    name: string;
    ultimate?: boolean;
    param: string;
    desc: string;
    tags: string[];
  }>;
}> = [
  {
    id: "gen_ambush_front",
    name: "伏兵补兵系",
    members: [
      { name: "伏兵组阵", param: "前军召唤约 12 名伏兵", desc: "在战场前线召唤约 12 名己方伏兵投入战斗，低耗蓝实用补兵技。", tags: ["伏兵召唤", "核心神技"] },
      { name: "伏兵班阵", param: "前军召唤约 16 名伏兵", desc: "在战场前线召唤约 16 名己方伏兵支援阵线，21 MP 性价比极高。", tags: ["伏兵召唤", "核心神技"] },
      { name: "伏兵排阵", param: "前军召唤约 20 名伏兵", desc: "在阵前召出成排约 20 名精锐伏兵扩充战线，压制敌方兵力。", tags: ["伏兵召唤", "核心神技"] },
      { name: "伏兵连阵", ultimate: true, param: "前军狂召约 30 名精锐伏兵", desc: "【前伏顶阶终极技】一次性召出约 30 名伏兵连阵，配合回蓝形成兵海碾压！", tags: ["伏兵召唤"] },
    ],
  },
  {
    id: "gen_ambush_rear",
    name: "后伏奇袭系",
    members: [
      { name: "后伏连兵", param: "敌后召唤约 12~15 名奇兵", desc: "于敌阵后方突现约 12~15 名伏兵夹击敌将，专克远程弓弩。", tags: ["伏兵召唤", "核心神技"] },
      { name: "后伏兵阵", param: "敌后召唤约 20 名伏兵大队", desc: "于敌军后方召唤约 20 名精锐伏兵形成前后夹击，围剿敌主将。", tags: ["伏兵召唤", "核心神技"] },
      { name: "后伏军阵", ultimate: true, param: "敌后狂涌约 30 名伏兵军阵", desc: "【后伏至强终极技】在敌军正后方召唤约 30 名伏兵瞬间形成铁桶合围！", tags: ["伏兵召唤"] },
    ],
  },
  {
    id: "gen_heal",
    name: "主将疗伤系",
    members: [
      { name: "命疗术", param: "主将立即回复 30 点体力", desc: "引真元归体瞬间为主将回复 30 点体力，前期单挑保命神技。", tags: ["体力恢复", "核心神技"] },
      { name: "回天术", ultimate: true, param: "主将大幅回复 60 点体力", desc: "【高阶自愈终极技】单次为主将回复约 60 点生命体力，残血反杀核心。", tags: ["体力恢复"] },
    ],
  },
  {
    id: "gen_fire_wheel",
    name: "旋灯火圈系",
    members: [
      { name: "旋灯火", param: "4 颗环体火球护身清兵（约 8 秒）", desc: "在主将周围旋绕 4 颗炽热火球，近身敌兵触之即焚。", tags: ["火系清兵"] },
      { name: "烈火旋灯", param: "8 颗炽焰火圈高速护体清兵（约 10 秒）", desc: "【近战清兵神技】8 颗密集烈火环绕主将高速旋转，冲阵清兵效率极高！", tags: ["火系清兵", "核心神技"] },
      { name: "神火旋张", param: "螺旋外扩火环大范围清兵", desc: "烈焰火球由主将周身向外螺旋扩张席卷战场，中远范围清兵俱佳。", tags: ["火系清兵", "核心神技"] },
      { name: "神火怒张", ultimate: true, param: "全屏螺旋怒焰火环狂扫清兵", desc: "【火圈系巅峰终极技】海量炽焰火球呈螺旋风暴向外怒张横扫全屏！", tags: ["火系清兵"] },
    ],
  },
  {
    id: "gen_fire_dragon",
    name: "炎龙火龙系",
    members: [
      { name: "炎龙", param: "1 条火龙直线穿阵清兵", desc: "召出一条炽热火龙沿战线呼啸突进焚烧敌兵。", tags: ["火系清兵"] },
      { name: "炎龙无双", param: "2 条火龙并进贯穿敌阵", desc: "双炎龙并驱冲击敌军战线，清兵宽度翻倍。", tags: ["火系清兵"] },
      { name: "炎龙杀阵", param: "3 条炎龙交错绞杀敌兵", desc: "三条炎龙交错席卷中军与两翼，焚烧密集步卒。", tags: ["火系清兵", "核心神技"] },
      { name: "炎龙怒涛", param: "4 条巨型炎龙狂涛洗地", desc: "四龙齐出形成火海怒涛贯穿全阵，清兵兼灼伤敌将。", tags: ["火系清兵", "核心神技"] },
      { name: "炎龙绝杀", ultimate: true, param: "多条巨龙交叉焚尽全场", desc: "【火龙系巅峰终极技】群龙狂舞交错横扫整张战场，瞬间焚毁敌阵！", tags: ["火系清兵"] },
    ],
  },
  {
    id: "gen_lightning",
    name: "闪雷天雷系",
    members: [
      { name: "雷击", param: "随机落雷劈杀小股敌兵", desc: "召唤数道天雷劈落战场的基础雷系战技。", tags: ["雷霆控制"] },
      { name: "雷击闪", param: "多道密集闪电劈落敌阵", desc: "连续降下密集雷光劈击敌军方阵。", tags: ["雷霆控制"] },
      { name: "五雷轰顶", param: "5 道粗壮天雷集中轰杀敌将", desc: "连续降下五道巨雷精准轰击敌主将，对将杀伤高达 40！", tags: ["雷霆控制", "核心神技"] },
      { name: "狂雷天牢", ultimate: true, param: "金色雷球牢笼锁杀敌将（超高爆发）", desc: "【单挑强控终极技】天雷牢笼精准轰炸敌将，对将杀伤高达 48！", tags: ["雷霆控制", "单挑斩将"] },
    ],
  },
  {
    id: "gen_duel_blade",
    name: "斩将绝技系",
    members: [
      { name: "鬼戟", param: "掷出霸道鬼戟直击敌将", desc: "低耗蓝高命中单体斩将技。", tags: ["兵刃突击"] },
      { name: "分身斩", param: "幻影分身突进连斩（对将 35）", desc: "化出重影高速切入敌阵连斩重创敌将。", tags: ["兵刃突击", "单挑斩将", "核心神技"] },
      { name: "神鬼乱舞", ultimate: true, param: "近身暴烈连斩（全游最高对将 60）", desc: "【近战单挑第一终极技】高达 60 的单挑对将爆发足以瞬秒残血名将！", tags: ["兵刃突击", "单挑斩将"] },
    ],
  },
  {
    id: "gen_focus_slash",
    name: "华斩斩将系",
    members: [
      { name: "三圣华斩", param: "3 道追踪华斩集中锁击敌将", desc: "三道剑气汇聚斩杀敌方主将。", tags: ["兵刃突击", "单挑斩将"] },
      { name: "五岳华斩", ultimate: true, param: "5 道追踪剑气合围重创敌将", desc: "【斩波系巅峰终极技】五道凌厉华斩合围敌将，对将杀伤高达 45！", tags: ["兵刃突击", "单挑斩将"] },
    ],
  },
  {
    id: "gen_crescent",
    name: "半月斩波系",
    members: [
      { name: "半月斩", param: "1 道月牙剑气直线推进", desc: "挥兵斩出一道月牙气浪清兵补刀。", tags: ["兵刃突击"] },
      { name: "三日月斩", param: "3 道弧形剑气扇形推进", desc: "连续斩出三道月牙波收割正面敌兵。", tags: ["兵刃突击"] },
      { name: "日月轮斩", param: "多道日月光轮横扫战线", desc: "多道巨型日月光轮并进收割大片敌阵。", tags: ["兵刃突击", "核心神技"] },
    ],
  },
  {
    id: "gen_flying_sword",
    name: "神剑飞剑系",
    members: [
      { name: "神剑", param: "数柄飞剑前射穿刺敌兵", desc: "召出灵光飞剑向敌阵穿射清兵。", tags: ["兵刃突击"] },
      { name: "神剑闪", param: "密集飞剑扇形贯穿战场", desc: "扇形密集飞剑快速收割敌军兵阵。", tags: ["兵刃突击", "核心神技"] },
      { name: "神剑闪华", ultimate: true, param: "满屏灵光神剑齐射洗地", desc: "【飞剑系巅峰终极技】数十道巨型神剑扇形贯穿全场！", tags: ["兵刃突击"] },
    ],
  },
  {
    id: "gen_tornado",
    name: "旋龙飓风系",
    members: [
      { name: "旋龙", param: "1 道龙卷风卷起敌兵清场", desc: "生成旋风吹散并绞杀沿途敌兵。", tags: ["水冰范围"] },
      { name: "旋龙合璧", param: "2 道巨型龙卷夹击绞杀", desc: "双龙卷席卷战场中路与两翼。", tags: ["水冰范围"] },
      { name: "旋龙天舞", ultimate: true, param: "多道狂暴飓风全屏卷杀敌兵", desc: "【飓风系巅峰终极技】多股巨型龙卷风纵横肆虐全场！", tags: ["水冰范围"] },
    ],
  },
  {
    id: "gen_ice_pillar",
    name: "冰柱寒锋系",
    members: [
      { name: "冰柱刺", param: "数道玄冰尖刺破地突袭", desc: "凝结冰柱贯穿前排敌兵。", tags: ["水冰范围"] },
      { name: "冰柱群锋", param: "成片冰柱群锋覆盖突刺", desc: "大批冰柱连环破土而出范围清兵。", tags: ["水冰范围"] },
      { name: "冰岚刃舞", ultimate: true, param: "漫天寒冰风暴利刃狂舞清场", desc: "【水冰系巅峰终极技】凛冽冰岚卷起密集冰刃席卷全场！", tags: ["水冰范围"] },
    ],
  },
  {
    id: "gen_fire_bull",
    name: "火牛冲阵系",
    members: [
      { name: "火牛阵", param: "多头烈焰火牛冲撞战线", desc: "驱动火牛沿横向冲锋践踏敌兵。", tags: ["火系清兵"] },
      { name: "火牛群舞", param: "成群火牛宽幅冲阵践踏", desc: "火牛数量大增横扫宽阔战线。", tags: ["火系清兵"] },
      { name: "火牛烈崩", ultimate: true, param: "漫山遍野烈焰火牛狂潮崩阵", desc: "【冲阵系巅峰终极技】铺天盖地的火牛群狂奔冲杀全场！", tags: ["火系清兵"] },
    ],
  },
  {
    id: "gen_black_hole",
    name: "异界黑洞系",
    members: [
      { name: "生死门", param: "黑洞吞噬约 15~25 名敌兵", desc: "开启吸力黑洞直接吞噬附近敌军士兵。", tags: ["阵地陷阱", "核心神技"] },
      { name: "地狱之门", ultimate: true, param: "巨型冥界黑洞狂吞约 35~50 名敌兵", desc: "【黑洞系巅峰终极技】瞬间将整片区域敌军士兵吞噬殆尽！", tags: ["阵地陷阱"] },
    ],
  },
  {
    id: "gen_catapult",
    name: "投石火石系",
    members: [
      { name: "落石", param: "投石砸落小范围清兵", desc: "18 MP 低耗基础投石技。", tags: ["阵地陷阱"] },
      { name: "炬石轰", param: "密集燃烧火石轰炸敌阵", desc: "空中倾泻燃烧陨石砸向敌阵。", tags: ["火系清兵", "阵地陷阱"] },
      { name: "炬石炼狱", ultimate: true, param: "全屏陨石火雨倾泻洗地", desc: "【投石系巅峰终极技】无数燃烧炬石轰击全场！", tags: ["火系清兵", "阵地陷阱"] },
    ],
  },
  {
    id: "gen_fire_wall",
    name: "炎墙火幕系",
    members: [
      { name: "炎墙", param: "竖起宽幅烈焰火墙阻烧敌军", desc: "燃起熊熊火墙阻截并焚杀敌兵。", tags: ["火系清兵"] },
      { name: "炎墙烈烧", ultimate: true, param: "多道烈焰火墙连环焚毁全阵", desc: "【火墙系巅峰终极技】多道炽烈火墙横贯战场吞没敌军！", tags: ["火系清兵"] },
    ],
  },
  {
    id: "gen_supreme_combo",
    name: "灭世组合绝学",
    members: [
      { name: "天地无用", ultimate: true, param: "丞相终极组合技：雷火全屏轰炸（对将 30）", desc: "【文官至高终极技】狂雷与烈焰复合轰炸全图，无差别重创敌军兵将！", tags: ["全屏毁灭"] },
      { name: "鬼哭神号", ultimate: true, param: "武神终极组合技：四招合一全屏毁灭（对将 50）", desc: "【群英2第一终极神技】狂雷、神鬼、飞矢、火牛四招合一全屏毁灭！", tags: ["全屏毁灭", "单挑斩将"] },
    ],
  },
];

const GEN_LOOKUP = new Map<string, WebSkillMeta>();
for (const fam of GEN_FAMILIES) {
  fam.members.forEach((entry, idx) => {
    GEN_LOOKUP.set(entry.name, {
      familyId: fam.id,
      familyName: fam.name,
      tier: idx + 1,
      maxTier: fam.members.length,
      isUltimate: Boolean(entry.ultimate),
      paramHint: entry.param,
      desc: entry.desc,
      tags: entry.tags,
    });
  });
}

// Standalone general ultimates & notable specials
GEN_LOOKUP.set("黄龙天翔", { tier: 1, maxTier: 1, isUltimate: true, paramHint: "九天金龙全屏盘旋清兵震将", desc: "【全屏神兽终极技】召唤九天黄龙纵横全场，大范围清扫敌阵！", tags: ["全屏毁灭"] });
GEN_LOOKUP.set("大地狂啸", { tier: 1, maxTier: 1, isUltimate: true, paramHint: "全屏地震土浪无差别清兵", desc: "【全屏地震终极技】引动地脉掀起全屏毁灭土浪清扫敌军！", tags: ["全屏毁灭"] });
GEN_LOOKUP.set("八门金锁", { tier: 1, maxTier: 1, isUltimate: false, paramHint: "定身冻结全体敌兵约 8~10 秒", desc: "【强力控场特技】令敌方全体士兵原地定身无法移动攻击！", tags: ["阵地陷阱", "核心神技"] });
GEN_LOOKUP.set("十面埋伏", { familyId: "gen_retreat_block", familyName: "断退阻截系", tier: 3, maxTier: 3, isUltimate: false, paramHint: "四面封锁战场阻断敌将退兵（武将技）", desc: "于战场四周布下阻截屏障阻止敌军撤退（此为 R040 武将技，与 M054 军师技同名但效果独立）。", tags: ["阵地陷阱"] });

const ADV_ULTIMATE_NAMES = new Set([
  "恢复技力(高)", "恢复体力(高)", "增加技力(高)", "增加体力(高)",
  "快速集气(高)", "减缓集气(高)", "保留气力(高)", "离间计(高)",
  "强化士兵(高)", "强化武将(高)", "增加经验(高)",
  "十面埋伏", "封武将技", "金蝉脱壳", "化解计策", "劝降",
]);

const ADV_SPECIAL_PARAMS: Record<string, [string, string, string[]]> = {
  十面埋伏: ["彻底封锁敌将退兵通道 · 100% 捕将", "【捕将终极神技】于战场四周布下天罗地网，敌将战败必成俘虏！", ["招降策反"]],
  封武将技: ["全场彻底封印敌将所有武将技", "【绝对霸道终极禁法】封锁敌将法脉使其全场无法施放武将技！", ["反制克敌"]],
  金蝉脱壳: ["战败 100% 安全脱逃 · 免疫被俘", "【保命至高终极神策】即便败退主将也必定安全脱逃！", ["保命神策"]],
  化解计策: ["100% 抵消敌方本场军师技", "【绝对反制终极奇谋】识破并废除敌方本场军师部署！", ["反制克敌"]],
  劝降: ["显著提升低忠诚敌将战场投诚率", "【招降终极奇策】大幅提升敌方低忠诚名将倒戈归顺几率！", ["招降策反"]],
  后选出阵: ["强制敌方先出战并亮明阵型兵种", "【极实用战术奇策】迫使敌方先行亮阵，我方针对性克制布阵！", ["战术奇谋", "核心军师技"]],
};

export function enrichSkillWeb(
  skillName: string,
  category: SkillCategory,
  rawNote: string,
  mpCost: number,
  power: number,
  attack: number,
  wiseLevel: number,
  proficiencyLevel: number
) {
  const clean = skillName.trim();
  if (category === "general") {
    const meta = GEN_LOOKUP.get(clean);
    if (meta) {
      const paramSummary =
        attack > 0
          ? `${meta.paramHint} · 对将 ${attack} · MP ${mpCost}`
          : `${meta.paramHint} · MP ${mpCost}`;
      const damageDetail =
        attack > 0
          ? `${meta.paramHint} | 对将 ${attack} | 消耗 MP ${mpCost}`
          : `${meta.paramHint} | 消耗 MP ${mpCost}`;
      const tags = meta.isUltimate ? ["终极武将技", ...meta.tags] : [...meta.tags];
      return {
        damageDetail,
        paramSummary,
        description: meta.desc,
        effectTags: Array.from(new Set(tags)),
        familyId: meta.familyId ?? null,
        familyName: meta.familyName ?? null,
        tier: meta.tier,
        maxTier: meta.maxTier,
        isUltimate: meta.isUltimate,
      };
    }
    const detail =
      attack > 0
        ? `消耗 MP ${mpCost} | 威力系数 ${power} | 对将杀伤 ${attack}`
        : `消耗 MP ${mpCost} | 威力系数 ${power} | 范围清兵/特效技`;
    return {
      damageDetail: detail,
      paramSummary: detail,
      description: rawNote.trim()
        ? `实战效果：${rawNote.trim()}。消耗 ${mpCost} 点技力施放。`
        : `消耗 ${mpCost} 点技力施放的武将战技。`,
      effectTags: ["战场武将技"],
      familyId: null,
      familyName: null,
      tier: 1,
      maxTier: 1,
      isUltimate: false,
    };
  }

  // Military / Advisor skill
  const isUltimate = ADV_ULTIMATE_NAMES.has(clean);
  const special = ADV_SPECIAL_PARAMS[clean];
  if (special) {
    return {
      damageDetail: special[0],
      paramSummary: special[0],
      description: special[1],
      effectTags: isUltimate ? ["终极军师技", ...special[2]] : special[2],
      familyId: null,
      familyName: null,
      tier: 1,
      maxTier: 1,
      isUltimate,
    };
  }

  const tierMatch = clean.match(/^(.+)\((初|中|高)\)$/);
  if (tierMatch) {
    const base = tierMatch[1];
    const rankStr = tierMatch[2];
    const tier = rankStr === "初" ? 1 : rankStr === "中" ? 2 : 3;
    const paramSummary = `${base}（${rankStr}阶效果） · 习得系数 ${proficiencyLevel}`;
    return {
      damageDetail: paramSummary,
      paramSummary,
      description: `战前军师计策「${clean}」，按（初→中→高）阶梯递增生效。`,
      effectTags: isUltimate ? ["终极军师技", "战前军师技"] : ["战前军师技"],
      familyId: `adv_${base}`,
      familyName: `${base}系`,
      tier,
      maxTier: 3,
      isUltimate,
    };
  }

  const tierLabel = wiseLevel === 1 ? "初级" : wiseLevel === 2 ? "中级" : wiseLevel === 3 ? "高级" : "奇策";
  const detail = `${tierLabel}军师技 | 习得系数 ${proficiencyLevel}`;
  return {
    damageDetail: detail,
    paramSummary: detail,
    description: `战前军师计策（${tierLabel}），由军师于开战前部署生效。`,
    effectTags: isUltimate ? ["终极军师技", "战前军师技"] : ["战前军师技"],
    familyId: null,
    familyName: null,
    tier: 1,
    maxTier: 1,
    isUltimate,
  };
}
