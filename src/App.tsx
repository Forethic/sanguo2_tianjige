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

export function App() {
  const [data, setData] = useState<EncyclopediaSnapshot | null>(null);
  const [squads, setSquads] = useState<SquadAnalysis[]>([]);
  const [activeSquadId, setActiveSquadId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>("generals");
  const [toast, setToast] = useState<string | null>(null);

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

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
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
          { generalId: general.id, weaponId: null, horseId: null, bookId: null, roleNote: "" },
        ],
        formationId: 1,
        notes: "",
        tags: ["自定义"],
      };
      await handleSaveSquad(created);
      showToast(`已新建编队并加入「${general.name}」`);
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
        { generalId: general.id, weaponId: null, horseId: null, bookId: null, roleNote: "" },
      ],
    });
    showToast(`已将「${general.name}」加入「${target.squad.name}」`);
  };

  if (!data) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-3 wood-surface text-[#E8C982]">
        <div className="flex h-14 w-14 items-center justify-center rounded-lg border-2 border-[#C8A355] bg-[#A63428] font-serif-cn text-3xl font-bold text-[#F5E6C8]">
          天
        </div>
        <div className="font-serif-cn text-lg tracking-widest">
          群英策·天机阁 典籍装载中...
        </div>
      </div>
    );
  }

  const pageContent = (
    <>
      {activeTab === "generals" && (
        <GeneralsPage
          allGenerals={data.generals}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
          onQuickAddToSquad={handleQuickAddToSquad}
        />
      )}
      {activeTab === "skills" && (
        <SkillsPage
          skills={data.skills}
          isMobile={layout.isMobile}
          isSimulatedFrame={layout.isSimulatedMobileFrame}
        />
      )}
      {activeTab === "tactics" && (
        <TacticsPage
          troops={data.troops}
          formations={data.formations}
          isMobile={layout.isMobile}
        />
      )}
      {activeTab === "items" && (
        <ItemsPage items={data.items} isMobile={layout.isMobile} />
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
        >
          {pageContent}
        </DesktopShell>
      )}

      {/* Lightweight Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-14 z-[60] -translate-x-1/2 rounded-md border border-[#C8A355]/70 bg-[#2A2119]/95 px-4 py-2 text-xs font-semibold text-[#F0E3C8] shadow-xl">
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
