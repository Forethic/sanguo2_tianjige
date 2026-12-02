import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, X } from "lucide-react";
import type { FormationInfo } from "../../types/encyclopedia";
import { counterCellStyle } from "./TroopMatrixTable";

interface HoveredFormationCell {
  row: FormationInfo;
  col: FormationInfo;
  rowIdx: number;
  colIdx: number;
  score: number;
  x: number;
  y: number;
}

interface FormationsPanelProps {
  formations: FormationInfo[];
  selectedFormationName: string;
  onSelectFormation: (name: string) => void;
  groupFilter: string;
  onGroupFilterChange: (grp: string) => void;
  formationView: "matrix" | "cards";
  isMobile: boolean;
}

export function FormationsPanel({
  formations,
  selectedFormationName,
  onSelectFormation,
  groupFilter,
  onGroupFilterChange,
  formationView,
  isMobile,
}: FormationsPanelProps) {
  const selectedFormation =
    formations.find((f) => f.name === selectedFormationName) ?? formations[0];
  const highlightedElRef = useRef<HTMLElement | null>(null);
  const [hoveredCell, setHoveredCell] = useState<HoveredFormationCell | null>(null);
  const [pinnedCell, setPinnedCell] = useState<HoveredFormationCell | null>(null);
  const activeCell = pinnedCell ?? hoveredCell;

  useEffect(() => {
    if (!pinnedCell) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("[data-formation-matrix-cell='true']") ||
        target?.closest("[data-formation-matrix-tooltip='true']")
      ) {
        return;
      }
      setPinnedCell(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPinnedCell(null);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pinnedCell]);

  useEffect(() => {
    if (!isMobile && highlightedElRef.current) {
      highlightedElRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedFormationName, formationView, isMobile]);

  const sortedMatchups = useMemo(() => {
    if (!selectedFormation) return { strong: [], weak: [] };
    const entries = Object.entries(selectedFormation.advantageMatrix).filter(
      ([name]) => name !== selectedFormation.name
    );
    return {
      strong: entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
      weak: entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]),
    };
  }, [selectedFormation]);

  if (isMobile) {
    if (!selectedFormation) return null;
    return (
      <>
        <div className="card-surface rounded-xl p-3.5 text-center space-y-1.5">
          <div className="text-[11px] font-semibold tracking-wider text-gold">
            九大阵法宏观循环口诀
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 font-serif-cn text-xs font-bold text-ink-primary">
            <span className="rounded bg-surface-base px-2 py-0.5 text-gold-bright">
              平头阵
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-jade-bright" aria-hidden="true" />
            <span className="rounded bg-surface-base px-2 py-0.5 text-military-bright">
              凹头阵
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-jade-bright" aria-hidden="true" />
            <span className="rounded bg-surface-base px-2 py-0.5 text-cinnabar-bright">
              尖头阵
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-jade-bright" aria-hidden="true" />
            <span className="rounded bg-surface-base px-2 py-0.5 text-gold-bright">
              平头阵
            </span>
          </div>
        </div>

        <div className="card-surface ornate-frame rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-cn text-xl font-bold text-ink-primary">
              {selectedFormation.name}
            </h2>
            <span className="rounded-md border border-gold/50 bg-surface-active px-2.5 py-0.5 text-xs font-semibold text-gold-bright">
              {selectedFormation.group}
            </span>
          </div>
          <div className="text-xs font-medium text-gold">
            阵型重心：{selectedFormation.centerGravity}
          </div>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {selectedFormation.description}
          </p>

          <div className="space-y-2.5 pt-1">
            <div>
              <div className="mb-1.5 text-[11px] font-bold text-jade-bright">
                ▲ 克制阵法
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sortedMatchups.strong.map(([name, val]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onSelectFormation(name)}
                    className="rounded-md border border-[#2D6A44] bg-[#183B26] px-2.5 py-1 text-xs font-semibold text-jade-bright"
                  >
                    {name} +{val}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-[11px] font-bold text-cinnabar-bright">
                ▼ 受制阵法
              </div>
              <div className="flex flex-wrap gap-1.5">
                {sortedMatchups.weak.map(([name, val]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => onSelectFormation(name)}
                    className="rounded-md border border-[#7D2B2B] bg-[#3E1818] px-2.5 py-1 text-xs font-semibold text-cinnabar-bright"
                  >
                    {name} {val}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  const visibleFormations = formations.filter(
    (f) => groupFilter === "全部" || f.group === groupFilter
  );

  const formationTooltip =
    activeCell && typeof document !== "undefined"
      ? (() => {
          const tipW = 304;
          const tipH = 195;
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const left =
            activeCell.x + 18 + tipW > vw - 12
              ? Math.max(12, activeCell.x - tipW - 16)
              : activeCell.x + 18;
          const top =
            activeCell.y + 18 + tipH > vh - 12
              ? Math.max(12, activeCell.y - tipH - 14)
              : activeCell.y + 18;
          const isSelf = activeCell.row.name === activeCell.col.name;
          const verdictLabel = isSelf
            ? "同阵交锋 · 均势"
            : activeCell.score > 0
              ? `阵法克制 +${activeCell.score}`
              : activeCell.score < 0
                ? `阵法受制 ${activeCell.score}`
                : "平分秋色 0";
          const verdictCls =
            activeCell.score > 0
              ? "border-[#2D6A44] bg-[#163B24] text-[#7CE8A8]"
              : activeCell.score < 0
                ? "border-[#7D2B2B] bg-[#461A1A] text-[#FF9990]"
                : "border-border-default bg-surface-card text-ink-secondary";

          return createPortal(
            <div
              role="tooltip"
              data-formation-matrix-tooltip="true"
              style={{ left: `${left}px`, top: `${top}px`, width: tipW }}
              className={`${
                pinnedCell ? "pointer-events-auto" : "pointer-events-none"
              } fixed z-[90] rounded-xl border border-gold/70 bg-[#1D1712]/97 p-3.5 shadow-[0_18px_46px_rgba(0,0,0,0.82)] backdrop-blur-md space-y-2`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-serif-cn text-sm font-bold text-ink-primary">
                  <span className="text-gold-bright">{activeCell.row.name}</span>
                  <span className="mx-1.5 font-sans text-[11px] font-normal text-ink-muted">
                    对阵
                  </span>
                  <span>{activeCell.col.name}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10.5px] font-bold ${verdictCls}`}
                  >
                    {verdictLabel}
                  </span>
                  {pinnedCell && (
                    <button
                      type="button"
                      onClick={() => setPinnedCell(null)}
                      aria-label="关闭阵法克制详情"
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="text-[11px] text-gold">
                {activeCell.row.group} vs {activeCell.col.group} ·{" "}
                {activeCell.row.centerGravity}
              </div>
              <p className="text-[11px] leading-relaxed text-ink-secondary">
                {activeCell.row.description}
              </p>
              <div className="text-[10.5px] text-jade-bright">
                ▲ {activeCell.row.advantages}
              </div>
              <div className="text-[10.5px] text-cinnabar-bright">
                ▼ {activeCell.row.disadvantages}
              </div>
            </div>,
            document.body
          );
        })()
      : null;

  return (
    <div className="space-y-5">
      {/* Macro Cycle Visual Banner */}
      <div className="card-surface ornate-frame flex flex-wrap items-center justify-between gap-4 rounded-xl p-4">
        <div className="space-y-1.5">
          <div className="font-serif-cn text-base font-bold text-gold-bright">
            九大阵法三系宏观生克循环
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-gold/50 bg-surface-base px-2.5 py-1 font-semibold text-gold-bright">
              平头阵（方·圆·鱼丽）
            </span>
            <ArrowRight className="h-4 w-4 text-jade-bright" aria-hidden="true" />
            <span className="rounded-md border border-military/55 bg-surface-base px-2.5 py-1 font-semibold text-military-bright">
              凹头阵（雁·玄襄·钩）
            </span>
            <ArrowRight className="h-4 w-4 text-jade-bright" aria-hidden="true" />
            <span className="rounded-md border border-cinnabar/55 bg-surface-base px-2.5 py-1 font-semibold text-cinnabar-bright">
              尖头阵（锥·冲锋·箭矢）
            </span>
            <ArrowRight className="h-4 w-4 text-jade-bright" aria-hidden="true" />
            <span className="rounded-md border border-gold/50 bg-surface-base px-2.5 py-1 font-semibold text-gold-bright">
              平头阵
            </span>
          </div>
        </div>
        <div className="flex gap-1.5">
          {["全部", "平头阵", "凹头阵", "尖头阵"].map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => onGroupFilterChange(grp)}
              className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                groupFilter === grp
                  ? "border-gold bg-surface-active text-gold-bright"
                  : "border-border-subtle bg-surface-base text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
      </div>

      {formationView === "matrix" ? (
        <div className="card-surface overflow-x-auto rounded-xl p-5">
          <table
            className="w-full border-collapse text-center text-xs font-mono"
            onMouseLeave={() => setHoveredCell(null)}
          >
            <thead>
              <tr>
                <th className="border border-border-subtle bg-[#17120E] px-3 py-2.5 text-left font-sans text-gold-bright">
                  我方阵法 \ 敌方阵法
                </th>
                {formations.map((f, colIdx) => {
                  const colActive = activeCell?.colIdx === colIdx;
                  return (
                    <th
                      key={f.id}
                      className={`border border-border-subtle px-2.5 py-2 font-sans transition-colors ${
                        colActive
                          ? "bg-surface-active text-[#FFD700] font-bold"
                          : f.name === selectedFormationName
                            ? "bg-[#34271B] text-gold-bright"
                            : "bg-[#17120E] text-ink-primary"
                      }`}
                    >
                      <div>{f.shortName}</div>
                      <div className="text-[10px] font-normal text-ink-muted">
                        {f.group.slice(0, 2)}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visibleFormations.map((row, rowIdx) => {
                const isSel = row.name === selectedFormationName;
                const rowHovered = activeCell?.rowIdx === rowIdx;
                return (
                  <tr
                    key={row.id}
                    ref={(el) => {
                      if (isSel) highlightedElRef.current = el;
                    }}
                  >
                    <th
                      scope="row"
                      onClick={() => onSelectFormation(row.name)}
                      className={`cursor-pointer border border-border-subtle px-3 py-2.5 text-left font-sans font-bold transition-colors whitespace-nowrap ${
                        rowHovered
                          ? "bg-surface-active text-[#FFD700]"
                          : isSel
                            ? "bg-[#34271B] text-gold-bright"
                            : "bg-surface-panel text-ink-primary"
                      }`}
                    >
                      {row.name}
                      <span className="ml-1.5 text-[10px] font-normal text-ink-muted">
                        ({row.group.slice(0, 2)})
                      </span>
                    </th>
                    {formations.map((col, colIdx) => {
                      const self = row.name === col.name;
                      const score = self ? 0 : row.advantageMatrix[col.name] ?? 0;
                      const isExact =
                        activeCell?.rowIdx === rowIdx &&
                        activeCell?.colIdx === colIdx;
                      const isCrosshair =
                        activeCell != null &&
                        (activeCell.rowIdx === rowIdx ||
                          activeCell.colIdx === colIdx) &&
                        !isExact;
                      return (
                        <td
                          key={col.id}
                          data-formation-matrix-cell="true"
                          onClick={(e) => {
                            onSelectFormation(row.name);
                            const r = e.currentTarget.getBoundingClientRect();
                            setPinnedCell((prev) =>
                              prev && prev.rowIdx === rowIdx && prev.colIdx === colIdx
                                ? null
                                : {
                                    row,
                                    col,
                                    rowIdx,
                                    colIdx,
                                    score,
                                    x: r.right,
                                    y: r.top + r.height / 2,
                                  }
                            );
                          }}
                          onPointerEnter={(e) => {
                            if (e.pointerType !== "mouse" || pinnedCell) return;
                            setHoveredCell({
                              row,
                              col,
                              rowIdx,
                              colIdx,
                              score,
                              x: e.clientX,
                              y: e.clientY,
                            });
                          }}
                          onPointerMove={(e) => {
                            if (e.pointerType !== "mouse" || pinnedCell) return;
                            setHoveredCell({
                              row,
                              col,
                              rowIdx,
                              colIdx,
                              score,
                              x: e.clientX,
                              y: e.clientY,
                            });
                          }}
                          className={`relative cursor-pointer border border-[#2C241D] px-2.5 py-2.5 transition-all select-none ${
                            self
                              ? "bg-surface-base text-[#8C7E6C]"
                              : counterCellStyle(score)
                          } ${
                            isExact
                              ? "z-10 ring-2 ring-[#FFD700] brightness-125"
                              : isCrosshair
                                ? "brightness-115 ring-1 ring-inset ring-gold/30"
                                : ""
                          }`}
                        >
                          {self ? "—" : score > 0 ? `+${score}` : score}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleFormations.map((f) => {
            const isSel = f.name === selectedFormationName;
            return (
              <div
                key={f.id}
                ref={(el) => {
                  if (isSel) highlightedElRef.current = el;
                }}
                onClick={() => onSelectFormation(f.name)}
                className={`cursor-pointer rounded-xl p-4 space-y-2.5 ${
                  isSel ? "card-surface-active ornate-frame" : "card-surface-interactive"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-cn text-lg font-bold text-ink-primary">
                    {f.name}
                  </h3>
                  <span className="rounded-md border border-gold/45 bg-surface-active px-2 py-0.5 text-[11px] font-semibold text-gold-bright">
                    {f.group}
                  </span>
                </div>
                <div className="text-xs font-medium text-gold">{f.centerGravity}</div>
                <p className="text-xs leading-relaxed text-ink-secondary">
                  {f.description}
                </p>
                <div className="pt-1 text-[11px] font-medium text-jade-bright">
                  ▲ {f.advantages}
                </div>
                <div className="text-[11px] font-medium text-cinnabar-bright">
                  ▼ {f.disadvantages}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {formationTooltip}
    </div>
  );
}
