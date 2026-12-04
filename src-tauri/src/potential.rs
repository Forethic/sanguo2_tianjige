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
pub fn evaluate_cultivation(
    base_force: u8,
    base_intellect: u8,
    base_hp: u16,
    base_mp: u16,
    skill_tree: &[SkillTreeNode],
) -> CultivationProfile {
    let max_skill_level = skill_tree.iter().map(|s| s.level).max().unwrap_or(1);
    let total_skills = skill_tree.len() as i32;

    let mut ultimate_skills: Vec<String> = Vec::new();
    let mut ult_gen_count = 0i32;
    let mut ult_adv_count = 0i32;

    for node in skill_tree {
        if node.is_ultimate {
            if !ultimate_skills.contains(&node.skill_name) {
                ultimate_skills.push(node.skill_name.clone());
            }
            match node.category {
                SkillCategory::General => ult_gen_count += 1,
                SkillCategory::Military => ult_adv_count += 1,
            }
        }
    }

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

    // 1. Core skill & ultimate kit value (0..=40)
    let mut skill_value = 0i32;
    let has_supreme = has_gen("鬼哭神号") || has_gen("天地无用");
    if has_supreme {
        skill_value += 16;
    }
    skill_value += (ult_gen_count * 7).min(18);
    skill_value += (ult_adv_count * 6).min(15);

    if has_gen("烈火旋灯") || has_gen("伏兵排阵") || has_gen("后伏兵阵") || has_gen("分身斩") {
        skill_value += 6;
    } else if has_gen("伏兵") || has_gen("后伏") || has_gen("命疗术") {
        skill_value += 4;
    }

    if has_adv("恢复技力(高)") || has_adv("恢复体力(高)") || has_adv("十面埋伏") || has_adv("封武将技")
    {
        skill_value += 7;
    } else if has_adv("恢复技力") || has_adv("恢复体力") || has_adv("离间计(高)") || has_adv("保留气力(高)") {
        skill_value += 5;
    }
    let skill_value_score = skill_value.clamp(0, 40);

    // 2. Growth curve & skill capacity (0..=25)
    let level_pts = match max_skill_level {
        40..=u8::MAX => 16,
        36..=39 => 13,
        31..=35 => 9,
        26..=30 => 4,
        _ => 0,
    };
    let slot_pts = match total_skills {
        14..=i32::MAX => 9,
        10..=13 => 6,
        6..=9 => 3,
        _ => 0,
    };
    let growth_value_score = (level_pts + slot_pts).clamp(0, 25);

    // 3. Hard combat / advisor stats foundation (0..=25)
    let f = base_force as f64;
    let i = base_intellect as f64;
    let warrior_stat = f * 0.23 + ((base_hp.saturating_sub(72) as f64) * 0.25).min(3.5);
    let advisor_stat = i * 0.22 + ((base_mp.saturating_sub(32) as f64) * 0.25).min(3.5);
    let dual_stat = (f + i) * 0.125;
    let stat_value_score = warrior_stat
        .max(advisor_stat)
        .max(dual_stat)
        .round()
        .clamp(4.0, 25.0) as i32;

    // 4. Scarcity & tactical utility bonus (0..=10)
    let mut utility = 0i32;
    let has_ambush = has_gen("伏兵") || has_gen("后伏");
    let has_sustain = has_gen("回天术")
        || has_gen("命疗术")
        || has_adv("恢复体力")
        || has_adv("恢复技力");
    if has_ambush && has_sustain {
        utility += 5;
    } else if has_ambush || has_sustain {
        utility += 2;
    }
    if base_force >= 82 && base_intellect >= 78 {
        utility += 4;
    } else if base_force >= 92 || base_intellect >= 92 {
        utility += 3;
    }
    if ult_gen_count > 0 && ult_adv_count > 0 {
        utility += 2;
    }
    let utility_value_score = utility.clamp(0, 10);

    let value_score = (skill_value_score + growth_value_score + stat_value_score + utility_value_score)
        .clamp(8, 100);

    // Hard practicality classification (5-tier actionable roles)
    let is_pure_keeper =
        base_force < 65 && base_intellect < 65 && total_skills <= 6 && max_skill_level <= 28;
    let has_core_advisor_kit = has_adv("恢复技力")
        || has_adv("恢复体力")
        || has_adv("十面埋伏")
        || has_adv("封武将技")
        || has_adv("离间计(高)")
        || has_adv("增加技力(高)")
        || has_adv("快速集气(高)")
        || has_adv("保留气力(高)");

    let (tier, tier_label, tier_color, role_advice) = if !is_pure_keeper
        && (value_score >= 80 || (has_supreme && value_score >= 70))
    {
        let adv_note = if !ultimate_skills.is_empty() {
            format!(
                "终极技【{}】加持且成长至 Lv.{}，建议投入最高经验与神兵优先培养为核心主将。",
                ultimate_skills.iter().take(2).cloned().collect::<Vec<_>>().join(" / "),
                max_skill_level
            )
        } else {
            format!(
                "面板与技能上限（Lv.{}）俱属顶级，建议优先倾斜经验与神兵担纲一队核心。",
                max_skill_level
            )
        };
        ("S", "必练核心", "#FFD700", adv_note)
    } else if !is_pure_keeper && value_score >= 64 {
        (
            "A",
            "主力培养",
            "#FF8547",
            format!(
                "成长扎实（最高 Lv.{}，共 {} 项技能），可长期编入前线五将主力阵容持续培养。",
                max_skill_level, total_skills
            ),
        )
    } else if !is_pure_keeper
        && base_intellect >= 80
        && (has_core_advisor_kit || ult_adv_count > 0)
    {
        (
            "B_ADV",
            "军师专精",
            "#4DB2F0",
            format!(
                "智力 {} 且手握核心军师策术，单挑非其所长，建议坐镇中军专职挂军师提供续航与控场。",
                base_intellect
            ),
        )
    } else if !is_pure_keeper && value_score >= 46 {
        (
            "B",
            "前期过渡",
            "#7CE8A8",
            format!(
                "前中期开荒有一定战力，但技能止步于 Lv.{} 后期乏力，中后期建议转二队或守城。",
                max_skill_level
            ),
        )
    } else {
        (
            "C",
            "后方看家",
            "#9A8F7D",
            format!(
                "武力 {} / 智力 {} 且仅 {} 项技能（Lv.{} 封顶），到手建议直接留守后方城池内政搜索或运粮，无需浪费经验。",
                base_force, base_intellect, total_skills, max_skill_level
            ),
        )
    };

    CultivationProfile {
        value_score,
        tier: tier.to_string(),
        tier_label: tier_label.to_string(),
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
