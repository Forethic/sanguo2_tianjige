import { useMemo, useState } from "react";
import { Compass, Grid3X3, LayoutList, ShieldAlert } from "lucide-react";
import type { FormationInfo, TroopCounterInfo } from "../../types/encyclopedia";

interface TacticsPageProps {
  troops: TroopCounterInfo[];
  formations: FormationInfo[];
  isMobile: boolean;
}

export function TacticsPage({ troops, formations, isMobile }: TacticsPageProps) {
  const [section, setSection] = useState<"troops" | "formations">("troops");
  const [troopView, setTroopView] = useState<"compass" | "matrix" | "cards">("compass");
  const [formationView, setFormationView] = useState<"matrix" | "cards">("matrix");
  const [selectedTroopName, setSelectedTroopName] = useState<string>(
    troops[0]?.troopName ?? "长枪兵"
  );
  const [selectedFormationName, setSelectedFormationName] = useState<string>(
    formations[0]?.name ?? "方形阵"
  );
  const [formationGroupFilter, setFormationGroupFilter] = useState<string>("全部");

  const selectedTroop =
    troops.find((t) => t.troopName === selectedTroopName) ?? troops[0];
  const selectedFormation =
    formations.find((f) => f.name === selectedFormationName) ?? formations[0];

  // Build circular coordinates for 13-troop SVG chord compass
  const compassGeometry = useMemo(() => {
    const cx = 240;
    const cy = 240;
    const r = 182;
    const count = troops.length || 1;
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
        const ctrlX = midX * 0.35 + cx * 0.65;
        const ctrlY = midY * 0.35 + cy * 0.65;
        chords.push({
          from: src.troopName,
          to: target,
          score,
          d: `M ${p1.x.toFixed(1)},${p1.y.toFixed(1)} Q ${ctrlX.toFixed(1)},${ctrlY.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`,
        });
      }
    }
    return { cx, cy, nodes, chords };
  }, [troops]);

  const sortedTroopMatchups = useMemo(() => {
    if (!selectedTroop) return { strong: [], weak: [] };
    const entries = Object.entries(selectedTroop.advantageMatrix).filter(
      ([k]) => k !== selectedTroop.troopName
    );
    return {
      strong: entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
      weak: entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]),
    };
  }, [selectedTroop]);

  const sortedFormationMatchups = useMemo(() => {
    if (!selectedFormation) return { strong: [], weak: [] };
    const entries = Object.entries(selectedFormation.advantageMatrix);
    return {
      strong: entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]),
      weak: entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]),
    };
  }, [selectedFormation]);

  const cellStyle = (score: number) => {
    if (score >= 30) return "bg-[#193D26] text-[#69F0AE] font-bold";
    if (score > 0) return "bg-[#152D1E] text-[#A7F3D0]";
    if (score <= -30) return "bg-[#431919] text-[#FF8A80] font-bold";
    if (score < 0) return "bg-[#2E1515] text-[#FCA5A5]";
    return "bg-[#1C1713] text-[#6E6456]";
  };

  // =========================================================================
  // MOBILE PRESENTATION (Focused Matchup Cards + Scrollable Compact Matrix)
  // =========================================================================
  if (isMobile) {
    return (
      <div className="flex flex-col pb-6">
        {/* Top Segmented Toggle */}
        <div className="sticky top-0 z-20 space-y-2 border-b border-[#34291E] bg-[#1D1814]/95 px-3 py-2.5 backdrop-blur-md">
          <div className="grid grid-cols-2 rounded-lg border border-[#3E3226] bg-[#15110E] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSection("troops")}
              className={`rounded-md py-1.5 ${
                section === "troops" ? "bg-[#A63428] text-[#F5E6C8]" : "text-[#9A8F7D]"
              }`}
            >
              兵种克制 ({troops.length})
            </button>
            <button
              type="button"
              onClick={() => setSection("formations")}
              className={`rounded-md py-1.5 ${
                section === "formations" ? "bg-[#2E6B9E] text-[#E6F2FA]" : "text-[#9A8F7D]"
              }`}
            >
              阵法克制 ({formations.length})
            </button>
          </div>

          {section === "troops" ? (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {troops.map((t) => {
                const active = t.troopName === selectedTroop?.troopName;
                return (
                  <button
                    key={t.troopName}
                    type="button"
                    onClick={() => setSelectedTroopName(t.troopName)}
                    className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                      active
                        ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                        : "border-[#3E3226] bg-[#241E19] text-[#A89E8C]"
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
                        ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                        : "border-[#3E3226] bg-[#241E19] text-[#A89E8C]"
                    }`}
                  >
                    {f.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile Body */}
        <div className="space-y-3 px-3 pt-3">
          {section === "troops" && selectedTroop && (
            <>
              <div className="card-surface rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-cn text-xl font-bold text-[#F0E3C8]">
                    {selectedTroop.troopName}
                  </h2>
                  <span
                    className="rounded px-2 py-0.5 text-xs font-semibold"
                    style={{
                      color: selectedTroop.categoryColor,
                      backgroundColor: `${selectedTroop.categoryColor}20`,
                      border: `1px solid ${selectedTroop.categoryColor}55`,
                    }}
                  >
                    {selectedTroop.categoryName}
                  </span>
                </div>
                <div className="rounded border border-[#C8A355]/35 bg-[#191410] px-3 py-2 font-serif-cn text-sm text-[#E8C982]">
                  「{selectedTroop.chantQuote}」
                </div>
                <p className="text-xs leading-relaxed text-[#C8BBA4]">
                  {selectedTroop.characteristics}
                </p>
              </div>

              {/* Strong Against */}
              <div className="card-surface rounded-lg p-3.5 space-y-2">
                <div className="text-xs font-bold text-[#69F0AE]">
                  ▲ 我方优势克制 ({sortedTroopMatchups.strong.length} 种) — 点击可切换查阅
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sortedTroopMatchups.strong.map(([name, val]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedTroopName(name)}
                      className="rounded border border-[#2D6A44] bg-[#193A25] px-2.5 py-1 text-xs font-semibold text-[#69F0AE] active:scale-95"
                    >
                      {name} +{val}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Weak Against */}
              <div className="card-surface rounded-lg p-3.5 space-y-2">
                <div className="text-xs font-bold text-[#FF8A80]">
                  ▼ 我方劣势受制 ({sortedTroopMatchups.weak.length} 种)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sortedTroopMatchups.weak.map(([name, val]) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setSelectedTroopName(name)}
                      className="rounded border border-[#7D2B2B] bg-[#3E1818] px-2.5 py-1 text-xs font-semibold text-[#FF8A80] active:scale-95"
                    >
                      {name} {val}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Scrollable Compact 13x13 Matrix */}
              <div className="card-surface rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-serif-cn font-bold text-[#E8C982]">
                    十三兵种全盘相克表（可左右滑动）
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="border-collapse text-[10px] font-mono">
                    <thead>
                      <tr>
                        <th className="sticky left-0 z-10 bg-[#221C17] px-1.5 py-1 text-left text-[#C8A355]">
                          我\敌
                        </th>
                        {troops.map((t) => (
                          <th key={t.troopName} className="px-1 py-1 text-[#A89E8C] whitespace-nowrap">
                            {t.shortName}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {troops.map((row) => (
                        <tr key={row.troopName}>
                          <td className="sticky left-0 z-10 border-t border-[#2E251D] bg-[#221C17] px-1.5 py-1 font-sans font-semibold text-[#E6DAC0] whitespace-nowrap">
                            {row.shortName}
                          </td>
                          {troops.map((col) => {
                            const score =
                              row.troopName === col.troopName
                                ? 0
                                : row.advantageMatrix[col.troopName] ?? 0;
                            return (
                              <td
                                key={col.troopName}
                                className={`border border-[#2A221A] px-1 py-1 text-center ${
                                  row.troopName === col.troopName
                                    ? "bg-[#15110E] text-[#4A4036]"
                                    : cellStyle(score)
                                }`}
                              >
                                {row.troopName === col.troopName
                                  ? "—"
                                  : score > 0
                                    ? `+${score}`
                                    : score}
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
              {/* Macro Triangle Banner */}
              <div className="rounded-lg border border-[#C8A355]/40 bg-[#241D17] p-3 text-center">
                <div className="text-[11px] font-semibold text-[#C8A355]">
                  九大阵法宏观循环口诀
                </div>
                <div className="mt-1 font-serif-cn text-xs font-bold text-[#F0E3C8]">
                  平头阵(方·圆·鱼丽) <span className="text-[#69F0AE]">克</span> 凹头阵(雁·玄襄·钩) <span className="text-[#69F0AE]">克</span> 尖头阵(锥·冲锋·箭矢) <span className="text-[#69F0AE]">克</span> 平头阵
                </div>
              </div>

              <div className="card-surface rounded-lg p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif-cn text-xl font-bold text-[#F0E3C8]">
                    {selectedFormation.name}
                  </h2>
                  <span className="rounded border border-[#C8A355]/50 bg-[#3A2B1D] px-2 py-0.5 text-xs text-[#E8C982]">
                    {selectedFormation.group}
                  </span>
                </div>
                <div className="text-xs text-[#C8A355]">
                  阵型重心：{selectedFormation.centerGravity}
                </div>
                <p className="text-xs leading-relaxed text-[#C8BBA4]">
                  {selectedFormation.description}
                </p>

                <div className="pt-1 space-y-2">
                  <div>
                    <div className="mb-1 text-[11px] font-bold text-[#69F0AE]">▲ 克制阵法</div>
                    <div className="flex flex-wrap gap-1.5">
                      {sortedFormationMatchups.strong.map(([name, val]) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setSelectedFormationName(name)}
                          className="rounded border border-[#2D6A44] bg-[#193A25] px-2 py-1 text-xs font-semibold text-[#69F0AE]"
                        >
                          {name} +{val}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-[11px] font-bold text-[#FF8A80]">▼ 受制阵法</div>
                    <div className="flex flex-wrap gap-1.5">
                      {sortedFormationMatchups.weak.map(([name, val]) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setSelectedFormationName(name)}
                          className="rounded border border-[#7D2B2B] bg-[#3E1818] px-2 py-1 text-xs font-semibold text-[#FF8A80]"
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
  // DESKTOP PRESENTATION (Interactive SVG Chord Compass + Full Heatmap Matrix)
  // =========================================================================
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Desktop Top Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#34291E] bg-[#201A15] px-5 py-2.5">
        <div className="inline-flex rounded border border-[#3E3226] bg-[#16120F] p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setSection("troops")}
            className={`rounded px-3.5 py-1.5 ${
              section === "troops" ? "bg-[#A63428] text-[#F5E6C8]" : "text-[#9A8F7D] hover:text-[#E6DAC0]"
            }`}
          >
            十三兵种克制
          </button>
          <button
            type="button"
            onClick={() => setSection("formations")}
            className={`rounded px-3.5 py-1.5 ${
              section === "formations" ? "bg-[#2E6B9E] text-[#E6F2FA]" : "text-[#9A8F7D] hover:text-[#E6DAC0]"
            }`}
          >
            九大阵法克制
          </button>
        </div>

        {section === "troops" ? (
          <div className="inline-flex rounded border border-[#3E3226] bg-[#16120F] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTroopView("compass")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 ${
                troopView === "compass" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D]"
              }`}
            >
              <Compass className="h-3.5 w-3.5" /> 交互生克罗盘
            </button>
            <button
              type="button"
              onClick={() => setTroopView("matrix")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 ${
                troopView === "matrix" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D]"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" /> 13×13 全盘矩阵
            </button>
            <button
              type="button"
              onClick={() => setTroopView("cards")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 ${
                troopView === "cards" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 兵种口诀图鉴
            </button>
          </div>
        ) : (
          <div className="inline-flex rounded border border-[#3E3226] bg-[#16120F] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setFormationView("matrix")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 ${
                formationView === "matrix" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D]"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" /> 9×9 阵法克制矩阵
            </button>
            <button
              type="button"
              onClick={() => setFormationView("cards")}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1 ${
                formationView === "cards" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" /> 九阵典籍详览
            </button>
          </div>
        )}
      </div>

      {/* Desktop Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {section === "troops" && troopView === "compass" && selectedTroop && (
          <div className="grid h-full grid-cols-1 gap-5 lg:grid-cols-[500px_1fr]">
            {/* Left Interactive SVG Compass */}
            <div className="card-surface flex flex-col items-center justify-center rounded-xl p-4">
              <div className="mb-2 flex items-center gap-4 text-[11px] text-[#A89E8C]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#00E676]" /> 翠绿：我克敌方
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#FF5252]" /> 绯红：敌方克我
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#FFD700]" /> 点击圆周兵种切换
                </span>
              </div>

              <svg viewBox="0 0 480 480" className="h-[440px] w-[440px] max-w-full select-none">
                <circle
                  cx={240}
                  cy={240}
                  r={182}
                  fill="none"
                  stroke="#3E3226"
                  strokeDasharray="4 4"
                />
                <circle cx={240} cy={240} r={54} fill="#191410" stroke="#C8A355" strokeOpacity={0.45} />

                {/* Chords */}
                {compassGeometry.chords.map((c, idx) => {
                  const isAdv = c.from === selectedTroop.troopName;
                  const isDis = c.to === selectedTroop.troopName;
                  return (
                    <path
                      key={idx}
                      d={c.d}
                      fill="none"
                      stroke={isAdv ? "#00E676" : isDis ? "#FF5252" : "#5C4C3A"}
                      strokeWidth={isAdv || isDis ? 2.2 : 0.8}
                      strokeOpacity={isAdv || isDis ? 0.88 : 0.08}
                    />
                  );
                })}

                {/* Center Label */}
                <text
                  x={240}
                  y={235}
                  textAnchor="middle"
                  className="fill-[#E8C982] font-serif-cn text-base font-bold"
                >
                  {selectedTroop.troopName}
                </text>
                <text
                  x={240}
                  y={255}
                  textAnchor="middle"
                  className="fill-[#A89E8C] text-[11px]"
                >
                  {selectedTroop.categoryName}
                </text>

                {/* 13 Troop Nodes */}
                {compassGeometry.nodes.map(({ troop, x, y }) => {
                  const isSelf = troop.troopName === selectedTroop.troopName;
                  const score = selectedTroop.advantageMatrix[troop.troopName] ?? 0;
                  const ring = isSelf
                    ? "#FFD700"
                    : score > 0
                      ? "#00E676"
                      : score < 0
                        ? "#FF5252"
                        : "#554433";
                  return (
                    <g
                      key={troop.troopName}
                      onClick={() => setSelectedTroopName(troop.troopName)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelf ? 26 : 22}
                        fill={isSelf ? "#3A2B1D" : "#221C17"}
                        stroke={ring}
                        strokeWidth={isSelf ? 2.5 : 1.8}
                      />
                      <text
                        x={x}
                        y={y - 1}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        className="fill-[#F0E3C8] text-[11px] font-bold"
                      >
                        {troop.shortName}
                      </text>
                      {!isSelf && score !== 0 && (
                        <text
                          x={x}
                          y={y + 12}
                          textAnchor="middle"
                          className="font-mono text-[9px] font-bold"
                          fill={score > 0 ? "#69F0AE" : "#FF8A80"}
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
              <div className="card-surface rounded-xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h2 className="font-serif-cn text-2xl font-bold text-[#F0E3C8]">
                      {selectedTroop.troopName}
                    </h2>
                    <span
                      className="rounded px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        color: selectedTroop.categoryColor,
                        backgroundColor: `${selectedTroop.categoryColor}22`,
                        border: `1px solid ${selectedTroop.categoryColor}55`,
                      }}
                    >
                      {selectedTroop.categoryName}
                    </span>
                  </div>
                </div>

                <div className="rounded-md border border-[#C8A355]/40 bg-[#1A1511] px-4 py-2.5 font-serif-cn text-base text-[#E8C982]">
                  「{selectedTroop.chantQuote}」
                </div>
                <p className="text-sm leading-relaxed text-[#D8CCB4]">
                  {selectedTroop.characteristics}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="card-surface rounded-xl p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-[#69F0AE]">
                    ▲ 优势克制 ({sortedTroopMatchups.strong.length})
                  </h3>
                  <div className="space-y-1.5">
                    {sortedTroopMatchups.strong.map(([name, val]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setSelectedTroopName(name)}
                        className="flex w-full items-center justify-between rounded border border-[#244E34] bg-[#162C1E] px-3 py-1.5 text-xs hover:border-[#00E676]"
                      >
                        <span className="font-semibold text-[#E6DAC0]">{name}</span>
                        <span className="font-mono font-bold text-[#69F0AE]">+{val}%</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="card-surface rounded-xl p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-[#FF8A80]">
                    ▼ 劣势受制 ({sortedTroopMatchups.weak.length})
                  </h3>
                  <div className="space-y-1.5">
                    {sortedTroopMatchups.weak.map(([name, val]) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setSelectedTroopName(name)}
                        className="flex w-full items-center justify-between rounded border border-[#5C2323] bg-[#301616] px-3 py-1.5 text-xs hover:border-[#FF5252]"
                      >
                        <span className="font-semibold text-[#E6DAC0]">{name}</span>
                        <span className="font-mono font-bold text-[#FF8A80]">{val}%</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === "troops" && troopView === "matrix" && (
          <div className="card-surface overflow-x-auto rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-serif-cn text-base font-bold text-[#E8C982]">
                《三国群英传2》十三兵种 13×13 全盘胜率加成矩阵（行＝我方，列＝敌方）
              </h2>
              <span className="text-xs text-[#8E8372]">正数翠绿为克制优势，负数绯红为受制劣势</span>
            </div>
            <table className="w-full border-collapse text-center text-xs font-mono">
              <thead>
                <tr>
                  <th className="border border-[#3A2F24] bg-[#191410] px-2.5 py-2 text-left font-sans text-[#E8C982]">
                    我方 \ 敌方
                  </th>
                  {troops.map((t) => (
                    <th
                      key={t.troopName}
                      className="border border-[#3A2F24] bg-[#191410] px-2 py-2 font-sans text-[#C8BBA4]"
                    >
                      {t.shortName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {troops.map((row) => (
                  <tr key={row.troopName} className="hover:brightness-110">
                    <td className="border border-[#3A2F24] bg-[#1D1814] px-2.5 py-2 text-left font-sans font-bold text-[#F0E3C8] whitespace-nowrap">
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
                            self ? "bg-[#15110E] text-[#4A4036]" : cellStyle(score)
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
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {troops.map((t) => {
              const entries = Object.entries(t.advantageMatrix).filter(([k]) => k !== t.troopName);
              const strong = entries.filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
              const weak = entries.filter(([, v]) => v < 0).sort((a, b) => a[1] - b[1]);
              return (
                <div key={t.troopName} className="card-surface rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-cn text-lg font-bold text-[#F0E3C8]">
                      {t.troopName}
                    </h3>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-semibold"
                      style={{ color: t.categoryColor, backgroundColor: `${t.categoryColor}20` }}
                    >
                      {t.categoryName}
                    </span>
                  </div>
                  <div className="font-serif-cn text-xs text-[#E8C982]">
                    「{t.chantQuote}」
                  </div>
                  <p className="text-xs leading-relaxed text-[#A89E8C]">{t.characteristics}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {strong.slice(0, 4).map(([k, v]) => (
                      <span key={k} className="rounded bg-[#193A25] px-1.5 py-0.5 text-[10px] text-[#69F0AE]">
                        克 {k}+{v}
                      </span>
                    ))}
                    {weak.slice(0, 3).map(([k, v]) => (
                      <span key={k} className="rounded bg-[#3E1818] px-1.5 py-0.5 text-[10px] text-[#FF8A80]">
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
            {/* Macro Triangle Rule */}
            <div className="card-surface flex flex-wrap items-center justify-between gap-4 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <ShieldAlert className="h-6 w-6 text-[#C8A355]" />
                <div>
                  <div className="font-serif-cn text-base font-bold text-[#E8C982]">
                    九大阵法三系宏观克制循环
                  </div>
                  <div className="text-xs text-[#A89E8C]">
                    平头阵（方形·圆形·鱼丽） ➔ 完克 凹头阵（雁形·玄襄·钩形） ➔ 完克 尖头阵（锥形·冲锋·箭矢） ➔ 完克 平头阵
                  </div>
                </div>
              </div>
              <div className="flex gap-1.5">
                {["全部", "平头阵", "凹头阵", "尖头阵"].map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => setFormationGroupFilter(grp)}
                    className={`rounded border px-2.5 py-1 text-xs ${
                      formationGroupFilter === grp
                        ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                        : "border-[#3E3226] bg-[#1B1612] text-[#9A8F7D]"
                    }`}
                  >
                    {grp}
                  </button>
                ))}
              </div>
            </div>

            {formationView === "matrix" ? (
              <div className="card-surface overflow-x-auto rounded-xl p-4">
                <table className="w-full border-collapse text-center text-xs font-mono">
                  <thead>
                    <tr>
                      <th className="border border-[#3A2F24] bg-[#191410] px-3 py-2 text-left font-sans text-[#E8C982]">
                        我方阵法 \ 敌方阵法
                      </th>
                      {formations.map((f) => (
                        <th key={f.id} className="border border-[#3A2F24] bg-[#191410] px-2.5 py-2 font-sans text-[#C8BBA4]">
                          <div>{f.shortName}</div>
                          <div className="text-[10px] font-normal text-[#7D7262]">{f.group.slice(0, 2)}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {formations
                      .filter((f) => formationGroupFilter === "全部" || f.group === formationGroupFilter)
                      .map((row) => (
                        <tr key={row.id}>
                          <td className="border border-[#3A2F24] bg-[#1D1814] px-3 py-2 text-left font-sans font-bold text-[#F0E3C8] whitespace-nowrap">
                            {row.name}
                            <span className="ml-1.5 text-[10px] font-normal text-[#8E8372]">
                              ({row.group.slice(0, 2)})
                            </span>
                          </td>
                          {formations.map((col) => {
                            const self = row.name === col.name;
                            const score = self ? 0 : row.advantageMatrix[col.name] ?? 0;
                            return (
                              <td
                                key={col.id}
                                className={`border border-[#2C241D] px-2.5 py-2 ${
                                  self ? "bg-[#15110E] text-[#4A4036]" : cellStyle(score)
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
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                {formations
                  .filter((f) => formationGroupFilter === "全部" || f.group === formationGroupFilter)
                  .map((f) => (
                    <div key={f.id} className="card-surface rounded-xl p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif-cn text-lg font-bold text-[#F0E3C8]">
                          {f.name}
                        </h3>
                        <span className="rounded border border-[#C8A355]/45 bg-[#3A2B1D] px-2 py-0.5 text-[11px] text-[#E8C982]">
                          {f.group}
                        </span>
                      </div>
                      <div className="text-xs text-[#C8A355]">{f.centerGravity}</div>
                      <p className="text-xs leading-relaxed text-[#B8AC97]">{f.description}</p>
                      <div className="pt-1 text-[11px] text-[#69F0AE]">▲ {f.advantages}</div>
                      <div className="text-[11px] text-[#FF8A80]">▼ {f.disadvantages}</div>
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
