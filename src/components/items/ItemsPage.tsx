import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Sword,
  Book,
  Sparkles,
  X,
  ArrowUpDown,
  LayoutGrid,
  Table2,
  Shield,
  ScrollText,
  Gem,
  Footprints,
} from "lucide-react";
import type { ItemCategory, ItemInfo } from "../../types/encyclopedia";
import { EmptyState } from "../common/EmptyState";
import { ItemIcon } from "../common/ItemIcon";
import { ThemedSelect } from "../common/ThemedSelect";

export interface ItemJumpRequest {
  itemName: string;
  nonce: number;
}

type ItemSortBy = "bonus" | "level" | "id";

interface ItemsPageProps {
  items: ItemInfo[];
  isMobile: boolean;
  jumpRequest?: ItemJumpRequest | null;
}

interface CategoryMeta {
  id: "all" | ItemCategory;
  label: string;
  sectionTitle: string;
  sectionSub: string;
  icon: typeof Sword;
  accentClass: string;
}

const CATEGORIES: CategoryMeta[] = [
  {
    id: "all",
    label: "全部分类",
    sectionTitle: "全部神兵宝物",
    sectionSub: "按品类分组展示原版图鉴",
    icon: Sparkles,
    accentClass: "text-gold-bright",
  },
  {
    id: "weapon",
    label: "武器",
    sectionTitle: "神兵利器",
    sectionSub: "直剑至青龙偃月刀，提升基础武力",
    icon: Sword,
    accentClass: "text-cinnabar-bright",
  },
  {
    id: "horse",
    label: "马匹",
    sectionTitle: "绝影宝马",
    sectionSub: "提升大地图行军速度，三大名马免疫「无法退兵」",
    icon: Footprints,
    accentClass: "text-jade-bright",
  },
  {
    id: "book",
    label: "书籍",
    sectionTitle: "典籍兵书",
    sectionSub: "研习增益智力、体力上限或技力上限",
    icon: Book,
    accentClass: "text-military-bright",
  },
  {
    id: "troopSeal",
    label: "兵符",
    sectionTitle: "十三兵符",
    sectionSub: "赋予武将统领对应特色兵种的资格",
    icon: Shield,
    accentClass: "text-gold-bright",
  },
  {
    id: "formationBook",
    label: "阵法书",
    sectionTitle: "九大阵法书",
    sectionSub: "习得九大经典战阵以克敌制胜",
    icon: ScrollText,
    accentClass: "text-military-bright",
  },
  {
    id: "treasure",
    label: "赏赐珍宝",
    sectionTitle: "赏赐珍宝",
    sectionSub: "内政赏赐武将以快速提升忠诚度",
    icon: Gem,
    accentClass: "text-[#FFD700]",
  },
];

const ORDERED_CATEGORY_IDS: ItemCategory[] = [
  "weapon",
  "horse",
  "book",
  "troopSeal",
  "formationBook",
  "treasure",
];

const MAX_ITEM_LEVEL = 45;

export function ItemsPage({ items, isMobile, jumpRequest }: ItemsPageProps) {
  const [category, setCategory] = useState<"all" | ItemCategory>("all");
  const [search, setSearch] = useState(jumpRequest?.itemName ?? "");
  const [maxReqLevel, setMaxReqLevel] = useState<number>(MAX_ITEM_LEVEL);
  const [sortBy, setSortBy] = useState<ItemSortBy>("bonus");
  const [sortAsc, setSortAsc] = useState(false);
  const [viewMode, setViewMode] = useState<"gallery" | "table">("gallery");

  useEffect(() => {
    if (!jumpRequest?.itemName) return;
    setCategory("all");
    setMaxReqLevel(MAX_ITEM_LEVEL);
    setSearch(jumpRequest.itemName);
  }, [jumpRequest]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: items.length };
    for (const it of items) map[it.category] = (map[it.category] ?? 0) + 1;
    return map;
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((it) => {
      if (category !== "all" && it.category !== category) return false;
      if (it.reqLevel > maxReqLevel) return false;
      if (q) {
        const hit =
          it.name.toLowerCase().includes(q) ||
          it.description.toLowerCase().includes(q) ||
          it.specialEffect.toLowerCase().includes(q) ||
          it.categoryLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    const dir = sortAsc ? 1 : -1;
    const score = (i: ItemInfo) =>
      i.strBonus * 3 +
      i.intBonus * 3 +
      i.speedBonus * 10 +
      i.hpBonus +
      i.mpBonus +
      i.loyalBonus * 2;

    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortBy === "level") diff = a.reqLevel - b.reqLevel;
      else if (sortBy === "id") diff = a.id - b.id;
      else diff = score(a) - score(b);
      return diff * dir || a.id - b.id;
    });
  }, [items, category, search, maxReqLevel, sortBy, sortAsc]);

  const groupedSections = useMemo(() => {
    const groups: Array<{ meta: CategoryMeta; list: ItemInfo[] }> = [];
    const targetCats = category === "all" ? ORDERED_CATEGORY_IDS : [category];
    for (const catId of targetCats) {
      const list = filtered.filter((i) => i.category === catId);
      if (list.length === 0) continue;
      const meta = CATEGORIES.find((c) => c.id === catId)!;
      groups.push({ meta, list });
    }
    return groups;
  }, [filtered, category]);

  const isLegendary = (i: ItemInfo) =>
    i.strBonus >= 24 ||
    i.intBonus >= 17 ||
    i.speedBonus >= 5 ||
    i.hpBonus >= 25 ||
    i.mpBonus >= 25;

  const statBadges = (i: ItemInfo) => {
    const arr: Array<{ text: string; cls: string }> = [];
    if (i.strBonus > 0)
      arr.push({ text: `武 +${i.strBonus}`, cls: "bg-cinnabar/28 text-cinnabar-bright" });
    if (i.intBonus > 0)
      arr.push({ text: `智 +${i.intBonus}`, cls: "bg-military/28 text-military-bright" });
    if (i.speedBonus > 0)
      arr.push({ text: `速 +${i.speedBonus}`, cls: "bg-jade/25 text-jade-bright" });
    if (i.hpBonus > 0)
      arr.push({ text: `体 +${i.hpBonus}`, cls: "bg-jade/25 text-jade-bright" });
    if (i.mpBonus > 0)
      arr.push({ text: `技 +${i.mpBonus}`, cls: "bg-gold/25 text-gold-bright" });
    if (i.loyalBonus > 0)
      arr.push({ text: `忠 +${i.loyalBonus}`, cls: "bg-gold/25 text-gold-bright" });
    if (i.description.includes("无法退兵无效") || i.specialEffect.includes("免疫无法退兵")) {
      arr.push({
        text: "免无法退兵",
        cls: "bg-[#FFD700]/20 text-[#FFD700] border border-[#FFD700]/45",
      });
    }
    return arr;
  };

  const handleSortChange = (val: string) => {
    if (val === "bonus" || val === "level" || val === "id") {
      setSortBy(val);
    }
  };

  const resetFilters = () => {
    setCategory("all");
    setSearch("");
    setMaxReqLevel(MAX_ITEM_LEVEL);
  };

  const renderItemCard = (item: ItemInfo, compact = false) => {
    const legend = isLegendary(item);
    const badges = statBadges(item);
    return (
      <div
        key={item.id}
        className={`group flex gap-3 rounded-xl p-3 transition-all ${
          legend
            ? "card-surface-active ornate-frame"
            : "card-surface-interactive"
        }`}
      >
        <ItemIcon
          src={item.iconUrl}
          name={item.name}
          category={item.category}
          size={compact ? "md" : "lg"}
          legendary={legend}
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <h3 className="truncate font-serif-cn text-[15px] font-bold text-ink-primary">
                {item.name}
              </h3>
              {legend && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-[#FFD700]/50 bg-[#FFD700]/16 px-1.5 py-[1px] text-[10px] font-semibold text-[#FFD700]">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  名品
                </span>
              )}
            </div>
            <span className="shrink-0 rounded bg-surface-base px-1.5 py-0.5 font-mono text-[11px] font-semibold text-gold-bright">
              Lv.{item.reqLevel}
            </span>
          </div>

          {badges.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {badges.map((b) => (
                <span
                  key={b.text}
                  className={`rounded px-1.5 py-0.5 font-mono text-[10.5px] font-semibold ${b.cls}`}
                >
                  {b.text}
                </span>
              ))}
            </div>
          )}

          <p className="line-clamp-2 text-[11.5px] leading-relaxed text-ink-secondary">
            {item.description}
          </p>
        </div>
      </div>
    );
  };

  // =========================================================================
  // MOBILE PRESENTATION
  // =========================================================================
  if (isMobile) {
    return (
      <div className="flex flex-col pb-5">
        <div className="sticky top-0 z-20 space-y-2 border-b border-border-subtle bg-[#1B1612]/94 px-3 py-2.5 backdrop-blur-md">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              aria-label="搜索神兵宝马书籍"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜神兵、宝马、兵书、兵符..."
              className="h-9 w-full rounded-lg border border-border-default bg-surface-base pl-9 pr-8 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="清空搜索"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
                    category === c.id
                      ? "border-gold bg-surface-active text-gold-bright"
                      : "border-border-subtle bg-surface-panel text-ink-secondary"
                  }`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{c.label}</span>
                  <span className="font-mono text-[10px] opacity-80">
                    {counts[c.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] text-ink-secondary">
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0">
                等级 ≤{" "}
                <strong className="font-mono text-gold-bright">{maxReqLevel}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={MAX_ITEM_LEVEL}
                value={maxReqLevel}
                onChange={(e) => setMaxReqLevel(Number(e.target.value))}
                className="min-w-0 flex-1"
              />
            </label>
            <ThemedSelect
              ariaLabel="排序方式"
              size="xs"
              value={sortBy}
              options={[
                { value: "bonus", label: "按强度" },
                { value: "level", label: "按等级" },
                { value: "id", label: "按编号" },
              ]}
              onChange={handleSortChange}
              align="right"
              menuMinWidth={112}
            />
            <button
              type="button"
              onClick={() => setSortAsc((v) => !v)}
              aria-label="切换升降序"
              className="shrink-0 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] text-ink-secondary"
            >
              {sortAsc ? "↑" : "↓"}
            </button>
          </div>
        </div>

        <div className="space-y-4 px-3 pt-3">
          {groupedSections.map(({ meta, list }) => {
            const Icon = meta.icon;
            return (
              <section key={meta.id} className="space-y-2">
                <div className="flex items-center justify-between px-0.5">
                  <div className="flex items-center gap-1.5">
                    <Icon className={`h-3.5 w-3.5 ${meta.accentClass}`} aria-hidden="true" />
                    <h2 className="font-serif-cn text-sm font-bold text-gold-bright">
                      {meta.sectionTitle}
                    </h2>
                    <span className="font-mono text-[11px] text-ink-muted">
                      ({list.length})
                    </span>
                  </div>
                  {category === "all" && (
                    <button
                      type="button"
                      onClick={() => setCategory(meta.id)}
                      className="text-[11px] text-gold hover:text-gold-bright"
                    >
                      只看此类 ▸
                    </button>
                  )}
                </div>
                <div className="space-y-2">{list.map((it) => renderItemCard(it, true))}</div>
              </section>
            );
          })}

          {filtered.length === 0 && (
            <EmptyState
              title="未寻得匹配宝物"
              description="当前品类、等级上限或搜索关键词下暂无结果。"
              actionLabel="重置筛选"
              onAction={resetFilters}
            />
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION (Category Showcase + Authentic Sango2 Sprites)
  // =========================================================================
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-border-subtle bg-[#1E1914]/90 px-5 py-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  category === c.id
                    ? "border-gold bg-surface-active font-semibold text-gold-bright"
                    : "border-border-subtle bg-surface-base text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{c.label}</span>
                <span className="font-mono text-[11px] opacity-75">
                  {counts[c.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[190px] flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
          />
          <input
            type="search"
            aria-label="检索神兵宝物"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="检索武器、马匹、书籍、兵符或特效..."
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

        <div className="flex items-center gap-2 text-xs text-ink-secondary">
          <label className="flex items-center gap-2">
            <span>
              等级 ≤{" "}
              <strong className="font-mono text-gold-bright">{maxReqLevel}</strong>
            </span>
            <input
              type="range"
              min={1}
              max={MAX_ITEM_LEVEL}
              value={maxReqLevel}
              onChange={(e) => setMaxReqLevel(Number(e.target.value))}
              className="w-24"
            />
          </label>
          <ThemedSelect
            ariaLabel="排序方式"
            value={sortBy}
            options={[
              { value: "bonus", label: "按属性强度" },
              { value: "level", label: "按使用等级" },
              { value: "id", label: "按原版编号" },
            ]}
            onChange={handleSortChange}
            align="right"
            menuMinWidth={136}
          />
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            aria-label="切换升降序"
            className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-gold-bright hover:border-gold"
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            {sortAsc ? "升" : "降"}
          </button>

          <div
            role="group"
            aria-label="宝物展示方式"
            className="inline-flex rounded-md border border-border-default bg-surface-base p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === "gallery"}
              onClick={() => setViewMode("gallery")}
              aria-label="原图图鉴视图"
              title="原图分类图鉴"
              className={`rounded p-1.5 ${
                viewMode === "gallery"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => setViewMode("table")}
              aria-label="表格清单视图"
              title="高密度表格视图"
              className={`rounded p-1.5 ${
                viewMode === "table"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {filtered.length === 0 ? (
          <EmptyState
            title="未查得匹配宝物"
            description="请放宽等级上限或清除搜索关键字。"
            actionLabel="重置全部筛选"
            onAction={resetFilters}
          />
        ) : viewMode === "gallery" ? (
          <div className="space-y-6">
            {groupedSections.map(({ meta, list }) => {
              const Icon = meta.icon;
              return (
                <section key={meta.id} className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 ${meta.accentClass}`} aria-hidden="true" />
                      <h2 className="font-serif-cn text-base font-bold tracking-wide text-gold-bright">
                        {meta.sectionTitle}
                      </h2>
                      <span className="rounded bg-surface-card px-2 py-0.5 font-mono text-[11px] font-semibold text-gold">
                        {list.length} 件
                      </span>
                      <span className="hidden text-xs text-ink-muted sm:inline">
                        · {meta.sectionSub}
                      </span>
                    </div>
                    {category === "all" && (
                      <button
                        type="button"
                        onClick={() => setCategory(meta.id)}
                        className="rounded-md border border-border-subtle bg-surface-card px-2.5 py-1 text-[11px] text-gold-bright hover:border-gold"
                      >
                        仅看{meta.label} ▸
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {list.map((it) => renderItemCard(it, false))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="card-surface overflow-hidden rounded-xl">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border-default bg-[#191410] text-[11px] text-ink-muted">
                <tr>
                  <th className="py-2.5 pl-4 pr-2 font-semibold">原图与名称</th>
                  <th className="px-2 py-2.5 font-semibold">品类</th>
                  <th className="px-2 py-2.5 font-semibold text-right">使用等级</th>
                  <th className="px-2 py-2.5 font-semibold">属性加成与特效</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold">原版典籍说明</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B231C]">
                {filtered.map((item) => {
                  const legend = isLegendary(item);
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-surface-elevated/80 ${
                        legend ? "bg-[#36281A]/50 shadow-[inset_3px_0_0_#C8A355]" : ""
                      }`}
                    >
                      <td className="py-2 pl-4 pr-2 font-serif-cn text-[14px] font-bold text-ink-primary whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <ItemIcon
                            src={item.iconUrl}
                            name={item.name}
                            category={item.category}
                            size="sm"
                            legendary={legend}
                          />
                          <span>{item.name}</span>
                          {legend && (
                            <span className="rounded border border-[#FFD700]/50 bg-[#FFD700]/16 px-1.5 py-[1px] font-sans text-[10px] font-semibold text-[#FFD700]">
                              名品
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-2 whitespace-nowrap">
                        <span className="rounded border border-border-subtle bg-surface-base px-2 py-0.5 text-[11px] text-ink-secondary">
                          {item.categoryLabel}
                        </span>
                      </td>
                      <td className="px-2 py-2 text-right font-mono font-semibold text-gold-bright whitespace-nowrap">
                        Lv.{item.reqLevel}
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex flex-wrap gap-1.5">
                          {statBadges(item).map((b) => (
                            <span
                              key={b.text}
                              className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${b.cls}`}
                            >
                              {b.text}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-2 pl-2 pr-4 text-ink-secondary">
                        {item.description}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
