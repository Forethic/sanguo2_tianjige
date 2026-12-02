import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { TroopCounterInfo } from "../../types/encyclopedia";

export function counterCellStyle(score: number): string {
  if (score >= 30) return "bg-[#193F27] text-[#7CE8A8] font-bold";
  if (score > 0) return "bg-[#152E1F] text-[#B3F5CE]";
  if (score <= -30) return "bg-[#461A1A] text-[#FF9990] font-bold";
  if (score < 0) return "bg-[#311616] text-[#FDB4AE]";
  return "bg-surface-base text-ink-muted";
}

function matchupVerdict(score: number, isSelf: boolean) {
  if (isSelf) {
    return {
      label: "同兵种交锋 · 均势",
      cls: "border-border-default bg-surface-card text-ink-secondary",
    };
  }
  if (score >= 30) {
    return {
      label: `强势大克 +${score}%`,
      cls: "border-[#3CB371] bg-[#163B24] text-[#7CE8A8]",
    };
  }
  if (score > 0) {
    return {
      label: `优势克制 +${score}%`,
      cls: "border-[#2D6A44] bg-[#152E1F] text-[#B3F5CE]",
    };
  }
  if (score <= -30) {
    return {
      label: `严重受制 ${score}%`,
      cls: "border-[#E05C4E] bg-[#461A1A] text-[#FF9990]",
    };
  }
  if (score < 0) {
    return {
      label: `劣势受制 ${score}%`,
      cls: "border-[#7D2B2B] bg-[#311616] text-[#FDB4AE]",
    };
  }
  return {
    label: "势均力敌 0%",
    cls: "border-border-default bg-surface-card text-ink-secondary",
  };
}

interface HoveredCellState {
  row: TroopCounterInfo;
  col: TroopCounterInfo;
  rowIdx: number;
  colIdx: number;
  score: number;
  x: number;
  y: number;
}

interface TroopMatrixTableProps {
  troops: TroopCounterInfo[];
  compact?: boolean;
  selectedTroopName?: string;
  onSelectTroop?: (name: string) => void;
}

export function TroopMatrixTable({
  troops,
  compact = false,
  selectedTroopName,
  onSelectTroop,
}: TroopMatrixTableProps) {
  const [hovered, setHovered] = useState<HoveredCellState | null>(null);
  const [pinned, setPinned] = useState<HoveredCellState | null>(null);
  const activeCell = pinned ?? hovered;

  useEffect(() => {
    if (!pinned) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest("[data-troop-matrix-cell='true']") ||
        target?.closest("[data-troop-matrix-tooltip='true']")
      ) {
        return;
      }
      setPinned(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPinned(null);
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pinned]);

  if (compact) {
    return (
      <div className="card-surface rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="font-serif-cn text-xs font-bold text-gold-bright">
            十三兵种全盘相克表（可左右滑动 · 点击格查详情）
          </div>
          {pinned && (
            <button
              type="button"
              onClick={() => setPinned(null)}
              className="rounded border border-border-default bg-surface-base px-1.5 py-0.5 text-[10px] text-ink-secondary"
            >
              收起
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="border-collapse text-[10px] font-mono">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-surface-card px-1.5 py-1.5 text-left text-gold-bright">
                  我\敌
                </th>
                {troops.map((t) => (
                  <th
                    key={t.troopName}
                    className="px-1.5 py-1.5 text-ink-secondary whitespace-nowrap"
                  >
                    {t.shortName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {troops.map((row, rowIdx) => (
                <tr key={row.troopName}>
                  <td className="sticky left-0 z-10 border-t border-border-subtle bg-surface-card px-1.5 py-1.5 font-sans font-semibold text-ink-primary whitespace-nowrap">
                    {row.shortName}
                  </td>
                  {troops.map((col, colIdx) => {
                    const self = row.troopName === col.troopName;
                    const score = self ? 0 : row.advantageMatrix[col.troopName] ?? 0;
                    const isPinnedCell =
                      pinned?.rowIdx === rowIdx && pinned?.colIdx === colIdx;
                    return (
                      <td
                        key={col.troopName}
                        data-troop-matrix-cell="true"
                        onClick={() => {
                          onSelectTroop?.(row.troopName);
                          setPinned((prev) =>
                            prev && prev.rowIdx === rowIdx && prev.colIdx === colIdx
                              ? null
                              : { row, col, rowIdx, colIdx, score, x: 0, y: 0 }
                          );
                        }}
                        className={`cursor-pointer border border-[#2A221A] px-1.5 py-1.5 text-center ${
                          self
                            ? "bg-surface-base text-[#8C7E6C]"
                            : counterCellStyle(score)
                        } ${isPinnedCell ? "ring-2 ring-[#FFD700] brightness-125" : ""}`}
                      >
                        {self ? "—" : score > 0 ? `+${score}` : score}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pinned && (
          <div
            data-troop-matrix-tooltip="true"
            className="rounded-lg border border-gold/55 bg-surface-base/95 p-2.5 text-xs space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-serif-cn font-bold text-ink-primary">
                <span className="text-gold-bright">{pinned.row.troopName}</span>
                <span className="mx-1 font-sans text-[11px] font-normal text-ink-muted">
                  对阵
                </span>
                <span>{pinned.col.troopName}</span>
              </div>
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  matchupVerdict(
                    pinned.score,
                    pinned.row.troopName === pinned.col.troopName
                  ).cls
                }`}
              >
                {
                  matchupVerdict(
                    pinned.score,
                    pinned.row.troopName === pinned.col.troopName
                  ).label
                }
              </span>
            </div>
            <div className="font-serif-cn text-[11px] text-gold">
              「{pinned.row.chantQuote}」
            </div>
            <p className="text-[11px] leading-relaxed text-ink-secondary">
              {pinned.row.characteristics}
            </p>
          </div>
        )}
      </div>
    );
  }

  const clampTooltipPos = (x: number, y: number) => {
    const tipW = 312;
    const tipH = 215;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1360;
    const vh = typeof window !== "undefined" ? window.innerHeight : 860;
    const left = x + 18 + tipW > vw - 12 ? Math.max(12, x - tipW - 16) : x + 18;
    const top = y + 18 + tipH > vh - 12 ? Math.max(12, y - tipH - 14) : y + 18;
    return { left, top };
  };

  const activeTroop =
    troops.find((t) => t.troopName === selectedTroopName) ?? troops[0];

  const activeMatchups = activeTroop
    ? (() => {
        const entries = Object.entries(activeTroop.advantageMatrix).filter(
          ([k]) => k !== activeTroop.troopName
        );
        return {
          strong: entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
          weak: entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]),
        };
      })()
    : { strong: [], weak: [] };

  const tooltipEl =
    activeCell && typeof document !== "undefined"
      ? (() => {
          const pos = clampTooltipPos(activeCell.x, activeCell.y);
          const isSelf = activeCell.row.troopName === activeCell.col.troopName;
          const verdict = matchupVerdict(activeCell.score, isSelf);
          const barPct = Math.min(100, (Math.abs(activeCell.score) / 50) * 100);
          return createPortal(
            <div
              role="tooltip"
              data-troop-matrix-tooltip="true"
              style={{ left: `${pos.left}px`, top: `${pos.top}px`, width: 312 }}
              className={`${
                pinned ? "pointer-events-auto" : "pointer-events-none"
              } fixed z-[90] rounded-xl border border-gold/70 bg-[#1D1712]/97 p-3.5 shadow-[0_18px_46px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(236,208,139,0.14)] backdrop-blur-md`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-serif-cn text-sm font-bold text-ink-primary">
                  <span className="text-gold-bright">{activeCell.row.troopName}</span>
                  <span className="mx-1.5 font-sans text-[11px] font-normal text-ink-muted">
                    对阵
                  </span>
                  <span>{activeCell.col.troopName}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-[10.5px] font-bold ${verdict.cls}`}
                  >
                    {verdict.label}
                  </span>
                  {pinned && (
                    <button
                      type="button"
                      onClick={() => setPinned(null)}
                      aria-label="关闭克制详情"
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Advantage Visual Meter */}
              <div className="mt-2.5 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-ink-muted">
                  <span>{activeCell.row.categoryName}</span>
                  <span className="font-mono text-ink-secondary">
                    克制修正{" "}
                    {activeCell.score > 0
                      ? `+${activeCell.score}%`
                      : `${activeCell.score}%`}
                  </span>
                  <span>{activeCell.col.categoryName}</span>
                </div>
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#120E0B]">
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border-default" />
                  {activeCell.score > 0 && (
                    <div
                      className="absolute left-1/2 top-0 bottom-0 rounded-r-full bg-gradient-to-r from-[#2E8B57] to-[#7CE8A8]"
                      style={{ width: `${barPct / 2}%` }}
                    />
                  )}
                  {activeCell.score < 0 && (
                    <div
                      className="absolute right-1/2 top-0 bottom-0 rounded-l-full bg-gradient-to-l from-[#B5382B] to-[#FF9990]"
                      style={{ width: `${barPct / 2}%` }}
                    />
                  )}
                </div>
              </div>

              <div className="mt-2.5 rounded-lg border border-gold/30 bg-surface-base/90 px-2.5 py-1.5 font-serif-cn text-xs text-gold-bright">
                「{activeCell.row.chantQuote}」
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-ink-secondary">
                <strong className="text-ink-primary">{activeCell.row.troopName}：</strong>
                {activeCell.row.characteristics}
              </p>

              {!isSelf && (
                <p className="mt-1 text-[10.5px] leading-relaxed text-ink-muted">
                  敌方{activeCell.col.troopName}：{activeCell.col.chantQuote}
                </p>
              )}
            </div>,
            document.body
          );
        })()
      : null;

  return (
    <div className="space-y-4">
      <div className="card-surface ornate-frame overflow-x-auto rounded-xl p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif-cn text-base font-bold text-gold-bright">
              十三兵种 13×13 二维生克矩阵（行＝我方兵种，列＝敌方兵种）
            </h2>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              鼠标悬停或触控点击任意方格查看克制详情与实战口诀，再次点击或点空白处关闭
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#193F27] border border-[#7CE8A8]/50" />
              大克 (+30%↑)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#152E1F] border border-[#B3F5CE]/40" />
              优势克制
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#461A1A] border border-[#FF9990]/50" />
              受制劣势
            </span>
          </div>
        </div>

        <table
          className="w-full border-collapse text-center text-xs font-mono"
          onMouseLeave={() => setHovered(null)}
        >
          <thead>
            <tr>
              <th className="border border-border-subtle bg-[#17120E] px-3 py-2 text-left font-sans text-gold-bright whitespace-nowrap">
                我方 \ 敌方
              </th>
              {troops.map((t, colIdx) => {
                const colActive = activeCell?.colIdx === colIdx;
                return (
                  <th
                    key={t.troopName}
                    className={`border border-border-subtle px-2 py-2 font-sans transition-colors whitespace-nowrap ${
                      colActive
                        ? "bg-surface-active text-[#FFD700] font-bold"
                        : "bg-[#17120E] text-ink-secondary"
                    }`}
                  >
                    {t.shortName}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {troops.map((row, rowIdx) => {
              const rowSelected = selectedTroopName === row.troopName;
              const rowHovered = activeCell?.rowIdx === rowIdx;
              return (
                <tr key={row.troopName}>
                  <th
                    scope="row"
                    onClick={() => onSelectTroop?.(row.troopName)}
                    className={`cursor-pointer border border-border-subtle px-3 py-2 text-left font-sans font-bold transition-colors whitespace-nowrap ${
                      rowHovered
                        ? "bg-surface-active text-[#FFD700]"
                        : rowSelected
                          ? "bg-[#34271B] text-gold-bright"
                          : "bg-surface-panel text-ink-primary hover:text-gold-bright"
                    }`}
                  >
                    {row.troopName}
                  </th>
                  {troops.map((col, colIdx) => {
                    const self = row.troopName === col.troopName;
                    const score = self ? 0 : row.advantageMatrix[col.troopName] ?? 0;
                    const isExactCell =
                      activeCell?.rowIdx === rowIdx && activeCell?.colIdx === colIdx;
                    const isCrosshair =
                      activeCell != null &&
                      (activeCell.rowIdx === rowIdx || activeCell.colIdx === colIdx) &&
                      !isExactCell;

                    return (
                      <td
                        key={col.troopName}
                        tabIndex={0}
                        data-troop-matrix-cell="true"
                        onClick={(e) => {
                          onSelectTroop?.(row.troopName);
                          const r = e.currentTarget.getBoundingClientRect();
                          setPinned((prev) =>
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
                          if (e.pointerType !== "mouse" || pinned) return;
                          setHovered({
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
                          if (e.pointerType !== "mouse" || pinned) return;
                          setHovered({
                            row,
                            col,
                            rowIdx,
                            colIdx,
                            score,
                            x: e.clientX,
                            y: e.clientY,
                          });
                        }}
                        onFocus={(e) => {
                          if (pinned) return;
                          const r = e.currentTarget.getBoundingClientRect();
                          setHovered({
                            row,
                            col,
                            rowIdx,
                            colIdx,
                            score,
                            x: r.right,
                            y: r.bottom,
                          });
                        }}
                        onBlur={() => setHovered(null)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectTroop?.(row.troopName);
                            const r = e.currentTarget.getBoundingClientRect();
                            setPinned((prev) =>
                              prev && prev.rowIdx === rowIdx && prev.colIdx === colIdx
                                ? null
                                : {
                                    row,
                                    col,
                                    rowIdx,
                                    colIdx,
                                    score,
                                    x: r.right,
                                    y: r.bottom,
                                  }
                            );
                          }
                        }}
                        className={`relative cursor-pointer border border-[#2C241D] px-2 py-2.5 transition-all select-none ${
                          self
                            ? "bg-surface-base text-[#8C7E6C]"
                            : counterCellStyle(score)
                        } ${
                          isExactCell
                            ? "z-10 ring-2 ring-[#FFD700] brightness-125 shadow-[0_0_12px_rgba(255,215,0,0.45)]"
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

      {/* Selected Troop Quick Breakdown Strip */}
      {activeTroop && (
        <div className="card-surface rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-serif-cn text-lg font-bold text-gold-bright">
                {activeTroop.troopName}
              </span>
              <span
                className="rounded px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  color: activeTroop.categoryColor,
                  backgroundColor: `${activeTroop.categoryColor}22`,
                  border: `1px solid ${activeTroop.categoryColor}55`,
                }}
              >
                {activeTroop.categoryName}
              </span>
              <span className="font-serif-cn text-xs text-gold">
                「{activeTroop.chantQuote}」
              </span>
            </div>
            <span className="text-xs text-ink-secondary">
              {activeTroop.characteristics}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-jade-bright">▲ 克制：</span>
              {activeMatchups.strong.map(([name, val]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onSelectTroop?.(name)}
                  className="rounded-md border border-[#245236] bg-[#162E20] px-2 py-0.5 font-mono text-[11px] font-semibold text-jade-bright hover:border-[#4ADE80]"
                >
                  {name} +{val}%
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-cinnabar-bright">▼ 受制：</span>
              {activeMatchups.weak.map(([name, val]) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onSelectTroop?.(name)}
                  className="rounded-md border border-[#612525] bg-[#321616] px-2 py-0.5 font-mono text-[11px] font-semibold text-cinnabar-bright hover:border-[#F87171]"
                >
                  {name} {val}%
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tooltipEl}
    </div>
  );
}
