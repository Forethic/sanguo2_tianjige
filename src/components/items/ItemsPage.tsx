import { useEffect, useMemo, useState } from "react";
import { Search, Sword, Book, Sparkles, X, ArrowUpDown } from "lucide-react";
import type { ItemCategory, ItemInfo } from "../../types/encyclopedia";
import { EmptyState } from "../common/EmptyState";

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

const CATEGORIES: Array<{ id: "all" | ItemCategory; label: string }> = [
  { id: "all", label: "全部" },
  { id: "weapon", label: "武器" },
  { id: "horse", label: "马匹" },
  { id: "book", label: "书籍" },
  { id: "troopSeal", label: "兵符" },
  { id: "formationBook", label: "阵法书" },
  { id: "treasure", label: "赏赐珍宝" },
];

export function ItemsPage({ items, isMobile, jumpRequest }: ItemsPageProps) {
  const [category, setCategory] = useState<"all" | ItemCategory>("all");
  const [search, setSearch] = useState(jumpRequest?.itemName ?? "");
  const [maxReqLevel, setMaxReqLevel] = useState<number>(40);
  const [sortBy, setSortBy] = useState<ItemSortBy>("bonus");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    if (!jumpRequest?.itemName) return;
    setCategory("all");
    setMaxReqLevel(40);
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
          it.specialEffect.toLowerCase().includes(q);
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

  const isLegendary = (i: ItemInfo) =>
    i.strBonus >= 14 ||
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
        cls: "bg-[#FFD700]/22 text-[#FFD700] border border-[#FFD700]/45",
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
    setMaxReqLevel(40);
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
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
                  category === c.id
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary"
                }`}
              >
                {c.label} ({counts[c.id] ?? 0})
              </button>
            ))}
          </div>

          {/* Mobile Level Cap & Sort Row */}
          <div className="flex items-center justify-between gap-2 text-[11px] text-ink-secondary">
            <label className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0">
                等级 ≤ <strong className="font-mono text-gold-bright">{maxReqLevel}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={40}
                value={maxReqLevel}
                onChange={(e) => setMaxReqLevel(Number(e.target.value))}
                className="min-w-0 flex-1"
              />
            </label>
            <select
              aria-label="排序方式"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="shrink-0 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] text-gold-bright"
            >
              <option value="bonus">按强度</option>
              <option value="level">按等级</option>
              <option value="id">按编号</option>
            </select>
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

        <div className="space-y-2.5 px-3 pt-3">
          {filtered.map((item) => {
            const legend = isLegendary(item);
            return (
              <div
                key={item.id}
                className={`rounded-xl p-3.5 ${
                  legend ? "card-surface-active ornate-frame" : "card-surface"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {legend && (
                      <Sparkles
                        className="h-3.5 w-3.5 text-[#FFD700]"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-serif-cn text-base font-bold text-ink-primary">
                      {item.name}
                    </span>
                    <span className="rounded bg-surface-base px-1.5 py-0.5 text-[10px] text-ink-secondary">
                      {item.categoryLabel}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-gold-bright">
                    Lv.{item.reqLevel}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {statBadges(item).map((b) => (
                    <span
                      key={b.text}
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${b.cls}`}
                    >
                      {b.text}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {item.description}
                </p>
              </div>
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
  // DESKTOP PRESENTATION
  // =========================================================================
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-border-subtle bg-[#1E1914]/90 px-5 py-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                category === c.id
                  ? "border-gold bg-surface-active font-semibold text-gold-bright"
                  : "border-border-subtle bg-surface-base text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
              }`}
            >
              {c.label}{" "}
              <span className="ml-0.5 font-mono opacity-75">{counts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px] flex-1">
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

        <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
          <label className="flex items-center gap-2">
            <span>
              需求等级 ≤ <strong className="font-mono text-gold-bright">{maxReqLevel}</strong>
            </span>
            <input
              type="range"
              min={1}
              max={40}
              value={maxReqLevel}
              onChange={(e) => setMaxReqLevel(Number(e.target.value))}
              className="w-24"
            />
          </label>
          <select
            aria-label="排序方式"
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value)}
            className="rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-xs text-ink-primary"
          >
            <option value="bonus">按属性强度</option>
            <option value="level">按使用等级</option>
            <option value="id">按编号</option>
          </select>
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-gold-bright hover:border-gold"
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            {sortAsc ? "升" : "降"}
          </button>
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
        ) : (
          <div className="card-surface overflow-hidden rounded-xl">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="border-b border-border-default bg-[#191410] text-[11px] text-ink-muted">
                <tr>
                  <th className="py-2.5 pl-4 pr-2 font-semibold">宝物名称</th>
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
                      <td className="py-2.5 pl-4 pr-2 font-serif-cn text-[14px] font-bold text-ink-primary whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          {item.category === "weapon" ? (
                            <Sword
                              className="h-3.5 w-3.5 text-cinnabar-bright"
                              aria-hidden="true"
                            />
                          ) : item.category === "book" ? (
                            <Book
                              className="h-3.5 w-3.5 text-military-bright"
                              aria-hidden="true"
                            />
                          ) : legend ? (
                            <Sparkles
                              className="h-3.5 w-3.5 text-[#FFD700]"
                              aria-hidden="true"
                            />
                          ) : null}
                          {item.name}
                          {legend && (
                            <span className="rounded border border-[#FFD700]/50 bg-[#FFD700]/16 px-1.5 py-[1px] font-sans text-[10px] font-semibold text-[#FFD700]">
                              名品
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <span className="rounded border border-border-subtle bg-surface-base px-2 py-0.5 text-[11px] text-ink-secondary">
                          {item.categoryLabel}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono font-semibold text-gold-bright whitespace-nowrap">
                        Lv.{item.reqLevel}
                      </td>
                      <td className="px-2 py-2.5">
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
                      <td className="py-2.5 pl-2 pr-4 text-ink-secondary">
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
