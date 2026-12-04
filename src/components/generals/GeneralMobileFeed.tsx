import { useEffect, useState } from "react";
import { Search, SlidersHorizontal, X, ShieldPlus } from "lucide-react";
import {
  DEFAULT_GENERAL_FILTER,
  type General,
  type GeneralFilterQuery,
} from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { EmptyState } from "../common/EmptyState";
import { ThemedSelect } from "../common/ThemedSelect";
import { FILTER_PRESETS } from "./GeneralFilterPanel";

const PAGE_SIZE = 30;

interface GeneralMobileFeedProps {
  query: GeneralFilterQuery;
  onQueryChange: (next: GeneralFilterQuery) => void;
  filtered: General[];
  activeFilterCount: number;
  sortOptions: Array<{ key: string; label: string }>;
  onOpenFilter: () => void;
  onSelectGeneral: (general: General) => void;
  onQuickAddToSquad: (general: General) => void;
}

export function GeneralMobileFeed({
  query,
  onQueryChange,
  filtered,
  activeFilterCount,
  sortOptions,
  onOpenFilter,
  onSelectGeneral,
  onQuickAddToSquad,
}: GeneralMobileFeedProps) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filtered]);

  const displayed = filtered.slice(0, visibleCount);
  const remaining = filtered.length - displayed.length;

  return (
    <div className="flex flex-col pb-5">
      {/* Sticky Search & Filter Strip */}
      <div className="sticky top-0 z-20 space-y-2 border-b border-border-subtle bg-[#1B1612]/94 px-3 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              aria-label="搜索武将或拼音"
              value={query.search ?? ""}
              onChange={(e) => onQueryChange({ ...query, search: e.target.value })}
              placeholder="搜武将 / 拼音(gy/tsc) / 技能..."
              className="h-10 w-full rounded-lg border border-border-default bg-surface-base pl-9 pr-8 text-sm text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
            />
            {query.search && (
              <button
                type="button"
                aria-label="清空搜索"
                onClick={() => onQueryChange({ ...query, search: "" })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenFilter}
            className={`relative flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold active:scale-95 ${
              activeFilterCount > 0
                ? "border-gold bg-surface-active text-gold-bright"
                : "border-border-default bg-surface-card text-ink-secondary"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>筛选</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cinnabar px-1 font-mono text-[10px] text-[#FAF0DC]">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <ThemedSelect
            ariaLabel="排序方式"
            prefix="按"
            size="xs"
            value={query.sortBy}
            options={sortOptions.map((o) => ({ value: o.key, label: o.label }))}
            onChange={(val) => onQueryChange({ ...query, sortBy: val })}
            className="shrink-0"
            menuMinWidth={144}
          />
          <button
            type="button"
            onClick={() => onQueryChange({ ...query, sortAsc: !query.sortAsc })}
            className="shrink-0 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] text-ink-secondary"
          >
            {query.sortAsc ? "升序 ↑" : "降序 ↓"}
          </button>
          {FILTER_PRESETS.slice(0, 4).map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onQueryChange(p.apply(query.search))}
              className="shrink-0 rounded-full border border-border-subtle bg-surface-panel px-2.5 py-1 text-[11px] text-ink-secondary active:border-gold active:bg-surface-active"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] text-ink-muted">
          <span>
            共匹配 <strong className="font-mono text-gold-bright">{filtered.length}</strong> 位名将
          </span>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => onQueryChange(DEFAULT_GENERAL_FILTER)}
              className="font-medium text-gold-bright underline underline-offset-2"
            >
              重置筛选
            </button>
          )}
        </div>
      </div>

      {/* Mobile Touch-Friendly Card Feed (sibling buttons: zero nested interactive roles) */}
      <div className="space-y-2.5 px-3 pt-3">
        {displayed.map((g) => (
          <div
            key={g.id}
            className="card-surface-interactive flex items-center gap-2 rounded-xl p-2.5"
          >
            <button
              type="button"
              onClick={() => onSelectGeneral(g)}
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
              <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-serif-cn text-base font-bold text-ink-primary">
                    {g.name}
                  </span>
                  <SealBadge tier={g.sealTier} size="xs" />
                  <span
                    className="rounded px-1.5 py-[1px] text-[10px] font-bold"
                    style={{
                      color: g.cultivation.tierColor,
                      backgroundColor: `${g.cultivation.tierColor}20`,
                      border: `1px solid ${g.cultivation.tierColor}55`,
                    }}
                  >
                    {g.cultivation.bracketLabel} · {g.cultivation.valueScore}
                  </span>
                  <PotentialPill
                    tier={g.rating.grade}
                    score={g.rating.overallScore}
                    color={g.rating.gradeColor}
                  />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-xs">
                  <span className="text-cinnabar-bright">武 {g.baseForce}</span>
                  <span className="text-military-bright">智 {g.baseIntellect}</span>
                  <span className="text-gold-bright">
                    技 {g.rating.generalSkillCount}+{g.rating.advisorSkillCount} (
                    {g.rating.totalSkillCount})
                  </span>
                </div>
                {g.potential.highlightBadges.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {g.potential.highlightBadges.slice(0, 3).map((b) => (
                      <span
                        key={b}
                        className="rounded border border-border-subtle bg-surface-base px-1.5 py-0.5 text-[10px] text-ink-secondary"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onQuickAddToSquad(g)}
              aria-label={`将${g.name}加入编队`}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold/55 bg-cinnabar/28 text-gold-bright active:scale-95"
            >
              <ShieldPlus className="h-4.5 w-4.5" />
            </button>
          </div>
        ))}

        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="w-full rounded-lg border border-border-default bg-surface-card py-2.5 text-xs font-semibold text-gold-bright active:scale-[0.99]"
          >
            加载更多名将（剩余 {remaining} 位）
          </button>
        )}

        {filtered.length === 0 && (
          <EmptyState
            title="未寻得合意名将"
            description="当前多维筛选条件较为严格，可尝试放宽属性阈值或切换标签匹配模式。"
            actionLabel="重置全部筛选"
            onAction={() => onQueryChange(DEFAULT_GENERAL_FILTER)}
          />
        )}
      </div>
    </div>
  );
}
