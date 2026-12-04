import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { RotateCcw } from "lucide-react";
import type {
  CampaignSave,
  CampaignStateSnapshot,
  EncyclopediaSnapshot,
  General,
  NavTab,
  Squad,
  SquadAnalysis,
} from "./types/encyclopedia";
import { isTauriRuntime, tianjigeApi } from "./services/api";
import { usePlatformLayout } from "./hooks/usePlatformLayout";
import { DesktopShell } from "./components/shell/DesktopShell";
import { MobileShell } from "./components/shell/MobileShell";
import { GeneralsPage } from "./components/generals/GeneralsPage";
import { ConfirmDialog } from "./components/common/ConfirmDialog";
import { useMobileRootBackGuard } from "./components/common/modalStack";
import type { GlobalJumpTarget } from "./components/common/CommandPalette";

// Code-split secondary tabs & command palette to minimize initial startup parse/eval
const CampaignsPage = lazy(() =>
  import("./components/campaigns/CampaignsPage").then((m) => ({
    default: m.CampaignsPage,
  }))
);
const SkillsPage = lazy(() =>
  import("./components/skills/SkillsPage").then((m) => ({ default: m.SkillsPage }))
);
const TacticsPage = lazy(() =>
  import("./components/tactics/TacticsPage").then((m) => ({ default: m.TacticsPage }))
);
const ItemsPage = lazy(() =>
  import("./components/items/ItemsPage").then((m) => ({ default: m.ItemsPage }))
);
const SquadsPage = lazy(() =>
  import("./components/squads/SquadsPage").then((m) => ({ default: m.SquadsPage }))
);
const CommandPalette = lazy(() =>
  import("./components/common/CommandPalette").then((m) => ({
    default: m.CommandPalette,
  }))
);

function TabFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center p-8 text-xs text-ink-muted">
      正在展开典籍卷轴...
    </div>
  );
}

interface JumpEnvelope {
  target: GlobalJumpTarget;
  nonce: number;
}

function LoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="天机阁典籍装载中"
      className="flex h-screen w-screen overflow-hidden wood-surface"
    >
      <div className="hidden w-[238px] shrink-0 border-r border-border-subtle bg-[#17120E] p-4 md:block">
        <div className="h-10 w-40 animate-pulse rounded-md bg-surface-card" />
        <div className="mt-6 space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-surface-card/70" />
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6 space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-surface-card" />
        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="animate-pulse rounded-xl bg-surface-card/70 lg:col-span-2" />
          <div className="animate-pulse rounded-xl bg-surface-card/70" />
        </div>
      </div>
    </div>
  );
}

export function App() {
  const [data, setData] = useState<EncyclopediaSnapshot | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [squads, setSquads] = useState<SquadAnalysis[]>([]);
  const [activeSquadId, setActiveSquadId] = useState<string | null>(null);
  const [campaignState, setCampaignState] = useState<CampaignStateSnapshot>({
    activeCampaignId: null,
    campaigns: [],
  });
  const [activeTab, setActiveTab] = useState<NavTab>("campaigns");
  const [toast, setToast] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);

  // Unified cross-module jump envelope with monotonic nonce
  const [jumpState, setJumpState] = useState<JumpEnvelope | null>(null);
  const jumpNonceRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const quickAddBusyRef = useRef(false);

  const layout = usePlatformLayout(data?.platform ?? "desktop");

  const loadBootstrap = useCallback((forceRefresh = false) => {
    setBootstrapError(null);
    let active = true;
    tianjigeApi
      .getBootstrapData(forceRefresh)
      .then((snap) => {
        if (!active) return;
        setData(snap);
        setSquads(snap.squads);
        setActiveSquadId(snap.squads[0]?.squad.id ?? null);
        setCampaignState(snap.campaignState);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : String(err);
        setBootstrapError(msg || "典籍数据加载失败");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => loadBootstrap(false), [loadBootstrap]);

  // Reveal desktop Tauri window only after the first real UI frame is painted
  const windowShownRef = useRef(false);
  useEffect(() => {
    if (windowShownRef.current || (!data && !bootstrapError)) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (!windowShownRef.current) {
          windowShownRef.current = true;
          void tianjigeApi.showMainWindow().then(() =>
            tianjigeApi.isFullscreen().then((fs) => setIsFullscreen(fs))
          );
        }
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [data, bootstrapError]);

  const isDesktopPlatform = (data?.platform ?? "desktop") !== "mobile";
  const canControlFullscreen = isDesktopPlatform;
  const canExitApp = isDesktopPlatform && isTauriRuntime();

  // Sync fullscreen state on startup (defaults to true in desktop Tauri) & browser fullscreenchange
  useEffect(() => {
    if (!canControlFullscreen) return;
    let active = true;
    void tianjigeApi.isFullscreen().then((fs) => {
      if (active) setIsFullscreen(fs);
    });

    const onBrowserFsChange = () => {
      if (!isTauriRuntime()) {
        setIsFullscreen(document.fullscreenElement != null);
      }
    };
    document.addEventListener("fullscreenchange", onBrowserFsChange);
    return () => {
      active = false;
      document.removeEventListener("fullscreenchange", onBrowserFsChange);
    };
  }, [canControlFullscreen]);

  const handleToggleFullscreen = useCallback(async () => {
    const next = await tianjigeApi.setFullscreen(!isFullscreen);
    setIsFullscreen(next);
  }, [isFullscreen]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette + F11 for Fullscreen toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "F11" && canControlFullscreen) {
        e.preventDefault();
        void handleToggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canControlFullscreen, handleToggleFullscreen]);

  // Suppress native WebView long-press context menu in touch mode (outside inputs)
  useEffect(() => {
    if (!layout.touchMode) return;
    const onContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
    };
    window.addEventListener("contextmenu", onContextMenu);
    return () => window.removeEventListener("contextmenu", onContextMenu);
  }, [layout.touchMode]);

  // Clean up pending toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current != null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current != null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  // Android/mobile root back-swipe guard:
  // - If on a secondary tab (skills/tactics/items/squads), return to generals tab & re-arm
  // - If on root generals tab, show toast and open a 2s native-exit window for a second swipe
  useMobileRootBackGuard(
    data?.platform === "mobile" && layout.isMobile && !layout.isSimulatedMobileFrame,
    () => {
      if (activeTab !== "campaigns") {
        setActiveTab("campaigns");
        return "rearm";
      }
      showToast("再滑一次返回退出天机阁");
      return "exit-window";
    }
  );

  const handleGlobalNavigate = useCallback((target: GlobalJumpTarget) => {
    const nonce = ++jumpNonceRef.current;
    setJumpState({ target, nonce });
    setActiveTab(target.tab);
  }, []);

  const handleSaveSquad = useCallback(
    async (squad: Squad) => {
      try {
        const analyzed = await tianjigeApi.saveSquad(squad);
        setSquads((prev) => {
          const exists = prev.some((s) => s.squad.id === analyzed.squad.id);
          return exists
            ? prev.map((s) => (s.squad.id === analyzed.squad.id ? analyzed : s))
            : [...prev, analyzed];
        });
        setActiveSquadId(analyzed.squad.id);
        return analyzed;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "保存编队失败";
        showToast(`保存编队失败：${msg}`);
        throw err;
      }
    },
    [showToast]
  );

  const handleDeleteSquad = useCallback(
    async (squadId: string) => {
      try {
        await tianjigeApi.deleteSquad(squadId);
        const remaining = squads.filter((s) => s.squad.id !== squadId);
        setSquads(remaining);
        if (activeSquadId === squadId) {
          setActiveSquadId(remaining[0]?.squad.id ?? null);
        }
        showToast("已删除编队");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "删除编队失败";
        showToast(`删除编队失败：${msg}`);
      }
    },
    [squads, activeSquadId, showToast]
  );

  const handleCreateCampaign = useCallback(
    async (scenarioId: number, monarchId: string, customName?: string) => {
      try {
        const next = await tianjigeApi.createCampaign(scenarioId, monarchId, customName);
        setCampaignState(next);
        showToast("已开启新君主征程存档");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "创建存档失败";
        showToast(`创建存档失败：${msg}`);
        throw err;
      }
    },
    [showToast]
  );

  const handleSaveCampaign = useCallback(
    async (campaign: CampaignSave) => {
      try {
        const next = await tianjigeApi.saveCampaign(campaign);
        setCampaignState(next);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "保存存档失败";
        showToast(`保存存档失败：${msg}`);
        throw err;
      }
    },
    [showToast]
  );

  const handleSelectCampaign = useCallback(
    async (campaignId: string) => {
      try {
        const next = await tianjigeApi.setActiveCampaign(campaignId);
        setCampaignState(next);
        const cur = next.campaigns.find((c) => c.campaign.id === campaignId);
        if (cur) showToast(`已切换存档：${cur.campaign.name}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "切换存档失败";
        showToast(`切换存档失败：${msg}`);
      }
    },
    [showToast]
  );

  const handleDeleteCampaign = useCallback(
    async (campaignId: string) => {
      try {
        const next = await tianjigeApi.deleteCampaign(campaignId);
        setCampaignState(next);
        showToast("已删除君主存档");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "删除存档失败";
        showToast(`删除存档失败：${msg}`);
      }
    },
    [showToast]
  );

  const handleImportTemplateToCampaign = useCallback(
    (templateSquad: Squad, recruitMissing: boolean) => {
      const activeEntry =
        campaignState.campaigns.find(
          (c) => c.campaign.id === campaignState.activeCampaignId
        ) ?? campaignState.campaigns[0];
      if (!activeEntry) {
        showToast("请先在「君主征程」创建一个君主存档");
        return;
      }
      const c = activeEntry.campaign;
      const ownedSet = new Set(c.ownedGeneralIds);
      const members = recruitMissing
        ? templateSquad.members
        : templateSquad.members.filter((m) => ownedSet.has(m.generalId));
      if (members.length === 0) {
        showToast("当前君主麾下暂未拥有该模板中的武将");
        return;
      }
      const nextOwned = recruitMissing
        ? Array.from(
            new Set([
              ...c.ownedGeneralIds,
              ...templateSquad.members.map((m) => m.generalId),
            ])
          )
        : c.ownedGeneralIds;
      const importedSquad: Squad = {
        ...templateSquad,
        id: `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${templateSquad.name} (导入)`,
        members,
        leaderId:
          templateSquad.leaderId &&
          members.some((m) => m.generalId === templateSquad.leaderId)
            ? templateSquad.leaderId
            : members[0]?.generalId ?? null,
      };
      void handleSaveCampaign({
        ...c,
        ownedGeneralIds: nextOwned,
        squads: [...c.squads, importedSquad],
      }).then(() => {
        showToast(`已导入至「${c.name}」的势力编队`);
        setActiveTab("campaigns");
      });
    },
    [campaignState, handleSaveCampaign, showToast]
  );

  const handleExportBackup = useCallback(async () => {
    return tianjigeApi.exportBackupJson();
  }, []);

  const handleImportBackup = useCallback(
    async (json: string, replace: boolean) => {
      const res = await tianjigeApi.importBackupJson(json, replace);
      setCampaignState(res.campaignState);
      setSquads(res.squads);
      setActiveSquadId(res.squads[0]?.squad.id ?? null);
      showToast(replace ? "已覆盖恢复全部存档与编队" : "已合并导入存档与编队");
    },
    [showToast]
  );

  const handleResetDefaultSquads = useCallback(async () => {
    try {
      const next = await tianjigeApi.resetDefaultSquads();
      setSquads(next);
      setActiveSquadId(next[0]?.squad.id ?? null);
      showToast("已恢复五支经典名将编队");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "恢复默认编队失败";
      showToast(`恢复编队失败：${msg}`);
    }
  }, [showToast]);

  const handleQuickAddToSquad = useCallback(
    async (general: General) => {
      if (quickAddBusyRef.current) return;
      quickAddBusyRef.current = true;
      try {
        const target =
          squads.find((s) => s.squad.id === activeSquadId) ?? squads[0];
        const defaultFormationId = data?.formations[0]?.id ?? 1;

        if (!target) {
          const created: Squad = {
            id: "",
            name: "新编主力队",
            leaderId: general.id,
            members: [
              {
                generalId: general.id,
                weaponId: null,
                horseId: null,
                bookId: null,
                roleNote: "",
              },
            ],
            formationId: defaultFormationId,
            notes: "",
            tags: ["自定义"],
          };
          await handleSaveSquad(created);
          showToast(`已新建编队并征召「${general.name}」`);
          return;
        }

        if (target.squad.members.some((m) => m.generalId === general.id)) {
          showToast(`「${general.name}」已在「${target.squad.name}」中`);
          return;
        }
        if (target.squad.members.length >= 5) {
          showToast(`「${target.squad.name}」已满 5 人，可切换编队或移出成员`);
          return;
        }

        await handleSaveSquad({
          ...target.squad,
          members: [
            ...target.squad.members,
            {
              generalId: general.id,
              weaponId: null,
              horseId: null,
              bookId: null,
              roleNote: "",
            },
          ],
        });
        showToast(`已将「${general.name}」征召入「${target.squad.name}」`);
      } catch {
        // Error toast already emitted by handleSaveSquad
      } finally {
        quickAddBusyRef.current = false;
      }
    },
    [squads, activeSquadId, data?.formations, handleSaveSquad, showToast]
  );

  // Scoped jump request objects per tab so tabs never react to unrelated jumps
  const generalJump = useMemo(
    () =>
      jumpState?.target.tab === "generals" && jumpState.target.generalId != null
        ? { generalId: jumpState.target.generalId, nonce: jumpState.nonce }
        : null,
    [jumpState]
  );

  const skillJump = useMemo(
    () =>
      jumpState?.target.tab === "skills" &&
      (jumpState.target.skillId != null || jumpState.target.skillName)
        ? {
            skillId: jumpState.target.skillId,
            skillCategory: jumpState.target.skillCategory,
            skillName: jumpState.target.skillName,
            nonce: jumpState.nonce,
          }
        : null,
    [jumpState]
  );

  const tacticsJump = useMemo(
    () =>
      jumpState?.target.tab === "tactics" &&
      (jumpState.target.troopName || jumpState.target.formationName)
        ? {
            troopName: jumpState.target.troopName,
            formationName: jumpState.target.formationName,
            nonce: jumpState.nonce,
          }
        : null,
    [jumpState]
  );

  const itemJump = useMemo(
    () =>
      jumpState?.target.tab === "items" && jumpState.target.itemName
        ? { itemName: jumpState.target.itemName, nonce: jumpState.nonce }
        : null,
    [jumpState]
  );

  if (bootstrapError) {
    return (
      <div className="flex h-screen w-screen items-center justify-center wood-surface p-6 text-ink-primary">
        <div className="card-surface ornate-frame max-w-md rounded-xl p-6 text-center space-y-3">
          <h1 className="font-serif-cn text-lg font-bold text-gold-bright">
            天机阁典籍装载异常
          </h1>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {bootstrapError}
          </p>
          <button
            type="button"
            onClick={() => loadBootstrap(true)}
            className="btn-cinnabar inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重新装载典籍
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return <LoadingSkeleton />;
  }

  const activeCampaignEntry = useMemo(
    () =>
      campaignState.campaigns.find(
        (c) => c.campaign.id === campaignState.activeCampaignId
      ) ??
      campaignState.campaigns[0] ??
      null,
    [campaignState]
  );

  const pageContent = (
    <Suspense fallback={<TabFallback />}>
      {(activeTab === "campaigns" || (layout.isMobile && activeTab === "squads")) && (
        <CampaignsPage
          campaignState={campaignState}
          scenarios={data.scenarios}
          allGenerals={data.generals}
          items={data.items}
          formations={data.formations}
          templateSquads={squads}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          onCreateCampaign={handleCreateCampaign}
          onSaveCampaign={handleSaveCampaign}
          onSelectCampaign={handleSelectCampaign}
          onDeleteCampaign={handleDeleteCampaign}
          onSaveTemplateSquad={handleSaveSquad}
          onDeleteTemplateSquad={handleDeleteSquad}
          onResetTemplateSquads={handleResetDefaultSquads}
          onImportTemplateToCampaign={handleImportTemplateToCampaign}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onJumpToGeneral={(generalId) =>
            handleGlobalNavigate({ tab: "generals", generalId })
          }
          onOpenTemplatesTab={() => setActiveTab("squads")}
        />
      )}
      {activeTab === "generals" && (
        <GeneralsPage
          allGenerals={data.generals}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          jumpRequest={generalJump}
          onQuickAddToSquad={handleQuickAddToSquad}
        />
      )}
      {activeTab === "skills" && (
        <SkillsPage
          skills={data.skills}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          jumpRequest={skillJump}
          onJumpToGeneral={(generalId) =>
            handleGlobalNavigate({ tab: "generals", generalId })
          }
        />
      )}
      {activeTab === "tactics" && (
        <TacticsPage
          troops={data.troops}
          formations={data.formations}
          isMobile={layout.isMobile}
          jumpRequest={tacticsJump}
        />
      )}
      {activeTab === "items" && (
        <ItemsPage
          items={data.items}
          isMobile={layout.isMobile}
          jumpRequest={itemJump}
        />
      )}
      {!layout.isMobile && activeTab === "squads" && (
        <SquadsPage
          mode="template"
          activeCampaign={activeCampaignEntry}
          onImportTemplateToCampaign={handleImportTemplateToCampaign}
          squads={squads}
          activeSquadId={activeSquadId}
          onSelectSquad={setActiveSquadId}
          onSaveSquad={handleSaveSquad}
          onDeleteSquad={handleDeleteSquad}
          onResetDefaults={handleResetDefaultSquads}
          onJumpToGeneral={(generalId) =>
            handleGlobalNavigate({ tab: "generals", generalId })
          }
          generals={data.generals}
          items={data.items}
          formations={data.formations}
          isMobile={false}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
        />
      )}
    </Suspense>
  );

  return (
    <>
      {layout.isMobile ? (
        <MobileShell
          activeTab={activeTab === "squads" ? "campaigns" : activeTab}
          onTabChange={setActiveTab}
          squadCount={campaignState.campaigns.length}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          canSwitchToDesktop={layout.canSwitchToDesktop}
          onOverrideChange={layout.setOverride}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          isFullscreen={isFullscreen}
          canControlFullscreen={canControlFullscreen}
          canExitApp={canExitApp}
          onToggleFullscreen={() => void handleToggleFullscreen()}
          onRequestExitApp={() => setConfirmExitOpen(true)}
        >
          {pageContent}
        </MobileShell>
      ) : (
        <DesktopShell
          activeTab={activeTab}
          onTabChange={setActiveTab}
          stats={{
            campaigns: campaignState.campaigns.length,
            generals: data.generals.length,
            skills: data.skills.length,
            items: data.items.length,
            squads: squads.length,
          }}
          platformOverride={layout.override}
          onOverrideChange={layout.setOverride}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          isCompactLandscape={layout.isCompactLandscape}
          touchMode={layout.touchMode}
          onToggleTouchMode={() => {
            const next = !layout.touchMode;
            layout.setTouchMode(next);
            showToast(next ? "已开启触控平板模式" : "已切换为鼠键紧凑模式");
          }}
          isFullscreen={isFullscreen}
          canControlFullscreen={canControlFullscreen}
          canExitApp={canExitApp}
          onToggleFullscreen={() => void handleToggleFullscreen()}
          onRequestExitApp={() => setConfirmExitOpen(true)}
        >
          {pageContent}
        </DesktopShell>
      )}

      <ConfirmDialog
        open={confirmExitOpen}
        title="退出《群英策·天机阁》"
        description="确定要关闭天机阁程序吗？您的编队方案已自动离线保存。"
        confirmLabel="退出程序"
        cancelLabel="继续查阅"
        destructive
        onCancel={() => setConfirmExitOpen(false)}
        onConfirm={() => {
          setConfirmExitOpen(false);
          void tianjigeApi.exitApp();
        }}
      />

      {/* Global Ctrl+K Command Palette (lazy-mounted on first open) */}
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
            generals={data.generals}
            skills={data.skills}
            items={data.items}
            troops={data.troops}
            formations={data.formations}
            onNavigate={handleGlobalNavigate}
          />
        </Suspense>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-15 z-[60] -translate-x-1/2 rounded-lg border border-gold/75 bg-[#2A2017]/96 px-4 py-2 text-xs font-semibold text-ink-primary shadow-[0_8px_28px_rgba(0,0,0,0.6)] animate-pop"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
