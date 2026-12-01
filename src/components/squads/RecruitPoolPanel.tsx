import { useEffect, useMemo, useState, type RefObject } from "react";
import { Search, X } from "lucide-react";
import type { General } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { ThemedSelect } from "../common/ThemedSelect";

const RECRUIT_TAGS = [
  "全部",
  "伏兵系",
  "恢复技力",
  "恢复体力",
  "终极必杀",
  "强控清兵",
  "封武将技",
  "金蝉脱壳",
];
const PAGE_SIZE = 50;

type RecruitSort = "rating" | "potential" | "force" | "intellect";

interface RecruitPoolPanelProps {
  generals: General[];
  memberIds: Set<number>;
  isSquadFull: boolean;
  selectedTag: string;
  onTagChange: (tag: string) => void;
  searchInputRef?: RefObject<HTMLInputElement | null>;
  onInspectGeneral: (general: General) => void;
  onToggleMember: (general: General) => void;
  onCountChange?: (count: number) => void;
}

export function RecruitPoolPanel({
  generals,
  memberIds,
  isSquadFull,
  selectedTag,
  onTagChange,
  searchInputRef,
  onInspectGeneral,
  onToggleMember,
  onCountChange,
}: RecruitPoolPanelProps) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<RecruitSort>("rating");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const recruitPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    return generals
      .filter((g) => {
        if (selectedTag !== "全部" && !g.capabilityTags.includes(selectedTag)) {
          return false;
        }
        if (q) {
          const hit =
            g.name.toLowerCase().includes(q) ||
            g.traditionalName.toLowerCase().includes(q) ||
            g.pinyin.toLowerCase().includes(q) ||
            g.skillTree.some((s) => s.skillName.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sort === "force") return b.baseForce - a.baseForce;
        if (sort === "intellect") return b.baseIntellect - a.baseIntellect;
        if (sort === "potential")
          return b.potential.overallScore - a.potential.overallScore;
        return b.rating.overallScore - a.rating.overallScore;
      });
  }, [generals, search, selectedTag, sort]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    onCountChange?.(recruitPool.length);
  }, [recruitPool.length, onCountChange]);

  const handleSortChange = (val: string) => {
    if (
      val === "rating" ||
      val === "potential" ||
      val === "force" ||
      val === "intellect"
    ) {
      setSort(val);
    }
  };

  const displayed = recruitPool.slice(0, visibleCount);
  const remaining = recruitPool.length - displayed.length;

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
        />
        <input
          ref={searchInputRef}
          type="search"
          aria-label="检索待征召武将"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜名将 / 拼音 / 技能征召..."
          className="w-full rounded-md border border-border-default bg-surface-base py-1.5 pl-8.5 pr-7 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
        />
        {search && (
          <button
            type="button"
            aria-label="清空"
            onClick={() => setSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-gold-bright"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {RECRUIT_TAGS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onTagChange(t)}
            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
              selectedTag === t
                ? "border-gold bg-surface-active text-gold-bright"
                : "border-border-subtle bg-surface-panel text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {t}
          </button>
        ))}
        <ThemedSelect
          ariaLabel="征召池排序"
          size="xs"
          value={sort}
          options={[
            { value: "rating", label: "按总评" },
            { value: "potential", label: "按潜力" },
            { value: "force", label: "按武力" },
            { value: "intellect", label: "按智力" },
          ]}
          onChange={handleSortChange}
          className="ml-auto"
          align="right"
          menuMinWidth={112}
        />
      </div>

      <div className="text-[10.5px] text-ink-muted">
        点击武将头像或姓名可查看完整六维与技能；拖拽或点「+征召」直接入队
      </div>

      <div className="space-y-1.5">
        {displayed.map((g) => {
          const inSquad = memberIds.has(g.id);
          return (
            <div
              key={g.id}
              draggable={!inSquad && !isSquadFull}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", String(g.id));
                e.dataTransfer.effectAllowed = "copyMove";
              }}
              className={`flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                inSquad
                  ? "border-gold/65 bg-surface-active/80"
                  : "border-border-subtle bg-surface-panel hover:border-gold-dim"
              }`}
            >
              {/* Clickable portrait + name -> inspect full general profile */}
              <button
                type="button"
                onClick={() => onInspectGeneral(g)}
                title={`点击查看「${g.name}」详细资料`}
                className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <GeneralAvatar
                  src={g.avatarUrl}
                  name={g.name}
                  size="sm"
                  highlight={inSquad}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate font-serif-cn text-sm font-bold text-ink-primary transition-colors group-hover:text-gold-bright">
                      {g.name}
                    </span>
                    <SealBadge tier={g.sealTier} size="xs" />
                    <PotentialPill
                      tier={g.rating.grade}
                      color={g.rating.gradeColor}
                      compact
                    />
                  </div>
                  <div className="font-mono text-[11px] text-ink-secondary">
                    武{g.baseForce} · 智{g.baseIntellect} · 评{g.rating.overallScore}
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={!inSquad && isSquadFull}
                onClick={() => onToggleMember(g)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  inSquad
                    ? "border border-cinnabar bg-cinnabar/28 text-cinnabar-bright"
                    : isSquadFull
                      ? "cursor-not-allowed border border-border-subtle bg-surface-base text-ink-muted"
                      : "border border-gold/65 bg-surface-active text-gold-bright hover:bg-[#4B3724]"
                }`}
              >
                {inSquad ? "移出" : isSquadFull ? "满员" : "+征召"}
              </button>
            </div>
          );
        })}

        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="w-full rounded-lg border border-border-default bg-surface-card py-2 text-xs font-semibold text-gold-bright hover:border-gold"
          >
            加载更多待征召名将（剩余 {remaining} 位）
          </button>
        )}

        {recruitPool.length === 0 && (
          <div className="py-6 text-center text-xs text-ink-muted">
            未找到符合条件的待征召名将
          </div>
        )}
      </div>
    </div>
  );
}
