use crate::models::{General, GeneralFilterQuery};
use crate::trad_to_simp::to_simplified;

/// Multi-dimensional flexible filtering & sorting engine for all 400 generals.
pub fn filter_generals(generals: &[General], query: &GeneralFilterQuery) -> Vec<General> {
    let search_clean = query
        .search
        .as_deref()
        .map(|s| to_simplified(s.trim()).to_lowercase())
        .filter(|s| !s.is_empty());

    let req_skill_clean = query
        .required_skill
        .as_deref()
        .map(|s| to_simplified(s.trim()).to_lowercase())
        .filter(|s| !s.is_empty());

    let mut filtered: Vec<General> = generals
        .iter()
        .filter(|g| {
            // 1. Search by Simplified name, Traditional name, Pinyin initials, or skill name
            if let Some(ref q) = search_clean {
                let match_name = g.name.to_lowercase().contains(q)
                    || g.traditional_name.to_lowercase().contains(q)
                    || g.pinyin.to_lowercase().contains(q);
                let match_skill = g
                    .skill_tree
                    .iter()
                    .any(|sk| sk.skill_name.to_lowercase().contains(q));
                if !match_name && !match_skill {
                    return false;
                }
            }

            // 2. Seal tier filter (multi-select)
            if !query.seal_tiers.is_empty() && !query.seal_tiers.iter().any(|t| t == &g.seal_tier) {
                return false;
            }

            // 3. Potential tier filter (SSS / SS / S / A / B)
            if !query.potential_tiers.is_empty()
                && !query
                    .potential_tiers
                    .iter()
                    .any(|t| t == &g.potential.tier)
            {
                return false;
            }

            // 4. Growth stage filter
            if !query.growth_stages.is_empty()
                && !query
                    .growth_stages
                    .iter()
                    .any(|st| st == &g.potential.growth_stage)
            {
                return false;
            }

            // 5. Capability tags filter (AND or OR)
            if !query.capability_tags.is_empty() {
                let matched = if query.match_all_tags {
                    query
                        .capability_tags
                        .iter()
                        .all(|tag| g.capability_tags.iter().any(|gt| gt == tag))
                } else {
                    query
                        .capability_tags
                        .iter()
                        .any(|tag| g.capability_tags.iter().any(|gt| gt == tag))
                };
                if !matched {
                    return false;
                }
            }

            // 6. Specific required skill name
            if let Some(ref skill_q) = req_skill_clean {
                if !g
                    .skill_tree
                    .iter()
                    .any(|sk| sk.skill_name.to_lowercase().contains(skill_q))
                {
                    return false;
                }
            }

            // 7. Numeric attribute bounds
            if let Some(min_f) = query.min_force {
                if g.base_force < min_f {
                    return false;
                }
            }
            if let Some(max_f) = query.max_force {
                if g.base_force > max_f {
                    return false;
                }
            }
            if let Some(min_i) = query.min_intellect {
                if g.base_intellect < min_i {
                    return false;
                }
            }
            if let Some(max_i) = query.max_intellect {
                if g.base_intellect > max_i {
                    return false;
                }
            }
            if let Some(min_lv) = query.min_max_skill_level {
                if g.potential.max_skill_level < min_lv {
                    return false;
                }
            }
            if let Some(min_skills) = query.min_total_skills {
                if g.rating.total_skill_count < min_skills {
                    return false;
                }
            }
            if let Some(min_r) = query.min_rating {
                if g.rating.overall_score < min_r {
                    return false;
                }
            }

            true
        })
        .cloned()
        .collect();

    // Multi-key sorting
    let sort_key = query.sort_by.as_deref().unwrap_or("rating");
    let asc = query.sort_asc;

    filtered.sort_by(|a, b| {
        let ord = match sort_key {
            "rating" => a.rating.overall_score.cmp(&b.rating.overall_score),
            "generalSkill" => a.rating.general_skill_score.cmp(&b.rating.general_skill_score),
            "advisorSkill" => a.rating.advisor_skill_score.cmp(&b.rating.advisor_skill_score),
            "skillCount" => a.rating.total_skill_count.cmp(&b.rating.total_skill_count),
            "force" => a.base_force.cmp(&b.base_force),
            "intellect" => a.base_intellect.cmp(&b.base_intellect),
            "total" => (a.base_force as u16 + a.base_intellect as u16)
                .cmp(&(b.base_force as u16 + b.base_intellect as u16)),
            "maxSkillLevel" => a.potential.max_skill_level.cmp(&b.potential.max_skill_level),
            "hp" => a.base_hp.cmp(&b.base_hp),
            "mp" => a.base_mp.cmp(&b.base_mp),
            "id" => a.id.cmp(&b.id),
            _ => a.potential.overall_score.cmp(&b.potential.overall_score),
        };
        let directed = if asc { ord } else { ord.reverse() };
        directed
            .then_with(|| (b.base_force as u16 + b.base_intellect as u16).cmp(&(a.base_force as u16 + a.base_intellect as u16)))
            .then_with(|| a.id.cmp(&b.id))
    });

    filtered
}
