import type { General, GeneralFilterQuery } from "../types/encyclopedia";
import { toSimplified } from "./fallback/tradToSimp";

/**
 * Pure synchronous in-memory general filter (1:1 parity with Rust `filter.rs`).
 * Eliminates redundant 2MB IPC round-trips on startup and every keystroke/slider tick.
 */
export function filterGeneralsLocal(
  generals: General[],
  query: GeneralFilterQuery
): General[] {
  const rawQ = (query.search || "").trim().toLowerCase();
  const simpQ = rawQ ? toSimplified(rawQ) : "";
  const skillQ = query.requiredSkill?.trim()
    ? toSimplified(query.requiredSkill.trim())
    : "";

  const sealTiers = query.sealTiers
    .map((s) => toSimplified(s.trim()))
    .filter(Boolean);
  const potTiers = query.potentialTiers
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const cultTiers = (query.cultivationTiers ?? [])
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean);
  const stages = query.growthStages
    .map((s) => toSimplified(s.trim()))
    .filter(Boolean);
  const capTags = query.capabilityTags
    .map((s) => toSimplified(s.trim()))
    .filter(Boolean);

  const filtered = generals.filter((g) => {
    if (rawQ) {
      const hit =
        g.name.includes(simpQ) ||
        g.traditionalName.toLowerCase().includes(rawQ) ||
        g.pinyin.includes(rawQ) ||
        g.skillTree.some((s) => s.skillName.includes(simpQ));
      if (!hit) return false;
    }
    if (sealTiers.length && !sealTiers.includes(g.sealTier)) return false;
    if (
      potTiers.length &&
      !potTiers.includes(g.rating.grade) &&
      !potTiers.includes(g.potential.tier)
    ) {
      return false;
    }
    if (cultTiers.length && !cultTiers.includes(g.cultivation.tier)) {
      return false;
    }
    if (query.onlyUltimateGeneral && !g.cultivation.hasUltimateGeneralSkill) {
      return false;
    }
    if (query.onlyUltimateAdvisor && !g.cultivation.hasUltimateAdvisorSkill) {
      return false;
    }
    if (stages.length && !stages.includes(g.potential.growthStage)) return false;
    if (capTags.length) {
      const ok = query.matchAllTags
        ? capTags.every((t) => g.capabilityTags.includes(t))
        : capTags.some((t) => g.capabilityTags.includes(t));
      if (!ok) return false;
    }
    if (skillQ && !g.skillTree.some((s) => s.skillName.includes(skillQ))) {
      return false;
    }
    if (query.minForce != null && g.baseForce < query.minForce) return false;
    if (query.maxForce != null && g.baseForce > query.maxForce) return false;
    if (query.minIntellect != null && g.baseIntellect < query.minIntellect) return false;
    if (query.maxIntellect != null && g.baseIntellect > query.maxIntellect) return false;
    if (
      query.minMaxSkillLevel != null &&
      g.potential.maxSkillLevel < query.minMaxSkillLevel
    ) {
      return false;
    }
    if (
      query.minTotalSkills != null &&
      g.rating.totalSkillCount < query.minTotalSkills
    ) {
      return false;
    }
    if (query.minRating != null && g.rating.overallScore < query.minRating) return false;
    return true;
  });

  const dir = query.sortAsc ? 1 : -1;
  const sortKey = (query.sortBy || "rating").trim() || "rating";

  filtered.sort((a, b) => {
    let diff = 0;
    switch (sortKey) {
      case "cultivation":
        diff = a.cultivation.valueScore - b.cultivation.valueScore;
        break;
      case "potential":
        diff = a.potential.overallScore - b.potential.overallScore;
        break;
      case "generalSkill":
        diff = a.rating.generalSkillScore - b.rating.generalSkillScore;
        break;
      case "advisorSkill":
        diff = a.rating.advisorSkillScore - b.rating.advisorSkillScore;
        break;
      case "skillCount":
        diff = a.rating.totalSkillCount - b.rating.totalSkillCount;
        break;
      case "force":
        diff = a.baseForce - b.baseForce;
        break;
      case "intellect":
        diff = a.baseIntellect - b.baseIntellect;
        break;
      case "total":
        diff = a.baseForce + a.baseIntellect - (b.baseForce + b.baseIntellect);
        break;
      case "maxSkillLevel":
        diff = a.potential.maxSkillLevel - b.potential.maxSkillLevel;
        break;
      case "hp":
        diff = a.baseHp - b.baseHp;
        break;
      case "mp":
        diff = a.baseMp - b.baseMp;
        break;
      case "id":
        diff = a.id - b.id;
        break;
      default:
        diff = a.rating.overallScore - b.rating.overallScore;
        break;
    }
    if (diff !== 0) return diff * dir;
    return (
      b.baseForce + b.baseIntellect - (a.baseForce + a.baseIntellect) || a.id - b.id
    );
  });

  return filtered;
}
