import { CheckCircle2, CircleDashed, Sparkles, Filter } from "lucide-react";
import type { SquadAnalysis } from "../../types/encyclopedia";

const COVERAGE_TO_RECRUIT_TAG: Record<string, string> = {
  ambush: "伏兵系",
  mp_regen: "恢复技力",
  hp_regen: "恢复体力",
  aoe: "强控清兵",
  ultimate: "终极必杀",
  control: "封武将技",
};

export function SynergyRing({
  score,
  color,
  size = 64,
}: {
  score: number;
  color: string;
  size?: number;
}) {
  const stroke = 5;
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const offset = c - (pct / 100) * c;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#2E251D"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-base font-bold leading-none" style={{ color }}>
          {score}
        </span>
        <span className="mt-0.5 text-[9px] text-ink-muted">协同分</span>
      </div>
    </div>
  );
}

interface SynergyCardProps {
  analysis: SquadAnalysis;
  compact?: boolean;
  activeRecruitTag?: string;
  onFilterRecruitByTag?: (tag: string) => void;
}

export function SynergyCard({
  analysis,
  compact = false,
  activeRecruitTag,
  onFilterRecruitByTag,
}: SynergyCardProps) {
  if (compact) {
    return (
      <div className="space-y-2.5">
        <p className="text-xs leading-relaxed text-ink-primary/90">
          {analysis.synergyComment}
        </p>

        <div className="grid grid-cols-3 gap-1.5">
          {analysis.coverage.map((c) => {
            const recruitTag = COVERAGE_TO_RECRUIT_TAG[c.key];
            const clickable = Boolean(recruitTag && onFilterRecruitByTag);
            return (
              <button
                key={c.key}
                type="button"
                disabled={!clickable}
                onClick={() => recruitTag && onFilterRecruitByTag?.(recruitTag)}
                title={
                  c.covered
                    ? `覆盖武将：${c.providers.join("、")}（点击筛选此类武将）`
                    : "点击筛选可补齐此短板的武将"
                }
                className={`flex items-center gap-1 rounded-md border px-2 py-1 text-left text-[11px] font-medium transition-colors ${
                  c.covered
                    ? "border-[#2D6A44] bg-[#173021] text-jade-bright"
                    : "border-dashed border-gold/45 bg-surface-base text-ink-secondary hover:border-gold hover:text-gold-bright"
                }`}
              >
                {c.covered ? (
                  <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <CircleDashed className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
                )}
                <span className="truncate">{c.label}</span>
              </button>
            );
          })}
        </div>

        {analysis.suggestions.length > 0 && (
          <div className="space-y-1 rounded-lg border border-border-subtle bg-surface-base px-3 py-2 text-[11px] leading-relaxed text-ink-secondary">
            {analysis.suggestions.map((s, i) => (
              <div key={i}>• {s}</div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card-surface ornate-frame rounded-xl p-4 space-y-3.5">
      <div className="flex flex-wrap items-center gap-4">
        <SynergyRing
          score={analysis.synergyScore}
          color={analysis.synergyColor}
          size={70}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
              <span className="font-serif-cn text-base font-bold text-gold-bright">
                实时阵容协同推演
              </span>
              <span
                className="rounded-md border px-2 py-0.5 text-xs font-bold"
                style={{
                  color: analysis.synergyColor,
                  borderColor: `${analysis.synergyColor}66`,
                  backgroundColor: `${analysis.synergyColor}1C`,
                }}
              >
                {analysis.synergyGrade}
              </span>
            </div>
            <div className="flex gap-4 font-mono text-xs">
              <span className="text-ink-secondary">
                均武{" "}
                <strong className="text-cinnabar-bright">{analysis.avgForce}</strong>
              </span>
              <span className="text-ink-secondary">
                均智{" "}
                <strong className="text-military-bright">
                  {analysis.avgIntellect}
                </strong>
              </span>
              <span className="text-ink-secondary">
                均潜{" "}
                <strong className="text-gold-bright">{analysis.avgPotential}</strong>
              </span>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ink-primary/90">
            {analysis.synergyComment}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        {analysis.coverage.map((c) => {
          const recruitTag = COVERAGE_TO_RECRUIT_TAG[c.key];
          const isFiltering = Boolean(recruitTag && activeRecruitTag === recruitTag);
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => recruitTag && onFilterRecruitByTag?.(recruitTag)}
              title={
                c.covered
                  ? `点击在右侧征召池筛选「${recruitTag}」武将`
                  : `点击在右侧征召池一键补齐「${recruitTag}」`
              }
              className={`group rounded-lg border px-3 py-2 text-left text-xs transition-all ${
                isFiltering
                  ? "border-gold bg-surface-active ring-1 ring-gold/40"
                  : c.covered
                    ? "border-[#2D6A44] bg-[#162E20] hover:border-[#4ADE80]"
                    : "border-dashed border-border-default bg-surface-base hover:border-gold hover:bg-surface-panel"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`flex items-center gap-1.5 font-semibold ${
                    c.covered ? "text-jade-bright" : "text-ink-secondary group-hover:text-gold-bright"
                  }`}
                >
                  {c.covered ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <CircleDashed className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                  )}
                  {c.label}
                </span>
                {!c.covered && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-gold opacity-80 group-hover:opacity-100">
                    <Filter className="h-2.5 w-2.5" aria-hidden="true" />
                    补缺
                  </span>
                )}
              </div>
              <div className="mt-1 truncate text-[11px] text-ink-secondary">
                {c.covered ? c.providers.join("、") : "点击右侧筛选补齐"}
              </div>
            </button>
          );
        })}
      </div>

      {analysis.suggestions.length > 0 && (
        <div className="space-y-1 rounded-lg border border-border-subtle bg-surface-base px-3.5 py-2.5 text-xs text-ink-secondary">
          {analysis.suggestions.map((s, i) => (
            <div key={i}>• {s}</div>
          ))}
        </div>
      )}
    </div>
  );
}
