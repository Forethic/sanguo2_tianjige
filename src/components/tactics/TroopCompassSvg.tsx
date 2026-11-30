import { useId, useMemo } from "react";
import type { TroopCounterInfo } from "../../types/encyclopedia";

interface TroopCompassSvgProps {
  troops: TroopCounterInfo[];
  activeTroop: TroopCounterInfo;
  onSelectTroop: (name: string) => void;
  onHoverTroop: (name: string | null) => void;
}

export function TroopCompassSvg({
  troops,
  activeTroop,
  onSelectTroop,
  onHoverTroop,
}: TroopCompassSvgProps) {
  const uid = useId();
  const glowId = `${uid}-compassGlow`;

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

  return (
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
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#C8A355" stopOpacity="0.16" />
            <stop offset="60%" stopColor="#C8A355" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#191410" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient halo */}
        <circle cx={250} cy={250} r={228} fill={`url(#${glowId})`} />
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

        {/* 13 Troop Nodes (keyboard accessible) */}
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
          const ariaMatchup = isSelf
            ? `${troop.troopName}（当前选中）`
            : `${troop.troopName}（对阵${activeTroop.troopName}：${score > 0 ? `+${score}%` : `${score}%`}）`;
          return (
            <g
              key={troop.troopName}
              role="button"
              tabIndex={0}
              aria-label={ariaMatchup}
              aria-pressed={isSelf}
              onClick={() => onSelectTroop(troop.troopName)}
              onMouseEnter={() => onHoverTroop(troop.troopName)}
              onMouseLeave={() => onHoverTroop(null)}
              onFocus={() => onHoverTroop(troop.troopName)}
              onBlur={() => onHoverTroop(null)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectTroop(troop.troopName);
                }
              }}
              className="cursor-pointer outline-none"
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
  );
}
