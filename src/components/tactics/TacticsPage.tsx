import { useEffect, useMemo, useState } from "react";
import { Compass, Grid3X3, LayoutList } from "lucide-react";
import type { FormationInfo, TroopCounterInfo } from "../../types/encyclopedia";
import { TroopCompassSvg } from "./TroopCompassSvg";
import { TroopMatrixTable } from "./TroopMatrixTable";
import { FormationsPanel } from "./FormationsPanel";

export interface TacticsJumpRequest {
  troopName?: string;
  formationName?: string;
  nonce: number;
}

interface TacticsPageProps {
  troops: TroopCounterInfo[];
  formations: FormationInfo[];
  isMobile: boolean;
  jumpRequest?: TacticsJumpRequest | null;
}

export function TacticsPage({
  troops,
  formations,
  isMobile,
  jumpRequest,
}: TacticsPageProps) {
  const [section, setSection] = useState<"troops" | "formations">(() =>
    jumpRequest?.formationName ? "formations" : "troops"
  );
  const [troopView, setTroopView] = useState<"matrix" | "compass" | "cards">("matrix");
  const [formationView, setFormationView] = useState<"matrix" | "cards">("matrix");
  const [selectedTroopName, setSelectedTroopName] = useState<string>(
    jumpRequest?.troopName ?? troops[0]?.troopName ?? "长枪兵"
  );
  const [hoveredTroopName, setHoveredTroopName] = useState<string | null>(null);
  const [selectedFormationName, setSelectedFormationName] = useState<string>(
    jumpRequest?.formationName ?? formations[0]?.name ?? "方形阵"
  );
  const [formationGroupFilter, setFormationGroupFilter] = useState<string>("全部");

  useEffect(() => {
    if (!jumpRequest) return;
    if (jumpRequest.troopName) {
      setSection("troops");
      setSelectedTroopName(jumpRequest.troopName);
    } else if (jumpRequest.formationName) {
      setSection("formations");
      setFormationGroupFilter("全部");
      setSelectedFormationName(jumpRequest.formationName);
    }
  }, [jumpRequest]);

  const activeTroopName = hoveredTroopName ?? selectedTroopName;
  const activeTroop =
    troops.find((t) => t.troopName === activeTroopName) ?? troops[0];

  const sortedTroopMatchups = useMemo(() => {
    if (!activeTroop) return { strong: [], weak: [] };
    const entries = Object.entries(activeTroop.advantageMatrix).filter(
      ([k]) => k !== activeTroop.troopName
    );
    return {
      strong: entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
      weak: entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]),
    };
  }, [activeTroop]);

  // =========================================================================
  // MOBILE PRESENTATION
  // =========================================================================
  if (isMobile) {
    return (
      <div className="flex flex-col pb-6">
        <div className="sticky top-0 z-20 space-y-2 border-b border-border-subtle bg-[#1B1612]/94 px-3 py-2.5 backdrop-blur-md">
          <div className="grid grid-cols-2 rounded-lg border border-border-subtle bg-surface-base p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSection("troops")}
              className={`rounded-md py-1.5 transition-colors ${
                section === "troops"
                  ? "bg-cinnabar text-[#FAF0DC]"
                  : "text-ink-secondary"
              }`}
            >
              兵种克制 ({troops.length})
            </button>
            <button
              type="button"
              onClick={() => setSection("formations")}
              className={`rounded-md py-1.5 transition-colors ${
                section === "formations"
                  ? "bg-military text-[#EBF6FF]"
                  : "text-ink-secondary"
              }`}
            >
              阵法克制 ({formations.length})
            </button>
          </div>

          {section === "troops" ? (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {troops.map((t) => {
                const active = t.troopName === selectedTroopName;
                return (
                  <button
                    key={t.troopName}
                    type="button"
                    onClick={() => setSelectedTroopName(t.troopName)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                      active
                        ? "border-gold bg-surface-active text-gold-bright"
                        : "border-border-subtle bg-surface-panel text-ink-secondary"
                    }`}
                  >
                    {t.troopName}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {formations.map((f) => {
                const active = f.name === selectedFormationName;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFormationName(f.name)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                      active
                        ? "border-gold bg-surface-active text-gold-bright"
                        : "border-border-subtle bg-surface-panel text-ink-secondary"
                    }`}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-3 px-3 pt-3">
          {section === "troops" && activeTroop && (
            <>
              <div className="card-surface ornate-frame rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-cn text-xl font-bold text-ink-primary">
                    {activeTroop.troopName}
                  </h2>
                  <span
                    className="rounded-md px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      color: activeTroop.categoryColor,
                      backgroundColor: `${activeTroop.categoryColor}22`,
                      border: `1px solid ${activeTroop.categoryColor}60`,
                    }}
                  >
                    {activeTroop.categoryName}
                  </span>
                </div>
                <div className="rounded-lg border border-gold/40 bg-surface-base px-3.5 py-2 font-serif-cn text-sm text-gold-bright">
                  「{activeTroop.chantQuote}」
                </div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {activeTroop.characteristics}
                </p>
              </div>

              <div className="card-surface rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-bold text-jade-bright">
                  ▲ 我方优势克制 ({sortedTroopMatchups.strong.length} 种) — 点击可切换查阅
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sortedTroopMatchups.strong.map(([name, val]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedTroopName(name)}
                      className="rounded-md border border-[#2D6A44] bg-[#183B26] px-2.5 py-1 text-xs font-semibold text-jade-bright active:scale-95"
                    >
                      {name} +{val}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="card-surface rounded-xl p-3.5 space-y-2">
                <div className="text-xs font-bold text-cinnabar-bright">
                  ▼ 我方劣势受制 ({sortedTroopMatchups.weak.length} 种)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sortedTroopMatchups.weak.map(([name, val]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedTroopName(name)}
                      className="rounded-md border border-[#7D2B2B] bg-[#3E1818] px-2.5 py-1 text-xs font-semibold text-cinnabar-bright active:scale-95"
                    >
                      {name} {val}%
                    </button>
                  ))}
                </div>
              </div>

              <TroopMatrixTable troops={troops} compact />
            </>
          )}

          {section === "formations" && (
            <FormationsPanel
              formations={formations}
              selectedFormationName={selectedFormationName}
              onSelectFormation={setSelectedFormationName}
              groupFilter={formationGroupFilter}
              onGroupFilterChange={setFormationGroupFilter}
              formationView={formationView}
              isMobile
            />
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION
  // =========================================================================
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-[#1E1914]/90 px-5 py-2.5">
        <div className="inline-flex rounded-md border border-border-subtle bg-surface-base p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSection("troops")}
            className={`rounded px-3.5 py-1.5 transition-colors ${
              section === "troops"
                ? "bg-cinnabar text-[#FAF0DC]"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            十三兵种克制
          </button>
          <button
            type="button"
            onClick={() => setSection("formations")}
            className={`rounded px-3.5 py-1.5 transition-colors ${
              section === "formations"
                ? "bg-military text-[#EBF6FF]"
                : "text-ink-secondary hover:text-ink-primary"
            }`}
          >
            九大阵法克制
          </button>
        </div>

        {section === "troops" ? (
          <div className="inline-flex rounded-md border border-border-subtle bg-surface-base p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTroopView("matrix")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                troopView === "matrix"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" /> 13×13 二维克制矩阵
            </button>
            <button
              type="button"
              onClick={() => setTroopView("compass")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                troopView === "compass"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> 交互生克罗盘
            </button>
            <button
              type="button"
              onClick={() => setTroopView("cards")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                troopView === "cards"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" /> 兵种口诀图鉴
            </button>
          </div>
        ) : (
          <div className="inline-flex rounded-md border border-border-subtle bg-surface-base p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFormationView("matrix")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                formationView === "matrix"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" /> 9×9 阵法克制矩阵
            </button>
            <button
              type="button"
              onClick={() => setFormationView("cards")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                formationView === "cards"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" aria-hidden="true" /> 九阵典籍详览
            </button>
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {section === "troops" && troopView === "compass" && activeTroop && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[520px_1fr]">
            <TroopCompassSvg
              troops={troops}
              activeTroop={activeTroop}
              onSelectTroop={setSelectedTroopName}
              onHoverTroop={setHoveredTroopName}
            />

            {/* Right Selected Troop Detail Breakdown */}
            <div className="space-y-4">
              <div className="card-surface ornate-frame rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="font-serif-cn text-2xl font-bold tracking-wide text-ink-primary">
                      {activeTroop.troopName}
                    </h2>
                    <span
                      className="rounded-md px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        color: activeTroop.categoryColor,
                        backgroundColor: `${activeTroop.categoryColor}22`,
                        border: `1px solid ${activeTroop.categoryColor}60`,
                      }}
                    >
                      {activeTroop.categoryName}
                    </span>
                  </div>
                  {hoveredTroopName && hoveredTroopName !== selectedTroopName && (
                    <span className="rounded bg-surface-active px-2 py-0.5 text-[11px] text-gold-bright">
                      悬停预览中
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-gold/40 bg-surface-base px-4 py-2.5 font-serif-cn text-base text-gold-bright">
                  「{activeTroop.chantQuote}」
                </div>
                <p className="text-sm leading-relaxed text-ink-primary/90">
                  {activeTroop.characteristics}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="card-surface rounded-xl p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-jade-bright">
                    ▲ 优势克制 ({sortedTroopMatchups.strong.length})
                  </h3>
                  <div className="space-y-1.5">
                    {sortedTroopMatchups.strong.map(([name, val]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setSelectedTroopName(name)}
                        className="flex w-full items-center justify-between rounded-lg border border-[#245236] bg-[#162E20] px-3 py-2 text-xs transition-colors hover:border-[#4ADE80]"
                      >
                        <span className="font-semibold text-ink-primary">{name}</span>
                        <span className="font-mono font-bold text-jade-bright">
                          +{val}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card-surface rounded-xl p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-cinnabar-bright">
                    ▼ 劣势受制 ({sortedTroopMatchups.weak.length})
                  </h3>
                  <div className="space-y-1.5">
                    {sortedTroopMatchups.weak.map(([name, val]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setSelectedTroopName(name)}
                        className="flex w-full items-center justify-between rounded-lg border border-[#612525] bg-[#321616] px-3 py-2 text-xs transition-colors hover:border-[#F87171]"
                      >
                        <span className="font-semibold text-ink-primary">{name}</span>
                        <span className="font-mono font-bold text-cinnabar-bright">
                          {val}%
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === "troops" && troopView === "matrix" && (
          <TroopMatrixTable
            troops={troops}
            selectedTroopName={selectedTroopName}
            onSelectTroop={setSelectedTroopName}
          />
        )}

        {section === "troops" && troopView === "cards" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {troops.map((t) => {
              const entries = Object.entries(t.advantageMatrix).filter(
                ([k]) => k !== t.troopName
              );
              const strong = entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
              const weak = entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
              return (
                <div
                  key={t.troopName}
                  className="card-surface rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-cn text-lg font-bold text-ink-primary">
                      {t.troopName}
                    </h3>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        color: t.categoryColor,
                        backgroundColor: `${t.categoryColor}22`,
                      }}
                    >
                      {t.categoryName}
                    </span>
                  </div>
                  <div className="font-serif-cn text-xs text-gold-bright">
                    「{t.chantQuote}」
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {t.characteristics}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {strong.slice(0, 4).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded bg-[#183B26] px-1.5 py-0.5 text-[10px] font-semibold text-jade-bright"
                      >
                        克 {k}+{v}
                      </span>
                    ))}
                    {weak.slice(0, 3).map(([k, v]) => (
                      <span
                        key={k}
                        className="rounded bg-[#3E1818] px-1.5 py-0.5 text-[10px] font-semibold text-cinnabar-bright"
                      >
                        惧 {k}
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {section === "formations" && (
          <FormationsPanel
            formations={formations}
            selectedFormationName={selectedFormationName}
            onSelectFormation={setSelectedFormationName}
            groupFilter={formationGroupFilter}
            onGroupFilterChange={setFormationGroupFilter}
            formationView={formationView}
            isMobile={false}
          />
        )}
      </div>
    </div>
  );
}
