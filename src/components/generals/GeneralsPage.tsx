import { useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_GENERAL_FILTER,
  type General,
  type GeneralFilterQuery,
  type SkillCategory,
  type SkillMaster,
} from "../../types/encyclopedia";
import { tianjigeApi } from "../../services/api";
import { filterGeneralsLocal } from "../../services/generalFilter";
import { BottomSheet } from "../common/BottomSheet";
import { EmptyState } from "../common/EmptyState";
import { GeneralFilterPanel, countActiveFilters } from "./GeneralFilterPanel";
import { GeneralDetailContent } from "./GeneralDetailContent";
import { GeneralMobileFeed } from "./GeneralMobileFeed";
import { GeneralDesktopRoster } from "./GeneralDesktopRoster";
import { GeneralCompareModal } from "./GeneralCompareModal";
import {
  SkillLookupModal,
  type SkillLookupTarget,
} from "./SkillLookupModal";

export interface GeneralJumpRequest {
  generalId: number;
  nonce: number;
}

interface GeneralsPageProps {
  allGenerals: General[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
  jumpRequest?: GeneralJumpRequest | null;
  onQuickAddToSquad: (general: General) => void;
}

const SORT_OPTIONS = [
  { key: "cultivation", label: "培养价值" },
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
  jumpRequest,
  onQuickAddToSquad,
}: GeneralsPageProps) {
  const [query, setQuery] = useState<GeneralFilterQuery>(DEFAULT_GENERAL_FILTER);
  const filtered = useMemo(
    () => filterGeneralsLocal(allGenerals, query),
    [allGenerals, query]
  );
  const [selected, setSelected] = useState<General | null>(() => {
    return allGenerals.find((g) => g.name === "关羽") ?? filtered[0] ?? null;
  });

  const [showFilterSidebar, setShowFilterSidebar] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [lookupTarget, setLookupTarget] = useState<SkillLookupTarget | null>(null);
  const [lookupMasters, setLookupMasters] = useState<SkillMaster[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareLeft, setCompareLeft] = useState<General | null>(null);
  const [compareRight, setCompareRight] = useState<General | null>(null);
  const lookupReqId = useRef(0);
  const pinnedGeneralIdRef = useRef<number | null>(null);

  const openCompareWith = (g: General) => {
    setCompareLeft(g);
    setCompareRight((prev) => {
      if (prev && prev.id !== g.id) return prev;
      return (
        allGenerals.find((x) => x.id !== g.id && x.cultivation.tier === g.cultivation.tier) ??
        allGenerals.find((x) => x.id !== g.id) ??
        null
      );
    });
    setCompareOpen(true);
  };

  // External focus jump from CommandPalette or SkillsPage
  useEffect(() => {
    if (!jumpRequest) return;
    const found = allGenerals.find((g) => g.id === jumpRequest.generalId);
    if (!found) return;
    pinnedGeneralIdRef.current = found.id;
    setSelected(found);
    if (isMobile) setMobileDetailOpen(true);
    // Reset active filters if they would hide the jumped general
    if (countActiveFilters(query) > 0 || (query.search?.trim() ?? "").length > 0) {
      setQuery(DEFAULT_GENERAL_FILTER);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpRequest, allGenerals]);

  useEffect(() => {
    setSelected((prev) => {
      const pinned = pinnedGeneralIdRef.current;
      if (pinned != null) {
        const match = filtered.find((g) => g.id === pinned);
        if (match) {
          pinnedGeneralIdRef.current = null;
          return match;
        }
      }
      if (prev && filtered.some((g) => g.id === prev.id)) return prev;
      return filtered[0] ?? prev;
    });
  }, [filtered]);

  const handleInspectSkill = async (skillName: string, category: SkillCategory) => {
    const reqId = ++lookupReqId.current;
    setLookupTarget({ name: skillName, category });
    setLookupMasters([]);
    setLookupLoading(true);
    try {
      const masters = await tianjigeApi.getSkillMasters(skillName, category);
      if (lookupReqId.current === reqId) {
        setLookupMasters(masters);
      }
    } catch {
      if (lookupReqId.current === reqId) {
        setLookupMasters([]);
      }
    } finally {
      if (lookupReqId.current === reqId) {
        setLookupLoading(false);
      }
    }
  };

  const handleJumpToGeneral = (generalId: number) => {
    const target = allGenerals.find((g) => g.id === generalId);
    if (target) {
      pinnedGeneralIdRef.current = target.id;
      setSelected(target);
      setLookupTarget(null);
      if (isMobile) setMobileDetailOpen(true);
    }
  };

  const activeFilterCount = countActiveFilters(query);

  if (isMobile) {
    return (
      <>
        <GeneralMobileFeed
          query={query}
          onQueryChange={setQuery}
          filtered={filtered}
          activeFilterCount={activeFilterCount}
          sortOptions={SORT_OPTIONS}
          onOpenFilter={() => setMobileFilterOpen(true)}
          onSelectGeneral={(g) => {
            setSelected(g);
            setMobileDetailOpen(true);
          }}
          onQuickAddToSquad={onQuickAddToSquad}
        />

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
              onOpenCompare={(g) => {
                setMobileDetailOpen(false);
                openCompareWith(g);
              }}
            />
          )}
        </BottomSheet>

        <GeneralCompareModal
          open={compareOpen}
          leftGeneral={compareLeft}
          rightGeneral={compareRight}
          allGenerals={allGenerals}
          isMobile
          contained={isSimulatedFrame}
          onChangeLeft={setCompareLeft}
          onChangeRight={setCompareRight}
          onClose={() => setCompareOpen(false)}
        />

        <SkillLookupModal
          target={lookupTarget}
          masters={lookupMasters}
          loading={lookupLoading}
          isMobile
          isSimulatedFrame={isSimulatedFrame}
          onClose={() => setLookupTarget(null)}
          onSelectGeneral={handleJumpToGeneral}
        />
      </>
    );
  }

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
      <GeneralDesktopRoster
        query={query}
        onQueryChange={setQuery}
        filtered={filtered}
        selected={selected}
        onSelect={setSelected}
        onQuickAddToSquad={onQuickAddToSquad}
        showFilterSidebar={showFilterSidebar}
        onToggleFilterSidebar={() => setShowFilterSidebar((v) => !v)}
        activeFilterCount={activeFilterCount}
        sortOptions={SORT_OPTIONS}
      />

      {/* Right Persistent General Detail Inspector (non-scrolling wrapper so modal stays pinned) */}
      <aside
        aria-label="武将详情检视器"
        className="relative flex w-[420px] shrink-0 flex-col overflow-hidden border-l border-border-subtle bg-[#191410]/94"
      >
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {selected ? (
            <GeneralDetailContent
              general={selected}
              allGenerals={allGenerals}
              onInspectSkill={handleInspectSkill}
              onAddToSquad={onQuickAddToSquad}
              onOpenCompare={openCompareWith}
            />
          ) : (
            <EmptyState
              title="请选择名将"
              description="点击左侧任意武将即可查阅属性、潜质与 1–40 级习技长卷。"
            />
          )}
        </div>

        <SkillLookupModal
          target={lookupTarget}
          masters={lookupMasters}
          loading={lookupLoading}
          isMobile={false}
          isSimulatedFrame={false}
          onClose={() => setLookupTarget(null)}
          onSelectGeneral={handleJumpToGeneral}
        />
      </aside>

      <GeneralCompareModal
        open={compareOpen}
        leftGeneral={compareLeft}
        rightGeneral={compareRight}
        allGenerals={allGenerals}
        onChangeLeft={setCompareLeft}
        onChangeRight={setCompareRight}
        onClose={() => setCompareOpen(false)}
      />
    </div>
  );
}
