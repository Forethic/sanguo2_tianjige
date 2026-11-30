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
  type SkillMaster,
} from "../../types/encyclopedia";
import { tianjigeApi } from "../../services/api";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { BottomSheet } from "../common/BottomSheet";
import { EmptyState } from "../common/EmptyState";
import {
  FILTER_PRESETS,
  GeneralFilterPanel,
  countActiveFilters,
} from "./GeneralFilterPanel";
import { GeneralDetailContent } from "./GeneralDetailContent";

interface GeneralsPageProps {
  allGenerals: General[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
  focusGeneralId?: number | null;
  onQuickAddToSquad: (general: General) => void;
}

const SORT_OPTIONS = [
  { key: "rating", label: "六维总评" },
  { key: "generalSkill", label: "武将技评分" },
  { key: "advisorSkill", label: "军师技评分" },
  { key: "skillCount", label: "可学技能数" },
  { key: "force", label: "武力" },
  { key: "intellect", label: "智力" },
  { key: "total", label: "武+智" },
  { key: "maxSkillLevel", label: "最高技能级" },
  { key: "potential", label: "成长潜力" },
];

export function GeneralsPage({
  allGenerals,
  isMobile,
  isSimulatedFrame,
  focusGeneralId,
  onQuickAddToSquad,
}: GeneralsPageProps) {
  const [query, setQuery] = useState<GeneralFilterQuery>(DEFAULT_GENERAL_FILTER);
  const [filtered, setFiltered] = useState<General[]>(allGenerals);
  const [selected, setSelected] = useState<General | null>(() => {
    return allGenerals.find((g) => g.name === "关羽") ?? allGenerals[0] ?? null;
  });

  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [lookupSkill, setLookupSkill] = useState<string | null>(null);
  const [lookupMasters, setLookupMasters] = useState<SkillMaster[]>([]);

  // External focus jump from CommandPalette or SkillsPage
  useEffect(() => {
    if (!focusGeneralId) return;
    const found = allGenerals.find((g) => g.id === focusGeneralId);
    if (found) {
      setSelected(found);
      if (isMobile) setMobileDetailOpen(true);
    }
  }, [focusGeneralId, allGenerals, isMobile]);

  useEffect(() => {
    let active = true;
    tianjigeApi.queryGenerals(query).then((res) => {
      if (!active) return;
      setFiltered(res);
      if (res.length > 0 && (!selected || !res.some((g) => g.id === selected.id))) {
        setSelected(res[0]);
      }
    });
    return () => {
      active = false;
    };
  }, [query, allGenerals]);

  const handleInspectSkill = async (skillName: string) => {
    setLookupSkill(skillName);
    const masters = await tianjigeApi.getSkillMasters(skillName);
    setLookupMasters(masters);
  };

  const handleJumpToGeneral = (generalId: number) => {
    const target = allGenerals.find((g) => g.id === generalId);
    if (target) {
      setSelected(target);
      setLookupSkill(null);
      if (isMobile) setMobileDetailOpen(true);
    }
  };

  const activeFilterCount = countActiveFilters(query);

  // =========================================================================
  // MOBILE PRESENTATION
  // =========================================================================
  if (isMobile) {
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
                onChange={(e) => setQuery({ ...query, search: e.target.value })}
                placeholder="搜武将 / 拼音(gy/tsc) / 技能..."
                className="h-10 w-full rounded-lg border border-border-default bg-surface-base pl-9 pr-8 text-sm text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
              />
              {query.search && (
                <button
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => setQuery({ ...query, search: "" })}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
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
            <select
              aria-label="排序方式"
              value={query.sortBy}
              onChange={(e) => setQuery({ ...query, sortBy: e.target.value })}
              className="shrink-0 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] font-medium text-gold-bright focus:outline-none"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  按{o.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setQuery({ ...query, sortAsc: !query.sortAsc })}
              className="shrink-0 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] text-ink-secondary"
            >
              {query.sortAsc ? "升序 ↑" : "降序 ↓"}
            </button>
            {FILTER_PRESETS.slice(0, 4).map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setQuery(p.apply())}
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
                onClick={() => setQuery(DEFAULT_GENERAL_FILTER)}
                className="font-medium text-gold-bright underline underline-offset-2"
              >
                重置筛选
              </button>
            )}
          </div>
        </div>

        {/* Mobile Touch-Friendly Card Feed */}
        <div className="space-y-2.5 px-3 pt-3">
          {filtered.slice(0, 120).map((g) => (
            <div
              key={g.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setSelected(g);
                setMobileDetailOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelected(g);
                  setMobileDetailOpen(true);
                }
              }}
              className="card-surface-interactive flex items-center gap-3 rounded-xl p-3 active:scale-[0.99]"
            >
              <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-serif-cn text-base font-bold text-ink-primary">
                    {g.name}
                  </span>
                  <SealBadge tier={g.sealTier} size="xs" />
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
                    技 {g.rating.generalSkillCount}+{g.rating.advisorSkillCount} ({g.rating.totalSkillCount})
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
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAddToSquad(g);
                }}
                aria-label={`将${g.name}加入编队`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gold/55 bg-cinnabar/28 text-gold-bright active:scale-95"
              >
                <ShieldPlus className="h-4.5 w-4.5" />
              </button>
            </div>
          ))}

          {filtered.length > 120 && (
            <div className="py-3 text-center text-xs text-ink-muted">
              已展示前 120 位，请通过搜索或筛选精准定位（共 {filtered.length} 位）
            </div>
          )}

          {filtered.length === 0 && (
            <EmptyState
              title="未寻得合意名将"
              description="当前多维筛选条件较为严格，可尝试放宽属性阈值或切换标签匹配模式。"
              actionLabel="重置全部筛选"
              onAction={() => setQuery(DEFAULT_GENERAL_FILTER)}
            />
          )}
        </div>

        <BottomSheet
          open={mobileFilterOpen}
          onClose={() => setMobileFilterOpen(false)}
          title="多维灵活过滤"
          subtitle={`当前匹配 ${filtered.length} 位武将`}
          contained={isSimulatedFrame}
        >
          <GeneralFilterPanel
            query={query}
            onChange={setQuery}
            totalMatched={filtered.length}
            compact
          />
          <div className="sticky bottom-0 mt-4 bg-[#1E1914] pt-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="btn-cinnabar w-full rounded-lg py-2.5 text-sm font-bold"
            >
              查看 {filtered.length} 位匹配武将
            </button>
          </div>
        </BottomSheet>

        <BottomSheet
          open={mobileDetailOpen && selected != null}
          onClose={() => setMobileDetailOpen(false)}
          title={selected ? `${selected.name} · 名将档案` : "名将档案"}
          subtitle={
            selected
              ? `${selected.sealTier} · ${selected.potential.tierBadge}`
              : undefined
          }
          maxHeightClass="max-h-[90%]"
          contained={isSimulatedFrame}
        >
          {selected && (
            <GeneralDetailContent
              general={selected}
              allGenerals={allGenerals}
              compactRadar
              onInspectSkill={handleInspectSkill}
              onAddToSquad={(g) => {
                onQuickAddToSquad(g);
                setMobileDetailOpen(false);
              }}
            />
          )}
        </BottomSheet>

        <BottomSheet
          open={lookupSkill != null}
          onClose={() => setLookupSkill(null)}
          title={`「${lookupSkill ?? ""}」习得名册`}
          subtitle={`共 ${lookupMasters.length} 位武将可习得此技`}
          contained={isSimulatedFrame}
        >
          <div className="space-y-2">
            {lookupMasters.map((m) => (
              <button
                key={`${m.generalId}-${m.learnLevel}`}
                type="button"
                onClick={() => handleJumpToGeneral(m.generalId)}
                className="card-surface-interactive flex w-full items-center gap-3 rounded-lg p-2.5 text-left"
              >
                <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif-cn text-sm font-bold text-ink-primary">
                      {m.generalName}
                    </span>
                    <SealBadge tier={m.sealTier} size="xs" />
                  </div>
                  <div className="font-mono text-xs text-ink-secondary">
                    武 {m.baseForce} · 智 {m.baseIntellect}
                  </div>
                </div>
                <span className="rounded-md bg-surface-active px-2 py-1 font-mono text-xs font-bold text-gold-bright">
                  Lv.{m.learnLevel}
                </span>
              </button>
            ))}
          </div>
        </BottomSheet>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION (3-Pane High-Density Workbench)
  // =========================================================================
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Left Collapsible Multi-Filter Drawer */}
      {showFilterSidebar && (
        <aside
          aria-label="武将多维筛选面板"
          className="w-[286px] shrink-0 overflow-y-auto border-r border-border-subtle bg-[#191410]/88 p-4"
        >
          <GeneralFilterPanel
            query={query}
            onChange={setQuery}
            totalMatched={filtered.length}
          />
        </aside>
      )}

      {/* Center High-Density General Roster */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Desktop Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border-subtle bg-[#1E1914]/90 px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowFilterSidebar((v) => !v)}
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
              onChange={(e) => setQuery({ ...query, search: e.target.value })}
              placeholder="输入武将名 / 拼音首字母 (gy、tsc、zgl) / 技能名秒搜..."
              className="w-full rounded-md border border-border-default bg-surface-base py-1.5 pl-8.5 pr-7 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
            />
            {query.search && (
              <button
                type="button"
                aria-label="清空检索"
                onClick={() => setQuery({ ...query, search: "" })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-gold-bright"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="排序字段"
              value={query.sortBy}
              onChange={(e) => setQuery({ ...query, sortBy: e.target.value })}
              className="rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-xs text-ink-primary focus:border-gold focus:outline-none"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  排序：{o.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setQuery({ ...query, sortAsc: !query.sortAsc })}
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
              onAction={() => setQuery(DEFAULT_GENERAL_FILTER)}
            />
          ) : viewMode === "table" ? (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-border-default bg-[#191410]/96 text-[11px] text-ink-muted backdrop-blur-sm">
                <tr>
                  <th className="py-2.5 pl-4 pr-2 font-semibold">武将</th>
                  <th className="px-2 py-2.5 font-semibold">印信</th>
                  <th className="px-2 py-2.5 font-semibold text-right">武力</th>
                  <th className="px-2 py-2.5 font-semibold text-right">智力</th>
                  <th className="px-2 py-2.5 font-semibold text-right">技能数</th>
                  <th className="px-2 py-2.5 font-semibold">六维总评</th>
                  <th className="px-2 py-2.5 font-semibold">定位与特质</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold text-right">编队</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B231C]">
                {filtered.map((g) => {
                  const isSel = selected?.id === g.id;
                  return (
                    <tr
                      key={g.id}
                      tabIndex={0}
                      onClick={() => setSelected(g)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelected(g);
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSel
                          ? "bg-gradient-to-r from-[#3D2D1E]/90 to-[#292018]/60 shadow-[inset_3px_0_0_#B5382B]"
                          : "hover:bg-surface-panel/90"
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2">
                        <div className="flex items-center gap-2.5">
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
                        </div>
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
                          {g.potential.highlightBadges.slice(0, 1).map((b) => (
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
          ) : (
            <div className="grid grid-cols-2 gap-3 p-4 xl:grid-cols-3">
              {filtered.map((g) => {
                const isSel = selected?.id === g.id;
                return (
                  <div
                    key={g.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelected(g)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelected(g);
                      }
                    }}
                    className={`cursor-pointer rounded-xl p-3 ${
                      isSel ? "card-surface-active" : "card-surface-interactive"
                    }`}
                  >
                    <div className="flex items-start gap-3">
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
                          <span className="text-gold-bright">技{g.rating.totalSkillCount}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <PotentialPill
                            tier={g.rating.grade}
                            score={g.rating.overallScore}
                            color={g.rating.gradeColor}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickAddToSquad(g);
                            }}
                            aria-label={`将${g.name}加入编队`}
                            className="rounded-md border border-border-default bg-surface-base p-1 text-gold-bright hover:border-gold hover:bg-cinnabar/35"
                          >
                            <ShieldPlus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Right Persistent General Detail Inspector */}
      <aside
        aria-label="武将详情检视器"
        className="relative w-[420px] shrink-0 overflow-y-auto border-l border-border-subtle bg-[#191410]/94 p-4"
      >
        {selected ? (
          <GeneralDetailContent
            general={selected}
            allGenerals={allGenerals}
            onInspectSkill={handleInspectSkill}
            onAddToSquad={onQuickAddToSquad}
          />
        ) : (
          <EmptyState
            title="请选择名将"
            description="点击左侧任意武将即可查阅属性、潜质与 1–40 级习技长卷。"
          />
        )}

        {/* Desktop Skill Reverse Lookup Overlay */}
        {lookupSkill && (
          <div
            role="dialog"
            aria-label={`「${lookupSkill}」习得名册`}
            className="absolute inset-0 z-20 flex flex-col bg-[#18130F]/98 p-4 animate-fade-in"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div>
                <h3 className="font-serif-cn text-base font-bold text-gold-bright">
                  「{lookupSkill}」习得名册
                </h3>
                <p className="text-xs text-ink-secondary">
                  共 {lookupMasters.length} 位武将可习得 · 点击直达档案
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭习得名册"
                onClick={() => setLookupSkill(null)}
                className="rounded-md border border-border-default bg-surface-card p-1.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
              {lookupMasters.map((m) => (
                <button
                  key={`${m.generalId}-${m.learnLevel}`}
                  type="button"
                  onClick={() => handleJumpToGeneral(m.generalId)}
                  className="card-surface-interactive flex w-full items-center gap-2.5 rounded-lg p-2.5 text-left"
                >
                  <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-serif-cn text-sm font-bold text-ink-primary">
                        {m.generalName}
                      </span>
                      <SealBadge tier={m.sealTier} size="xs" />
                    </div>
                    <div className="font-mono text-[11px] text-ink-secondary">
                      武 {m.baseForce} · 智 {m.baseIntellect} · {m.potentialTier}
                    </div>
                  </div>
                  <span className="rounded-md bg-surface-active px-2 py-0.5 font-mono text-xs font-bold text-gold-bright">
                    Lv.{m.learnLevel}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
