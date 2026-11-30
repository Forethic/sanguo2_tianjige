import { useId, useMemo, useState } from "react";
import { GitCompareArrows, X } from "lucide-react";
import type { General } from "../../types/encyclopedia";

interface AxisSpec {
  key:
    | "forceScore"
    | "intellectScore"
    | "generalSkillScore"
    | "advisorSkillScore"
    | "skillCapacityScore"
    | "growthScore";
  label: string;
  shortHint: string;
}

const AXES: AxisSpec[] = [
  { key: "forceScore", label: "武力", shortHint: "基础武力与单挑压制" },
  { key: "generalSkillScore", label: "武将技", shortHint: "清兵/伏兵/回血/必杀含金量" },
  { key: "growthScore", label: "成长上限", shortHint: "最高习技等级与体技底蕴" },
  { key: "skillCapacityScore", label: "技能容量", shortHint: "可学武将技+军师技总数(满16)" },
  { key: "advisorSkillScore", label: "军师技", shortHint: "技力恢复/封技/奇谋强度" },
  { key: "intellectScore", label: "智力", shortHint: "基础智力与施法续航" },
];

interface GeneralRadarChartProps {
  general: General;
  compareGeneral?: General | null;
  allGenerals?: General[];
  onSelectCompare?: (general: General | null) => void;
  compact?: boolean;
}

export function GeneralRadarChart({
  general,
  compareGeneral = null,
  allGenerals = [],
  onSelectCompare,
  compact = false,
}: GeneralRadarChartProps) {
  const uid = useId();
  const primaryGradId = `${uid}-radarPrimary`;
  const compareGradId = `${uid}-radarCompare`;

  const [hoveredAxis, setHoveredAxis] = useState<number | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareSearch, setCompareSearch] = useState("");

  const cx = 150;
  const cy = 142;
  const maxR = 96;

  const angleFor = (idx: number) => ((-90 + idx * 60) * Math.PI) / 180;

  const pointAt = (idx: number, ratio: number) => {
    const a = angleFor(idx);
    return {
      x: cx + maxR * ratio * Math.cos(a),
      y: cy + maxR * ratio * Math.sin(a),
    };
  };

  const ringLevels = [0.25, 0.5, 0.75, 1.0];

  const primaryPoints = AXES.map((ax, idx) =>
    pointAt(idx, Math.max(0.08, general.rating[ax.key] / 100))
  );
  const primaryPolygon = primaryPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");

  const comparePoints = compareGeneral
    ? AXES.map((ax, idx) =>
        pointAt(idx, Math.max(0.08, compareGeneral.rating[ax.key] / 100))
      )
    : null;
  const comparePolygon = comparePoints
    ? comparePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
    : null;

  const compareCandidates = useMemo(() => {
    if (!compareOpen) return [];
    const q = compareSearch.trim().toLowerCase();
    const list = allGenerals.filter((g) => g.id !== general.id);
    if (!q) {
      const quick = [
        "关羽",
        "吕布",
        "诸葛亮",
        "司马懿",
        "周瑜",
        "姜维",
        "赵云",
        "太史慈",
        "张辽",
        "曹操",
      ];
      return list
        .filter((g) => quick.includes(g.name))
        .sort((a, b) => b.rating.overallScore - a.rating.overallScore)
        .slice(0, 8);
    }
    return list
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.pinyin.toLowerCase().includes(q) ||
          g.traditionalName.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [compareOpen, compareSearch, allGenerals, general.id]);

  return (
    <div className="card-surface ornate-frame rounded-xl p-4 space-y-3">
      {/* Header Row: Overall Score + Grade + Archetype + Compare Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg border font-mono"
            style={{
              color: general.rating.gradeColor,
              borderColor: `${general.rating.gradeColor}80`,
              backgroundColor: `${general.rating.gradeColor}1A`,
            }}
          >
            <span className="text-base font-extrabold leading-none">
              {general.rating.overallScore}
            </span>
            <span className="mt-0.5 text-[9px] font-bold leading-none">
              {general.rating.grade}
            </span>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-serif-cn text-sm font-bold tracking-wide text-gold-bright">
                六维战力雷达
              </h3>
              <span className="rounded border border-gold/40 bg-surface-base px-1.5 py-[1px] text-[10px] font-semibold text-gold-bright">
                {general.rating.archetype}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">
              武技{" "}
              <strong className="font-mono text-cinnabar-bright">
                {general.rating.generalSkillCount}/8
              </strong>
              {" · "}军技{" "}
              <strong className="font-mono text-military-bright">
                {general.rating.advisorSkillCount}/8
              </strong>
              {" · "}共{" "}
              <strong className="font-mono text-gold-bright">
                {general.rating.totalSkillCount}/16
              </strong>{" "}
              技
            </div>
          </div>
        </div>

        {onSelectCompare && allGenerals.length > 0 && (
          <div className="flex items-center gap-1">
            {compareGeneral ? (
              <button
                type="button"
                onClick={() => {
                  onSelectCompare(null);
                  setCompareOpen(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-military/60 bg-military/20 px-2 py-1 text-[11px] font-medium text-military-bright hover:bg-military/35"
              >
                <span>vs {compareGeneral.name}</span>
                <X className="h-3 w-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCompareOpen((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  compareOpen
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-default bg-surface-base text-ink-secondary hover:border-gold hover:text-gold-bright"
                }`}
              >
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span>名将对比</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Compare General Picker Dropdown */}
      {compareOpen && onSelectCompare && (
        <div className="rounded-lg border border-gold/45 bg-surface-base p-2.5 space-y-2 animate-fade-in">
          <input
            type="search"
            aria-label="搜索对比武将"
            value={compareSearch}
            onChange={(e) => setCompareSearch(e.target.value)}
            placeholder="输入对比名将姓名或拼音（如 lb、zgl、zy）..."
            className="w-full rounded border border-border-default bg-surface-panel px-2.5 py-1 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
          />
          {compareCandidates.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {compareCandidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onSelectCompare(c);
                    setCompareOpen(false);
                    setCompareSearch("");
                  }}
                  className="rounded border border-border-subtle bg-surface-card px-2 py-1 text-[11px] text-ink-primary hover:border-military hover:bg-military/25"
                >
                  {c.name}{" "}
                  <span className="font-mono text-gold-bright">
                    {c.rating.overallScore}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-1 text-center text-[11px] text-ink-muted">
              未找到匹配「{compareSearch}」的对比名将
            </div>
          )}
        </div>
      )}

      {/* Hexagonal Han-Style SVG Radar */}
      <div className="flex flex-col items-center">
        <svg
          viewBox="0 0 300 284"
          className={
            compact
              ? "h-[228px] w-full max-w-[270px]"
              : "h-[248px] w-full max-w-[295px]"
          }
          role="img"
          aria-label={`${general.name}六维评分雷达图`}
        >
          <defs>
            <linearGradient id={primaryGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E8C982" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#B5382B" stopOpacity="0.34" />
            </linearGradient>
            <linearGradient id={compareGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8CC8F7" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#3576AD" stopOpacity="0.22" />
            </linearGradient>
          </defs>

          {/* Concentric Hexagonal Webs */}
          {ringLevels.map((lvl) => {
            const pts = AXES.map((_, i) => pointAt(i, lvl))
              .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
              .join(" ");
            return (
              <polygon
                key={lvl}
                points={pts}
                fill={lvl === 1 ? "rgba(25, 20, 16, 0.55)" : "none"}
                stroke={lvl === 1 ? "#6B5832" : "#382E24"}
                strokeWidth={lvl === 1 ? 1.2 : 0.85}
                strokeDasharray={lvl < 1 ? "2 3" : undefined}
              />
            );
          })}

          {/* Radial Axis Spokes */}
          {AXES.map((ax, i) => {
            const outer = pointAt(i, 1);
            return (
              <line
                key={ax.key}
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke={hoveredAxis === i ? "#C8A355" : "#3E3226"}
                strokeWidth={hoveredAxis === i ? 1.2 : 0.8}
              />
            );
          })}

          {/* Scale Reference Labels (50 / 100) */}
          <text
            x={cx + 3}
            y={cy - maxR * 0.5 + 3}
            className="fill-[#9A8E7D] font-mono text-[8.5px]"
          >
            50
          </text>
          <text
            x={cx + 3}
            y={cy - maxR + 9}
            className="fill-[#A89B87] font-mono text-[8.5px]"
          >
            100
          </text>

          {/* Compare Polygon Overlay */}
          {comparePolygon && (
            <polygon
              points={comparePolygon}
              fill={`url(#${compareGradId})`}
              stroke="#6FB8F0"
              strokeWidth={1.8}
              strokeDasharray="4 2.5"
            />
          )}

          {/* Primary Polygon */}
          <polygon
            points={primaryPolygon}
            fill={`url(#${primaryGradId})`}
            stroke="#E8C982"
            strokeWidth={2}
            strokeLinejoin="round"
          />

          {/* Primary Vertices */}
          {primaryPoints.map((pt, i) => (
            <circle
              key={AXES[i].key}
              cx={pt.x}
              cy={pt.y}
              r={hoveredAxis === i ? 4.5 : 3.2}
              fill="#F2E6CF"
              stroke="#B5382B"
              strokeWidth={1.6}
              onMouseEnter={() => setHoveredAxis(i)}
              onMouseLeave={() => setHoveredAxis(null)}
              className="cursor-pointer"
            />
          ))}

          {/* Compare Vertices */}
          {comparePoints?.map((pt, i) => (
            <circle
              key={`cmp-${AXES[i].key}`}
              cx={pt.x}
              cy={pt.y}
              r={2.8}
              fill="#8CC8F7"
              stroke="#1E3F5E"
              strokeWidth={1.2}
            />
          ))}

          {/* Axis Labels + Live Scores (keyboard accessible) */}
          {AXES.map((ax, i) => {
            const labelPos = pointAt(i, 1.24);
            const val = general.rating[ax.key];
            const cmpVal = compareGeneral ? compareGeneral.rating[ax.key] : null;
            return (
              <g
                key={`lbl-${ax.key}`}
                role="button"
                tabIndex={0}
                aria-label={`${ax.label} ${val} 分：${ax.shortHint}`}
                onMouseEnter={() => setHoveredAxis(i)}
                onMouseLeave={() => setHoveredAxis(null)}
                onFocus={() => setHoveredAxis(i)}
                onBlur={() => setHoveredAxis(null)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setHoveredAxis((prev) => (prev === i ? null : i));
                  }
                }}
                className="cursor-pointer outline-none"
              >
                <text
                  x={labelPos.x}
                  y={labelPos.y - 3}
                  textAnchor="middle"
                  className={`font-serif-cn text-[11.5px] font-bold ${
                    hoveredAxis === i ? "fill-[#FFD700]" : "fill-[#E6DAC0]"
                  }`}
                >
                  {ax.label}
                </text>
                <text
                  x={labelPos.x}
                  y={labelPos.y + 10}
                  textAnchor="middle"
                  className="font-mono text-[10px] font-bold fill-[#E8C982]"
                >
                  {val}
                  {cmpVal != null && (
                    <tspan className="fill-[#8CC8F7]"> / {cmpVal}</tspan>
                  )}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend when comparing */}
        {compareGeneral && (
          <div className="mb-1 flex items-center gap-4 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-gold-bright">
              <span className="h-2 w-3 rounded-sm bg-gradient-to-r from-[#E8C982] to-[#B5382B]" />
              {general.name} ({general.rating.overallScore})
            </span>
            <span className="inline-flex items-center gap-1.5 text-military-bright">
              <span className="h-2 w-3 rounded-sm border border-dashed border-[#8CC8F7] bg-[#3576AD]/40" />
              {compareGeneral.name} ({compareGeneral.rating.overallScore})
            </span>
          </div>
        )}
      </div>

      {/* 6-Axis Compact Scorecard Grid */}
      <div className="grid grid-cols-3 gap-1.5 text-xs">
        {AXES.map((ax, i) => {
          const val = general.rating[ax.key];
          const delta = compareGeneral ? val - compareGeneral.rating[ax.key] : null;
          return (
            <button
              key={ax.key}
              type="button"
              onMouseEnter={() => setHoveredAxis(i)}
              onMouseLeave={() => setHoveredAxis(null)}
              onFocus={() => setHoveredAxis(i)}
              onBlur={() => setHoveredAxis(null)}
              onClick={() => setHoveredAxis((prev) => (prev === i ? null : i))}
              title={ax.shortHint}
              className={`rounded-lg border px-2 py-1.5 text-left transition-colors ${
                hoveredAxis === i
                  ? "border-gold bg-surface-active"
                  : "border-border-subtle bg-surface-base/90"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] text-ink-muted">
                <span>{ax.label}</span>
                {delta != null && delta !== 0 && (
                  <span
                    className={`font-mono font-bold ${
                      delta > 0 ? "text-jade-bright" : "text-cinnabar-bright"
                    }`}
                  >
                    {delta > 0 ? `+${delta}` : delta}
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <span className="font-mono text-xs font-bold text-ink-primary">{val}</span>
                <div className="ml-1.5 h-1.5 flex-1 overflow-hidden rounded-full bg-[#15110E]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B5382B] to-[#E8C982]"
                    style={{ width: `${val}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[11px] leading-relaxed text-ink-secondary">
        {hoveredAxis != null
          ? `◈ ${AXES[hoveredAxis].label}：${AXES[hoveredAxis].shortHint}`
          : general.rating.summary}
      </p>
    </div>
  );
}
