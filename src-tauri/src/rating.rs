use crate::models::{GeneralRating, SkillCategory, SkillTreeNode};

/// Evaluates a comprehensive 6-dimension Sanguo2 general rating:
/// 1. Force (武力)
/// 2. Intellect (智力)
/// 3. General Skill Quality (武将技)
/// 4. Advisor Skill Quality (军师技)
/// 5. Skill Capacity (技能容量: general_count + advisor_count out of 16)
/// 6. Growth Ceiling (成长上限: max_skill_level + base HP/MP foundation)
pub fn evaluate_general_rating(
    base_force: u8,
    base_intellect: u8,
    base_hp: u16,
    base_mp: u16,
    skill_tree: &[SkillTreeNode],
) -> GeneralRating {
    let general_skills: Vec<&SkillTreeNode> = skill_tree
        .iter()
        .filter(|s| s.category == SkillCategory::General)
        .collect();
    let advisor_skills: Vec<&SkillTreeNode> = skill_tree
        .iter()
        .filter(|s| s.category == SkillCategory::Military)
        .collect();

    let general_skill_count = general_skills.len() as u8;
    let advisor_skill_count = advisor_skills.len() as u8;
    let total_skill_count = general_skill_count.saturating_add(advisor_skill_count);
    let max_skill_level = skill_tree.iter().map(|s| s.level).max().unwrap_or(1);

    let force_score = (base_force as i32).clamp(1, 100);
    let intellect_score = (base_intellect as i32).clamp(1, 100);
    let general_skill_score = score_general_skills(&general_skills);
    let advisor_skill_score = score_advisor_skills(&advisor_skills);

    // Skill Capacity Score (0..=100): 8 general + 8 advisor = 16 max slots
    let skill_capacity_score = ((general_skill_count as f64 / 8.0) * 52.0
        + (advisor_skill_count as f64 / 8.0) * 48.0)
        .round() as i32;
    let skill_capacity_score = skill_capacity_score.clamp(12, 100);

    // Growth Ceiling Score (0..=100)
    let level_score = match max_skill_level {
        40..=u8::MAX => 86,
        38..=39 => 81,
        35..=37 => 73,
        32..=34 => 63,
        29..=31 => 50,
        26..=28 => 36,
        22..=25 => 24,
        _ => 15,
    };
    let hp_bonus = ((base_hp.saturating_sub(75) as i32) * 7 / 10).clamp(0, 7);
    let mp_bonus = ((base_mp.saturating_sub(34) as i32) * 7 / 11).clamp(0, 7);
    let growth_score = (level_score + hp_bonus + mp_bonus).clamp(15, 100);

    // Multi-track Overall Score (0..=99) so pure warrior legends & pure strategists
    // are scored fairly alongside six-axis all-rounders.
    let balanced_track = (force_score as f64 * 0.18
        + intellect_score as f64 * 0.18
        + general_skill_score as f64 * 0.22
        + advisor_skill_score as f64 * 0.20
        + skill_capacity_score as f64 * 0.11
        + growth_score as f64 * 0.11)
        .round() as i32;

    let warrior_track = (force_score as f64 * 0.34
        + general_skill_score as f64 * 0.36
        + growth_score as f64 * 0.15
        + skill_capacity_score as f64 * 0.08
        + intellect_score as f64 * 0.04
        + advisor_skill_score as f64 * 0.03)
        .round() as i32;

    let strategist_track = (intellect_score as f64 * 0.31
        + advisor_skill_score as f64 * 0.32
        + general_skill_score as f64 * 0.16
        + skill_capacity_score as f64 * 0.11
        + growth_score as f64 * 0.08
        + force_score as f64 * 0.02)
        .round() as i32;

    let all_round_bonus = if force_score >= 85
        && intellect_score >= 85
        && general_skill_score >= 80
        && total_skill_count >= 14
    {
        3
    } else if total_skill_count >= 15 && max_skill_level >= 39 {
        2
    } else {
        0
    };

    let overall_score = (balanced_track
        .max(warrior_track)
        .max(strategist_track)
        + all_round_bonus)
        .clamp(15, 99);

    let (grade, grade_color) = match overall_score {
        90..=100 => ("SSS", "#FFD700"),
        82..=89 => ("SS", "#FF8547"),
        73..=81 => ("S", "#4DB2F0"),
        62..=72 => ("A", "#7CE8A8"),
        48..=61 => ("B", "#C5B9A3"),
        _ => ("C", "#988D7A"),
    };

    // Archetype diagnosis matching true Sanguo2 roles
    let archetype = if force_score >= 85 && intellect_score >= 85 && total_skill_count >= 14 {
        "六边形战神"
    } else if intellect_score >= 90 && intellect_score >= force_score + 12 {
        "绝世奇谋军师"
    } else if force_score >= 92 && force_score >= intellect_score + 15 {
        "无双破阵猛将"
    } else if force_score >= 78 && intellect_score >= 78 {
        "文武全才"
    } else if advisor_skill_score >= 78 && intellect_score >= force_score {
        "军团辅助核心"
    } else if general_skill_score >= 78 && force_score >= intellect_score {
        "战场收割主力"
    } else if max_skill_level <= 28 && (force_score >= 80 || intellect_score >= 80) {
        "中期断档偏将"
    } else if force_score >= 76 && force_score >= intellect_score {
        "前锋悍将"
    } else if intellect_score >= 76 {
        "幕僚谋士"
    } else {
        "常规守备将"
    };

    let summary = format!(
        "定位「{}」· 可习武技 {}/8、军技 {}/8（共 {}/16 技，封顶 Lv.{}）。",
        archetype, general_skill_count, advisor_skill_count, total_skill_count, max_skill_level
    );

    GeneralRating {
        overall_score,
        grade: grade.to_string(),
        grade_color: grade_color.to_string(),
        archetype: archetype.to_string(),
        summary,
        general_skill_count,
        advisor_skill_count,
        total_skill_count,
        force_score,
        intellect_score,
        general_skill_score,
        advisor_skill_score,
        skill_capacity_score,
        growth_score,
    }
}

fn score_general_skills(skills: &[&SkillTreeNode]) -> i32 {
    if skills.is_empty() {
        return 10;
    }

    let has = |kw: &str| skills.iter().any(|s| s.skill_name.contains(kw));
    let mut pts = 0;

    // 1. Slot volume (up to 24 pts for 8/8 slots)
    pts += (skills.len() as i32 * 3).min(24);

    // 2. Peak endgame skill power (up to 32 pts)
    if has("鬼哭神号") || has("天地无用") {
        pts += 32;
    } else if has("神鬼乱舞") || has("狂雷天牢") || has("天地狂雷") || has("黄龙天翔") || has("大地狂啸") {
        pts += 26;
    } else if has("神火旋灯") || has("烈火旋灯") || has("神剑闪华") || has("炎龙怒涛") || has("炎龙杀阵") || has("火牛烈崩") || has("日月轮斩") || has("五岳华斩") || has("连弩狂涛") {
        pts += 20;
    } else if skills.iter().any(|s| s.level >= 30) {
        pts += 12;
    } else {
        pts += 5;
    }

    // 3. Secondary elite skill depth & tactical breadth (up to 44 pts)
    let mut depth = 0;

    // Ambush summoning (meta-defining)
    if has("伏兵班阵") || has("后伏班阵") {
        depth += 18;
    } else if has("伏兵连阵") || has("后伏连阵") || has("后伏军阵") {
        depth += 15;
    } else if has("伏兵排阵") || has("后伏兵阵") {
        depth += 11;
    } else if has("伏兵") || has("后伏") {
        depth += 7;
    }

    // Heal sustain
    if has("生疗术") {
        depth += 14;
    } else if has("体疗术") || has("回天术") {
        depth += 10;
    } else if has("命疗术") {
        depth += 6;
    }

    // Signature combat skills count (stacking multiple A+/S-tier attack skills)
    let elite_attack_keywords = [
        "神鬼乱舞", "狂雷天牢", "天地狂雷", "烈火旋灯", "神火旋灯",
        "日月轮斩", "神剑闪华", "炎龙怒涛", "炎龙杀阵", "黄龙天翔",
        "大地狂啸", "神火怒张", "火牛烈崩", "分身斩", "剑轮舞",
        "连弩狂涛", "太极华阵", "龙炮灭杀", "三圣华斬", "三圣华斩",
        "五岳华斩", "五雷轰顶", "落日弓", "御飞刀",
    ];
    let elite_hits = skills
        .iter()
        .filter(|s| elite_attack_keywords.iter().any(|kw| s.skill_name.contains(kw)))
        .count() as i32;
    depth += (elite_hits * 7).min(24);

    // High-level skill density (Lv.28+ skills)
    let late_hits = skills.iter().filter(|s| s.level >= 28).count() as i32;
    depth += (late_hits * 4).min(12);

    pts += depth.min(44);
    pts.clamp(14, 100)
}

fn score_advisor_skills(skills: &[&SkillTreeNode]) -> i32 {
    if skills.is_empty() {
        return 10;
    }

    let has = |kw: &str| skills.iter().any(|s| s.skill_name.contains(kw));
    let mut pts = 0;

    // 1. Slot volume (up to 26 pts for 8/8 slots)
    pts += ((skills.len() as f64 / 8.0) * 26.0).round() as i32;

    // 2. High-tier advisor skill density (count of "(高)" or signature unique tactics)
    let high_count = skills
        .iter()
        .filter(|s| {
            s.skill_name.contains("(高)")
                || s.skill_name.contains("封武将技")
                || s.skill_name.contains("金蝉脱壳")
                || s.skill_name.contains("十面埋伏")
                || s.skill_name.contains("后选出阵")
                || s.skill_name.contains("化解计策")
        })
        .count() as i32;
    pts += (high_count * 7).min(28);

    // 3. Strategic value bonus (up to 46 pts)
    let mut strat = 0;

    // MP engine
    if has("恢复技力(高)") {
        strat += 22;
    } else if has("恢复技力(中)") {
        strat += 17;
    } else if has("恢复技力(初)") {
        strat += 12;
    } else if has("增加技力(高)") {
        strat += 14;
    } else if has("增加技力") {
        strat += 8;
    }

    // Trump cards
    if has("封武将技") {
        strat += 12;
    }
    if has("金蝉脱壳") {
        strat += 10;
    }
    if has("十面埋伏") {
        strat += 9;
    }
    if has("后选出阵") {
        strat += 7;
    }
    if has("化解计策") || has("离间计(高)") {
        strat += 6;
    } else if has("离间计") || has("劝降") {
        strat += 3;
    }

    // Tempo & sustain
    if has("保留气力(高)") || has("快速集气(高)") || has("减缓集气(高)") {
        strat += 10;
    } else if has("保留气力") || has("快速集气") || has("减缓集气") {
        strat += 6;
    }
    if has("恢复体力(高)") || has("增加体力(高)") {
        strat += 9;
    } else if has("恢复体力") || has("增加体力") {
        strat += 5;
    }
    if has("增加经验(高)") || has("强化士兵(高)") || has("强化武将(高)") {
        strat += 7;
    } else if has("增加经验") || has("强化士兵") || has("强化武将") {
        strat += 4;
    }

    pts += strat.min(46);
    pts.clamp(12, 100)
}
