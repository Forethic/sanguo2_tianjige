import type {
  EncyclopediaSnapshot,
  General,
  GeneralFilterQuery,
  SkillMaster,
  Squad,
  SquadAnalysis,
} from "../types/encyclopedia";
import { invoke } from "@tauri-apps/api/core";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

let fallbackPromise: Promise<typeof import("./webFallback")> | null = null;
function getFallback() {
  if (!fallbackPromise) {
    fallbackPromise = import("./webFallback");
  }
  return fallbackPromise.then((m) => m.webFallbackApi);
}

export const tianjigeApi = {
  async getBootstrapData(): Promise<EncyclopediaSnapshot> {
    if (isTauriRuntime()) {
      return invoke<EncyclopediaSnapshot>("get_bootstrap_data");
    }
    return (await getFallback()).getBootstrapData();
  },

  async queryGenerals(query: GeneralFilterQuery): Promise<General[]> {
    if (isTauriRuntime()) {
      return invoke<General[]>("query_generals", { query });
    }
    return (await getFallback()).queryGenerals(query);
  },

  async getSkillMasters(skillName: string): Promise<SkillMaster[]> {
    if (isTauriRuntime()) {
      return invoke<SkillMaster[]>("get_skill_masters", { skillName });
    }
    return (await getFallback()).getSkillMasters(skillName);
  },

  async listSquads(): Promise<SquadAnalysis[]> {
    if (isTauriRuntime()) {
      return invoke<SquadAnalysis[]>("list_squads");
    }
    return (await getFallback()).listSquads();
  },

  async saveSquad(squad: Squad): Promise<SquadAnalysis> {
    if (isTauriRuntime()) {
      return invoke<SquadAnalysis>("save_squad", { squad });
    }
    return (await getFallback()).saveSquad(squad);
  },

  async deleteSquad(squadId: string): Promise<boolean> {
    if (isTauriRuntime()) {
      return invoke<boolean>("delete_squad", { squadId });
    }
    return (await getFallback()).deleteSquad(squadId);
  },

  async resetDefaultSquads(): Promise<SquadAnalysis[]> {
    if (isTauriRuntime()) {
      return invoke<SquadAnalysis[]>("reset_default_squads");
    }
    return (await getFallback()).resetDefaultSquads();
  },
};
