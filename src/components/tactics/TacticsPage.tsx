import { useEffect, useMemo, useState } from "react";
import { Compass, Grid3X3, LayoutList, ArrowRight } from "lucide-react";
import type { FormationInfo, TroopCounterInfo } from "../../types/encyclopedia";

interface TacticsPageProps {
  troops: TroopCounterInfo[];
  formations: FormationInfo[];
  isMobile: boolean;
  focusTroopName?: string | null;
  focusFormationName?: string | null;
}

export function TacticsPage({
  troops,
  formations,
  isMobile,
  focusTroopName,
  focusFormationName,
}: TacticsPageProps) {
  const [section, setSection] = useState<"troops" | "formations">("troops");
  const [troopView, setTroopView] = useState<"compass" | "matrix" | "cards">("compass");
  const [formationView, setFormationView] = useState<"matrix" | "cards">("matrix");
  const [selectedTroopName, setSelectedTroopName] = useState<string>(
    troops[0]?.troopName ?? "长枪兵"
  );
  const [hoveredTroopName, setHoveredTroopName] = useState<string | null>(null);
  const [selectedFormationName, setSelectedFormationName] = useState<string>(
    formations[0]?.name ?? "方形阵"
  );
  const [formationGroupFilter, setFormationGroupFilter] = useState<string>("全部");

  useEffect(() => {
    if (focusTroopName) {
      setSection("troops");
      setSelectedTroopName(focusTroopName);
    }
  }, [focusTroopName]);

  useEffect(() => {
    if (focusFormationName) {
      setSection("formations");
      setSelectedFormationName(focusFormationName);
    }
  }, [focusFormationName]);

  const activeTroopName = hoveredTroopName ?? selectedTroopName;
  const activeTroop =
    troops.find((t) => t.troopName === activeTroopName) ?? troops[0];
  const selectedFormation =
    formations.find((f) => f.name === selectedFormationName) ?? formations[0];

  const compassGeometry = useMemo(() => {
    const cx = 250;
    const cy = 250;
    const r = 186;
    const count = troops.length || 1;

    // 24 ceremonial bronze compass ticks
    const ticks = Array.from({ length: 24 }, (_, idx) => {
      const a = (idx * 15 * Math.PI) / 180;
      const major = idx % 3 === 0;
      const r1 = major ? 216 : 220;
      const r2 = 226;
      return {
        x1: cx + r1 * Math.cos(a),
        y1: cy + r1 * Math.sin(a),
        x2: cx + r2 * Math.cos(a),
        y2: cy + r2 * Math.sin(a),
        major,
      };
    });

    const nodes = troops.map((t, i) => {
      const angle = (-90 + (i * 360) / count) * (Math.PI / 180);
      return {
        troop: t,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
      };
    });
    const posMap = new Map(nodes.map((n) => [n.troop.troopName, n]));

    const chords: Array<{
      from: string;
      to: string;
      score: number;
      d: string;
    }> = [];
    for (const src of troops) {
      const p1 = posMap.get(src.troopName);
      if (!p1) continue;
      for (const [target, score] of Object.entries(src.advantageMatrix)) {
        if (score <= 0) continue;
        const p2 = posMap.get(target);
        if (!p2) continue;
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const ctrlX = midX * 0.34 + cx * 0.66;
        const ctrlY = midY * 0.34 + cy * 0.66;
        chords.push({
          from: src.troopName,
          to: target,
          score,
          d: `M ${p1.x.toFixed(1)},${p1.y.toFixed(1)} Q ${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`,
        });
      }
    }
    return { cx, cy, ticks, nodes, chords };
  }, [troops]);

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

  const sortedFormationMatchups = useMemo(() => {
    if (!selectedFormation) return { strong: [], weak: [] };
    const entries = Object.entries(selectedFormation.advantageMatrix);
    return {
      strong: entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
      weak: entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]),
    };
  }, [selectedFormation]);

  const cellStyle = (score: number) => {
    if (score >= 30) return "bg-[#193F27] text-[#7CE8A8] font-bold";
    if (score > 0) return "bg-[#152E1F] text-[#B3F5CE]";
    if (score <= -30) return "bg-[#461A1A] text-[#FF9990] font-bold";
    if (score < 0) return "bg-[#311616] text-[#FDB4AE]";
    return "bg-surface-base text-ink-muted";
  };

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
                section === "troops" ? "bg-cinnabar text-[#FAF0DC]" : "text-ink-secondary"
              }`}
            >
              兵种克制 ({troops.length})
            </button>
            <button
              type="button"
              onClick={() => setSection("formations")}
              className={`rounded-md py-1.5 transition-colors ${
                section === "formations" ? "bg-military text-[#EBF6FF]" : "text-ink-secondary"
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
                const active = f.name === selectedFormation?.name;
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

              <div className="card-surface rounded-xl p-3 space-y-2">
                <div className="font-serif-cn text-xs font-bold text-gold-bright">
                  十三兵种全盘相克表（可左右滑动）
                </div>
                <div className="overflow-x-auto">
                  <table className="border-collapse text-[10px] font-mono">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-10 bg-surface-card px-1.5 py-1 text-left text-gold-bright">
                          我\敌
                        </th>
                        {troops.map((t) => (
                          <th key={t.troopName} className="px-1 py-1 text-ink-secondary whitespace-nowrap">
                            {t.shortName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {troops.map((row) => (
                        <tr key={row.troopName}>
                          <td className="sticky left-0 z-10 border-t border-border-subtle bg-surface-card px-1.5 py-1 font-sans font-semibold text-ink-primary whitespace-nowrap">
                            {row.shortName}
                          </td>
                          {troops.map((col) => {
                            const self = row.troopName === col.troopName;
                            const score = self ? 0 : row.advantageMatrix[col.troopName] ?? 0;
                            return (
                              <td
                                key={col.troopName}
                                className={`border border-[#2A221A] px-1 py-1 text-center ${
                                  self ? "bg-surface-base text-[#52473B]" : cellStyle(score)
                                }`}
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
              </div>
            </>
          )}

          {section === "formations" && selectedFormation && (
            <>
              <div className="card-surface rounded-xl p-3.5 text-center space-y-1.5">
                <div className="text-[11px] font-semibold tracking-wider text-gold">
                  九大阵法宏观循环口诀
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5 font-serif-cn text-xs font-bold text-ink-primary">
                  <span className="rounded bg-surface-base px-2 py-0.5 text-gold-bright">平头阵</span>
                  <ArrowRight className="h-3.5 w-3.5 text-jade-bright" />
                  <span className="rounded bg-surface-base px-2 py-0.5 text-military-bright">凹头阵</span>
                  <ArrowRight className="h-3.5 w-3.5 text-jade-bright" />
                  <span className="rounded bg-surface-base px-2 py-0.5 text-cinnabar-bright">尖头阵</span>
                  <ArrowRight className="h-3.5 w-3.5 text-jade-bright" />
                  <span className="rounded bg-surface-base px-2 py-0.5 text-gold-bright">平头阵</span>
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
                    <div className="mb-1.5 text-[11px] font-bold text-jade-bright">▲ 克制阵法</div>
                    <div className="flex flex-wrap gap-1.5">
                      {sortedFormationMatchups.strong.map(([name, val]) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setSelectedFormationName(name)}
                          className="rounded-md border border-[#2D6A44] bg-[#183B26] px-2.5 py-1 text-xs font-semibold text-jade-bright"
                        >
                          {name} +{val}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold text-cinnabar-bright">▼ 受制阵法</div>
                    <div className="flex flex-wrap gap-1.5">
                      {sortedFormationMatchups.weak.map(([name, val]) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setSelectedFormationName(name)}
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
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION (Ancient Dial SVG Compass + Full Heatmap Matrix)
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
              onClick={() => setTroopView("compass")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                troopView === "compass" ? "bg-surface-active text-gold-bright" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> 交互生克罗盘
            </button>
            <button
              type="button"
              onClick={() => setTroopView("matrix")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                troopView === "matrix" ? "bg-surface-active text-gold-bright" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" /> 13×13 全盘矩阵
            </button>
            <button
              type="button"
              onClick={() => setTroopView("cards")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                troopView === "cards" ? "bg-surface-active text-gold-bright" : "text-ink-secondary hover:text-ink-primary"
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
                formationView === "matrix" ? "bg-surface-active text-gold-bright" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" /> 9×9 阵法克制矩阵
            </button>
            <button
              type="button"
              onClick={() => setFormationView("cards")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 font-medium ${
                formationView === "cards" ? "bg-surface-active text-gold-bright" : "text-ink-secondary hover:text-ink-primary"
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
            {/* Left Ceremonial Bronze SVG Compass */}
            <div className="card-surface ornate-frame flex flex-col items-center justify-center rounded-xl p-5">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-4 text-[11px] text-ink-secondary">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#4ADE80]" /> 翠绿：我克敌方
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#F87171]" /> 绯红：敌方克我
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#FFD700]" /> 悬停预览 · 点击锁定
                </span>
              </div>

              <svg
                viewBox="0 0 500 500"
                className="h-[456px] w-[456px] max-w-full select-none"
                role="img"
                aria-label={`${activeTroop.troopName}十三兵种生克罗盘`}
              >
                <defs>
                  <radialGradient id="compassGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#C8A355" stopOpacity="0.16" />
                    <stop offset="60%" stopColor="#C8A355" stopOpacity="0.03" />
                    <stop offset="100%" stopColor="#191410" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Ambient halo */}
                <circle cx={250} cy={250} r={228} fill="url(#compassGlow)" />
                {/* Outer ceremonial bronze rings */}
                <circle cx={250} cy={250} r={226} fill="none" stroke="#4A3C2D" strokeWidth={1.2} />
                <circle cx={250} cy={250} r={215} fill="none" stroke="#352B21" strokeWidth={1} />
                <circle
                  cx={250}
                  cy={250}
                  r={186}
                  fill="none"
                  stroke="#5C492B"
                  strokeDasharray="3 5"
                />

                {/* 24 Dial Ticks */}
                {compassGeometry.ticks.map((tk, i) => (
                  <line
                    key={i}
                    x1={tk.x1}
                    y1={tk.y1}
                    x2={tk.x2}
                    y2={tk.y2}
                    stroke={tk.major ? "#C8A355" : "#5A4834"}
                    strokeWidth={tk.major ? 1.5 : 0.9}
                    strokeOpacity={tk.major ? 0.65 : 0.45}
                  />
                ))}

                {/* Directed Chords */}
                {compassGeometry.chords.map((c, idx) => {
                  const isAdv = c.from === activeTroop.troopName;
                  const isDis = c.to === activeTroop.troopName;
                  return (
                    <path
                      key={idx}
                      d={c.d}
                      fill="none"
                      stroke={isAdv ? "#4ADE80" : isDis ? "#F87171" : "#6B5832"}
                      strokeWidth={isAdv || isDis ? 2.4 : 0.75}
                      strokeOpacity={isAdv || isDis ? 0.9 : 0.08}
                      className="transition-all duration-150"
                    />
                  );
                })}

                {/* Center Bronze Medallion */}
                <circle
                  cx={250}
                  cy={250}
                  r={58}
                  fill="#18130F"
                  stroke="#C8A355"
                  strokeWidth={1.5}
                  strokeOpacity={0.75}
                />
                <circle
                  cx={250}
                  cy={250}
                  r={52}
                  fill="none"
                  stroke="#C8A355"
                  strokeWidth={0.7}
                  strokeOpacity={0.35}
                />
                <text
                  x={250}
                  y={244}
                  textAnchor="middle"
                  className="fill-[#ECD08B] font-serif-cn text-[17px] font-bold"
                >
                  {activeTroop.troopName}
                </text>
                <text
                  x={250}
                  y={264}
                  textAnchor="middle"
                  className="fill-[#C5B9A3] text-[11px]"
                >
                  {activeTroop.categoryName}
                </text>

                {/* 13 Troop Nodes */}
                {compassGeometry.nodes.map(({ troop, x, y }) => {
                  const isSelf = troop.troopName === activeTroop.troopName;
                  const score = activeTroop.advantageMatrix[troop.troopName] ?? 0;
                  const ring = isSelf
                    ? "#FFD700"
                    : score > 0
                      ? "#4ADE80"
                      : score < 0
                        ? "#F87171"
                        : "#5C4C3A";
                  return (
                    <g
                      key={troop.troopName}
                      onClick={() => setSelectedTroopName(troop.troopName)}
                      onMouseEnter={() => setHoveredTroopName(troop.troopName)}
                      onMouseLeave={() => setHoveredTroopName(null)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelf ? 27 : 23}
                        fill={isSelf ? "#3C2D1E" : "#221B16"}
                        stroke={ring}
                        strokeWidth={isSelf ? 2.6 : 1.8}
                      />
                      <text
                        x={x}
                        y={score !== 0 && !isSelf ? y - 3 : y + 1}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="fill-[#F2E6CF] text-[11px] font-bold"
                      >
                        {troop.shortName}
                      </text>
                      {!isSelf && score !== 0 && (
                        <text
                          x={x}
                          y={y + 11}
                          textAnchor="middle"
                          className="font-mono text-[9.5px] font-bold"
                          fill={score > 0 ? "#7CE8A8" : "#FF9990"}
                        >
                          {score > 0 ? `+${score}` : score}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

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
                        <span className="font-mono font-bold text-jade-bright">+{val}%</span>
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
                        <span className="font-mono font-bold text-cinnabar-bright">{val}%</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === "troops" && troopView === "matrix" && (
          <div className="card-surface overflow-x-auto rounded-xl p-5">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-cn text-base font-bold text-gold-bright">
                《三国群英传2》十三兵种 13×13 全盘胜率加成矩阵（行＝我方，列＝敌方）
              </h2>
              <span className="text-xs text-ink-secondary">正数翠绿为克制优势，负数绯红为受制劣势</span>
            </div>
            <table className="w-full border-collapse text-center text-xs font-mono">
              <thead>
                <tr>
                  <th className="border border-border-subtle bg-surface-base px-3 py-2 text-left font-sans text-gold-bright">
                    我方 \ 敌方
                  </th>
                  {troops.map((t) => (
                    <th
                      key={t.troopName}
                      className="border border-border-subtle bg-surface-base px-2 py-2 font-sans text-ink-secondary"
                    >
                      {t.shortName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {troops.map((row) => (
                  <tr key={row.troopName} className="transition-all hover:brightness-110">
                    <td className="border border-border-subtle bg-surface-panel px-3 py-2 text-left font-sans font-bold text-ink-primary whitespace-nowrap">
                      {row.troopName}
                    </td>
                    {troops.map((col) => {
                      const self = row.troopName === col.troopName;
                      const score = self ? 0 : row.advantageMatrix[col.troopName] ?? 0;
                      return (
                        <td
                          key={col.troopName}
                          title={
                            self
                              ? `${row.troopName} 对自身`
                              : `我方【${row.troopName}】对阵 敌方【${col.troopName}】: ${score > 0 ? `+${score}%` : `${score}%`}`
                          }
                          className={`border border-[#2C241D] px-2 py-2 ${
                            self ? "bg-surface-base text-[#52473B]" : cellStyle(score)
                          }`}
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
        )}

        {section === "troops" && troopView === "cards" && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {troops.map((t) => {
              const entries = Object.entries(t.advantageMatrix).filter(([k]) => k !== t.troopName);
              const strong = entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
              const weak = entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
              return (
                <div key={t.troopName} className="card-surface rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-cn text-lg font-bold text-ink-primary">
                      {t.troopName}
                    </h3>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{ color: t.categoryColor, backgroundColor: `${t.categoryColor}22` }}
                    >
                      {t.categoryName}
                    </span>
                  </div>
                  <div className="font-serif-cn text-xs text-gold-bright">
                    「{t.chantQuote}」
                  </div>
                  <p className="text-xs leading-relaxed text-ink-secondary">{t.characteristics}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {strong.slice(0, 4).map(([k, v]) => (
                      <span key={k} className="rounded bg-[#183B26] px-1.5 py-0.5 text-[10px] font-semibold text-jade-bright">
                        克 {k}+{v}
                      </span>
                    ))}
                    {weak.slice(0, 3).map(([k, v]) => (
                      <span key={k} className="rounded bg-[#3E1818] px-1.5 py-0.5 text-[10px] font-semibold text-cinnabar-bright">
                        惧 {k}{v}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {section === "formations" && (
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
                    onClick={() => setFormationGroupFilter(grp)}
                    className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                      formationGroupFilter === grp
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
                <table className="w-full border-collapse text-center text-xs font-mono">
                  <thead>
                    <tr>
                      <th className="border border-border-subtle bg-surface-base px-3 py-2.5 text-left font-sans text-gold-bright">
                        我方阵法 \ 敌方阵法
                      </th>
                      {formations.map((f) => (
                        <th key={f.id} className="border border-border-subtle bg-surface-base px-2.5 py-2 font-sans text-ink-primary">
                          <div>{f.shortName}</div>
                          <div className="text-[10px] font-normal text-ink-muted">{f.group.slice(0, 2)}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {formations
                      .filter((f) => formationGroupFilter === "全部" || f.group === formationGroupFilter)
                      .map((row) => (
                        <tr key={row.id} className="hover:brightness-110">
                          <td className="border border-border-subtle bg-surface-panel px-3 py-2.5 text-left font-sans font-bold text-ink-primary whitespace-nowrap">
                            {row.name}
                            <span className="ml-1.5 text-[10px] font-normal text-ink-muted">
                              ({row.group.slice(0, 2)})
                            </span>
                          </td>
                          {formations.map((col) => {
                            const self = row.name === col.name;
                            const score = self ? 0 : row.advantageMatrix[col.name] ?? 0;
                            return (
                              <td
                                key={col.id}
                                className={`border border-[#2C241D] px-2.5 py-2.5 ${
                                  self ? "bg-surface-base text-[#52473B]" : cellStyle(score)
                                }`}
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
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {formations
                  .filter((f) => formationGroupFilter === "全部" || f.group === formationGroupFilter)
                  .map((f) => (
                    <div key={f.id} className="card-surface rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif-cn text-lg font-bold text-ink-primary">
                          {f.name}
                        </h3>
                        <span className="rounded-md border border-gold/45 bg-surface-active px-2 py-0.5 text-[11px] font-semibold text-gold-bright">
                          {f.group}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-gold">{f.centerGravity}</div>
                      <p className="text-xs leading-relaxed text-ink-secondary">{f.description}</p>
                      <div className="pt-1 text-[11px] font-medium text-jade-bright">▲ {f.advantages}</div>
                      <div className="text-[11px] font-medium text-cinnabar-bright">▼ {f.disadvantages}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
