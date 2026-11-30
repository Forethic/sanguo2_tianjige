import rawGenerals from "../../data/Generals.json";
import rawGeneralSkills from "../../data/GeneralSkills.json";
import rawAdvisorSkills from "../../data/AdvisorSkills.json";
import rawFormationsRoot from "../../data/Formations.json";
import rawWeapons from "../../data/Weapons.json";
import rawHorses from "../../data/Horses.json";
import rawBooks from "../../data/Books.json";
import rawJewelry from "../../data/Jewelry.json";

import type {
  CoverageItem,
  EncyclopediaSnapshot,
  FormationInfo,
  General,
  GeneralFilterQuery,
  GeneralRating,
  ItemCategory,
  ItemInfo,
  SkillInfo,
  SkillMaster,
  SkillTreeNode,
  Squad,
  SquadAnalysis,
  SquadMemberResolved,
  TroopCounterInfo,
} from "../types/encyclopedia";

const TRAD_MAP: Record<string, string> = {
  喬: "乔", 孫: "孙", 瓚: "瓒", 欽: "钦", 鴦: "鸯", 醜: "丑", 儉: "俭", 渾: "浑",
  頎: "颀", 濬: "浚", 雙: "双", 師: "师", 賢: "贤", 寧: "宁", 豐: "丰", 疇: "畴",
  寵: "宠", 長: "长", 異: "异", 雋: "隽", 綱: "纲", 輿: "舆", 顏: "颜", 進: "进",
  儀: "仪", 嬰: "婴", 幹: "干", 興: "兴", 鳳: "凤", 韋: "韦", 習: "习", 統: "统",
  備: "备", 曄: "晔", 禪: "禅", 義: "义", 曠: "旷", 範: "范", 蘭: "兰", 倉: "仓",
  魴: "鲂", 淵: "渊", 維: "维", 堅: "坚", 權: "权", 禮: "礼", 靜: "静", 優: "优",
  獲: "获", 達: "达", 憲: "宪", 勳: "勋", 衛: "卫", 寶: "宝", 橫: "横", 濟: "济",
  紘: "纮", 紹: "绍", 繡: "绣", 遼: "辽", 飛: "飞", 榮: "荣", 質: "质", 純: "纯",
  嚴: "严", 肅: "肃", 鵬: "鹏", 遠: "远", 懷: "怀", 國: "国", 訶: "诃", 鵠: "鹄",
  瓊: "琼", 誌: "志", 銀: "银", 輅: "辂", 兒: "儿", 襲: "袭", 術: "术", 將: "将",
  誕: "诞", 蟬: "蝉", 褘: "祎", 雲: "云", 廣: "广", 評: "评", 結: "结", 會: "会",
  澤: "泽", 凱: "凯", 績: "绩", 遜: "逊", 宮: "宫", 矯: "矫", 謙: "谦", 銅: "铜",
  當: "当", 騰: "腾", 謖: "谡", 鐵: "铁", 覽: "览", 順: "顺", 續: "续", 蓋: "盖",
  諸: "诸", 劉: "刘", 關: "关", 張: "张", 馬: "马", 黃: "黄", 趙: "赵", 陸: "陆",
  陳: "陈", 賈: "贾", 許: "许", 蔣: "蒋", 韓: "韩", 楊: "杨", 吳: "吴", 呂: "吕",
  龔: "龚", 鄧: "邓", 車: "车", 鄒: "邹", 鍾: "钟", 閻: "阎", 闞: "阚", 環: "环",
  帶: "带", 華: "华", 馮: "冯", 徹: "彻", 滿: "满", 審: "审", 樂: "乐", 盧: "卢",
  簡: "简", 龐: "庞", 鷺: "鹭", 靈: "灵", 譚: "谭", 來: "来", 溫: "温", 魯: "鲁",
  闓: "闿", 紀: "纪", 圖: "图", 費: "费", 軻: "轲", 鋒: "锋", 詡: "诩", 駱: "骆",
  鮑: "鲍", 綜: "综", 譙: "谯", 禰: "祢", 蘇: "苏", 顧: "顾", 號: "号", 斬: "斩",
  氣: "气", 衝: "冲", 陣: "阵", 砲: "炮", 亂: "乱", 擊: "击", 閃: "闪", 連: "连",
  燈: "灯", 門: "门", 鎖: "锁", 體: "体", 緩: "缓", 嘯: "啸", 奪: "夺", 點: "点",
  劍: "剑", 繩: "绳", 縛: "缚", 輪: "轮", 槍: "枪", 絕: "绝", 歸: "归", 隱: "隐",
  離: "离", 間: "间", 補: "补", 減: "减", 動: "动", 濤: "涛", 聖: "圣", 滅: "灭",
  殺: "杀", 無: "无", 風: "风", 電: "电", 龍: "龙", 熱: "热", 選: "选", 驗: "验",
  脫: "脱", 殼: "壳", 計: "计", 敵: "敌", 軍: "军", 書: "书", 傳: "传", 記: "记",
  昇: "升", 級: "级", 錐: "锥", 鉤: "钩", 鎌: "镰", 錘: "锤", 鎚: "锤", 鍊: "链",
  鬥: "斗", 蠻: "蛮", 籐: "藤", 賊: "贼", 圓: "圆", 麗: "丽", 學: "学", 誠: "诚",
  強: "强", 擾: "扰", 勞: "劳", 復: "复", 勸: "劝", 圍: "围", 護: "护", 詐: "诈",
  敗: "败", 經: "经", 後: "后", 頭: "头", 開: "开", 戰: "战", 萬: "万", 陽: "阳",
  陰: "阴", 騎: "骑", 畫: "画", 鋼: "钢", 鋸: "锯", 齒: "齿", 禇: "褚",
  組: "组", 勁: "劲", 鯨: "鲸", 壩: "坝", 燋: "焦", 獄: "狱", 極: "极", 遽: "剧",
  壓: "压", 駟: "驷", 嵐: "岚", 煉: "炼", 嶽: "岳", 鎩: "铩", 鉞: "钺", 兩: "两",
  錠: "锭", 轉: "转", 頂: "顶", 牆: "墙", 燒: "烧",
};

function toSimp(s: string): string {
  let out = "";
  for (const ch of s) out += TRAD_MAP[ch] ?? ch;
  return out;
}

const PINYIN_QUICK: Record<string, string> = {
  关羽: "gy", 张飞: "zf", 赵云: "zy", 马超: "mc", 黄忠: "hz", 诸葛亮: "zgl",
  庞统: "pt", 姜维: "jw", 魏延: "wy", 刘备: "lb", 曹操: "cc", 司马懿: "smy",
  郭嘉: "gj", 张辽: "zl", 典韦: "dw", 许褚: "xc", 夏侯惇: "xhd", 夏侯渊: "xhy",
  周瑜: "zy", 陆逊: "lx", 吕蒙: "lm", 太史慈: "tsc", 甘宁: "gn", 孙策: "sc",
  孙权: "sq", 孙坚: "sj", 吕布: "lb", 貂蝉: "dc", 华佗: "ht", 徐庶: "xs",
  贾诩: "jx", 荀彧: "xy", 荀攸: "xy", 程昱: "cy", 鲁肃: "ls", 张郃: "zh",
  徐晃: "xh", 乐进: "lj", 于禁: "yj", 高顺: "gs", 陈宫: "cg", 法正: "fz",
};

const SKILL_NOTES: Record<string, [string, string, string[]]> = {
  伏兵组阵: ["召出伏兵 20 人于敌后 | MP 21", "在敌军后方召唤 20 名步兵前后夹击敌将。", ["伏兵召唤", "核心神技"]],
  伏兵排阵: ["召出伏兵 30 人于敌后 | MP 27", "在敌军后方召唤 30 名精兵扩充兵线。", ["伏兵召唤", "核心神技"]],
  伏兵连阵: ["召出伏兵 40 人于敌后 | MP 34", "在敌阵后方召出 40 名精锐大军切断退路。", ["伏兵召唤", "核心神技"]],
  伏兵班阵: ["召出伏兵 50 人于敌后 | MP 43", "【群英2最强伏兵】于敌军后方狂召 50 名精锐大军，瞬间逆转兵力！", ["伏兵召唤", "终极神技"]],
  后伏班阵: ["后方伏兵 50 人杀出 | MP 44", "【后伏终极神技】于敌军正后方狂涌 50 名精锐大军围剿敌将。", ["伏兵召唤", "终极神技"]],
  命疗术: ["立即恢复体力 30 点 | MP 20", "瞬间为自身回复 30 点体力，前期续战关键。", ["体力恢复", "核心神技"]],
  体疗术: ["立即恢复体力 50 点 | MP 28", "大幅回复自身 50 点体力，单挑持久战利器。", ["体力恢复", "核心神技"]],
  生疗术: ["立即恢复体力 70 点 | MP 36", "【顶级回血神技】巨额恢复自身 70 点生命体力。", ["体力恢复", "终极神技"]],
  烈火旋灯: ["3盏火旋灯环绕 | 清兵 35~50 人", "【近战清兵第一神技】三团炽热烈火环绕主将高速旋转，触之即焚！", ["火系清兵", "核心神技"]],
  神火旋灯: ["4盏火旋灯环绕 | 清兵 50+ 人", "四团天火高速环绕护体，单骑冲阵如入无人之境。", ["火系清兵", "终极神技"]],
  狂雷天牢: ["对将伤害 42 点 | 致盲定身 | MP 42", "召引金色天雷化作牢笼轰击敌将并定身重创。", ["雷霆控制", "终极神技"]],
  神鬼乱舞: ["对将单挑爆发 45~50 点 | MP 40", "近身暴烈连斩，打出毁天灭地单挑爆发。", ["兵刃突击", "终极神技"]],
  鬼哭神号: ["对将伤害 65~75 点 | 全屏清兵 | MP 50", "【群英2至高武神技】四招合一，全屏敌兵尽灭，重创敌将！", ["终极神技", "全屏毁灭"]],
  天地无用: ["对将伤害 55~65 点 | 全屏轰炸 | MP 50", "【智力派终极大招】狂雷与巨火阵复合轰炸，全图毁灭敌军！", ["终极神技", "全屏毁灭"]],
  "恢复技力(初)": ["战场持续回复主将技力 (初)", "持续补充法术技力，多放数次关键武将技。", ["技力源泉", "核心军师技"]],
  "恢复技力(中)": ["战场持续回复主将技力 (中)", "强力技力续航引擎，解放高耗蓝大招。", ["技力源泉", "核心军师技"]],
  "恢复技力(高)": ["战场持续高速回复技力 (高)", "【群英2第一军师神技】源源不断狂补技力，终极大招无限倾泻！", ["技力源泉", "终极军师技"]],
  金蝉脱壳: ["战败必定安全脱逃 | 免疫被俘", "【保命至高神策】战败必定安然撤离，100% 免疫被俘！", ["保命神策", "终极军师技"]],
  封武将技: ["封印敌将法脉 | 无法施放武将技", "【绝对霸道禁法】封锁敌将奇经八脉，全场无法施放武将技。", ["反制克敌", "终极军师技"]],
  十面埋伏: ["彻底封锁敌将退兵通道", "【捕将神技】令敌将无法撤退，战败必成俘虏！", ["招降策反", "终极军师技"]],
  后选出阵: ["后手洞察敌方布阵后再选我军阵型兵种", "迫使敌方先亮出阵容，我方针对性克制布阵！", ["战术奇谋", "核心军师技"]],
};

const FORMATION_MATRIX: Record<string, Record<string, number>> = {
  方形阵: { 圆形阵: 7, 锥形阵: -18, 雁形阵: 19, 玄襄阵: 13, 鱼丽阵: -6, 钩形阵: 23, 冲锋阵: -23, 箭矢阵: -15 },
  圆形阵: { 方形阵: -7, 锥形阵: -12, 雁形阵: 22, 玄襄阵: 21, 鱼丽阵: 6, 钩形阵: 12, 冲锋阵: -24, 箭矢阵: -18 },
  锥形阵: { 方形阵: 18, 圆形阵: 12, 雁形阵: -19, 玄襄阵: -11, 鱼丽阵: 25, 钩形阵: -25, 冲锋阵: -7, 箭矢阵: 6 },
  雁形阵: { 方形阵: -19, 圆形阵: -22, 锥形阵: 19, 玄襄阵: -5, 鱼丽阵: -11, 钩形阵: 3, 冲锋阵: 15, 箭矢阵: 20 },
  玄襄阵: { 方形阵: -13, 圆形阵: -21, 锥形阵: 11, 雁形阵: 5, 鱼丽阵: -18, 钩形阵: -6, 冲锋阵: 24, 箭矢阵: 19 },
  鱼丽阵: { 方形阵: 6, 圆形阵: -6, 锥形阵: -25, 雁形阵: 11, 玄襄阵: 18, 钩形阵: 23, 冲锋阵: -10, 箭矢阵: -17 },
  钩形阵: { 方形阵: -23, 圆形阵: -12, 锥形阵: 25, 雁形阵: -3, 玄襄阵: 6, 鱼丽阵: -23, 冲锋阵: 14, 箭矢阵: 15 },
  冲锋阵: { 方形阵: 23, 圆形阵: 24, 锥形阵: 7, 雁形阵: -15, 玄襄阵: -24, 鱼丽阵: 10, 钩形阵: -14, 箭矢阵: -12 },
  箭矢阵: { 方形阵: 15, 圆形阵: 18, 锥形阵: -6, 雁形阵: -20, 玄襄阵: -19, 鱼丽阵: 17, 钩形阵: -15, 冲锋阵: 12 },
};

const STORAGE_KEY = "tianjige_web_squads_v2";

let cached: {
  generals: General[];
  skills: SkillInfo[];
  skillMasters: Map<string, SkillMaster[]>;
  items: ItemInfo[];
  formations: FormationInfo[];
  troops: TroopCounterInfo[];
  squads: Squad[];
} | null = null;

function evaluatePotential(str: number, intVal: number, tree: SkillTreeNode[]) {
  const maxLv = tree.reduce((m, s) => Math.max(m, s.level), 1);
  const badges: string[] = [];
  const capTags: string[] = [];
  const has = (kw: string) => tree.some((s) => s.skillName.includes(kw));

  let late = 3;
  let growthStage = "早期绝学";
  let growthComment = `早期封顶：最高技能仅 Lv.${maxLv}。`;
  if (maxLv >= 40) { late = 32; growthStage = "大后期绝顶"; growthComment = `终极成长：技能上限 Lv.${maxLv}，大后期觉醒终极神技。`; badges.push("Lv.40+绝学"); capTags.push("终极成长"); }
  else if (maxLv >= 36) { late = 26; growthStage = "后期栋梁"; growthComment = `持久成长：最高技能达 Lv.${maxLv}，中后期持续提升。`; badges.push("后期栋梁"); }
  else if (maxLv >= 30) { late = 18; growthStage = "中坚主力"; growthComment = `稳健成长：技能成长至 Lv.${maxLv}。`; }
  else if (maxLv >= 26) { late = 9; growthStage = "中期停滞"; growthComment = `中期断档：技能于 Lv.${maxLv} 封顶。`; badges.push("Lv.28停滞"); }
  else { badges.push("早期封顶"); }
  late = Math.min(35, late + Math.min(3, Math.floor(tree.length / 3)));

  let kit = 0;
  if (has("伏兵班阵") || has("后伏班阵") || has("伏兵连阵") || has("后伏连阵")) { kit += 14; badges.push("精锐伏兵"); capTags.push("伏兵系"); }
  else if (has("伏兵") || has("后伏")) { kit += 10; badges.push("伏兵奇袭"); capTags.push("伏兵系"); }

  if (has("生疗术")) { kit += 12; badges.push("生疗不灭"); capTags.push("恢复体力"); }
  else if (has("体疗术")) { kit += 9; badges.push("体疗自愈"); capTags.push("恢复体力"); }
  else if (has("命疗术") || has("回天术") || has("恢复体力") || has("增加体力")) { kit += 6; badges.push("命疗续航"); capTags.push("恢复体力"); }

  if (has("恢复技力")) { kit += 10; badges.push("技力源泉"); capTags.push("恢复技力"); }
  else if (has("保留气力") || has("快速集气")) { kit += 6; badges.push("法力聚气"); }
  if (has("快速集气")) capTags.push("快速集气");
  if (has("保留气力")) capTags.push("保留气力");

  if (has("鬼哭神号") || has("天地无用")) { kit += 12; badges.push("灭世神技"); capTags.push("终极必杀"); }
  else if (has("狂雷天牢") || has("天地狂雷") || has("神鬼乱舞") || has("烈火旋灯") || has("神火旋灯")) { kit += 9; badges.push("强控清兵"); capTags.push("强控清兵"); }
  else if (has("神火怒张") || has("炎龙杀阵") || has("分身斩") || has("剑轮舞") || has("神剑闪华")) { kit += 6; badges.push("横扫千军"); capTags.push("强控清兵"); }

  if (has("金蝉脱壳")) { kit += 6; badges.push("绝命脱壳"); capTags.push("金蝉脱壳"); }
  if (has("离间计")) { kit += 5; badges.push("离间策反"); capTags.push("离间计"); }
  if (has("封武将技")) { kit += 6; badges.push("封印奇谋"); capTags.push("封武将技"); }
  if (has("十面埋伏") || has("劝降")) capTags.push("捕将劝降");
  if (has("增加经验")) capTags.push("练级辅助");
  if (has("强化士兵") || has("强化武将")) capTags.push("强化增益");
  kit = Math.min(35, kit);

  const fs = str >= 95 ? 13 : str >= 88 ? 11 : str >= 80 ? 9 : str >= 70 ? 6 : str >= 55 ? 3 : 1;
  const is_ = intVal >= 95 ? 12 : intVal >= 88 ? 10 : intVal >= 80 ? 8 : intVal >= 70 ? 6 : intVal >= 55 ? 3 : 1;
  const attr = Math.min(25, Math.max(Math.max(fs, is_) * 2, fs + is_));

  let vers = 0;
  if ((str >= 80 && intVal >= 70) || (str >= 70 && intVal >= 80)) { vers += 3; badges.push("文武双全"); capTags.push("文武双全"); }
  else if (str >= 90) { vers += 2; badges.push("万人之敌"); }
  else if (intVal >= 90) { vers += 2; badges.push("算无遗策"); }

  const overall = Math.max(15, Math.min(100, late + kit + attr + vers));
  const [tier, tierBadge, tierColor, starRating, tacticalComment] =
    overall >= 88 ? ["SSS", "绝世·SSS", "#FFD700", 5.0, `终极名将！技能上限 Lv.${maxLv}，神技配置登峰造极。`]
    : overall >= 76 ? ["SS", "核心·SS", "#FF7A30", 4.5, `军团中坚砥柱！成长至 Lv.${maxLv}，攻守兼备。`]
    : overall >= 64 ? ["S", "中坚·S", "#3DA5D9", 4.0, `良才善战！成长至 Lv.${maxLv}，可独当一面。`]
    : overall >= 50 ? ["A", "平庸·A", "#A89E8C", 3.0, `前期过渡将领，技能止步 Lv.${maxLv}。`]
    : ["B", "驽钝·B", "#706657", 2.0, `潜质偏低，适合初期内政或守城。`];

  return {
    potential: {
      overallScore: overall, tier, tierBadge, tierColor, starRating, maxSkillLevel: maxLv,
      lateGameScore: late, skillKitScore: kit, attributeScore: attr, versatilityScore: vers,
      growthStage, growthComment, highlightBadges: badges.slice(0, 4), tacticalComment,
    },
    capabilityTags: Array.from(new Set(capTags)),
  };
}

function evaluateGeneralRatingWeb(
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

  // General skill score
  let generalSkillScore = 10;
  if (genSkills.length > 0) {
    const hasG = (kw: string) => genSkills.some((s) => s.skillName.includes(kw));
    let pts = Math.min(24, genSkills.length * 3);
    if (hasG("鬼哭神号") || hasG("天地无用")) pts += 32;
    else if (hasG("神鬼乱舞") || hasG("狂雷天牢") || hasG("天地狂雷") || hasG("黄龙天翔") || hasG("大地狂啸")) pts += 26;
    else if (["神火旋灯", "烈火旋灯", "神剑闪华", "炎龙怒涛", "炎龙杀阵", "火牛烈崩", "日月轮斩", "五岳华斩", "连弩狂涛"].some(hasG)) pts += 20;
    else if (genSkills.some((s) => s.level >= 30)) pts += 12;
    else pts += 5;

    let depth = 0;
    if (hasG("伏兵班阵") || hasG("后伏班阵")) depth += 18;
    else if (hasG("伏兵连阵") || hasG("后伏连阵") || hasG("后伏军阵")) depth += 15;
    else if (hasG("伏兵排阵") || hasG("后伏兵阵")) depth += 11;
    else if (hasG("伏兵") || hasG("后伏")) depth += 7;

    if (hasG("生疗术")) depth += 14;
    else if (hasG("体疗术") || hasG("回天术")) depth += 10;
    else if (hasG("命疗术")) depth += 6;

    const eliteKws = ["神鬼乱舞", "狂雷天牢", "天地狂雷", "烈火旋灯", "神火旋灯", "日月轮斩", "神剑闪华", "炎龙怒涛", "炎龙杀阵", "黄龙天翔", "大地狂啸", "神火怒张", "火牛烈崩", "分身斩", "剑轮舞", "连弩狂涛", "太极华阵", "龙炮灭杀", "三圣华斩", "五岳华斩", "五雷轰顶", "落日弓", "御飞刀"];
    const eliteHits = genSkills.filter((s) => eliteKws.some((k) => s.skillName.includes(k))).length;
    depth += Math.min(24, eliteHits * 7);
    depth += Math.min(12, genSkills.filter((s) => s.level >= 28).length * 4);
    generalSkillScore = Math.max(14, Math.min(100, pts + Math.min(44, depth)));
  }

  // Advisor skill score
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
    : ["C", "#988D7A"];

  const archetype =
    forceScore >= 85 && intellectScore >= 85 && totalSkillCount >= 14 ? "六边形战神"
    : intellectScore >= 90 && intellectScore >= forceScore + 12 ? "绝世奇谋军师"
    : forceScore >= 92 && forceScore >= intellectScore + 15 ? "无双破阵猛将"
    : forceScore >= 78 && intellectScore >= 78 ? "文武全才"
    : advisorSkillScore >= 78 && intellectScore >= forceScore ? "军团辅助核心"
    : generalSkillScore >= 78 && forceScore >= intellectScore ? "战场收割主力"
    : maxLv <= 28 && (forceScore >= 80 || intellectScore >= 80) ? "中期断档偏将"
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

function initCache() {
  if (cached) return cached;

  const skills: SkillInfo[] = [];
  const skillsByName = new Map<string, SkillInfo>();

  for (const r of rawGeneralSkills as any[]) {
    const name = toSimp(r.Name);
    const note = toSimp(r.Note || "");
    const known = SKILL_NOTES[name];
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
      damageDetail: known ? known[0] : `消耗 MP ${r.Mp} | 威力 ${r.Power} | 杀伤 ${r.Attack}`,
      description: known ? known[1] : `实战效果：${note || "武将战技"}。消耗 ${r.Mp} 点技力。`,
      effectTags: known ? known[2] : ["战场武将技"],
      masterCount: 0,
    };
    skills.push(info);
    skillsByName.set(name, info);
  }

  for (const r of rawAdvisorSkills as any[]) {
    const name = toSimp(r.Name);
    const known = SKILL_NOTES[name];
    const tierLabel = r.WiseLevel === 1 ? "初级" : r.WiseLevel === 2 ? "中级" : r.WiseLevel === 3 ? "高级" : "奇策";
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
      damageDetail: known ? known[0] : `${tierLabel}军师技 | 习得系数 ${r.Level}`,
      description: known ? known[1] : `战前军师计策（${tierLabel}），开战前由军师部署生效。`,
      effectTags: known ? known[2] : ["战前军师技"],
      masterCount: 0,
    };
    skills.push(info);
    skillsByName.set(name, info);
  }

  const generals: General[] = (rawGenerals as any[]).map((raw) => {
    const name = toSimp(raw.Name);
    const sealTier = raw.Str >= 95 ? "无双" : raw.Int >= 95 ? "谋主" : raw.Str >= 85 ? "良将" : raw.Int >= 85 ? "谋士" : raw.Str >= 70 ? "裨将" : "白身";
    const tree: SkillTreeNode[] = [
      ...(raw.GeneralSkillTree || []).map((gs: any) => {
        const sn = toSimp(gs.Name);
        const si = skillsByName.get(sn);
        return {
          level: gs.Level,
          skillId: gs.SkillId,
          skillName: sn,
          category: "general" as const,
          mpCost: si?.mpCost ?? 20,
          description: si?.description ?? "武将战技",
          damageDetail: si?.damageDetail ?? "",
        };
      }),
      ...(raw.AdvisorSkillTree || []).map((as_: any) => {
        const sn = toSimp(as_.Name);
        const si = skillsByName.get(sn);
        return {
          level: as_.Level,
          skillId: as_.SkillId + 1000,
          skillName: sn,
          category: "military" as const,
          mpCost: 0,
          description: si?.description ?? "战前军师技",
          damageDetail: si?.damageDetail ?? "",
        };
      }),
    ].sort((a, b) => a.level - b.level);

    const { potential, capabilityTags } = evaluatePotential(raw.Str, raw.Int, tree);
    const rating = evaluateGeneralRatingWeb(raw.Str, raw.Int, raw.BaseHp, raw.BaseMp, tree);
    return {
      id: raw.Sequence,
      name,
      traditionalName: raw.Name,
      pinyin: PINYIN_QUICK[name] ?? "",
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
      capabilityTags,
    };
  });

  const skillMasters = new Map<string, SkillMaster[]>();
  for (const g of generals) {
    for (const node of g.skillTree) {
      const arr = skillMasters.get(node.skillName) ?? [];
      arr.push({
        generalId: g.id,
        generalName: g.name,
        sealTier: g.sealTier,
        baseForce: g.baseForce,
        baseIntellect: g.baseIntellect,
        learnLevel: node.level,
        avatarUrl: g.avatarUrl,
        potentialTier: g.potential.tier,
      });
      skillMasters.set(node.skillName, arr);
    }
  }
  for (const [k, list] of skillMasters.entries()) {
    list.sort((a, b) => a.learnLevel - b.learnLevel || (b.baseForce + b.baseIntellect) - (a.baseForce + a.baseIntellect));
    const sk = skillsByName.get(k);
    if (sk) sk.masterCount = list.length;
  }

  const parseItems = (arr: any[], defCat: ItemCategory): ItemInfo[] =>
    arr.map((r) => {
      const name = toSimp(r.Name);
      const desc = toSimp(r.Description || "");
      let category: ItemCategory = defCat;
      if (r.Type === "JEWEL_WEAPON") category = "weapon";
      else if (r.Type === "JEWEL_HORSE") category = "horse";
      else if (r.Type === "JEWEL_THING") category = "book";
      else if (name.includes("兵符")) category = "troopSeal";
      else if (name.includes("阵法之书")) category = "formationBook";
      const labels: Record<ItemCategory, string> = {
        weapon: "武器", horse: "马匹", book: "书籍", troopSeal: "兵符", formationBook: "阵法书", treasure: "赏赐珍宝",
      };
      const specialEffect = desc.includes("无法退兵无效") ? "免疫无法退兵（必可安全撤退）"
        : r.Str > 0 ? `武力 +${r.Str}`
        : r.Int > 0 ? `智力 +${r.Int}`
        : r.Speed > 0 ? `速度 +${r.Speed}`
        : r.MaxHp > 0 ? `体力上限 +${r.MaxHp}`
        : r.MaxMp > 0 ? `技力上限 +${r.MaxMp}`
        : r.Loyal > 0 ? `忠诚度 +${r.Loyal}`
        : desc;
      return {
        id: r.Sequence, name, category, categoryLabel: labels[category], reqLevel: r.Level,
        strBonus: r.Str, intBonus: r.Int, speedBonus: r.Speed, hpBonus: r.MaxHp, mpBonus: r.MaxMp, loyalBonus: r.Loyal,
        description: desc, specialEffect,
      };
    });

  const items = [
    ...parseItems(rawWeapons as any[], "weapon"),
    ...parseItems(rawHorses as any[], "horse"),
    ...parseItems(rawBooks as any[], "book"),
    ...parseItems(rawJewelry as any[], "treasure"),
  ];

  const formations: FormationInfo[] = (rawFormationsRoot as any).formations.map((f: any) => ({
    ...f,
    shortName: f.name.replace("阵", ""),
    group: f.centerGravity.includes("平头阵") ? "平头阵" : f.centerGravity.includes("凹头阵") ? "凹头阵" : "尖头阵",
    advantageMatrix: FORMATION_MATRIX[f.name] ?? {},
  }));

  const troops: TroopCounterInfo[] = (rawFormationsRoot as any).troopCounters.map((t: any) => ({
    ...t,
    shortName: t.troopName.replace("兵", "").replace("贼", ""),
    categoryName: t.category === 1 ? "长兵器" : t.category === 2 ? "短兵器" : t.category === 3 ? "远程兵" : "特种兵",
    categoryColor: t.category === 1 ? "#4A90E2" : t.category === 2 ? "#E06A3B" : t.category === 3 ? "#48C774" : "#D4A359",
  }));

  let squads: Squad[] = [];
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) squads = JSON.parse(saved);
  } catch { /* ignore */ }
  if (!squads.length) {
    squads = makeDefaultSquads(generals);
  }

  cached = { generals, skills, skillMasters, items, formations, troops, squads };
  return cached;
}

function makeDefaultSquads(generals: General[]): Squad[] {
  const byName = new Map(generals.map((g) => [g.name, g]));
  const build = (id: string, name: string, names: string[], formationId: number, notes: string, tags: string[]): Squad => {
    const members = names.map((n) => byName.get(n)).filter(Boolean).map((g) => ({
      generalId: g!.id, weaponId: null, horseId: null, bookId: null, roleNote: "",
    }));
    return { id, name, leaderId: members[0]?.generalId ?? null, members, formationId, notes, tags };
  };
  return [
    build("sq-wuhu", "蜀汉·五虎上将", ["关羽", "张飞", "赵云", "马超", "黄忠"], 3, "天下至强武力突击集团，关张赵神鬼破阵。", ["武力突击", "蜀汉名将"]),
    build("sq-wolong", "卧龙凤雏·奇门神机", ["诸葛亮", "庞统", "姜维", "魏延", "徐庶"], 5, "恢复技力、伏兵班阵、天地无用全覆盖。", ["军师奇谋", "终极全能"]),
    build("sq-wuzi", "魏武·五子良将", ["张辽", "乐进", "于禁", "张郃", "徐晃"], 1, "攻守兼备的魏武前锋主力。", ["攻守均衡", "魏国名将"]),
    build("sq-dongwu", "江东·周郎火神", ["周瑜", "陆逊", "吕蒙", "太史慈", "甘宁"], 4, "烈火旋灯、绝命弓矢与军师恢复技力兼备。", ["火攻清兵", "东吴都督"]),
    build("sq-lvbu", "天下无双·飞将鬼神", ["吕布", "张辽", "高顺", "陈宫", "貂蝉"], 8, "神鬼乱舞极限斩将，陈宫貂蝉补足谋略续航。", ["单挑斩将", "群雄精锐"]),
  ];
}

function analyzeSquadWeb(squad: Squad, generals: General[], items: ItemInfo[]): SquadAnalysis {
  const gMap = new Map(generals.map((g) => [g.id, g]));
  const iMap = new Map(items.map((i) => [i.id, i]));
  const members: SquadMemberResolved[] = [];

  for (const slot of squad.members) {
    const g = gMap.get(slot.generalId);
    if (!g) continue;
    const weapon = slot.weaponId ? iMap.get(slot.weaponId) ?? null : null;
    const horse = slot.horseId ? iMap.get(slot.horseId) ?? null : null;
    const book = slot.bookId ? iMap.get(slot.bookId) ?? null : null;
    const eq = [weapon, horse, book].filter(Boolean) as ItemInfo[];
    members.push({
      slot, general: g, weapon, horse, book,
      effectiveForce: g.baseForce + eq.reduce((s, i) => s + i.strBonus, 0),
      effectiveIntellect: g.baseIntellect + eq.reduce((s, i) => s + i.intBonus, 0),
      effectiveHp: g.baseHp + eq.reduce((s, i) => s + i.hpBonus, 0),
      effectiveMp: g.baseMp + eq.reduce((s, i) => s + i.mpBonus, 0),
      speedBonus: eq.reduce((s, i) => s + i.speedBonus, 0),
    });
  }

  if (!members.length) {
    return {
      squad, members, totalForce: 0, avgForce: 0, totalIntellect: 0, avgIntellect: 0, avgPotential: 0,
      synergyScore: 0, synergyGrade: "未成军", synergyColor: "#706657",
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
  const avgPotential = Math.round((members.reduce((s, m) => s + m.general.potential.overallScore, 0) / members.length) * 10) / 10;

  const prov = (fn: (n: string) => boolean) =>
    members.filter((m) => m.general.skillTree.some((s) => fn(s.skillName))).map((m) => m.general.name);

  const ambush = prov((n) => n.includes("伏兵") || n.includes("后伏"));
  const hp = prov((n) => n.includes("生疗") || n.includes("体疗") || n.includes("命疗") || n.includes("恢复体力") || n.includes("增加体力"));
  const mp = prov((n) => n.includes("恢复技力") || n.includes("增加技力") || n.includes("保留气力"));
  const aoe = prov((n) => ["鬼哭神号", "天地无用", "狂雷天牢", "天地狂雷", "烈火旋灯", "神火旋灯", "神剑闪华", "黄龙天翔"].some((k) => n.includes(k)));
  const duel = prov((n) => ["神鬼乱舞", "鬼哭神号", "落日弓", "落月弓", "御飞刀"].some((k) => n.includes(k)));
  const tactics = prov((n) => ["金蝉脱壳", "封武将技", "十面埋伏", "离间计", "后选出阵"].some((k) => n.includes(k)));

  const coverage: CoverageItem[] = [
    { key: "ambush", label: "伏兵奇袭", covered: ambush.length > 0, providers: ambush },
    { key: "mp_regen", label: "技力续航", covered: mp.length > 0, providers: mp },
    { key: "hp_regen", label: "体力恢复", covered: hp.length > 0, providers: hp },
    { key: "god_aoe", label: "清兵大招", covered: aoe.length > 0, providers: aoe },
    { key: "duel", label: "单挑斩将", covered: duel.length > 0, providers: duel },
    { key: "tactics", label: "战略奇谋", covered: tactics.length > 0, providers: tactics },
  ];

  let score = 0;
  score += avgForce >= 90 ? 26 : avgForce >= 80 ? 18 : avgForce >= 70 ? 10 : 0;
  score += avgIntellect >= 90 ? 26 : avgIntellect >= 80 ? 20 : avgIntellect >= 70 ? 14 : avgIntellect >= 60 ? 8 : 0;
  if (Math.max(avgForce, avgIntellect) >= 88) score += 8;
  if (ambush.length) score += 16;
  if (mp.length) score += 14;
  if (hp.length) score += 10;
  if (aoe.length) score += 10;
  if (duel.length) score += 6;
  if (tactics.length) score += 6;
  score += avgPotential >= 85 ? 10 : avgPotential >= 75 ? 6 : 0;
  const synergyScore = Math.max(10, Math.min(100, score));

  const [synergyGrade, synergyColor, synergyComment] =
    synergyScore >= 88 ? ["无双·SSS", "#FFD700", "绝顶神兵梯队：攻防、伏兵与技力续航浑然一体，横扫千军。"]
    : synergyScore >= 74 ? ["精锐·SS", "#FF7A30", "铁血主力阵容：战力均衡且核心战技齐备，攻坚破城首选。"]
    : synergyScore >= 56 ? ["中坚·S", "#3DA5D9", "扎实中坚梯队：适合驻防要冲或协同主力双线推进。"]
    : ["辅翼·A", "#A89E8C", "常规守备连队：核心神技略有欠缺，建议补入军师或伏兵将领。"];

  const suggestions: string[] = [];
  if (members.length < 5) suggestions.push(`当前编队 ${members.length}/5 人，还可继续征召 ${5 - members.length} 位将领补强阵容。`);
  if (!mp.length) suggestions.push("缺少「恢复技力」军师，连战易蓝量吃紧（推荐：诸葛亮、郭嘉、司马懿、庞统、周瑜）。");
  if (!ambush.length) suggestions.push("缺少「伏兵系」武将，阵地战兵力反制较弱（推荐：诸葛亮、姜维、陆逊、张辽、甘宁）。");
  if (!hp.length) suggestions.push("缺少「体疗/生疗/恢复体力」续航，持续单挑容错较低。");
  if (!suggestions.length) suggestions.push("阵容六维战技全部覆盖，无明显短板！");

  return { squad, members, totalForce, avgForce, totalIntellect, avgIntellect, avgPotential, synergyScore, synergyGrade, synergyColor, synergyComment, coverage, suggestions };
}

function saveLocal(squads: Squad[]) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(squads)); } catch { /* ignore */ }
}

export const webFallbackApi = {
  async getBootstrapData(): Promise<EncyclopediaSnapshot> {
    const db = initCache();
    return {
      platform: window.innerWidth < 840 ? "mobile" : "desktop",
      os: "web-preview",
      generals: db.generals,
      skills: db.skills,
      items: db.items,
      formations: db.formations,
      troops: db.troops,
      squads: db.squads.map((s) => analyzeSquadWeb(s, db.generals, db.items)),
    };
  },

  async queryGenerals(query: GeneralFilterQuery): Promise<General[]> {
    const db = initCache();
    const searchQ = toSimp((query.search || "").trim()).toLowerCase();
    const skillQ = toSimp((query.requiredSkill || "").trim()).toLowerCase();

    const filtered = db.generals.filter((g) => {
      if (searchQ) {
        const hit = g.name.toLowerCase().includes(searchQ)
          || g.traditionalName.toLowerCase().includes(searchQ)
          || g.pinyin.toLowerCase().includes(searchQ)
          || g.skillTree.some((s) => s.skillName.toLowerCase().includes(searchQ));
        if (!hit) return false;
      }
      if (query.sealTiers.length && !query.sealTiers.includes(g.sealTier)) return false;
      if (query.potentialTiers.length && !query.potentialTiers.includes(g.potential.tier)) return false;
      if (query.growthStages.length && !query.growthStages.includes(g.potential.growthStage)) return false;
      if (query.capabilityTags.length) {
        const ok = query.matchAllTags
          ? query.capabilityTags.every((t) => g.capabilityTags.includes(t))
          : query.capabilityTags.some((t) => g.capabilityTags.includes(t));
        if (!ok) return false;
      }
      if (skillQ && !g.skillTree.some((s) => s.skillName.toLowerCase().includes(skillQ))) return false;
      if (query.minForce != null && g.baseForce < query.minForce) return false;
      if (query.maxForce != null && g.baseForce > query.maxForce) return false;
      if (query.minIntellect != null && g.baseIntellect < query.minIntellect) return false;
      if (query.maxIntellect != null && g.baseIntellect > query.maxIntellect) return false;
      if (query.minMaxSkillLevel != null && g.potential.maxSkillLevel < query.minMaxSkillLevel) return false;
      if (query.minTotalSkills != null && g.rating.totalSkillCount < query.minTotalSkills) return false;
      if (query.minRating != null && g.rating.overallScore < query.minRating) return false;
      return true;
    });

    const dir = query.sortAsc ? 1 : -1;
    filtered.sort((a, b) => {
      let diff = 0;
      switch (query.sortBy) {
        case "rating": diff = a.rating.overallScore - b.rating.overallScore; break;
        case "generalSkill": diff = a.rating.generalSkillScore - b.rating.generalSkillScore; break;
        case "advisorSkill": diff = a.rating.advisorSkillScore - b.rating.advisorSkillScore; break;
        case "skillCount": diff = a.rating.totalSkillCount - b.rating.totalSkillCount; break;
        case "force": diff = a.baseForce - b.baseForce; break;
        case "intellect": diff = a.baseIntellect - b.baseIntellect; break;
        case "total": diff = (a.baseForce + a.baseIntellect) - (b.baseForce + b.baseIntellect); break;
        case "maxSkillLevel": diff = a.potential.maxSkillLevel - b.potential.maxSkillLevel; break;
        case "hp": diff = a.baseHp - b.baseHp; break;
        case "mp": diff = a.baseMp - b.baseMp; break;
        case "id": diff = a.id - b.id; break;
        default: diff = a.potential.overallScore - b.potential.overallScore; break;
      }
      if (diff !== 0) return diff * dir;
      return (b.baseForce + b.baseIntellect) - (a.baseForce + a.baseIntellect) || a.id - b.id;
    });
    return filtered;
  },

  async getSkillMasters(skillName: string): Promise<SkillMaster[]> {
    const db = initCache();
    return db.skillMasters.get(toSimp(skillName.trim())) ?? [];
  },

  async listSquads(): Promise<SquadAnalysis[]> {
    const db = initCache();
    return db.squads.map((s) => analyzeSquadWeb(s, db.generals, db.items));
  },

  async saveSquad(squad: Squad): Promise<SquadAnalysis> {
    const db = initCache();
    const clean: Squad = {
      ...squad,
      id: squad.id?.trim() || `sq-${Date.now()}`,
      members: squad.members.slice(0, 5),
    };
    const idx = db.squads.findIndex((s) => s.id === clean.id);
    if (idx >= 0) db.squads[idx] = clean;
    else db.squads.push(clean);
    saveLocal(db.squads);
    return analyzeSquadWeb(clean, db.generals, db.items);
  },

  async deleteSquad(squadId: string): Promise<boolean> {
    const db = initCache();
    const before = db.squads.length;
    db.squads = db.squads.filter((s) => s.id !== squadId);
    saveLocal(db.squads);
    return db.squads.length !== before;
  },

  async resetDefaultSquads(): Promise<SquadAnalysis[]> {
    const db = initCache();
    db.squads = makeDefaultSquads(db.generals);
    saveLocal(db.squads);
    return db.squads.map((s) => analyzeSquadWeb(s, db.generals, db.items));
  },
};
