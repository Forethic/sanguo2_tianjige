use crate::models::{CultivationProfile, GeneralPotential, SkillCategory, SkillTreeNode};

/// Evaluates a general's cultivation potential and tactical capability tags
/// strictly aligned with authentic Sanguo2 `GeneralSkills.json` and `AdvisorSkills.json`.
pub fn evaluate_potential(
    base_force: u8,
    base_intellect: u8,
    skill_tree: &[SkillTreeNode],
) -> (GeneralPotential, Vec<String>) {
    let max_skill_level = skill_tree.iter().map(|s| s.level).max().unwrap_or(1);
    let mut badges: Vec<String> = Vec::new();
    let mut cap_tags: Vec<String> = Vec::new();

    // 1. Late-game ceiling score (0..=35)
    let (mut late_game_score, growth_stage, growth_comment) = if max_skill_level >= 40 {
        badges.push("Lv.40+绝学".to_string());
        cap_tags.push("终极成长".to_string());
        (
            32,
            "大后期绝顶",
            format!("终极成长：技能上限高达 Lv.{}，大后期觉醒终极神技，群英巅峰。", max_skill_level),
        )
    } else if max_skill_level >= 36 {
        badges.push("后期栋梁".to_string());
        (
            26,
            "后期栋梁",
            format!("持久成长：最高技能达 Lv.{}，中后期持续提升战力。", max_skill_level),
        )
    } else if max_skill_level >= 30 {
        (
            18,
            "中坚主力",
            format!("稳健成长：技能成长至 Lv.{}，实战主力骨干。", max_skill_level),
        )
    } else if max_skill_level >= 26 {
        badges.push("Lv.28停滞".to_string());
        (
            9,
            "中期停滞",
            format!("中期断档：技能于 Lv.{} 封顶（28级前后无新技能），后期培养潜力偏低。", max_skill_level),
        )
    } else {
        badges.push("早期封顶".to_string());
        (
            3,
            "早期封顶",
            format!("早期封顶：最高技能仅 Lv.{}，前期过渡适用。", max_skill_level),
        )
    };

    let total_skills_bonus = ((skill_tree.len() as i32) / 4).min(3);
    late_game_score = (late_game_score + total_skills_bonus).min(35);

    // 2. Core skill kit quality (0..=35), respecting SkillCategory!
    let has_gen = |kw: &str| {
        skill_tree
            .iter()
            .any(|s| s.category == SkillCategory::General && s.skill_name.contains(kw))
    };
    let has_adv = |kw: &str| {
        skill_tree
            .iter()
            .any(|s| s.category == SkillCategory::Military && s.skill_name.contains(kw))
    };
    let mut skill_kit_score = 0;

    // Authentic Sanguo2 ambush hierarchy: 伏兵连阵/后伏军阵/后伏兵阵 > 伏兵排阵/伏兵班阵/后伏连兵/伏兵组阵
    let has_ambush_major = has_gen("伏兵连阵") || has_gen("后伏军阵") || has_gen("后伏兵阵");
    let has_ambush_minor = has_gen("伏兵") || has_gen("后伏");
    if has_ambush_major {
        skill_kit_score += 14;
        badges.push("精锐伏兵".to_string());
        cap_tags.push("伏兵系".to_string());
    } else if has_ambush_minor {
        skill_kit_score += 10;
        badges.push("伏兵奇袭".to_string());
        cap_tags.push("伏兵系".to_string());
    }

    // Authentic Sanguo2 healing skills: 回天术 (R060), 命疗术 (R001), 恢复体力, 增加体力
    if has_gen("回天术") || has_adv("恢复体力(高)") {
        skill_kit_score += 11;
        badges.push("回天续航".to_string());
        cap_tags.push("恢复体力".to_string());
    } else if has_gen("命疗术") || has_adv("恢复体力") || has_adv("增加体力") {
        skill_kit_score += 7;
        badges.push("体力续航".to_string());
        cap_tags.push("恢复体力".to_string());
    }

    if has_adv("恢复技力") {
        skill_kit_score += 11;
        badges.push("技力源泉".to_string());
        cap_tags.push("恢复技力".to_string());
    } else if has_adv("增加技力(高)") || has_adv("保留气力") || has_adv("快速集气") {
        skill_kit_score += 6;
        badges.push("法力聚气".to_string());
    }

    if has_adv("快速集气") {
        cap_tags.push("快速集气".to_string());
    }
    if has_adv("保留气力") {
        cap_tags.push("保留气力".to_string());
    }

    // Decouple capability tags from mutually exclusive scoring so legends with BOTH
    // 鬼哭神号/天地无用 AND 烈火旋灯/狂雷天牢/神鬼乱舞 receive BOTH tags!
    let has_ultimate = has_gen("鬼哭神号") || has_gen("天地无用");
    let has_top_combat = has_gen("狂雷天牢")
        || has_gen("神鬼乱舞")
        || has_gen("烈火旋灯")
        || has_gen("炎龙绝杀")
        || has_gen("黄龙天翔")
        || has_gen("大地狂啸")
        || has_gen("冰岚刃舞");
    let has_aoe_wipe = has_gen("神火怒张")
        || has_gen("神火旋张")
        || has_gen("炎龙杀阵")
        || has_gen("炎龙怒涛")
        || has_gen("分身斩")
        || has_gen("剑轮舞")
        || has_gen("神剑闪华");

    if has_ultimate {
        skill_kit_score += 12;
        badges.push("灭世神技".to_string());
        cap_tags.push("终极必杀".to_string());
    } else if has_top_combat {
        skill_kit_score += 9;
        badges.push("强控清兵".to_string());
    } else if has_aoe_wipe {
        skill_kit_score += 6;
        badges.push("横扫千军".to_string());
    }

    if has_top_combat || has_aoe_wipe {
        cap_tags.push("强控清兵".to_string());
    }

    if has_adv("金蝉脱壳") {
        skill_kit_score += 6;
        badges.push("绝命脱壳".to_string());
        cap_tags.push("金蝉脱壳".to_string());
    }
    if has_adv("离间计") {
        skill_kit_score += 5;
        badges.push("离间策反".to_string());
        cap_tags.push("离间计".to_string());
    }
    if has_adv("封武将技") {
        skill_kit_score += 6;
        badges.push("封印奇谋".to_string());
        cap_tags.push("封武将技".to_string());
    }
    if has_adv("十面埋伏") || has_adv("劝降") {
        cap_tags.push("捕将劝降".to_string());
    }
    if has_adv("增加经验") {
        cap_tags.push("练级辅助".to_string());
    }
    if has_adv("强化士兵") || has_adv("强化武将") {
        cap_tags.push("强化增益".to_string());
    }

    skill_kit_score = skill_kit_score.min(35);

    // 3. Base attributes score (0..=25)
    let force_score = match base_force {
        95..=u8::MAX => 13,
        88..=94 => 11,
        80..=87 => 9,
        70..=79 => 6,
        55..=69 => 3,
        _ => 1,
    };
    let int_score = match base_intellect {
        95..=u8::MAX => 12,
        88..=94 => 10,
        80..=87 => 8,
        70..=79 => 6,
        55..=69 => 3,
        _ => 1,
    };
    let dominant_score = force_score.max(int_score) * 2;
    let combined_score = force_score + int_score;
    let attribute_score = dominant_score.max(combined_score).min(25);

    // 4. Versatility score (0..=5, all 5 points reachable)
    let mut versatility_score = 0;
    if (base_force >= 80 && base_intellect >= 70) || (base_force >= 70 && base_intellect >= 80) {
        versatility_score += 3;
        badges.push("文武双全".to_string());
        cap_tags.push("文武双全".to_string());
    } else if base_force >= 90 {
        versatility_score += 2;
        badges.push("万人之敌".to_string());
    } else if base_intellect >= 90 {
        versatility_score += 2;
        badges.push("算无遗策".to_string());
    }
    if skill_tree.len() >= 14 {
        versatility_score += 2;
    } else if skill_tree.len() >= 11 {
        versatility_score += 1;
    }
    versatility_score = versatility_score.min(5);

    let overall_score = (late_game_score + skill_kit_score + attribute_score + versatility_score)
        .clamp(15, 100);

    let (tier, tier_badge, tier_color, star_rating, tactical_comment) = if overall_score >= 88 {
        (
            "SSS",
            "绝世·SSS",
            "#FFD700",
            5.0,
            format!("终极名将！技能上限 Lv.{}，神技配置登峰造极，定国安邦之柱石。", max_skill_level),
        )
    } else if overall_score >= 76 {
        (
            "SS",
            "核心·SS",
            "#FF8547",
            4.5,
            format!("军团中坚砥柱！成长至 Lv.{}，攻守兼备，征战破城核心主力。", max_skill_level),
        )
    } else if overall_score >= 64 {
        (
            "S",
            "中坚·S",
            "#4DB2F0",
            4.0,
            format!("良才善战！技能实用且成长至 Lv.{}，可独当一面或任精锐副将。", max_skill_level),
        )
    } else if overall_score >= 50 {
        (
            "A",
            "平庸·A",
            "#C5B9A3",
            3.0,
            format!("前期过渡将领。技能止步 Lv.{}，宜于守备城池或二线策应。", max_skill_level),
        )
    } else {
        (
            "B",
            "驽钝·B",
            "#A39683",
            2.0,
            format!("潜质偏低。技能上限仅 Lv.{}，适合初期巡城运粮或内政搜索。", max_skill_level),
        )
    };

    badges.truncate(4);
    cap_tags.sort();
    cap_tags.dedup();

    (
        GeneralPotential {
            overall_score,
            tier: tier.to_string(),
            tier_badge: tier_badge.to_string(),
            tier_color: tier_color.to_string(),
            star_rating,
            max_skill_level,
            late_game_score,
            skill_kit_score,
            attribute_score,
            versatility_score,
            growth_stage: growth_stage.to_string(),
            growth_comment,
            highlight_badges: badges,
            tactical_comment,
        },
        cap_tags,
    )
}

/// Evaluates actionable cultivation value (0..=100) and practical 5-tier assignment:
/// S (必练核心) / A (主力培养) / B_ADV (军师专精) / B (前期过渡) / C (后方看家).
///
/// Uses an explicit dual-track bracket model aligned with Sanguo2 veteran intuition:
/// 1) Warrior track (initial Force brackets):
///    - Force 95..=100 -> S (武95+ 绝世猛将)
///    - Force 90..=94  -> A (武90-94 一流虎将)
///    - Force 85..=89  -> A (武85-89 精锐猛将)
///    - Force 80..=84  -> A (武80-84 准主力将)
///    - Force 75..=79  -> B (武75-79 过渡将领)
/// 2) Advisor track (Intellect >= 80 && Intellect > Force, tiered by advisor skills + final general skill):
///    - T0 advisor skill + T0 final general skill -> S (文武统帅 / 绝顶军师)
///    - T0 advisor skill (without T0 final skill) -> B_ADV (核心军师)
///    - T1 practical advisor skill (incl. 鲁肃/张昭/荀攸) -> B_ADV (辅助军师)
/// 3) Utility fallback & Rear keeper:
///    - Force < 75 with signature ambush/heal/advisor utility -> B (特技过渡)
///    - Remainder -> C (后方看家)
pub fn evaluate_cultivation(
    base_force: u8,
    base_intellect: u8,
    base_hp: u16,
    base_mp: u16,
    skill_tree: &[SkillTreeNode],
) -> CultivationProfile {
    const T0_ADVISOR_SKILLS: &[&str] = &[
        "恢复技力(高)", "恢复技力(中)", "恢复体力(高)", "封武将技", "十面埋伏", "金蝉脱壳",
    ];
    const T1_ADVISOR_SKILLS: &[&str] = &[
        "恢复技力(初)", "恢复体力(中)", "恢复体力(初)", "增加技力(高)", "增加体力(高)",
        "离间计(高)", "保留气力(高)", "快速集气(高)", "减缓集气(高)", "强化武将(高)",
        "强化士兵(高)", "混乱敌军(高)", "增加经验(高)",
    ];
    const T0_FINAL_GEN_SKILLS: &[&str] = &[
        "鬼哭神号", "天地无用", "狂雷天牢", "炎龙绝杀", "大地狂啸", "炎墙烈烧",
        "五雷轰顶", "神鬼乱舞", "十面埋伏", "后伏军阵", "伏兵连阵", "炬石炼狱",
        "神火怒张", "火牛烈崩", "五岳华斩", "冰岚刃舞", "日月轮斩",
    ];
    const UTILITY_B_GEN_SKILLS: &[&str] = &[
        "回天术", "伏兵连阵", "后伏军阵", "伏兵排阵", "后伏兵阵",
    ];
    const STRONG_GENERAL_SKILLS: &[&str] = &[
        "伏兵排阵", "伏兵班阵", "伏兵组阵", "后伏兵阵", "后伏连兵", "命疗术",
        "烈火旋灯", "神火旋张", "炎龙杀阵", "炎龙怒涛", "五雷轰顶", "雷光焦狱",
        "日月轮斩", "三圣华斩", "分身斩", "神剑闪", "地泉鲸浪", "龙炮灭杀",
        "火牛群舞", "茅刺遍地", "生死门", "八卦奇阵", "炬石轰", "连弩狂涛",
        "连弩激射", "落日弓", "剑轮舞", "集火柱", "八门金锁", "三日月斩", "冰柱群锋",
    ];
    const STRONG_ADVISOR_SKILLS: &[&str] = &[
        "恢复技力(中)", "恢复技力(初)", "恢复体力(中)", "恢复体力(初)",
        "保留气力(中)", "快速集气(中)", "减缓集气(中)", "离间计(中)",
        "增加技力(中)", "增加体力(中)", "增加经验(中)", "后选出阵", "乱阵",
    ];

    let max_skill_level = skill_tree.iter().map(|s| s.level).max().unwrap_or(1);
    let gen_skills: Vec<&SkillTreeNode> = skill_tree
        .iter()
        .filter(|s| s.category == SkillCategory::General)
        .collect();
    let adv_skills: Vec<&SkillTreeNode> = skill_tree
        .iter()
        .filter(|s| s.category == SkillCategory::Military)
        .collect();
    let gen_cnt = gen_skills.len() as i32;
    let adv_cnt = adv_skills.len() as i32;
    let total_skills = gen_cnt + adv_cnt;

    let final_gen_name = gen_skills
        .iter()
        .max_by_key(|s| s.level)
        .map(|s| s.skill_name.as_str())
        .unwrap_or("无");

    let mut ultimate_skills: Vec<String> = Vec::new();
    let mut ult_gen_count = 0i32;
    let mut ult_adv_count = 0i32;
    let mut strong_gen_count = 0i32;
    let mut strong_adv_count = 0i32;

    for node in skill_tree {
        if node.is_ultimate {
            if !ultimate_skills.contains(&node.skill_name) {
                ultimate_skills.push(node.skill_name.clone());
            }
            match node.category {
                SkillCategory::General => ult_gen_count += 1,
                SkillCategory::Military => ult_adv_count += 1,
            }
        } else {
            match node.category {
                SkillCategory::General => {
                    if STRONG_GENERAL_SKILLS.contains(&node.skill_name.as_str()) {
                        strong_gen_count += 1;
                    }
                }
                SkillCategory::Military => {
                    if STRONG_ADVISOR_SKILLS.contains(&node.skill_name.as_str()) {
                        strong_adv_count += 1;
                    }
                }
            }
        }
    }

    let has_gen = |kw: &str| gen_skills.iter().any(|s| s.skill_name.contains(kw));
    let has_adv = |kw: &str| adv_skills.iter().any(|s| s.skill_name.contains(kw));

    let t0_adv_hits: Vec<&str> = adv_skills
        .iter()
        .filter(|s| T0_ADVISOR_SKILLS.iter().any(|kw| s.skill_name.contains(kw)))
        .map(|s| s.skill_name.as_str())
        .collect();
    let has_t0_adv = !t0_adv_hits.is_empty();
    let has_t1_adv = adv_skills
        .iter()
        .any(|s| T1_ADVISOR_SKILLS.iter().any(|kw| s.skill_name.contains(kw)));
    let has_t0_gen = gen_skills
        .iter()
        .any(|s| T0_FINAL_GEN_SKILLS.iter().any(|kw| s.skill_name.contains(kw)));
    let has_util_gen = gen_skills
        .iter()
        .any(|s| UTILITY_B_GEN_SKILLS.iter().any(|kw| s.skill_name.contains(kw)));

    // Dimension sub-scores (kept for radar/compare breakdown)
    let has_supreme = has_gen("鬼哭神号") || has_gen("天地无用");
    let mut g_pts = ((ult_gen_count * 9).min(18) as f64)
        + ((strong_gen_count as f64) * 3.5).min(14.0);
    if has_gen("伏兵") || has_gen("后伏") {
        g_pts += 4.0;
    }
    if has_gen("回天术") {
        g_pts += 3.0;
    } else if has_gen("命疗术") {
        g_pts += 2.0;
    }

    let mut a_pts = ((ult_adv_count * 7).min(18) as f64)
        + ((strong_adv_count * 3).min(10) as f64);
    if has_adv("恢复技力") {
        a_pts += 5.0;
    }
    if has_adv("十面埋伏") || has_adv("封武将技") || has_adv("恢复体力(高)") {
        a_pts += 4.0;
    }

    let skill_value_score = ((g_pts.max(a_pts) + g_pts.min(a_pts) * 0.45).round() as i32
        + if has_supreme { 14 } else { 0 })
        .clamp(0, 40);

    let level_pts = match max_skill_level {
        40..=u8::MAX => 16,
        36..=39 => 14,
        32..=35 => 10,
        29..=31 => 6,
        26..=28 => 2,
        _ => 0,
    };
    let spec_slots = gen_cnt.max(adv_cnt);
    let mut slot_pts = match spec_slots {
        8..=i32::MAX => 7,
        7 => 6,
        6 => 4,
        5 => 2,
        _ => 0,
    };
    if total_skills >= 13 {
        slot_pts += 2;
    } else if total_skills >= 10 {
        slot_pts += 1;
    }
    let growth_value_score = (level_pts + slot_pts).clamp(0, 25);

    let f = base_force as f64;
    let i = base_intellect as f64;
    let warrior_stat = f * 0.24 + ((base_hp.saturating_sub(72) as f64) * 0.25).min(3.0);
    let advisor_stat = i * 0.23 + ((base_mp.saturating_sub(32) as f64) * 0.25).min(3.0);
    let dual_stat = (f + i) * 0.13;
    let stat_value_score = warrior_stat
        .max(advisor_stat)
        .max(dual_stat)
        .round()
        .clamp(4.0, 25.0) as i32;

    let mut utility = 0i32;
    if base_force >= 95 || (base_intellect >= 90 && has_t0_adv && has_t0_gen) {
        utility += 5;
    } else if base_force >= 85 || has_t0_adv {
        utility += 3;
    } else if base_force >= 80 || has_t1_adv {
        utility += 2;
    }
    let has_ambush = has_gen("伏兵") || has_gen("后伏");
    let has_sustain = has_gen("回天术")
        || has_gen("命疗术")
        || has_adv("恢复体力")
        || has_adv("恢复技力");
    if has_ambush && has_sustain {
        utility += 4;
    } else if ult_gen_count > 0 && ult_adv_count > 0 {
        utility += 3;
    } else if ult_gen_count > 0 || ult_adv_count > 0 {
        utility += 2;
    }
    let utility_value_score = utility.clamp(0, 10);

    // Explicit dual-track bracket classification & monotonic score banding
    let is_advisor_track = base_intellect >= 80 && base_intellect > base_force;
    let warrior_kit_bonus = (if has_t0_gen { 1 } else { 0 })
        + (if has_ambush || has_t0_adv || max_skill_level >= 37 { 1 } else { 0 });

    let (tier, tier_label, bracket_label, tier_color, value_score, role_advice) =
        if base_force >= 95 {
            let bonus = (if has_supreme { 3 } else if has_t0_gen { 2 } else { 0 })
                + (if base_intellect >= 80 { 2 } else if has_ambush { 1 } else { 0 });
            let score = (91 + (base_force - 95) as i32 + bonus).clamp(91, 100);
            (
                "S",
                "必练核心",
                "武95+ 绝世猛将",
                "#FFD700",
                score,
                format!(
                    "武力 {} 跻身 95+ 绝世猛将档（8技满槽·终技【{}】Lv.{}），无条件投入最高经验与神兵担纲一队核心。",
                    base_force, final_gen_name, max_skill_level
                ),
            )
        } else if is_advisor_track && has_t0_adv && has_t0_gen {
            let is_commander = base_force >= 80;
            let bracket = if is_commander { "文武统帅" } else { "绝顶军师" };
            let int_bonus = ((base_intellect.saturating_sub(88) as i32) / 2).clamp(0, 6);
            let kit_bonus = (if has_supreme { 3 } else { 1 })
                + (if t0_adv_hits.len() >= 2 { 2 } else { 0 })
                + (if is_commander { 2 } else { 0 });
            let score = (88 + int_bonus + kit_bonus).clamp(88, 99);
            let adv_summary = t0_adv_hits.iter().take(2).copied().collect::<Vec<_>>().join("、");
            (
                "S",
                "必练核心",
                bracket,
                "#FFD700",
                score,
                format!(
                    "智力 {} 手握核心军师技【{}】且终技觉醒【{}】（Lv.{}），兼顾中军续航/奇谋与前线清场，必练核心。",
                    base_intellect, adv_summary, final_gen_name, max_skill_level
                ),
            )
        } else if base_force >= 90 {
            let score = (80 + (base_force - 90) as i32 + warrior_kit_bonus).clamp(80, 86);
            (
                "A",
                "主力培养",
                "武90-94 一流虎将",
                "#FF8547",
                score,
                format!(
                    "武力 {} 属 90–94 一流虎将档（终技【{}】Lv.{}），前线破阵斩将主力，值得长期重点培养。",
                    base_force, final_gen_name, max_skill_level
                ),
            )
        } else if base_force >= 85 {
            let score = (73 + (base_force - 85) as i32 + warrior_kit_bonus).clamp(73, 79);
            (
                "A",
                "主力培养",
                "武85-89 精锐猛将",
                "#FF8547",
                score,
                format!(
                    "武力 {} 属 85–89 精锐猛将档（终技【{}】Lv.{}），可稳定编入主力军团担纲前锋或强力副将。",
                    base_force, final_gen_name, max_skill_level
                ),
            )
        } else if base_force >= 80 {
            let score = (66 + (base_force - 80) as i32 + warrior_kit_bonus).clamp(66, 72);
            (
                "A",
                "主力培养",
                "武80-84 准主力将",
                "#FF8547",
                score,
                format!(
                    "武力 {} 跨过 80+ 主力门槛（终技【{}】Lv.{}），成长扎实，可作为主力梯队长期出战培养。",
                    base_force, final_gen_name, max_skill_level
                ),
            )
        } else if is_advisor_track && has_t0_adv {
            let int_bonus = ((base_intellect.saturating_sub(80) as i32) / 3).clamp(0, 6);
            let score = (68 + int_bonus + (t0_adv_hits.len() as i32).min(2) * 2).clamp(68, 78);
            let adv_summary = t0_adv_hits.iter().take(2).copied().collect::<Vec<_>>().join("、");
            (
                "B_ADV",
                "军师专精",
                "核心军师",
                "#4DB2F0",
                score,
                format!(
                    "智力 {} 坐拥顶级军师技【{}】，虽缺灭世级终极武技，但坐镇中军挂军师极香。",
                    base_intellect, adv_summary
                ),
            )
        } else if is_advisor_track && has_t1_adv {
            let int_bonus = ((base_intellect.saturating_sub(80) as i32) / 3).clamp(0, 6);
            let gen_bonus = if has_t0_gen { 4 } else if max_skill_level >= 36 { 2 } else { 0 };
            let score = (56 + int_bonus + gen_bonus).clamp(56, 67);
            (
                "B_ADV",
                "军师专精",
                "辅助军师",
                "#4DB2F0",
                score,
                format!(
                    "智力 {} 且具实用控气/强化军师技（终武【{}】Lv.{}），无回体回技等顶配军师技，宜专职中军辅助。",
                    base_intellect, final_gen_name, max_skill_level
                ),
            )
        } else if base_force >= 75 {
            let extra = (if has_ambush { 3 } else { 0 })
                + (if has_util_gen || has_adv("恢复技力") { 2 } else if max_skill_level >= 31 { 1 } else { 0 });
            let score = (46 + (base_force - 75) as i32 + extra).clamp(46, 55);
            (
                "B",
                "前期过渡",
                "武75-79 过渡将领",
                "#7CE8A8",
                score,
                format!(
                    "武力 {} 属 75–79 前期过渡档（最高 Lv.{}·终技【{}】），开荒期颇为顺手，中后期转二队或守城。",
                    base_force, max_skill_level, final_gen_name
                ),
            )
        } else if has_t0_adv || has_util_gen || (base_intellect >= 80 && max_skill_level >= 33) {
            let score = (42 + (if has_t0_adv { 6 } else { 3 }) + (if max_skill_level >= 32 { 3 } else { 0 })).clamp(42, 52);
            (
                "B",
                "前期过渡",
                "特技过渡",
                "#7CE8A8",
                score,
                format!(
                    "武力虽低于 75，但凭实用特技（最高 Lv.{}·终技【{}】）具备前中期工具人价值，后期可转守城。",
                    max_skill_level, final_gen_name
                ),
            )
        } else {
            let score = ((base_force.max(base_intellect) as i32) / 3 + total_skills * 2).clamp(10, 41);
            (
                "C",
                "后方看家",
                "后方看家",
                "#9A8F7D",
                score,
                format!(
                    "武力 {} / 智力 {}（低于 75 档且无核心军师技或特技，上限 Lv.{}），到手建议直接后方内政搜索或运粮。",
                    base_force, base_intellect, max_skill_level
                ),
            )
        };

    CultivationProfile {
        value_score,
        tier: tier.to_string(),
        tier_label: tier_label.to_string(),
        bracket_label: bracket_label.to_string(),
        tier_color: tier_color.to_string(),
        role_advice,
        has_ultimate_general_skill: ult_gen_count > 0,
        has_ultimate_advisor_skill: ult_adv_count > 0,
        ultimate_skills,
        skill_value_score,
        growth_value_score,
        stat_value_score,
        utility_value_score,
    }
}
