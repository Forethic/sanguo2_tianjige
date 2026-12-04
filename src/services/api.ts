import type {
  CampaignSave,
  CampaignStateSnapshot,
  EncyclopediaSnapshot,
  General,
  GeneralFilterQuery,
  ImportBackupResult,
  SkillCategory,
  SkillMaster,
  Squad,
  SquadAnalysis,
} from "../types/encyclopedia";
import { invoke } from "@tauri-apps/api/core";

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

let fallbackPromise: Promise<typeof import("./fallback")> | null = null;
function getFallback() {
  if (!fallbackPromise) {
    fallbackPromise = import("./fallback");
  }
  return fallbackPromise.then((m) => m.webFallbackApi);
}

async function fetchBootstrapFresh(): Promise<EncyclopediaSnapshot> {
  if (isTauriRuntime()) {
    return invoke<EncyclopediaSnapshot>("get_bootstrap_data");
  }
  return (await getFallback()).getBootstrapData();
}

// Kick off bootstrap IPC immediately at module-load time (in parallel with React boot)
let prefetchedBootstrap: Promise<EncyclopediaSnapshot> | null =
  typeof window !== "undefined" ? fetchBootstrapFresh() : null;

export const tianjigeApi = {
  async getBootstrapData(forceRefresh = false): Promise<EncyclopediaSnapshot> {
    if (forceRefresh || !prefetchedBootstrap) {
      prefetchedBootstrap = fetchBootstrapFresh().catch((err) => {
        prefetchedBootstrap = null;
        throw err;
      });
    }
    return prefetchedBootstrap;
  },

  async showMainWindow(): Promise<void> {
    if (isTauriRuntime()) {
      await invoke("show_main_window").catch(() => {});
    }
  },

  async isFullscreen(): Promise<boolean> {
    if (isTauriRuntime()) {
      return invoke<boolean>("is_fullscreen").catch(() => false);
    }
    return typeof document !== "undefined" && document.fullscreenElement != null;
  },

  async setFullscreen(fullscreen: boolean): Promise<boolean> {
    if (isTauriRuntime()) {
      return invoke<boolean>("set_fullscreen", { fullscreen }).catch(() => fullscreen);
    }
    if (typeof document !== "undefined") {
      try {
        if (fullscreen && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
          return true;
        }
        if (!fullscreen && document.fullscreenElement) {
          await document.exitFullscreen();
          return false;
        }
      } catch {
        // Browser may reject fullscreen without user gesture
      }
      return document.fullscreenElement != null;
    }
    return false;
  },

  async exitApp(): Promise<void> {
    if (isTauriRuntime()) {
      await invoke("exit_app").catch(() => {});
    }
  },

  async queryGenerals(query: GeneralFilterQuery): Promise<General[]> {
    if (isTauriRuntime()) {
      return invoke<General[]>("query_generals", { query });
    }
    return (await getFallback()).queryGenerals(query);
  },

  async getSkillMasters(
    skillName: string,
    category?: SkillCategory
  ): Promise<SkillMaster[]> {
    if (isTauriRuntime()) {
      return invoke<SkillMaster[]>("get_skill_masters", {
        skillName,
        category: category ?? null,
      });
    }
    return (await getFallback()).getSkillMasters(skillName, category);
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

  async createCampaign(
    scenarioId: number,
    monarchId: string,
    customName?: string
  ): Promise<CampaignStateSnapshot> {
    if (isTauriRuntime()) {
      return invoke<CampaignStateSnapshot>("create_campaign", {
        scenarioId,
        monarchId,
        customName: customName ?? null,
      });
    }
    return (await getFallback()).createCampaign(scenarioId, monarchId, customName);
  },

  async saveCampaign(campaign: CampaignSave): Promise<CampaignStateSnapshot> {
    if (isTauriRuntime()) {
      return invoke<CampaignStateSnapshot>("save_campaign", { campaign });
    }
    return (await getFallback()).saveCampaign(campaign);
  },

  async setActiveCampaign(campaignId: string): Promise<CampaignStateSnapshot> {
    if (isTauriRuntime()) {
      return invoke<CampaignStateSnapshot>("set_active_campaign", { campaignId });
    }
    return (await getFallback()).setActiveCampaign(campaignId);
  },

  async deleteCampaign(campaignId: string): Promise<CampaignStateSnapshot> {
    if (isTauriRuntime()) {
      return invoke<CampaignStateSnapshot>("delete_campaign", { campaignId });
    }
    return (await getFallback()).deleteCampaign(campaignId);
  },

  async exportBackupJson(): Promise<string> {
    if (isTauriRuntime()) {
      return invoke<string>("export_backup_json");
    }
    return (await getFallback()).exportBackupJson();
  },

  async importBackupJson(json: string, replace: boolean): Promise<ImportBackupResult> {
    if (isTauriRuntime()) {
      return invoke<ImportBackupResult>("import_backup_json", { json, replace });
    }
    return (await getFallback()).importBackupJson(json, replace);
  },
};
