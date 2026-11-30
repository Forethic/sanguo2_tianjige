import { useEffect, useState } from "react";
import type {
  EncyclopediaSnapshot,
  General,
  NavTab,
  Squad,
  SquadAnalysis,
} from "./types/encyclopedia";
import { tianjigeApi } from "./services/api";
import { usePlatformLayout } from "./hooks/usePlatformLayout";
import { DesktopShell } from "./components/shell/DesktopShell";
import { MobileShell } from "./components/shell/MobileShell";
import { GeneralsPage } from "./components/generals/GeneralsPage";
import { SkillsPage } from "./components/skills/SkillsPage";
import { TacticsPage } from "./components/tactics/TacticsPage";
import { ItemsPage } from "./components/items/ItemsPage";
import { SquadsPage } from "./components/squads/SquadsPage";
import {
  CommandPalette,
  type GlobalJumpTarget,
} from "./components/common/CommandPalette";

function LoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="天机阁典籍装载中"
      className="flex h-screen w-screen overflow-hidden wood-surface paper-grain"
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
  const [squads, setSquads] = useState<SquadAnalysis[]>([]);
  const [activeSquadId, setActiveSquadId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("generals");
  const [toast, setToast] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Cross-module focus jump state
  const [focusGeneralId, setFocusGeneralId] = useState<number | null>(null);
  const [focusSkillName, setFocusSkillName] = useState<string | null>(null);
  const [focusItemName, setFocusItemName] = useState<string | null>(null);
  const [focusTroopName, setFocusTroopName] = useState<string | null>(null);
  const [focusFormationName, setFocusFormationName] = useState<string | null>(null);

  const layout = usePlatformLayout(data?.platform ?? "desktop");

  useEffect(() => {
    tianjigeApi.getBootstrapData().then((snap) => {
      setData(snap);
      setSquads(snap.squads);
      if (snap.squads.length > 0) {
        setActiveSquadId(snap.squads[0].squad.id);
      }
    });
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleGlobalNavigate = (target: GlobalJumpTarget) => {
    setActiveTab(target.tab);
    if (target.generalId != null) setFocusGeneralId(target.generalId);
    if (target.skillName != null) setFocusSkillName(target.skillName);
    if (target.itemName != null) setFocusItemName(target.itemName);
    if (target.troopName != null) setFocusTroopName(target.troopName);
    if (target.formationName != null) setFocusFormationName(target.formationName);
  };

  const handleSaveSquad = async (squad: Squad) => {
    const analyzed = await tianjigeApi.saveSquad(squad);
    setSquads((prev) => {
      const exists = prev.some((s) => s.squad.id === analyzed.squad.id);
      return exists
        ? prev.map((s) => (s.squad.id === analyzed.squad.id ? analyzed : s))
        : [...prev, analyzed];
    });
    setActiveSquadId(analyzed.squad.id);
  };

  const handleDeleteSquad = async (squadId: string) => {
    await tianjigeApi.deleteSquad(squadId);
    setSquads((prev) => {
      const next = prev.filter((s) => s.squad.id !== squadId);
      if (activeSquadId === squadId) {
        setActiveSquadId(next[0]?.squad.id ?? null);
      }
      return next;
    });
    showToast("已删除编队");
  };

  const handleResetDefaultSquads = async () => {
    const next = await tianjigeApi.resetDefaultSquads();
    setSquads(next);
    setActiveSquadId(next[0]?.squad.id ?? null);
    showToast("已恢复五支经典名将编队");
  };

  const handleQuickAddToSquad = async (general: General) => {
    const target =
      squads.find((s) => s.squad.id === activeSquadId) ?? squads[0];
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
        formationId: 1,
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
  };

  if (!data) {
    return <LoadingSkeleton />;
  }

  const pageContent = (
    <>
      {activeTab === "generals" && (
        <GeneralsPage
          allGenerals={data.generals}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          focusGeneralId={focusGeneralId}
          onQuickAddToSquad={handleQuickAddToSquad}
        />
      )}
      {activeTab === "skills" && (
        <SkillsPage
          skills={data.skills}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          focusSkillName={focusSkillName}
          onJumpToGeneral={(generalId) => {
            setFocusGeneralId(generalId);
            setActiveTab("generals");
          }}
        />
      )}
      {activeTab === "tactics" && (
        <TacticsPage
          troops={data.troops}
          formations={data.formations}
          isMobile={layout.isMobile}
          focusTroopName={focusTroopName}
          focusFormationName={focusFormationName}
        />
      )}
      {activeTab === "items" && (
        <ItemsPage
          items={data.items}
          isMobile={layout.isMobile}
          focusItemName={focusItemName}
        />
      )}
      {activeTab === "squads" && (
        <SquadsPage
          squads={squads}
          activeSquadId={activeSquadId}
          onSelectSquad={setActiveSquadId}
          onSaveSquad={handleSaveSquad}
          onDeleteSquad={handleDeleteSquad}
          onResetDefaults={handleResetDefaultSquads}
          generals={data.generals}
          items={data.items}
          formations={data.formations}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
        />
      )}
    </>
  );

  return (
    <>
      {layout.isMobile ? (
        <MobileShell
          activeTab={activeTab}
          onTabChange={setActiveTab}
          squadCount={squads.length}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          onOverrideChange={layout.setOverride}
          onOpenCommandPalette={() => setPaletteOpen(true)}
        >
          {pageContent}
        </MobileShell>
      ) : (
        <DesktopShell
          activeTab={activeTab}
          onTabChange={setActiveTab}
          stats={{
            generals: data.generals.length,
            skills: data.skills.length,
            items: data.items.length,
            squads: squads.length,
          }}
          platformOverride={layout.override}
          onOverrideChange={layout.setOverride}
          onOpenCommandPalette={() => setPaletteOpen(true)}
        >
          {pageContent}
        </DesktopShell>
      )}

      {/* Global Ctrl+K Command Palette */}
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
