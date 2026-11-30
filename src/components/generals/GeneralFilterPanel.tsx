import { RotateCcw, Sparkles } from "lucide-react";
import {
  DEFAULT_GENERAL_FILTER,
  type GeneralFilterQuery,
} from "../../types/encyclopedia";

export const SEAL_TIERS = ["无双", "谋主", "良将", "谋士", "裨将", "白身"];
export const POTENTIAL_TIERS = ["SSS", "SS", "S", "A", "B"];
export const GROWTH_STAGES = [
  "大后期绝顶",
  "后期栋梁",
  "中坚主力",
  "中期停滞",
  "早期绝学",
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
  apply: () => GeneralFilterQuery;
}> = [
  {
    label: "Lv.40 终极神将",
    apply: () => ({
      ...DEFAULT_GENERAL_FILTER,
      minMaxSkillLevel: 40,
      sortBy: "potential",
    }),
  },
  {
    label: "伏兵+技力永动机",
    apply: () => ({
      ...DEFAULT_GENERAL_FILTER,
      capabilityTags: ["伏兵系", "恢复技力"],
      matchAllTags: true,
    }),
  },
  {
    label: "无双猛将 (武≥95)",
    apply: () => ({
      ...DEFAULT_GENERAL_FILTER,
      minForce: 95,
      sortBy: "force",
    }),
  },
  {
    label: "顶级军师 (智≥92)",
    apply: () => ({
      ...DEFAULT_GENERAL_FILTER,
      minIntellect: 92,
      sortBy: "intellect",
    }),
  },
  {
    label: "文武双全",
    apply: () => ({
      ...DEFAULT_GENERAL_FILTER,
      capabilityTags: ["文武双全"],
      sortBy: "total",
    }),
  },
  {
    label: "中期Lv.28断档避坑",
    apply: () => ({
      ...DEFAULT_GENERAL_FILTER,
      growthStages: ["中期停滞"],
      sortBy: "force",
    }),
  },
];

export function countActiveFilters(q: GeneralFilterQuery): number {
  let c = 0;
  if (q.sealTiers.length) c += q.sealTiers.length;
  if (q.potentialTiers.length) c += q.potentialTiers.length;
  if (q.growthStages.length) c += q.growthStages.length;
  if (q.capabilityTags.length) c += q.capabilityTags.length;
  if (q.requiredSkill?.trim()) c += 1;
  if ((q.minForce ?? 0) > 0 || (q.maxForce ?? 100) < 100) c += 1;
  if ((q.minIntellect ?? 0) > 0 || (q.maxIntellect ?? 100) < 100) c += 1;
  if ((q.minMaxSkillLevel ?? 1) > 1) c += 1;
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
  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const activeCount = countActiveFilters(query);

  return (
    <div className="space-y-4 text-xs">
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold text-[#E8C982]">
          <Sparkles className="h-3.5 w-3.5 text-[#C8A355]" />
          <span>多维灵活过滤</span>
          {activeCount > 0 && (
            <span className="rounded bg-[#A63428] px-1.5 py-0.5 font-sans text-[10px] text-[#F5E6C8]">
              {activeCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onChange({ ...DEFAULT_GENERAL_FILTER, search: query.search })}
          className="inline-flex items-center gap-1 rounded border border-[#4A3B2C] bg-[#2B241E] px-2 py-1 text-[11px] text-[#A89E8C] hover:border-[#C8A355] hover:text-[#E8C982]"
        >
          <RotateCcw className="h-3 w-3" />
          重置
        </button>
      </div>

      {/* Quick Presets */}
      <div>
        <div className="mb-1.5 text-[11px] font-medium text-[#8E8372]">快捷筛选方案</div>
        <div className="flex flex-wrap gap-1.5">
          {FILTER_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChange(p.apply())}
              className="rounded border border-[#4A3B2C] bg-[#241E19] px-2 py-1 text-[11px] text-[#C8BBA4] transition-colors hover:border-[#C8A355] hover:bg-[#34291E] hover:text-[#E8C982]"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Required Skill Name */}
      <div>
        <label className="mb-1.5 block text-[11px] font-medium text-[#8E8372]">
          指定习得技能（如：鬼哭神号 / 伏兵班阵 / 恢复技力）
        </label>
        <input
          type="text"
          value={query.requiredSkill ?? ""}
          onChange={(e) => onChange({ ...query, requiredSkill: e.target.value })}
          placeholder="输入技能关键字精准筛选..."
          className="w-full rounded border border-[#4A3B2C] bg-[#191410] px-2.5 py-1.5 text-xs text-[#E6DAC0] placeholder-[#6B6153] focus:border-[#C8A355] focus:outline-none"
        />
      </div>

      {/* Potential Tier */}
      <div>
        <div className="mb-1.5 text-[11px] font-medium text-[#8E8372]">潜力评级</div>
        <div className="flex flex-wrap gap-1.5">
          {POTENTIAL_TIERS.map((tier) => {
            const on = query.potentialTiers.includes(tier);
            return (
              <button
                key={tier}
                type="button"
                onClick={() =>
                  onChange({
                    ...query,
                    potentialTiers: toggleArr(query.potentialTiers, tier),
                  })
                }
                className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  on
                    ? "border-[#C8A355] bg-[#3D2E1E] text-[#FFD700]"
                    : "border-[#3E3226] bg-[#211B16] text-[#9A8F7D] hover:border-[#6B5832]"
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
        <div className="mb-1.5 text-[11px] font-medium text-[#8E8372]">印信品阶</div>
        <div className="flex flex-wrap gap-1.5">
          {SEAL_TIERS.map((tier) => {
            const on = query.sealTiers.includes(tier);
            return (
              <button
                key={tier}
                type="button"
                onClick={() =>
                  onChange({
                    ...query,
                    sealTiers: toggleArr(query.sealTiers, tier),
                  })
                }
                className={`rounded border px-2.5 py-1 font-serif-cn text-[11px] transition-colors ${
                  on
                    ? "border-[#A63428] bg-[#A63428]/30 text-[#F5B0A6]"
                    : "border-[#3E3226] bg-[#211B16] text-[#9A8F7D] hover:border-[#6B5832]"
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
          <span className="text-[11px] font-medium text-[#8E8372]">核心技能标签</span>
          <div className="inline-flex rounded border border-[#3E3226] bg-[#191410] p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => onChange({ ...query, matchAllTags: true })}
              className={`rounded px-1.5 py-0.5 ${
                query.matchAllTags
                  ? "bg-[#A63428] text-[#F5E6C8]"
                  : "text-[#8E8372]"
              }`}
            >
              同时满足(且)
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...query, matchAllTags: false })}
              className={`rounded px-1.5 py-0.5 ${
                !query.matchAllTags
                  ? "bg-[#2E6B9E] text-[#E6F2FA]"
                  : "text-[#8E8372]"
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
                onClick={() =>
                  onChange({
                    ...query,
                    capabilityTags: toggleArr(query.capabilityTags, tag),
                  })
                }
                className={`rounded border px-2 py-1 text-[11px] transition-colors ${
                  on
                    ? "border-[#C8A355] bg-[#C8A355]/20 text-[#E8C982]"
                    : "border-[#3E3226] bg-[#211B16] text-[#9A8F7D] hover:border-[#6B5832]"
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
        <div className="mb-1.5 text-[11px] font-medium text-[#8E8372]">成长阶段</div>
        <div className="flex flex-wrap gap-1.5">
          {GROWTH_STAGES.map((st) => {
            const on = query.growthStages.includes(st);
            return (
              <button
                key={st}
                type="button"
                onClick={() =>
                  onChange({
                    ...query,
                    growthStages: toggleArr(query.growthStages, st),
                  })
                }
                className={`rounded border px-2 py-1 text-[11px] transition-colors ${
                  on
                    ? "border-[#3CB371] bg-[#3CB371]/20 text-[#86EFAC]"
                    : "border-[#3E3226] bg-[#211B16] text-[#9A8F7D] hover:border-[#6B5832]"
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>
      </div>

      {/* Numeric Sliders */}
      <div className="space-y-3 rounded-md border border-[#382D22] bg-[#1C1713] p-3">
        <div>
          <div className="mb-1 flex justify-between text-[11px]">
            <span className="text-[#A89E8C]">最低武力</span>
            <span className="font-mono font-semibold text-[#F2796B]">
              ≥ {query.minForce ?? 0}
            </span>
          </div>
          <input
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
            <span className="text-[#A89E8C]">最低智力</span>
            <span className="font-mono font-semibold text-[#7CC0F5]">
              ≥ {query.minIntellect ?? 0}
            </span>
          </div>
          <input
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
            <span className="text-[#A89E8C]">最高习技等级</span>
            <span className="font-mono font-semibold text-[#E8C982]">
              ≥ Lv.{query.minMaxSkillLevel ?? 1}
            </span>
          </div>
          <input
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
      </div>

      {!compact && (
        <div className="rounded border border-[#3A2F24] bg-[#211B16] px-3 py-2 text-center text-[11px] text-[#A89E8C]">
          当前符合条件：<span className="font-mono font-bold text-[#E8C982]">{totalMatched}</span> 位武将
        </div>
      )}
    </div>
  );
}
