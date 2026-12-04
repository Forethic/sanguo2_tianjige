use crate::models::{General, GeneralFilterQuery};
use crate::trad_to_simp::to_simplified;

/// Multi-dimensional flexible filtering & sorting engine for all 400 generals.
/// Filters and sorts references first before cloning to avoid unnecessary heap allocations.
pub fn filter_generals(generals: &[General], query: &GeneralFilterQuery) -> Vec<General> {
    let raw_search = query
        .search
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty());
    let simp_search = raw_search.as_deref().map(to_simplified);

    let req_skill_clean = query
        .required_skill
        .as_deref()
        .map(|s| to_simplified(s.trim()))
        .filter(|s| !s.is_empty());

    let seal_tiers: Vec<String> = query
        .seal_tiers
        .iter()
        .map(|s| to_simplified(s.trim()))
        .filter(|s| !s.is_empty())
        .collect();
    let potential_tiers: Vec<String> = query
        .potential_tiers
        .iter()
        .map(|s| s.trim().to_ascii_uppercase())
        .filter(|s| !s.is_empty())
        .collect();
    let cultivation_tiers: Vec<String> = query
        .cultivation_tiers
        .iter()
        .map(|s| s.trim().to_ascii_uppercase())
        .filter(|s| !s.is_empty())
        .collect();
    let growth_stages: Vec<String> = query
        .growth_stages
        .iter()
        .map(|s| to_simplified(s.trim()))
        .filter(|s| !s.is_empty())
        .collect();
    let capability_tags: Vec<String> = query
        .capability_tags
        .iter()
        .map(|s| to_simplified(s.trim()))
        .filter(|s| !s.is_empty())
        .collect();

    let mut filtered: Vec<&General> = generals
        .iter()
        .filter(|g| {
            // 1. Search by Simplified name, Traditional name (raw), Pinyin initials, or skill name
            if let (Some(ref raw_q), Some(ref simp_q)) = (&raw_search, &simp_search) {
                let match_name = g.name.contains(simp_q.as_str())
                    || g.traditional_name.contains(raw_q.as_str())
                    || g.pinyin.contains(raw_q.as_str());
                let match_skill = g
                    .skill_tree
                    .iter()
                    .any(|sk| sk.skill_name.contains(simp_q.as_str()));
                if !match_name && !match_skill {
                    return false;
                }
            }

            // 2. Seal tier filter
            if !seal_tiers.is_empty() && !seal_tiers.iter().any(|t| t == &g.seal_tier) {
                return false;
            }

            // 3. Rating / Potential tier filter (matches 6-axis grade OR potential tier)
            if !potential_tiers.is_empty()
                && !potential_tiers
                    .iter()
                    .any(|t| t == &g.rating.grade || t == &g.potential.tier)
            {
                return false;
            }

            // 3b. Cultivation value tier filter
            if !cultivation_tiers.is_empty()
                && !cultivation_tiers
                    .iter()
                    .any(|t| t == &g.cultivation.tier)
            {
                return false;
            }

            // 3c. Ultimate general / advisor skill quick filters
            if query.only_ultimate_general && !g.cultivation.has_ultimate_general_skill {
                return false;
            }
            if query.only_ultimate_advisor && !g.cultivation.has_ultimate_advisor_skill {
                return false;
            }

            // 4. Growth stage filter
            if !growth_stages.is_empty()
                && !growth_stages
                    .iter()
                    .any(|st| st == &g.potential.growth_stage)
            {
                return false;
            }

            // 5. Capability tags filter (AND / OR)
            if !capability_tags.is_empty() {
                let matched = if query.match_all_tags {
                    capability_tags
                        .iter()
                        .all(|tag| g.capability_tags.iter().any(|gt| gt == tag))
                } else {
                    capability_tags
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
                    .any(|sk| sk.skill_name.contains(skill_q.as_str()))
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
        .collect();

    let sort_key = query
        .sort_by
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .unwrap_or("rating");
    let asc = query.sort_asc;

    filtered.sort_by(|a, b| {
        let ord = match sort_key {
            "cultivation" => a.cultivation.value_score.cmp(&b.cultivation.value_score),
            "potential" => a.potential.overall_score.cmp(&b.potential.overall_score),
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
            _ => a.rating.overall_score.cmp(&b.rating.overall_score),
        };
        let directed = if asc { ord } else { ord.reverse() };
        directed
            .then_with(|| {
                (b.base_force as u16 + b.base_intellect as u16)
                    .cmp(&(a.base_force as u16 + a.base_intellect as u16))
            })
            .then_with(|| a.id.cmp(&b.id))
    });

    filtered.into_iter().cloned().collect()
}
