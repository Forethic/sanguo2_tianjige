use std::collections::HashMap;
use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::models::{
    CampaignAnalysis, CampaignSave, CampaignStateSnapshot, Squad, SquadMemberSlot,
};
use crate::repository::EncyclopediaRepo;
use crate::squad::{analyze_squad, sanitize_squad};

const MAX_CAMPAIGNS: usize = 32;
const MAX_SQUADS_PER_CAMPAIGN: usize = 24;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PersistedCampaignStore {
    pub active_campaign_id: Option<String>,
    pub campaigns: Vec<CampaignSave>,
}

pub struct CampaignManager {
    storage_path: Option<PathBuf>,
    store: PersistedCampaignStore,
}

enum DiskLoadResult {
    Loaded(PersistedCampaignStore),
    NotFound,
    Corrupt,
}

pub fn now_unix_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

impl CampaignManager {
    pub fn load(repo: &EncyclopediaRepo, storage_dir: Option<PathBuf>) -> Self {
        let storage_path = storage_dir.map(|d| {
            let _ = fs::create_dir_all(&d);
            d.join("campaigns_v1.json")
        });

        let (mut store, should_seed) = match storage_path.as_deref() {
            Some(path) => match Self::read_from_disk(path) {
                DiskLoadResult::Loaded(mut s) => {
                    for c in &mut s.campaigns {
                        sanitize_campaign(c, repo);
                    }
                    reconcile_active_id(&mut s);
                    (s, false)
                }
                DiskLoadResult::NotFound => (Self::default_store(repo), true),
                DiskLoadResult::Corrupt => {
                    let backup = path.with_extension("json.corrupt.bak");
                    let _ = fs::rename(path, backup);
                    (Self::default_store(repo), true)
                }
            },
            None => (Self::default_store(repo), false),
        };
        reconcile_active_id(&mut store);

        let mgr = Self {
            storage_path,
            store,
        };
        if should_seed {
            let _ = mgr.persist();
        }
        mgr
    }

    fn read_from_disk(path: &Path) -> DiskLoadResult {
        match fs::read_to_string(path) {
            Ok(content) => match serde_json::from_str::<PersistedCampaignStore>(&content) {
                Ok(store) => DiskLoadResult::Loaded(store),
                Err(_) => DiskLoadResult::Corrupt,
            },
            Err(e) if e.kind() == ErrorKind::NotFound => DiskLoadResult::NotFound,
            Err(_) => DiskLoadResult::Corrupt,
        }
    }

    /// Seed one welcoming starter campaign (Scenario 1 黄巾之乱 · 张角) on brand-new install
    /// so users immediately experience the Monarch Campaign hub without an empty state.
    fn default_store(repo: &EncyclopediaRepo) -> PersistedCampaignStore {
        if let Some(c) = build_campaign_from_scenario(repo, 1, "king02_张角", None) {
            let active_id = Some(c.id.clone());
            return PersistedCampaignStore {
                active_campaign_id: active_id,
                campaigns: vec![c],
            };
        }
        PersistedCampaignStore::default()
    }

    fn persist(&self) -> Result<(), String> {
        let Some(ref path) = self.storage_path else {
            return Ok(());
        };
        let json = serde_json::to_string_pretty(&self.store)
            .map_err(|e| format!("序列化君主存档失败: {}", e))?;
        let tmp_path = path.with_extension(format!("tmp.{}", Uuid::new_v4()));
        fs::write(&tmp_path, json).map_err(|e| format!("写入临时存档文件失败: {}", e))?;
        if let Err(e) = fs::rename(&tmp_path, path) {
            let _ = fs::remove_file(path);
            fs::rename(&tmp_path, path).map_err(|_| {
                let _ = fs::remove_file(&tmp_path);
                format!("保存君主存档失败: {}", e)
            })?;
        }
        Ok(())
    }

    pub fn snapshot(&self, repo: &EncyclopediaRepo) -> CampaignStateSnapshot {
        let campaigns = self
            .store
            .campaigns
            .iter()
            .map(|c| CampaignAnalysis {
                campaign: c.clone(),
                analyzed_squads: c.squads.iter().map(|s| analyze_squad(s, repo)).collect(),
            })
            .collect();
        CampaignStateSnapshot {
            active_campaign_id: self.store.active_campaign_id.clone(),
            campaigns,
        }
    }

    pub fn raw_campaigns(&self) -> (Option<String>, Vec<CampaignSave>) {
        (
            self.store.active_campaign_id.clone(),
            self.store.campaigns.clone(),
        )
    }

    pub fn create_campaign(
        &mut self,
        repo: &EncyclopediaRepo,
        scenario_id: u8,
        monarch_id: &str,
        custom_name: Option<String>,
    ) -> Result<CampaignStateSnapshot, String> {
        if self.store.campaigns.len() >= MAX_CAMPAIGNS {
            return Err(format!("最多仅支持保留 {} 个君主存档", MAX_CAMPAIGNS));
        }
        let campaign = build_campaign_from_scenario(repo, scenario_id, monarch_id, custom_name)
            .ok_or_else(|| "未找到对应的历史时期或君主数据".to_string())?;
        let prev = self.store.clone();
        self.store.active_campaign_id = Some(campaign.id.clone());
        self.store.campaigns.insert(0, campaign);
        if let Err(e) = self.persist() {
            self.store = prev;
            return Err(e);
        }
        Ok(self.snapshot(repo))
    }

    pub fn upsert_campaign(
        &mut self,
        mut campaign: CampaignSave,
        repo: &EncyclopediaRepo,
    ) -> Result<CampaignStateSnapshot, String> {
        sanitize_campaign(&mut campaign, repo);
        campaign.updated_at = now_unix_secs();

        let prev = self.store.clone();
        if let Some(pos) = self
            .store
            .campaigns
            .iter()
            .position(|c| c.id == campaign.id)
        {
            self.store.campaigns[pos] = campaign;
        } else {
            if self.store.campaigns.len() >= MAX_CAMPAIGNS {
                return Err(format!("最多仅支持保留 {} 个君主存档", MAX_CAMPAIGNS));
            }
            self.store.active_campaign_id = Some(campaign.id.clone());
            self.store.campaigns.insert(0, campaign);
        }
        reconcile_active_id(&mut self.store);

        if let Err(e) = self.persist() {
            self.store = prev;
            return Err(e);
        }
        Ok(self.snapshot(repo))
    }

    pub fn set_active_campaign(
        &mut self,
        campaign_id: &str,
        repo: &EncyclopediaRepo,
    ) -> Result<CampaignStateSnapshot, String> {
        if !self.store.campaigns.iter().any(|c| c.id == campaign_id) {
            return Err("目标君主存档不存在".to_string());
        }
        let prev = self.store.clone();
        self.store.active_campaign_id = Some(campaign_id.to_string());
        if let Err(e) = self.persist() {
            self.store = prev;
            return Err(e);
        }
        Ok(self.snapshot(repo))
    }

    pub fn delete_campaign(
        &mut self,
        campaign_id: &str,
        repo: &EncyclopediaRepo,
    ) -> Result<CampaignStateSnapshot, String> {
        let prev = self.store.clone();
        self.store.campaigns.retain(|c| c.id != campaign_id);
        reconcile_active_id(&mut self.store);
        if let Err(e) = self.persist() {
            self.store = prev;
            return Err(e);
        }
        Ok(self.snapshot(repo))
    }

    pub fn import_campaigns(
        &mut self,
        incoming: Vec<CampaignSave>,
        active_id: Option<String>,
        replace: bool,
        repo: &EncyclopediaRepo,
    ) -> Result<CampaignStateSnapshot, String> {
        let mut sanitized: Vec<CampaignSave> = Vec::new();
        for mut c in incoming {
            sanitize_campaign(&mut c, repo);
            if !sanitized.iter().any(|x| x.id == c.id) {
                sanitized.push(c);
            }
            if sanitized.len() >= MAX_CAMPAIGNS {
                break;
            }
        }

        let prev = self.store.clone();
        if replace {
            self.store.campaigns = sanitized;
            self.store.active_campaign_id = active_id;
        } else {
            for c in sanitized {
                if let Some(pos) = self.store.campaigns.iter().position(|x| x.id == c.id) {
                    self.store.campaigns[pos] = c;
                } else if self.store.campaigns.len() < MAX_CAMPAIGNS {
                    self.store.campaigns.push(c);
                }
            }
            if self.store.active_campaign_id.is_none() {
                self.store.active_campaign_id = active_id;
            }
        }
        reconcile_active_id(&mut self.store);

        if let Err(e) = self.persist() {
            self.store = prev;
            return Err(e);
        }
        Ok(self.snapshot(repo))
    }
}

fn reconcile_active_id(store: &mut PersistedCampaignStore) {
    let valid = store
        .active_campaign_id
        .as_deref()
        .map(|id| store.campaigns.iter().any(|c| c.id == id))
        .unwrap_or(false);
    if !valid {
        store.active_campaign_id = store.campaigns.first().map(|c| c.id.clone());
    }
}

pub fn build_campaign_from_scenario(
    repo: &EncyclopediaRepo,
    scenario_id: u8,
    monarch_id: &str,
    custom_name: Option<String>,
) -> Option<CampaignSave> {
    let scenario = repo.scenarios.iter().find(|s| s.id == scenario_id)?;
    let monarch = scenario
        .monarchs
        .iter()
        .find(|m| m.id == monarch_id || m.name == monarch_id)?;

    let mut owned_ids: Vec<i32> = Vec::new();
    for &gid in &monarch.initial_general_ids {
        if repo.get_general(gid).is_some() && !owned_ids.contains(&gid) {
            owned_ids.push(gid);
        }
    }

    // Build 1 recommended starter squad ranked by cultivation value (monarch prioritized if strong)
    let mut ranked: Vec<i32> = owned_ids.clone();
    ranked.sort_by(|a, b| {
        let ga = repo.get_general(*a);
        let gb = repo.get_general(*b);
        let sa = ga.map(|g| g.cultivation.value_score).unwrap_or(0);
        let sb = gb.map(|g| g.cultivation.value_score).unwrap_or(0);
        sb.cmp(&sa).then_with(|| a.cmp(b))
    });
    let starter_members: Vec<SquadMemberSlot> = ranked
        .into_iter()
        .take(5)
        .map(|gid| SquadMemberSlot {
            general_id: gid,
            weapon_id: None,
            horse_id: None,
            book_id: None,
            role_note: String::new(),
        })
        .collect();
    let leader_id = starter_members.first().map(|m| m.general_id);

    let starter_squad = Squad {
        id: Uuid::new_v4().to_string(),
        name: format!("{} · 主战一队", monarch.name),
        leader_id,
        members: starter_members,
        formation_id: Some(1),
        notes: format!(
            "{}（{}年）开局按培养价值自动整编的首发主力。",
            scenario.name, scenario.year
        ),
        tags: vec![scenario.name.clone(), monarch.name.clone()],
    };

    let name = custom_name
        .map(|s| s.trim().chars().take(48).collect::<String>())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| format!("{} · {}", scenario.name, monarch.name));

    let mut campaign = CampaignSave {
        id: Uuid::new_v4().to_string(),
        name,
        scenario_id: scenario.id,
        scenario_name: scenario.name.clone(),
        scenario_year: scenario.year,
        monarch_id: monarch.id.clone(),
        monarch_name: monarch.name.clone(),
        monarch_general_id: monarch.monarch_general_id,
        cities: monarch.cities.clone(),
        owned_general_ids: owned_ids,
        general_notes: HashMap::new(),
        squads: vec![starter_squad],
        updated_at: now_unix_secs(),
    };
    sanitize_campaign(&mut campaign, repo);
    Some(campaign)
}

pub fn sanitize_campaign(campaign: &mut CampaignSave, repo: &EncyclopediaRepo) {
    campaign.id = campaign.id.trim().to_string();
    if campaign.id.is_empty() {
        campaign.id = Uuid::new_v4().to_string();
    }
    campaign.name = campaign.name.trim().chars().take(48).collect();
    if campaign.name.is_empty() {
        campaign.name = format!("{} · {}", campaign.scenario_name, campaign.monarch_name);
    }

    let mut clean_owned: Vec<i32> = Vec::with_capacity(campaign.owned_general_ids.len());
    for gid in campaign.owned_general_ids.drain(..) {
        if repo.get_general(gid).is_some() && !clean_owned.contains(&gid) {
            clean_owned.push(gid);
        }
    }
    campaign.owned_general_ids = clean_owned;

    // Sanitize custom general notes (keep only valid owned IDs, cap length)
    campaign.general_notes.retain(|k, v| {
        let valid_id = k
            .parse::<i32>()
            .ok()
            .map(|id| campaign.owned_general_ids.contains(&id))
            .unwrap_or(false);
        let trimmed: String = v.trim().chars().take(60).collect();
        *v = trimmed;
        valid_id && !v.is_empty()
    });

    // Sanitize squads belonging to this campaign
    campaign.squads.truncate(MAX_SQUADS_PER_CAMPAIGN);
    for sq in &mut campaign.squads {
        // Ensure squad members exist in the owned roster; auto-sync if imported
        for m in &sq.members {
            if repo.get_general(m.general_id).is_some()
                && !campaign.owned_general_ids.contains(&m.general_id)
            {
                campaign.owned_general_ids.push(m.general_id);
            }
        }
        sanitize_squad(sq, repo);
    }
}
