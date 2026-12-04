import { useEffect, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  LayoutGrid,
  Table2,
  X,
  ShieldPlus,
} from "lucide-react";
import {
  DEFAULT_GENERAL_FILTER,
  type General,
  type GeneralFilterQuery,
} from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { EmptyState } from "../common/EmptyState";
import { ThemedSelect } from "../common/ThemedSelect";

const DESKTOP_PAGE_SIZE = 40;

interface GeneralDesktopRosterProps {
  query: GeneralFilterQuery;
  onQueryChange: (next: GeneralFilterQuery) => void;
  filtered: General[];
  selected: General | null;
  onSelect: (general: General) => void;
  onQuickAddToSquad: (general: General) => void;
  showFilterSidebar: boolean;
  onToggleFilterSidebar: () => void;
  activeFilterCount: number;
  sortOptions: Array<{ key: string; label: string }>;
}

export function GeneralDesktopRoster({
  query,
  onQueryChange,
  filtered,
  selected,
  onSelect,
  onQuickAddToSquad,
  showFilterSidebar,
  onToggleFilterSidebar,
  activeFilterCount,
  sortOptions,
}: GeneralDesktopRosterProps) {
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [visibleCount, setVisibleCount] = useState(DESKTOP_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(DESKTOP_PAGE_SIZE);
  }, [filtered]);

  const displayed = filtered.slice(0, visibleCount);
  const remaining = filtered.length - displayed.length;

  return (
    <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
      {/* Desktop Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 border-b border-border-subtle bg-[#1E1914]/90 px-4 py-2.5">
        <button
          type="button"
          onClick={onToggleFilterSidebar}
          className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
            showFilterSidebar || activeFilterCount > 0
              ? "border-gold/65 bg-surface-active text-gold-bright"
              : "border-border-default bg-surface-card text-ink-secondary hover:text-ink-primary"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>灵活筛选</span>
          {activeFilterCount > 0 && (
            <span className="rounded bg-cinnabar px-1.5 py-[1px] font-mono text-[10px] text-[#FAF0DC]">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="relative min-w-[220px] flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            aria-label="检索武将名称、拼音首字母或技能"
            value={query.search ?? ""}
            onChange={(e) => onQueryChange({ ...query, search: e.target.value })}
            placeholder="输入武将名 / 拼音首字母 (gy、tsc、zgl) / 技能名秒搜..."
            className="w-full rounded-md border border-border-default bg-surface-base py-1.5 pl-8.5 pr-7 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
          />
          {query.search && (
            <button
              type="button"
              aria-label="清空检索"
              onClick={() => onQueryChange({ ...query, search: "" })}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-gold-bright"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <ThemedSelect
            ariaLabel="排序字段"
            prefix="排序："
            value={query.sortBy}
            options={sortOptions.map((o) => ({ value: o.key, label: o.label }))}
            onChange={(val) => onQueryChange({ ...query, sortBy: val })}
            menuMinWidth={156}
          />
          <button
            type="button"
            onClick={() => onQueryChange({ ...query, sortAsc: !query.sortAsc })}
            aria-label="切换升降序"
            className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-gold-bright hover:border-gold"
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            {query.sortAsc ? "升" : "降"}
          </button>
          <div
            role="group"
            aria-label="列表视图模式"
            className="inline-flex rounded-md border border-border-default bg-surface-base p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              aria-label="表格视图"
              title="高密度表格视图"
              className={`rounded p-1.5 ${
                viewMode === "table"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "grid"}
              onClick={() => setViewMode("grid")}
              aria-label="卡片视图"
              title="将星卡片视图"
              className={`rounded p-1.5 ${
                viewMode === "grid"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Roster List / Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <EmptyState
            title="无符合条件之名将"
            description="请尝试放宽武力/智力滑块或将核心标签切换为「任一满足(或)」。"
            actionLabel="一键重置筛选"
            onAction={() => onQueryChange(DEFAULT_GENERAL_FILTER)}
          />
        ) : viewMode === "table" ? (
          <>
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-border-default bg-[#191410]/96 text-[11px] text-ink-muted backdrop-blur-sm">
                <tr>
                  <th className="py-2.5 pl-4 pr-2 font-semibold">武将</th>
                  <th className="px-2 py-2.5 font-semibold">印信</th>
                  <th className="px-2 py-2.5 font-semibold text-right">武力</th>
                  <th className="px-2 py-2.5 font-semibold text-right">智力</th>
                  <th className="px-2 py-2.5 font-semibold text-right">技能数</th>
                  <th className="px-2 py-2.5 font-semibold">培养价值</th>
                  <th className="px-2 py-2.5 font-semibold">六维总评</th>
                  <th className="px-2 py-2.5 font-semibold">定位与终极技</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold text-right">编队</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B231C]">
                {displayed.map((g) => {
                  const isSel = selected?.id === g.id;
                  return (
                    <tr
                      key={g.id}
                      onClick={() => onSelect(g)}
                      className={`cursor-pointer transition-colors ${
                        isSel
                          ? "bg-gradient-to-r from-[#3D2D1E]/90 to-[#292018]/60 shadow-[inset_3px_0_0_#B5382B]"
                          : "hover:bg-surface-panel/90"
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelect(g);
                          }}
                          className="flex items-center gap-2.5 text-left"
                        >
                          <GeneralAvatar
                            src={g.avatarUrl}
                            name={g.name}
                            size="sm"
                            highlight={isSel}
                          />
                          <div>
                            <div className="font-serif-cn text-[14px] font-bold text-ink-primary">
                              {g.name}
                            </div>
                            <div className="font-mono text-[10px] text-ink-muted">
                              {g.pinyin || `#${g.id}`}
                            </div>
                          </div>
                        </button>
                      </td>
                      <td className="px-2 py-2">
                        <SealBadge tier={g.sealTier} size="xs" />
                      </td>
                      <td className="px-2 py-2 text-right font-mono font-bold text-cinnabar-bright">
                        {g.baseForce}
                      </td>
                      <td className="px-2 py-2 text-right font-mono font-bold text-military-bright">
                        {g.baseIntellect}
                      </td>
                      <td
                        className="px-2 py-2 text-right font-mono text-gold-bright whitespace-nowrap"
                        title={`武将技 ${g.rating.generalSkillCount} 个 + 军师技 ${g.rating.advisorSkillCount} 个，最高 Lv.${g.potential.maxSkillLevel}`}
                      >
                        <span className="font-bold">{g.rating.totalSkillCount}</span>
                        <span className="ml-0.5 text-[10px] text-ink-muted">
                          ({g.rating.generalSkillCount}+{g.rating.advisorSkillCount})
                        </span>
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-0.5">
                          <span
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-bold"
                            style={{
                              color: g.cultivation.tierColor,
                              backgroundColor: `${g.cultivation.tierColor}1E`,
                              border: `1px solid ${g.cultivation.tierColor}55`,
                            }}
                          >
                            <span>{g.cultivation.tierLabel}</span>
                            <span className="font-mono text-[10px]">
                              {g.cultivation.valueScore}
                            </span>
                          </span>
                          <span className="text-[9.5px] text-ink-muted">
                            {g.cultivation.bracketLabel}
                          </span>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <PotentialPill
                          tier={g.rating.grade}
                          score={g.rating.overallScore}
                          color={g.rating.gradeColor}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex max-w-[230px] flex-wrap gap-1">
                          <span className="rounded border border-gold/40 bg-surface-active/60 px-1.5 py-0.5 text-[10px] font-medium text-gold-bright">
                            {g.rating.archetype}
                          </span>
                          {g.cultivation.ultimateSkills.slice(0, 1).map((u) => (
                            <span
                              key={u}
                              className="rounded border border-[#FFD700]/55 bg-[#4A3516]/85 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD700]"
                            >
                              ★{u}
                            </span>
                          ))}
                          {g.cultivation.ultimateSkills.length === 0 &&
                            g.potential.highlightBadges.slice(0, 1).map((b) => (
                              <span
                                key={b}
                                className="rounded border border-border-subtle bg-surface-base px-1.5 py-0.5 text-[10px] text-ink-secondary"
                              >
                                {b}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickAddToSquad(g);
                          }}
                          aria-label={`将${g.name}加入当前编队`}
                          title="加入当前编队"
                          className="inline-flex items-center justify-center rounded-md border border-border-default bg-surface-card p-1.5 text-gold-bright transition-colors hover:border-gold hover:bg-cinnabar/40"
                        >
                          <ShieldPlus className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {remaining > 0 && (
              <div className="p-3 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + DESKTOP_PAGE_SIZE)}
                  className="rounded-lg border border-border-default bg-surface-card px-5 py-2 text-xs font-semibold text-gold-bright hover:border-gold"
                >
                  展开更多武将（剩余 {remaining} 位）
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {displayed.map((g) => {
                const isSel = selected?.id === g.id;
                return (
                  <div
                    key={g.id}
                    className={`rounded-xl p-3 ${
                      isSel ? "card-surface-active" : "card-surface-interactive"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSelect(g)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      >
                        <GeneralAvatar
                          src={g.avatarUrl}
                          name={g.name}
                          size="md"
                          highlight={isSel}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-serif-cn text-[15px] font-bold text-ink-primary">
                              {g.name}
                            </span>
                            <SealBadge tier={g.sealTier} size="xs" />
                          </div>
                          <div className="mt-1 flex items-center gap-2.5 font-mono text-xs">
                            <span className="text-cinnabar-bright">武{g.baseForce}</span>
                            <span className="text-military-bright">智{g.baseIntellect}</span>
                            <span className="text-gold-bright">
                              技{g.rating.totalSkillCount}
                            </span>
                          </div>
                          <div className="mt-2">
                            <PotentialPill
                              tier={g.rating.grade}
                              score={g.rating.overallScore}
                              color={g.rating.gradeColor}
                            />
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onQuickAddToSquad(g)}
                        aria-label={`将${g.name}加入编队`}
                        className="mt-1 shrink-0 rounded-md border border-border-default bg-surface-base p-1.5 text-gold-bright hover:border-gold hover:bg-cinnabar/35"
                      >
                        <ShieldPlus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {remaining > 0 && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + DESKTOP_PAGE_SIZE)}
                  className="rounded-lg border border-border-default bg-surface-card px-5 py-2 text-xs font-semibold text-gold-bright hover:border-gold"
                >
                  展开更多武将（剩余 {remaining} 位）
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
