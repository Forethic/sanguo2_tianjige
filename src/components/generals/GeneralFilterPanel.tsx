import { useId } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import {
  DEFAULT_GENERAL_FILTER,
  type GeneralFilterQuery,
} from "../../types/encyclopedia";

export const SEAL_TIERS = ["无双", "谋主", "良将", "谋士", "裨将", "白身"];
export const POTENTIAL_TIERS = ["SSS", "SS", "S", "A", "B"];
export const CULTIVATION_TIER_OPTIONS: Array<{
  code: string;
  label: string;
  color: string;
}> = [
  { code: "S", label: "必练核心", color: "#FFD700" },
  { code: "A", label: "主力培养", color: "#FF8547" },
  { code: "B_ADV", label: "军师专精", color: "#4DB2F0" },
  { code: "B", label: "前期过渡", color: "#7CE8A8" },
  { code: "C", label: "后方看家", color: "#9A8F7D" },
];
export const GROWTH_STAGES = [
  "大后期绝顶",
  "后期栋梁",
  "中坚主力",
  "中期停滞",
  "早期封顶",
];
export const CAPABILITY_TAGS = [
  "伏兵系",
  "恢复技力",
  "恢复体力",
  "终极必杀",
  "强控清兵",
  "金蝉脱壳",
  "封武将技",
  "离间计",
  "捕将劝降",
  "快速集气",
  "保留气力",
  "练级辅助",
  "强化增益",
  "文武双全",
];

export const FILTER_PRESETS: Array<{
  label: string;
  apply: (currentSearch?: string) => GeneralFilterQuery;
}> = [
  {
    label: "必练核心名将",
    apply: (search) => ({
      ...DEFAULT_GENERAL_FILTER,
      search: search ?? "",
      cultivationTiers: ["S"],
      sortBy: "cultivation",
    }),
  },
  {
    label: "双终极绝世神将",
    apply: (search) => ({
      ...DEFAULT_GENERAL_FILTER,
      search: search ?? "",
      onlyUltimateGeneral: true,
      onlyUltimateAdvisor: true,
      sortBy: "cultivation",
    }),
  },
  {
    label: "军师专精候选",
    apply: (search) => ({
      ...DEFAULT_GENERAL_FILTER,
      search: search ?? "",
      cultivationTiers: ["B_ADV"],
      sortBy: "advisorSkill",
    }),
  },
  {
    label: "伏兵+技力永动机",
    apply: (search) => ({
      ...DEFAULT_GENERAL_FILTER,
      search: search ?? "",
      capabilityTags: ["伏兵系", "恢复技力"],
      matchAllTags: true,
    }),
  },
  {
    label: "后方看家避坑清单",
    apply: (search) => ({
      ...DEFAULT_GENERAL_FILTER,
      search: search ?? "",
      cultivationTiers: ["C"],
      sortBy: "cultivation",
      sortAsc: true,
    }),
  },
];

export function countActiveFilters(q: GeneralFilterQuery): number {
  let c = 0;
  if (q.sealTiers.length) c += q.sealTiers.length;
  if (q.potentialTiers.length) c += q.potentialTiers.length;
  if (q.cultivationTiers?.length) c += q.cultivationTiers.length;
  if (q.onlyUltimateGeneral) c += 1;
  if (q.onlyUltimateAdvisor) c += 1;
  if (q.growthStages.length) c += q.growthStages.length;
  if (q.capabilityTags.length) c += q.capabilityTags.length;
  if (q.requiredSkill?.trim()) c += 1;
  if ((q.minForce ?? 0) > 0 || (q.maxForce ?? 100) < 100) c += 1;
  if ((q.minIntellect ?? 0) > 0 || (q.maxIntellect ?? 100) < 100) c += 1;
  if ((q.minMaxSkillLevel ?? 1) > 1) c += 1;
  if ((q.minTotalSkills ?? 1) > 1) c += 1;
  if ((q.minRating ?? 0) > 0) c += 1;
  return c;
}

interface GeneralFilterPanelProps {
  query: GeneralFilterQuery;
  onChange: (next: GeneralFilterQuery) => void;
  totalMatched: number;
  compact?: boolean;
}

export function GeneralFilterPanel({
  query,
  onChange,
  totalMatched,
  compact = false,
}: GeneralFilterPanelProps) {
  const idPrefix = useId();
  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const activeCount = countActiveFilters(query);

  return (
    <div className="space-y-4 text-xs">
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold tracking-wide text-gold-bright">
          <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
          <span>多维灵活过滤</span>
          {activeCount > 0 && (
            <span className="rounded bg-cinnabar px-1.5 py-[1px] font-mono text-[10px] text-[#FAF0DC]">
              {activeCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_GENERAL_FILTER, search: query.search })}
          className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-gold hover:text-gold-bright"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          重置
        </button>
      </div>

      {/* Quick Presets */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-ink-muted">快捷筛选方案</div>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(p.apply(query.search))}
              className="rounded-md border border-border-subtle bg-surface-panel px-2.5 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:border-gold hover:bg-surface-active hover:text-gold-bright"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Ultimate Skill Filters */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-ink-muted">终极技能快筛</div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            aria-pressed={query.onlyUltimateGeneral}
            onClick={() =>
              onChange({
                ...query,
                onlyUltimateGeneral: !query.onlyUltimateGeneral,
              })
            }
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
              query.onlyUltimateGeneral
                ? "border-[#FFD700] bg-[#4A3516] text-[#FFD700]"
                : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold hover:text-gold-bright"
            }`}
          >
            ★ 含终极武将技
          </button>
          <button
            type="button"
            aria-pressed={query.onlyUltimateAdvisor}
            onClick={() =>
              onChange({
                ...query,
                onlyUltimateAdvisor: !query.onlyUltimateAdvisor,
              })
            }
            className={`rounded-md border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
              query.onlyUltimateAdvisor
                ? "border-military-bright bg-military/35 text-[#E5F4FF]"
                : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-military-bright hover:text-military-bright"
            }`}
          >
            ★ 含终极军师技
          </button>
        </div>
      </div>

      {/* Cultivation Value Tier Filter */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-ink-muted">培养价值定位</div>
        <div className="flex flex-wrap gap-1.5">
          {CULTIVATION_TIER_OPTIONS.map((opt) => {
            const active = (query.cultivationTiers ?? []).includes(opt.code);
            return (
              <button
                key={opt.code}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    ...query,
                    cultivationTiers: toggleArr(query.cultivationTiers ?? [], opt.code),
                  })
                }
                style={
                  active
                    ? {
                        borderColor: opt.color,
                        color: opt.color,
                        backgroundColor: `${opt.color}22`,
                      }
                    : undefined
                }
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? ""
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Required Skill Name */}
      <div>
        <label
          htmlFor={`${idPrefix}-required-skill`}
          className="mb-1.5 block text-[11px] font-semibold text-ink-muted"
        >
          指定习得技能（如：鬼哭神号 / 伏兵班阵 / 恢复技力）
        </label>
        <input
          id={`${idPrefix}-required-skill`}
          type="text"
          value={query.requiredSkill ?? ""}
          onChange={(e) => onChange({ ...query, requiredSkill: e.target.value })}
          placeholder="输入技能关键字精准筛选..."
          className="w-full rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
        />
      </div>

      {/* Potential Tier */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-ink-muted">潜力评级</div>
        <div className="flex flex-wrap gap-1.5">
          {POTENTIAL_TIERS.map((tier) => {
            const on = query.potentialTiers.includes(tier);
            return (
              <button
                key={tier}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    ...query,
                    potentialTiers: toggleArr(query.potentialTiers, tier),
                  })
                }
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                  on
                    ? "border-gold bg-surface-active text-[#FFD700]"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Seal Tier */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-ink-muted">印信品阶</div>
        <div className="flex flex-wrap gap-1.5">
          {SEAL_TIERS.map((tier) => {
            const on = query.sealTiers.includes(tier);
            return (
              <button
                key={tier}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    ...query,
                    sealTiers: toggleArr(query.sealTiers, tier),
                  })
                }
                className={`rounded-md border px-2.5 py-1 font-serif-cn text-[11px] font-semibold transition-colors ${
                  on
                    ? "border-cinnabar bg-cinnabar/30 text-[#FFD2C7]"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                {tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Capability Tags + AND/OR toggle */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-ink-muted">核心技能标签</span>
          <div
            role="group"
            aria-label="标签逻辑模式"
            className="inline-flex rounded-md border border-border-subtle bg-surface-base p-0.5 text-[10px]"
          >
            <button
              type="button"
              aria-pressed={query.matchAllTags}
              onClick={() => onChange({ ...query, matchAllTags: true })}
              className={`rounded px-1.5 py-0.5 font-medium ${
                query.matchAllTags
                  ? "bg-cinnabar text-[#FAF0DC]"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              同时满足(且)
            </button>
            <button
              type="button"
              aria-pressed={!query.matchAllTags}
              onClick={() => onChange({ ...query, matchAllTags: false })}
              className={`rounded px-1.5 py-0.5 font-medium ${
                !query.matchAllTags
                  ? "bg-military text-[#EBF6FF]"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              任一满足(或)
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CAPABILITY_TAGS.map((tag) => {
            const on = query.capabilityTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    ...query,
                    capabilityTags: toggleArr(query.capabilityTags, tag),
                  })
                }
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  on
                    ? "border-gold bg-gold/20 text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Growth Stage */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-ink-muted">成长阶段</div>
        <div className="flex flex-wrap gap-1.5">
          {GROWTH_STAGES.map((st) => {
            const on = query.growthStages.includes(st);
            return (
              <button
                key={st}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  onChange({
                    ...query,
                    growthStages: toggleArr(query.growthStages, st),
                  })
                }
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                  on
                    ? "border-jade bg-jade/22 text-jade-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Numeric Sliders */}
      <div className="space-y-3 rounded-lg border border-border-subtle bg-surface-base/90 p-3">
        <div>
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${idPrefix}-force`} className="text-ink-secondary">
              最低武力
            </label>
            <span className="font-mono font-bold text-cinnabar-bright">
              ≥ {query.minForce ?? 0}
            </span>
          </div>
          <input
            id={`${idPrefix}-force`}
            type="range"
            min={0}
            max={100}
            value={query.minForce ?? 0}
            onChange={(e) => onChange({ ...query, minForce: Number(e.target.value) })}
            className="w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${idPrefix}-int`} className="text-ink-secondary">
              最低智力
            </label>
            <span className="font-mono font-bold text-military-bright">
              ≥ {query.minIntellect ?? 0}
            </span>
          </div>
          <input
            id={`${idPrefix}-int`}
            type="range"
            min={0}
            max={100}
            value={query.minIntellect ?? 0}
            onChange={(e) =>
              onChange({ ...query, minIntellect: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${idPrefix}-lv`} className="text-ink-secondary">
              最高习技等级
            </label>
            <span className="font-mono font-bold text-gold-bright">
              ≥ Lv.{query.minMaxSkillLevel ?? 1}
            </span>
          </div>
          <input
            id={`${idPrefix}-lv`}
            type="range"
            min={1}
            max={40}
            value={query.minMaxSkillLevel ?? 1}
            onChange={(e) =>
              onChange({ ...query, minMaxSkillLevel: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${idPrefix}-skills`} className="text-ink-secondary">
              最低可学技能数
            </label>
            <span className="font-mono font-bold text-jade-bright">
              ≥ {query.minTotalSkills ?? 1} 技 (满16)
            </span>
          </div>
          <input
            id={`${idPrefix}-skills`}
            type="range"
            min={1}
            max={16}
            value={query.minTotalSkills ?? 1}
            onChange={(e) =>
              onChange({ ...query, minTotalSkills: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[11px]">
            <label htmlFor={`${idPrefix}-rating`} className="text-ink-secondary">
              最低六维总评
            </label>
            <span className="font-mono font-bold text-[#FFD700]">
              ≥ {query.minRating ?? 0} 分
            </span>
          </div>
          <input
            id={`${idPrefix}-rating`}
            type="range"
            min={0}
            max={99}
            value={query.minRating ?? 0}
            onChange={(e) =>
              onChange({ ...query, minRating: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>
      </div>

      {!compact && (
        <div className="rounded-lg border border-border-subtle bg-surface-card px-3 py-2 text-center text-[11px] text-ink-secondary">
          当前符合条件：<strong className="font-mono text-gold-bright">{totalMatched}</strong> 位武将
        </div>
      )}
    </div>
  );
}
