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
  onQuickAddToSquad: (general: General) => void;
}

const SORT_OPTIONS = [
  { key: "potential", label: "综合潜力" },
  { key: "force", label: "武力" },
  { key: "intellect", label: "智力" },
  { key: "total", label: "武+智" },
  { key: "maxSkillLevel", label: "最高技能级" },
  { key: "hp", label: "初始体力" },
  { key: "mp", label: "初始技力" },
];

export function GeneralsPage({
  allGenerals,
  isMobile,
  isSimulatedFrame,
  onQuickAddToSquad,
}: GeneralsPageProps) {
  const [query, setQuery] = useState<GeneralFilterQuery>(DEFAULT_GENERAL_FILTER);
  const [filtered, setFiltered] = useState<General[]>(allGenerals);
  const [selected, setSelected] = useState<General | null>(() => {
    return allGenerals.find((g) => g.name === "关羽") ?? allGenerals[0] ?? null;
  });

  // Desktop UI state
  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Mobile UI state
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Skill Reverse Lookup state
  const [lookupSkill, setLookupSkill] = useState<string | null>(null);
  const [lookupMasters, setLookupMasters] = useState<SkillMaster[]>([]);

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
  // MOBILE PRESENTATION (Touch-first Cards + Bottom Sheet Filters & Details)
  // =========================================================================
  if (isMobile) {
    return (
      <div className="flex flex-col pb-4">
        {/* Sticky Search & Quick Filter Bar */}
        <div className="sticky top-0 z-20 space-y-2 border-b border-[#34291E] bg-[#1D1814]/95 px-3 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8372]" />
              <input
                type="text"
                value={query.search ?? ""}
                onChange={(e) => setQuery({ ...query, search: e.target.value })}
                placeholder="搜武将 / 拼音(gy/tsc) / 技能..."
                className="h-10 w-full rounded-lg border border-[#4A3B2C] bg-[#15110E] pl-9 pr-8 text-sm text-[#E6DAC0] placeholder-[#706657] focus:border-[#C8A355] focus:outline-none"
              />
              {query.search && (
                <button
                  type="button"
                  onClick={() => setQuery({ ...query, search: "" })}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8372]"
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
                  ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                  : "border-[#4A3B2C] bg-[#26201B] text-[#C8BBA4]"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>筛选</span>
              {activeFilterCount > 0 && (
                <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A63428] px-1 text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Horizontal Scrollable Presets & Sort */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <select
              value={query.sortBy}
              onChange={(e) => setQuery({ ...query, sortBy: e.target.value })}
              className="shrink-0 rounded-md border border-[#4A3B2C] bg-[#26201B] px-2 py-1 text-[11px] text-[#E8C982] focus:outline-none"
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
              className="shrink-0 rounded-md border border-[#4A3B2C] bg-[#26201B] px-2 py-1 text-[11px] text-[#A89E8C]"
            >
              {query.sortAsc ? "升序↑" : "降序↓"}
            </button>
            {FILTER_PRESETS.slice(0, 4).map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setQuery(p.apply())}
                className="shrink-0 rounded-full border border-[#3E3226] bg-[#241E19] px-2.5 py-1 text-[11px] text-[#B8AC97] active:bg-[#3A2B1D]"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#8E8372]">
            <span>共匹配 {filtered.length} 位名将</span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => setQuery(DEFAULT_GENERAL_FILTER)}
                className="text-[#E8C982] underline"
              >
                清空条件
              </button>
            )}
          </div>
        </div>

        {/* Mobile Touch-Friendly Card Feed */}
        <div className="space-y-2 px-3 pt-2.5">
          {filtered.slice(0, 120).map((g) => (
            <div
              key={g.id}
              onClick={() => {
                setSelected(g);
                setMobileDetailOpen(true);
              }}
              className="card-surface flex items-center gap-3 rounded-lg p-2.5 active:scale-[0.99] active:border-[#C8A355]"
            >
              <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-serif-cn text-base font-bold text-[#F0E3C8]">
                    {g.name}
                  </span>
                  <SealBadge tier={g.sealTier} size="xs" />
                  <PotentialPill
                    tier={g.potential.tier}
                    score={g.potential.overallScore}
                    color={g.potential.tierColor}
                  />
                </div>
                <div className="mt-1 flex items-center gap-2.5 font-mono text-xs">
                  <span className="text-[#F2796B]">武 {g.baseForce}</span>
                  <span className="text-[#7CC0F5]">智 {g.baseIntellect}</span>
                  <span className="text-[#C8A355]">
                    满技 Lv.{g.potential.maxSkillLevel}
                  </span>
                </div>
                {g.potential.highlightBadges.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {g.potential.highlightBadges.slice(0, 3).map((b) => (
                      <span
                        key={b}
                        className="rounded bg-[#1B1612] px-1.5 py-0.5 text-[10px] text-[#B8AC97]"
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
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#C8A355]/50 bg-[#A63428]/25 text-[#E8C982] active:scale-95"
              >
                <ShieldPlus className="h-4 w-4" />
              </button>
            </div>
          ))}
          {filtered.length > 120 && (
            <div className="py-3 text-center text-xs text-[#8E8372]">
              已显示前 120 位，请使用上方搜索或筛选缩小范围（共 {filtered.length} 位）
            </div>
          )}
          {filtered.length === 0 && (
            <div className="py-12 text-center text-sm text-[#8E8372]">
              未找到符合条件的武将，可调整筛选条件重试
            </div>
          )}
        </div>

        {/* Mobile Bottom Sheet: Flexible Filter */}
        <BottomSheet
          open={mobileFilterOpen}
          onClose={() => setMobileFilterOpen(false)}
          title="灵活多维筛选"
          subtitle={`当前匹配 ${filtered.length} 位武将`}
          contained={isSimulatedFrame}
        >
          <GeneralFilterPanel
            query={query}
            onChange={setQuery}
            totalMatched={filtered.length}
            compact
          />
          <div className="sticky bottom-0 mt-4 bg-[#221C17] pt-2">
            <button
              type="button"
              onClick={() => setMobileFilterOpen(false)}
              className="w-full rounded-lg bg-gradient-to-r from-[#A63428] to-[#87241A] py-2.5 text-sm font-bold text-[#F5E6C8]"
            >
              查看 {filtered.length} 位匹配武将
            </button>
          </div>
        </BottomSheet>

        {/* Mobile Bottom Sheet: General Detail */}
        <BottomSheet
          open={mobileDetailOpen && selected != null}
          onClose={() => setMobileDetailOpen(false)}
          title={selected ? `${selected.name} · 武将档案` : "武将档案"}
          subtitle={selected ? `${selected.sealTier} · ${selected.potential.tierBadge}` : undefined}
          maxHeightClass="max-h-[90%]"
          contained={isSimulatedFrame}
        >
          {selected && (
            <GeneralDetailContent
              general={selected}
              onInspectSkill={handleInspectSkill}
              onAddToSquad={(g) => {
                onQuickAddToSquad(g);
                setMobileDetailOpen(false);
              }}
            />
          )}
        </BottomSheet>

        {/* Mobile Bottom Sheet: Skill Reverse Lookup */}
        <BottomSheet
          open={lookupSkill != null}
          onClose={() => setLookupSkill(null)}
          title={`「${lookupSkill ?? ""}」习得武将`}
          subtitle={`共 ${lookupMasters.length} 位武将可习得此技`}
          contained={isSimulatedFrame}
        >
          <div className="space-y-2">
            {lookupMasters.map((m) => (
              <button
                key={`${m.generalId}-${m.learnLevel}`}
                type="button"
                onClick={() => handleJumpToGeneral(m.generalId)}
                className="flex w-full items-center gap-3 rounded-lg border border-[#3A2F24] bg-[#1C1713] p-2.5 text-left active:border-[#C8A355]"
              >
                <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-serif-cn text-sm font-bold text-[#E6DAC0]">
                      {m.generalName}
                    </span>
                    <SealBadge tier={m.sealTier} size="xs" />
                  </div>
                  <div className="text-xs text-[#A89E8C]">
                    武 {m.baseForce} · 智 {m.baseIntellect}
                  </div>
                </div>
                <span className="rounded bg-[#3A2B1D] px-2 py-1 font-mono text-xs font-bold text-[#E8C982]">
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
      {/* Left Collapsible Multi-Filter Sidebar */}
      {showFilterSidebar && (
        <aside className="w-[278px] shrink-0 overflow-y-auto border-r border-[#34291E] bg-[#1B1612]/90 p-4">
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
        <div className="flex flex-wrap items-center gap-2.5 border-b border-[#34291E] bg-[#201A15] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowFilterSidebar((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs transition-colors ${
              showFilterSidebar || activeFilterCount > 0
                ? "border-[#C8A355]/70 bg-[#35281C] text-[#E8C982]"
                : "border-[#4A3B2C] bg-[#26201B] text-[#A89E8C]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>灵活筛选</span>
            {activeFilterCount > 0 && (
              <span className="rounded bg-[#A63428] px-1 text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8372]" />
            <input
              type="text"
              value={query.search ?? ""}
              onChange={(e) => setQuery({ ...query, search: e.target.value })}
              placeholder="输入武将名 / 拼音首字母 (如 gy、tsc、zgl) / 技能名秒搜..."
              className="w-full rounded border border-[#4A3B2C] bg-[#16120F] py-1.5 pl-8 pr-7 text-xs text-[#E6DAC0] placeholder-[#6E6456] focus:border-[#C8A355] focus:outline-none"
            />
            {query.search && (
              <button
                type="button"
                onClick={() => setQuery({ ...query, search: "" })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8E8372] hover:text-[#E8C982]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={query.sortBy}
              onChange={(e) => setQuery({ ...query, sortBy: e.target.value })}
              className="rounded border border-[#4A3B2C] bg-[#16120F] px-2 py-1.5 text-xs text-[#E6DAC0] focus:border-[#C8A355] focus:outline-none"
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
              title="切换升降序"
              className="inline-flex items-center gap-1 rounded border border-[#4A3B2C] bg-[#26201B] px-2 py-1.5 text-xs text-[#C8A355] hover:border-[#C8A355]"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {query.sortAsc ? "升" : "降"}
            </button>
            <div className="inline-flex rounded border border-[#4A3B2C] bg-[#16120F] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                title="高密度表格视图"
                className={`rounded p-1 ${
                  viewMode === "table" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#8E8372]"
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="将星卡片视图"
                className={`rounded p-1 ${
                  viewMode === "grid" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#8E8372]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Roster List / Grid */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {viewMode === "table" ? (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-[#3E3226] bg-[#1A1511] text-[11px] text-[#8E8372]">
                <tr>
                  <th className="py-2 pl-4 pr-2 font-medium">武将</th>
                  <th className="px-2 py-2 font-medium">印信</th>
                  <th className="px-2 py-2 font-medium text-right">武力</th>
                  <th className="px-2 py-2 font-medium text-right">智力</th>
                  <th className="px-2 py-2 font-medium text-right">满技</th>
                  <th className="px-2 py-2 font-medium">潜力评级</th>
                  <th className="px-2 py-2 font-medium">核心特质</th>
                  <th className="py-2 pl-2 pr-4 font-medium text-right">编队</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2C241D]">
                {filtered.map((g) => {
                  const isSel = selected?.id === g.id;
                  return (
                    <tr
                      key={g.id}
                      onClick={() => setSelected(g)}
                      className={`cursor-pointer transition-colors ${
                        isSel
                          ? "bg-[#3A2B1D]/75"
                          : "hover:bg-[#27201A]"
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
                            <div className="font-serif-cn text-sm font-bold text-[#F0E3C8]">
                              {g.name}
                            </div>
                            <div className="font-mono text-[10px] text-[#7D7262]">
                              {g.pinyin || `#${g.id}`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <SealBadge tier={g.sealTier} size="xs" />
                      </td>
                      <td className="px-2 py-2 text-right font-mono font-semibold text-[#F2796B]">
                        {g.baseForce}
                      </td>
                      <td className="px-2 py-2 text-right font-mono font-semibold text-[#7CC0F5]">
                        {g.baseIntellect}
                      </td>
                      <td className="px-2 py-2 text-right font-mono text-[#E8C982]">
                        Lv.{g.potential.maxSkillLevel}
                      </td>
                      <td className="px-2 py-2">
                        <PotentialPill
                          tier={g.potential.tier}
                          score={g.potential.overallScore}
                          color={g.potential.tierColor}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {g.potential.highlightBadges.slice(0, 2).map((b) => (
                            <span
                              key={b}
                              className="rounded border border-[#3E3226] bg-[#1E1915] px-1.5 py-0.5 text-[10px] text-[#B8AC97]"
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
                          title="加入当前编队"
                          className="inline-flex items-center gap-1 rounded border border-[#4A3B2C] bg-[#26201B] px-2 py-1 text-[11px] text-[#E8C982] hover:border-[#C8A355] hover:bg-[#A63428]/35"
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
            <div className="grid grid-cols-2 gap-2.5 p-4 xl:grid-cols-3">
              {filtered.map((g) => {
                const isSel = selected?.id === g.id;
                return (
                  <div
                    key={g.id}
                    onClick={() => setSelected(g)}
                    className={`cursor-pointer rounded-lg p-3 transition-all ${
                      isSel ? "card-surface-active" : "card-surface hover:border-[#6B5832]"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <GeneralAvatar
                        src={g.avatarUrl}
                        name={g.name}
                        size="md"
                        highlight={isSel}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-serif-cn text-sm font-bold text-[#F0E3C8]">
                            {g.name}
                          </span>
                          <SealBadge tier={g.sealTier} size="xs" />
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-xs">
                          <span className="text-[#F2796B]">武{g.baseForce}</span>
                          <span className="text-[#7CC0F5]">智{g.baseIntellect}</span>
                          <span className="text-[#E8C982]">Lv.{g.potential.maxSkillLevel}</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between">
                          <PotentialPill
                            tier={g.potential.tier}
                            score={g.potential.overallScore}
                            color={g.potential.tierColor}
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onQuickAddToSquad(g);
                            }}
                            className="rounded border border-[#4A3B2C] bg-[#1C1713] p-1 text-[#C8A355] hover:border-[#C8A355]"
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
      <aside className="relative w-[390px] shrink-0 overflow-y-auto border-l border-[#34291E] bg-[#1B1612]/95 p-4">
        {selected ? (
          <GeneralDetailContent
            general={selected}
            onInspectSkill={handleInspectSkill}
            onAddToSquad={onQuickAddToSquad}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#7D7262]">
            请从左侧选择一位武将查阅详情
          </div>
        )}

        {/* Desktop Overlay Drawer for Skill Reverse Lookup */}
        {lookupSkill && (
          <div className="absolute inset-0 z-20 flex flex-col bg-[#1A1511]/98 p-4">
            <div className="flex items-center justify-between border-b border-[#3A2F24] pb-3">
              <div>
                <div className="font-serif-cn text-base font-bold text-[#E8C982]">
                  「{lookupSkill}」习得名册
                </div>
                <div className="text-xs text-[#8E8372]">
                  共 {lookupMasters.length} 位武将可习得（按习得等级升序）
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLookupSkill(null)}
                className="rounded border border-[#4A3B2C] bg-[#26201B] p-1.5 text-[#A89E8C] hover:text-[#E8C982]"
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
                  className="flex w-full items-center gap-2.5 rounded border border-[#3A2F24] bg-[#241E19] p-2 text-left transition-colors hover:border-[#C8A355]"
                >
                  <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-serif-cn text-sm font-bold text-[#F0E3C8]">
                        {m.generalName}
                      </span>
                      <SealBadge tier={m.sealTier} size="xs" />
                    </div>
                    <div className="text-[11px] text-[#A89E8C]">
                      武 {m.baseForce} · 智 {m.baseIntellect} · {m.potentialTier}
                    </div>
                  </div>
                  <span className="rounded bg-[#3A2B1D] px-2 py-0.5 font-mono text-xs font-bold text-[#E8C982]">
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
