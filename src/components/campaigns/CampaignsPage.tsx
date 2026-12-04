import { useMemo, useState } from "react";
import {
  Crown,
  Plus,
  UserPlus,
  Trash2,
  FileJson,
  Shield,
  Users,
  LayoutGrid,
  List,
  ArrowLeftRight,
  MapPin,
  RotateCcw,
  Layers,
  Eye,
} from "lucide-react";
import type {
  CampaignAnalysis,
  CampaignSave,
  CampaignStateSnapshot,
  FormationInfo,
  General,
  ItemInfo,
  ScenarioInfo,
  Squad,
  SquadAnalysis,
} from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { EmptyState } from "../common/EmptyState";
import { SquadsPage } from "../squads/SquadsPage";
import { SquadGeneralDrawer } from "../squads/SquadGeneralDrawer";
import { GeneralCompareModal } from "../generals/GeneralCompareModal";
import { NewCampaignModal } from "./NewCampaignModal";
import { CampaignRecruitModal } from "./CampaignRecruitModal";
import { BackupModal } from "./BackupModal";

interface CampaignsPageProps {
  campaignState: CampaignStateSnapshot;
  scenarios: ScenarioInfo[];
  allGenerals: General[];
  items: ItemInfo[];
  formations: FormationInfo[];
  templateSquads: SquadAnalysis[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
  onCreateCampaign: (
    scenarioId: number,
    monarchId: string,
    customName?: string
  ) => Promise<void>;
  onSaveCampaign: (campaign: CampaignSave) => Promise<void>;
  onSelectCampaign: (campaignId: string) => Promise<void>;
  onDeleteCampaign: (campaignId: string) => Promise<void>;
  onSaveTemplateSquad: (squad: Squad) => Promise<SquadAnalysis | void>;
  onDeleteTemplateSquad: (squadId: string) => Promise<void>;
  onResetTemplateSquads: () => Promise<void>;
  onImportTemplateToCampaign: (squad: Squad, recruitMissing: boolean) => void;
  onExportBackup: () => Promise<string>;
  onImportBackup: (json: string, replace: boolean) => Promise<void>;
  onJumpToGeneral: (generalId: number) => void;
  onOpenTemplatesTab: () => void;
}

type SubView = "squads" | "roster" | "templates";

const ROLE_COLUMNS: Array<{
  key: string;
  title: string;
  sub: string;
  color: string;
  tiers: string[];
}> = [
  {
    key: "core",
    title: "必练核心",
    sub: "武95+ 绝世猛将 · 顶配双核绝顶军师",
    color: "#FFD700",
    tiers: ["S"],
  },
  {
    key: "main",
    title: "主力培养 & 军师专精",
    sub: "武80–94 各档主力 · 专职核心/辅助军师",
    color: "#FF8547",
    tiers: ["A", "B_ADV"],
  },
  {
    key: "early",
    title: "前期过渡",
    sub: "武75–79 过渡将领 · 特技开荒工具人",
    color: "#7CE8A8",
    tiers: ["B"],
  },
  {
    key: "keeper",
    title: "后方看家",
    sub: "武<75 无核心技 · 后方内政搜索/运粮",
    color: "#9A8F7D",
    tiers: ["C"],
  },
];

export function CampaignsPage({
  campaignState,
  scenarios,
  allGenerals,
  items,
  formations,
  templateSquads,
  isMobile,
  isSimulatedFrame,
  onCreateCampaign,
  onSaveCampaign,
  onSelectCampaign,
  onDeleteCampaign,
  onSaveTemplateSquad,
  onDeleteTemplateSquad,
  onResetTemplateSquads,
  onImportTemplateToCampaign,
  onExportBackup,
  onImportBackup,
  onJumpToGeneral,
  onOpenTemplatesTab,
}: CampaignsPageProps) {
  const [subView, setSubView] = useState<SubView>("squads");
  const [rosterLayout, setRosterLayout] = useState<"board" | "list">("board");
  const [mobileRoleFilter, setMobileRoleFilter] = useState<string>("all");
  const [activeSquadIdByCampaign, setActiveSquadIdByCampaign] = useState<
    Record<string, string | null>
  >({});
  const [activeTemplateSquadId, setActiveTemplateSquadId] = useState<string | null>(
    templateSquads[0]?.squad.id ?? null
  );

  const [newModalOpen, setNewModalOpen] = useState(false);
  const [recruitModalOpen, setRecruitModalOpen] = useState(false);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetRoster, setConfirmResetRoster] = useState(false);

  const [inspectedGeneral, setInspectedGeneral] = useState<General | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareLeft, setCompareLeft] = useState<General | null>(null);
  const [compareRight, setCompareRight] = useState<General | null>(null);

  const generalsById = useMemo(
    () => new Map(allGenerals.map((g) => [g.id, g])),
    [allGenerals]
  );

  const activeEntry: CampaignAnalysis | null = useMemo(() => {
    return (
      campaignState.campaigns.find(
        (c) => c.campaign.id === campaignState.activeCampaignId
      ) ??
      campaignState.campaigns[0] ??
      null
    );
  }, [campaignState]);

  const activeCampaign = activeEntry?.campaign ?? null;

  const ownedIdSet = useMemo(
    () => new Set(activeCampaign?.ownedGeneralIds ?? []),
    [activeCampaign]
  );

  const ownedGenerals = useMemo(() => {
    if (!activeCampaign) return [];
    return activeCampaign.ownedGeneralIds
      .map((id) => generalsById.get(id))
      .filter((g): g is General => g != null)
      .sort((a, b) => b.cultivation.valueScore - a.cultivation.valueScore);
  }, [activeCampaign, generalsById]);

  const activeCampaignSquadId = activeCampaign
    ? activeSquadIdByCampaign[activeCampaign.id] ??
      activeEntry?.analyzedSquads[0]?.squad.id ??
      null
    : null;

  const handleSaveCampaignSquad = async (squad: Squad) => {
    if (!activeCampaign) return;
    const exists = activeCampaign.squads.some((s) => s.id === squad.id);
    const nextSquads = exists
      ? activeCampaign.squads.map((s) => (s.id === squad.id ? squad : s))
      : [...activeCampaign.squads, squad];
    await onSaveCampaign({ ...activeCampaign, squads: nextSquads });
    setActiveSquadIdByCampaign((prev) => ({ ...prev, [activeCampaign.id]: squad.id }));
  };

  const handleDeleteCampaignSquad = async (squadId: string) => {
    if (!activeCampaign) return;
    const nextSquads = activeCampaign.squads.filter((s) => s.id !== squadId);
    await onSaveCampaign({ ...activeCampaign, squads: nextSquads });
    setActiveSquadIdByCampaign((prev) => ({
      ...prev,
      [activeCampaign.id]: nextSquads[0]?.id ?? null,
    }));
  };

  const handleAddGeneralsToRoster = (newIds: number[]) => {
    if (!activeCampaign || newIds.length === 0) return;
    const merged = Array.from(new Set([...activeCampaign.ownedGeneralIds, ...newIds]));
    void onSaveCampaign({ ...activeCampaign, ownedGeneralIds: merged });
  };

  const handleRemoveGeneralFromRoster = (generalId: number) => {
    if (!activeCampaign) return;
    const nextOwned = activeCampaign.ownedGeneralIds.filter((id) => id !== generalId);
    const nextSquads = activeCampaign.squads.map((sq) => {
      const members = sq.members.filter((m) => m.generalId !== generalId);
      const leaderId =
        sq.leaderId === generalId ? members[0]?.generalId ?? null : sq.leaderId;
      return { ...sq, members, leaderId };
    });
    void onSaveCampaign({
      ...activeCampaign,
      ownedGeneralIds: nextOwned,
      squads: nextSquads,
    });
  };

  const handleResetInitialRoster = () => {
    if (!activeCampaign) return;
    const sc = scenarios.find((s) => s.id === activeCampaign.scenarioId);
    const mon = sc?.monarchs.find(
      (m) => m.id === activeCampaign.monarchId || m.name === activeCampaign.monarchName
    );
    if (!mon) return;
    const initialSet = new Set(mon.initialGeneralIds);
    const nextSquads = activeCampaign.squads.map((sq) => {
      const members = sq.members.filter((m) => initialSet.has(m.generalId));
      const leaderId =
        sq.leaderId && initialSet.has(sq.leaderId)
          ? sq.leaderId
          : members[0]?.generalId ?? null;
      return { ...sq, members, leaderId };
    });
    void onSaveCampaign({
      ...activeCampaign,
      ownedGeneralIds: [...mon.initialGeneralIds],
      squads: nextSquads,
    });
  };

  const openCompare = (g: General) => {
    setCompareLeft(g);
    const pool = ownedGenerals.length > 1 ? ownedGenerals : allGenerals;
    setCompareRight(pool.find((x) => x.id !== g.id) ?? allGenerals[0] ?? null);
    setCompareOpen(true);
  };

  const campaignToDelete = campaignState.campaigns.find(
    (c) => c.campaign.id === confirmDeleteId
  );

  return (
    <div
      className={
        isMobile
          ? "flex w-full flex-col pb-6"
          : "flex h-full w-full flex-col overflow-hidden"
      }
    >
      {/* Top Multi-Monarch Save Switcher Strip */}
      <div
        className={`shrink-0 border-b border-border-subtle bg-[#1B1612]/95 ${
          isMobile ? "px-3 py-2 space-y-2" : "px-4 py-2.5"
        }`}
      >
        {/* Row 1: Save Slots + Utility Buttons */}
        <div
          className={
            isMobile
              ? "space-y-2"
              : "flex flex-wrap items-center justify-between gap-2"
          }
        >
          {/* Scrollable Save Slots */}
          <div
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="thin-x-scroll flex min-w-0 flex-1 items-center gap-2 overflow-x-auto pb-1.5"
          >
            {campaignState.campaigns.map((entry) => {
              const c = entry.campaign;
              const active = c.id === activeCampaign?.id;
              const mg = c.monarchGeneralId
                ? generalsById.get(c.monarchGeneralId)
                : undefined;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => void onSelectCampaign(c.id)}
                  className={`touch-target flex shrink-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                    active
                      ? "border-[#FFD700]/85 bg-gradient-to-r from-[#3D2E1E] to-[#292017] text-gold-bright shadow-[0_0_12px_rgba(255,215,0,0.16)]"
                      : "border-border-subtle bg-surface-card text-ink-secondary hover:border-gold/60 hover:text-ink-primary"
                  }`}
                >
                  {mg ? (
                    <GeneralAvatar
                      src={mg.avatarUrl}
                      name={c.monarchName}
                      size="sm"
                      highlight={active}
                    />
                  ) : (
                    <div className="flex h-7 w-7 items-center justify-center rounded bg-surface-base font-serif-cn text-xs font-bold text-gold">
                      {c.monarchName.slice(0, 1)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="max-w-[130px] truncate font-serif-cn text-xs font-bold">
                        {c.name}
                      </span>
                      <span className="shrink-0 rounded bg-surface-base/90 px-1 py-[1px] font-mono text-[9.5px] text-gold">
                        {c.scenarioYear}
                      </span>
                    </div>
                    <div className="whitespace-nowrap text-[10px] text-ink-muted">
                      麾下 {c.ownedGeneralIds.length}将 · {c.squads.length}编队
                    </div>
                  </div>
                </button>
              );
            })}

            {!isMobile && (
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="btn-cinnabar touch-target inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>新建君主档</span>
              </button>
            )}
          </div>

          {/* Action Row (never clips on 412px mobile!) */}
          <div className="flex shrink-0 items-center gap-1.5">
            {isMobile && (
              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="btn-cinnabar inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>新建君主档</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setBackupModalOpen(true)}
              className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-gold-bright hover:border-gold"
            >
              <FileJson className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isMobile ? "备份" : "存档备份"}</span>
            </button>
            {activeCampaign && (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(activeCampaign.id)}
                aria-label="删除当前存档"
                title="删除当前君主存档"
                className="inline-flex items-center justify-center rounded-lg border border-[#612525] bg-[#301616] px-2.5 py-1.5 text-xs text-cinnabar-bright hover:border-[#F87171]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Active Campaign Sub-Navigation & Summary Bar */}
        {activeCampaign && (
          <div
            className={
              isMobile
                ? "space-y-2 border-t border-border-subtle/70 pt-2"
                : "mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle/70 pt-2"
            }
          >
            <div
              className={
                isMobile
                  ? "grid grid-cols-3 gap-1.5"
                  : "flex items-center gap-1.5"
              }
            >
              <button
                type="button"
                onClick={() => setSubView("squads")}
                className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  subView === "squads"
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Shield className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isMobile ? `编队(${activeCampaign.squads.length})` : `本势力编队 (${activeCampaign.squads.length})`}</span>
              </button>
              <button
                type="button"
                onClick={() => setSubView("roster")}
                className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  subView === "roster"
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{isMobile ? `分岗(${ownedGenerals.length})` : `麾下武将·自动分岗 (${ownedGenerals.length})`}</span>
              </button>
              {isMobile ? (
                <button
                  type="button"
                  onClick={() => setSubView("templates")}
                  className={`inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                    subView === "templates"
                      ? "border-gold bg-surface-active text-gold-bright"
                      : "border-border-subtle bg-surface-panel text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>模板</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenTemplatesTab}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface-base/80 px-2.5 py-1.5 text-[11px] font-medium text-ink-secondary hover:border-gold hover:text-gold-bright"
                >
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  外部模板编队
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] text-ink-secondary">
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
                <span className="truncate">
                  {activeCampaign.cities.length}城：{activeCampaign.cities.slice(0, 3).join("、")}
                  {activeCampaign.cities.length > 3 ? "…" : ""}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setRecruitModalOpen(true)}
                className="btn-cinnabar inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold"
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                招募 / 俘虏新将
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Sub-View Content */}
      <div className={isMobile ? "w-full" : "min-h-0 flex-1 overflow-hidden"}>
        {!activeCampaign ? (
          <EmptyState
            title="尚未创建君主征程存档"
            description="选择一个历史时期（黄巾之乱~三国鼎立）与君主，自动带入初始城池与武将，开启您的专属势力编队与培养规划。"
            actionLabel="新建第一个君主档"
            onAction={() => setNewModalOpen(true)}
          />
        ) : subView === "squads" ? (
          <SquadsPage
            mode="campaign"
            campaignLabel={activeCampaign.monarchName}
            squads={activeEntry?.analyzedSquads ?? []}
            activeSquadId={activeCampaignSquadId}
            onSelectSquad={(id) =>
              setActiveSquadIdByCampaign((prev) => ({
                ...prev,
                [activeCampaign.id]: id,
              }))
            }
            onSaveSquad={handleSaveCampaignSquad}
            onDeleteSquad={handleDeleteCampaignSquad}
            onOpenRecruitGeneral={() => setRecruitModalOpen(true)}
            onJumpToGeneral={onJumpToGeneral}
            generals={ownedGenerals}
            items={items}
            formations={formations}
            isMobile={isMobile}
            isSimulatedFrame={isSimulatedFrame}
          />
        ) : subView === "templates" ? (
          <SquadsPage
            mode="template"
            activeCampaign={activeEntry}
            onImportTemplateToCampaign={onImportTemplateToCampaign}
            squads={templateSquads}
            activeSquadId={activeTemplateSquadId}
            onSelectSquad={setActiveTemplateSquadId}
            onSaveSquad={onSaveTemplateSquad}
            onDeleteSquad={onDeleteTemplateSquad}
            onResetDefaults={onResetTemplateSquads}
            onJumpToGeneral={onJumpToGeneral}
            generals={allGenerals}
            items={items}
            formations={formations}
            isMobile={isMobile}
            isSimulatedFrame={isSimulatedFrame}
          />
        ) : (
          /* Roster Auto-Grouped Cultivation Board */
          <div
            className={
              isMobile
                ? "p-3 space-y-3"
                : "h-full overflow-y-auto p-5 space-y-4"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-serif-cn text-sm font-bold text-gold-bright">
                  「{activeCampaign.monarchName}」麾下名将分岗（{ownedGenerals.length} 位）
                </h2>
                {!isMobile && (
                  <p className="text-[11px] text-ink-muted">
                    按培养价值自动分流，点击武将可查六维雷达与习技长卷，一键 PK 对比决定先练谁
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {!isMobile && (
                  <div className="inline-flex rounded-lg border border-border-default bg-surface-base p-0.5">
                    <button
                      type="button"
                      onClick={() => setRosterLayout("board")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        rosterLayout === "board"
                          ? "bg-surface-active text-gold-bright"
                          : "text-ink-muted hover:text-ink-primary"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                      分岗看板
                    </button>
                    <button
                      type="button"
                      onClick={() => setRosterLayout("list")}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                        rosterLayout === "list"
                          ? "bg-surface-active text-gold-bright"
                          : "text-ink-muted hover:text-ink-primary"
                      }`}
                    >
                      <List className="h-3.5 w-3.5" aria-hidden="true" />
                      紧凑名单
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmResetRoster(true)}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-border-default bg-surface-card px-2.5 py-1.5 text-[11px] text-ink-secondary hover:border-gold hover:text-gold-bright"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  还原初始将
                </button>
              </div>
            </div>

            {/* Mobile Horizontal Role Filter Pills */}
            {isMobile && (
              <div
                onWheel={(e) => {
                  if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                    e.currentTarget.scrollLeft += e.deltaY;
                  }
                }}
                className="thin-x-scroll flex items-center gap-1.5 overflow-x-auto pb-1.5"
              >
                <button
                  type="button"
                  onClick={() => setMobileRoleFilter("all")}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-bold ${
                    mobileRoleFilter === "all"
                      ? "border-gold bg-surface-active text-gold-bright"
                      : "border-border-subtle bg-surface-panel text-ink-secondary"
                  }`}
                >
                  全部 ({ownedGenerals.length})
                </button>
                {ROLE_COLUMNS.map((col) => {
                  const cnt = ownedGenerals.filter((g) =>
                    col.tiers.includes(g.cultivation.tier)
                  ).length;
                  const active = mobileRoleFilter === col.key;
                  return (
                    <button
                      key={col.key}
                      type="button"
                      onClick={() => setMobileRoleFilter(col.key)}
                      style={
                        active
                          ? {
                              borderColor: col.color,
                              color: col.color,
                              backgroundColor: `${col.color}22`,
                            }
                          : undefined
                      }
                      className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-bold ${
                        active
                          ? ""
                          : "border-border-subtle bg-surface-panel text-ink-secondary"
                      }`}
                    >
                      {col.key === "main" ? "主力·军师" : col.title} ({cnt})
                    </button>
                  );
                })}
              </div>
            )}

            {isMobile || rosterLayout === "board" ? (
              <div
                className={
                  isMobile
                    ? "grid grid-cols-1 gap-3"
                    : "grid grid-cols-2 gap-3.5 xl:grid-cols-4"
                }
              >
                {ROLE_COLUMNS.filter(
                  (col) => !isMobile || mobileRoleFilter === "all" || mobileRoleFilter === col.key
                ).map((col) => {
                  const list = ownedGenerals.filter((g) =>
                    col.tiers.includes(g.cultivation.tier)
                  );
                  return (
                    <div
                      key={col.key}
                      className="card-surface flex flex-col rounded-xl overflow-hidden"
                    >
                      <div
                        className="border-b border-border-subtle px-3.5 py-2.5"
                        style={{ backgroundColor: `${col.color}14` }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="font-serif-cn text-sm font-bold"
                            style={{ color: col.color }}
                          >
                            {col.title}
                          </span>
                          <span className="rounded-full bg-surface-base px-2 py-0.5 font-mono text-[11px] font-bold text-ink-primary">
                            {list.length}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-ink-muted">
                          {col.sub}
                        </div>
                      </div>

                      <div className="space-y-2 p-2.5">
                        {list.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-border-subtle py-6 text-center text-[11px] text-ink-muted">
                            暂无此档武将
                          </div>
                        ) : (
                          list.map((g) => {
                            const isMonarch = g.id === activeCampaign.monarchGeneralId;
                            return (
                              <div
                                key={g.id}
                                className="rounded-lg border border-border-subtle bg-surface-base/90 p-2.5 space-y-2 transition-colors hover:border-gold/60"
                              >
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setInspectedGeneral(g)}
                                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                  >
                                    <GeneralAvatar
                                      src={g.avatarUrl}
                                      name={g.name}
                                      size="sm"
                                      highlight={isMonarch}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-1">
                                        <span className="truncate font-serif-cn text-sm font-bold text-ink-primary">
                                          {g.name}
                                        </span>
                                        {isMonarch && (
                                          <Crown
                                            className="h-3 w-3 text-[#FFD700]"
                                            aria-label="君主"
                                          />
                                        )}
                                      </div>
                                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10.5px]">
                                        <span className="text-cinnabar-bright">
                                          武{g.baseForce}
                                        </span>
                                        <span className="text-military-bright">
                                          智{g.baseIntellect}
                                        </span>
                                        <span
                                          className="font-bold"
                                          style={{ color: g.cultivation.tierColor }}
                                        >
                                          {g.cultivation.valueScore}分
                                        </span>
                                      </div>
                                      <div className="mt-1">
                                        <span
                                          className="inline-block rounded px-1.5 py-[1px] text-[9.5px] font-semibold"
                                          style={{
                                            color: g.cultivation.tierColor,
                                            backgroundColor: `${g.cultivation.tierColor}18`,
                                            border: `1px solid ${g.cultivation.tierColor}40`,
                                          }}
                                        >
                                          {g.cultivation.bracketLabel}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                </div>

                                {g.cultivation.ultimateSkills.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {g.cultivation.ultimateSkills.slice(0, 2).map((u) => (
                                      <span
                                        key={u}
                                        className="rounded border border-[#FFD700]/50 bg-[#4A3516]/80 px-1.5 py-[1px] text-[9.5px] font-bold text-[#FFD700]"
                                      >
                                        ★{u}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <div className="flex items-center justify-between gap-1 border-t border-border-subtle/60 pt-1.5 text-[10.5px]">
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => setInspectedGeneral(g)}
                                      className="inline-flex items-center gap-0.5 rounded border border-border-default bg-surface-card px-2 py-0.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
                                    >
                                      <Eye className="h-3 w-3" aria-hidden="true" />
                                      详情
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openCompare(g)}
                                      className="inline-flex items-center gap-0.5 rounded border border-border-default bg-surface-card px-2 py-0.5 text-gold-bright hover:border-gold"
                                    >
                                      <ArrowLeftRight className="h-3 w-3" aria-hidden="true" />
                                      PK
                                    </button>
                                  </div>
                                  {!isMonarch && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveGeneralFromRoster(g.id)}
                                      className="rounded px-1.5 py-0.5 text-ink-muted hover:text-cinnabar-bright"
                                    >
                                      移出
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Compact List View */
              <div className="card-surface overflow-x-auto rounded-xl">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-border-default bg-[#191410] text-[11px] text-ink-muted">
                    <tr>
                      <th className="py-2.5 pl-4 pr-2">武将</th>
                      <th className="px-2 py-2.5">培养定位</th>
                      <th className="px-2 py-2.5 text-right">武 / 智</th>
                      <th className="px-2 py-2.5">终极技 / 实战建议</th>
                      <th className="py-2.5 pl-2 pr-4 text-right">操作</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2B231C]">
                    {ownedGenerals.map((g) => {
                      const isMonarch = g.id === activeCampaign.monarchGeneralId;
                      return (
                        <tr key={g.id} className="hover:bg-surface-panel/80">
                          <td className="py-2 pl-4 pr-2">
                            <button
                              type="button"
                              onClick={() => setInspectedGeneral(g)}
                              className="flex items-center gap-2 text-left"
                            >
                              <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" />
                              <span className="font-serif-cn text-sm font-bold text-ink-primary">
                                {g.name}
                              </span>
                            </button>
                          </td>
                          <td className="px-2 py-2 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="rounded px-2 py-0.5 text-[11px] font-bold"
                                style={{
                                  color: g.cultivation.tierColor,
                                  backgroundColor: `${g.cultivation.tierColor}20`,
                                  border: `1px solid ${g.cultivation.tierColor}55`,
                                }}
                              >
                                {g.cultivation.tierLabel} {g.cultivation.valueScore}
                              </span>
                              <span className="text-[10.5px] text-ink-secondary">
                                {g.cultivation.bracketLabel}
                              </span>
                            </div>
                          </td>
                          <td className="px-2 py-2 text-right font-mono whitespace-nowrap">
                            <span className="text-cinnabar-bright">{g.baseForce}</span>
                            <span className="mx-1 text-ink-muted">/</span>
                            <span className="text-military-bright">{g.baseIntellect}</span>
                          </td>
                          <td className="max-w-[340px] truncate px-2 py-2 text-[11px] text-ink-secondary">
                            {g.cultivation.roleAdvice}
                          </td>
                          <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openCompare(g)}
                                className="rounded border border-border-default bg-surface-card px-2 py-1 text-[11px] text-gold-bright hover:border-gold"
                              >
                                PK
                              </button>
                              {!isMonarch && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGeneralFromRoster(g.id)}
                                  className="rounded border border-[#612525] bg-[#301616] px-2 py-1 text-[11px] text-cinnabar-bright"
                                >
                                  移出
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals & Drawers */}
      <NewCampaignModal
        open={newModalOpen}
        scenarios={scenarios}
        generalsById={generalsById}
        isMobile={isMobile}
        contained={isSimulatedFrame}
        onClose={() => setNewModalOpen(false)}
        onCreate={onCreateCampaign}
      />

      {activeCampaign && (
        <CampaignRecruitModal
          open={recruitModalOpen}
          campaignName={activeCampaign.name}
          allGenerals={allGenerals}
          ownedIds={ownedIdSet}
          isMobile={isMobile}
          contained={isSimulatedFrame}
          onClose={() => setRecruitModalOpen(false)}
          onAddGenerals={handleAddGeneralsToRoster}
        />
      )}

      <BackupModal
        open={backupModalOpen}
        isMobile={isMobile}
        contained={isSimulatedFrame}
        onClose={() => setBackupModalOpen(false)}
        onExportJson={onExportBackup}
        onImportJson={onImportBackup}
      />

      <SquadGeneralDrawer
        general={inspectedGeneral}
        allGenerals={allGenerals}
        inSquad={false}
        isSquadFull={false}
        isMobile={isMobile}
        isSimulatedFrame={isSimulatedFrame}
        onClose={() => setInspectedGeneral(null)}
        onSelectGeneral={setInspectedGeneral}
        onToggleMember={() => {}}
        onJumpToGeneralsPage={onJumpToGeneral}
      />

      <GeneralCompareModal
        open={compareOpen}
        leftGeneral={compareLeft}
        rightGeneral={compareRight}
        allGenerals={allGenerals}
        isMobile={isMobile}
        contained={isSimulatedFrame}
        onChangeLeft={setCompareLeft}
        onChangeRight={setCompareRight}
        onClose={() => setCompareOpen(false)}
      />

      <ConfirmDialog
        open={confirmDeleteId != null}
        title="确认删除君主存档"
        description={
          campaignToDelete
            ? `确定要永久删除存档「${campaignToDelete.campaign.name}」吗？该存档的麾下武将记录与本势力编队将被一并移除。`
            : "确定删除该君主存档吗？"
        }
        confirmLabel="确认删除"
        destructive
        contained={isSimulatedFrame}
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) void onDeleteCampaign(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />

      <ConfirmDialog
        open={confirmResetRoster}
        title="还原为开局初始武将"
        description="确定将当前君主麾下名单重置为剧本开局的初始武将吗？后招募的武将及对应阵位将被移出。"
        confirmLabel="确认还原"
        destructive
        contained={isSimulatedFrame}
        onCancel={() => setConfirmResetRoster(false)}
        onConfirm={() => {
          setConfirmResetRoster(false);
          handleResetInitialRoster();
        }}
      />
    </div>
  );
}
