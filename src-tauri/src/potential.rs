use crate::models::{GeneralPotential, SkillTreeNode};

/// Evaluates a general's cultivation potential and tactical capability tags
/// based on authentic Sanguo2 mechanics (Lv.40 endgame skills, Lv.28 stagnation,
/// Ambush/Heal/MP Regen coverage, and Force/Intellect stats).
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
            "早期绝学",
            format!("早期封顶：最高技能仅 Lv.{}，前期过渡适用。", max_skill_level),
        )
    };

    let total_skills_bonus = ((skill_tree.len() as i32) / 3).min(3);
    late_game_score = (late_game_score + total_skills_bonus).min(35);

    // 2. Core skill kit quality (0..=35)
    let has = |kw: &str| skill_tree.iter().any(|s| s.skill_name.contains(kw));
    let mut skill_kit_score = 0;

    let has_ambush_major = has("伏兵班阵") || has("后伏班阵") || has("伏兵连阵") || has("后伏连阵");
    let has_ambush_minor = has("伏兵") || has("后伏");
    if has_ambush_major {
        skill_kit_score += 14;
        badges.push("精锐伏兵".to_string());
        cap_tags.push("伏兵系".to_string());
    } else if has_ambush_minor {
        skill_kit_score += 10;
        badges.push("伏兵奇袭".to_string());
        cap_tags.push("伏兵系".to_string());
    }

    if has("生疗术") {
        skill_kit_score += 12;
        badges.push("生疗不灭".to_string());
        cap_tags.push("恢复体力".to_string());
    } else if has("体疗术") {
        skill_kit_score += 9;
        badges.push("体疗自愈".to_string());
        cap_tags.push("恢复体力".to_string());
    } else if has("命疗术") || has("回天术") || has("恢复体力") || has("增加体力") {
        skill_kit_score += 6;
        badges.push("命疗续航".to_string());
        cap_tags.push("恢复体力".to_string());
    }

    if has("恢复技力") {
        skill_kit_score += 10;
        badges.push("技力源泉".to_string());
        cap_tags.push("恢复技力".to_string());
    } else if has("保留气力") || has("快速集气") {
        skill_kit_score += 6;
        badges.push("法力聚气".to_string());
    }

    if has("快速集气") {
        cap_tags.push("快速集气".to_string());
    }
    if has("保留气力") {
        cap_tags.push("保留气力".to_string());
    }

    if has("鬼哭神号") || has("天地无用") {
        skill_kit_score += 12;
        badges.push("灭世神技".to_string());
        cap_tags.push("终极必杀".to_string());
    } else if has("狂雷天牢") || has("天地狂雷") || has("神鬼乱舞") || has("烈火旋灯") || has("神火旋灯") {
        skill_kit_score += 9;
        badges.push("强控清兵".to_string());
        cap_tags.push("强控清兵".to_string());
    } else if has("神火怒张") || has("炎龙杀阵") || has("分身斩") || has("剑轮舞") || has("神剑闪华") {
        skill_kit_score += 6;
        badges.push("横扫千军".to_string());
        cap_tags.push("强控清兵".to_string());
    }

    if has("金蝉脱壳") {
        skill_kit_score += 6;
        badges.push("绝命脱壳".to_string());
        cap_tags.push("金蝉脱壳".to_string());
    }
    if has("离间计") {
        skill_kit_score += 5;
        badges.push("离间策反".to_string());
        cap_tags.push("离间计".to_string());
    }
    if has("封武将技") {
        skill_kit_score += 6;
        badges.push("封印奇谋".to_string());
        cap_tags.push("封武将技".to_string());
    }
    if has("十面埋伏") || has("劝降") {
        cap_tags.push("捕将劝降".to_string());
    }
    if has("增加经验") {
        cap_tags.push("练级辅助".to_string());
    }
    if has("强化士兵") || has("强化武将") {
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

    // 4. Versatility score (0..=5)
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
    versatility_score = versatility_score.min(5);

    let overall_score = (late_game_score + skill_kit_score + attribute_score + versatility_score).clamp(15, 100);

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
            "#FF7A30",
            4.5,
            format!("军团中坚砥柱！成长至 Lv.{}，攻守兼备，征战破城核心主力。", max_skill_level),
        )
    } else if overall_score >= 64 {
        (
            "S",
            "中坚·S",
            "#3DA5D9",
            4.0,
            format!("良才善战！技能实用且成长至 Lv.{}，可独当一面或任精锐副将。", max_skill_level),
        )
    } else if overall_score >= 50 {
        (
            "A",
            "平庸·A",
            "#A89E8C",
            3.0,
            format!("前期过渡将领。技能止步 Lv.{}，宜于守备城池或二线策应。", max_skill_level),
        )
    } else {
        (
            "B",
            "驽钝·B",
            "#706657",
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
