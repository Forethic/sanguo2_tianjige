import { useMemo, useState } from "react";
import { Search, Sword, Book, Sparkles, X, ArrowUpDown } from "lucide-react";
import type { ItemCategory, ItemInfo } from "../../types/encyclopedia";

interface ItemsPageProps {
  items: ItemInfo[];
  isMobile: boolean;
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

export function ItemsPage({ items, isMobile }: ItemsPageProps) {
  const [category, setCategory] = useState<"all" | ItemCategory>("all");
  const [search, setSearch] = useState("");
  const [maxReqLevel, setMaxReqLevel] = useState<number>(40);
  const [sortBy, setSortBy] = useState<"bonus" | "level" | "id">("bonus");
  const [sortAsc, setSortAsc] = useState(false);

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
      i.strBonus * 3 + i.intBonus * 3 + i.speedBonus * 10 + i.hpBonus + i.mpBonus + i.loyalBonus * 2;

    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortBy === "level") diff = a.reqLevel - b.reqLevel;
      else if (sortBy === "id") diff = a.id - b.id;
      else diff = score(a) - score(b);
      return diff * dir || a.id - b.id;
    });
  }, [items, category, search, maxReqLevel, sortBy, sortAsc]);

  const isLegendary = (i: ItemInfo) =>
    i.strBonus >= 14 || i.intBonus >= 17 || i.speedBonus >= 5 || i.hpBonus >= 25 || i.mpBonus >= 25;

  const statBadges = (i: ItemInfo) => {
    const arr: Array<{ text: string; cls: string }> = [];
    if (i.strBonus > 0) arr.push({ text: `武 +${i.strBonus}`, cls: "bg-[#A63428]/25 text-[#F59B8F]" });
    if (i.intBonus > 0) arr.push({ text: `智 +${i.intBonus}`, cls: "bg-[#2E6B9E]/25 text-[#8EC5F0]" });
    if (i.speedBonus > 0) arr.push({ text: `速 +${i.speedBonus}`, cls: "bg-[#3CB371]/25 text-[#86EFAC]" });
    if (i.hpBonus > 0) arr.push({ text: `体 +${i.hpBonus}`, cls: "bg-[#3CB371]/25 text-[#86EFAC]" });
    if (i.mpBonus > 0) arr.push({ text: `技 +${i.mpBonus}`, cls: "bg-[#C8A355]/25 text-[#E8C982]" });
    if (i.loyalBonus > 0) arr.push({ text: `忠 +${i.loyalBonus}`, cls: "bg-[#C8A355]/25 text-[#E8C982]" });
    if (i.description.includes("无法退兵无效")) {
      arr.push({ text: "免无法退兵", cls: "bg-[#FFD700]/20 text-[#FFD700]" });
    }
    return arr;
  };

  // =========================================================================
  // MOBILE PRESENTATION
  // =========================================================================
  if (isMobile) {
    return (
      <div className="flex flex-col pb-5">
        <div className="sticky top-0 z-20 space-y-2 border-b border-[#34291E] bg-[#1D1814]/95 px-3 py-2.5 backdrop-blur-md">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8372]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜神兵、宝马、兵书、兵符..."
              className="h-9 w-full rounded-lg border border-[#4A3B2C] bg-[#15110E] pl-9 pr-8 text-xs text-[#E6DAC0] placeholder-[#706657] focus:border-[#C8A355] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8372]"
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
                className={`shrink-0 rounded-full border px-3 py-1 text-xs ${
                  category === c.id
                    ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982] font-semibold"
                    : "border-[#3E3226] bg-[#241E19] text-[#A89E8C]"
                }`}
              >
                {c.label} ({counts[c.id] ?? 0})
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 px-3 pt-2.5">
          {filtered.map((item) => {
            const legend = isLegendary(item);
            return (
              <div
                key={item.id}
                className={`rounded-lg p-3 ${
                  legend ? "card-surface-active" : "card-surface"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {legend && <Sparkles className="h-3.5 w-3.5 text-[#FFD700]" />}
                    <span className="font-serif-cn text-base font-bold text-[#F0E3C8]">
                      {item.name}
                    </span>
                    <span className="rounded bg-[#191410] px-1.5 py-0.5 text-[10px] text-[#A89E8C]">
                      {item.categoryLabel}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#C8A355]">
                    Lv.{item.reqLevel}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {statBadges(item).map((b) => (
                    <span key={b.text} className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${b.cls}`}>
                      {b.text}
                    </span>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-[#A89E8C]">{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION
  // =========================================================================
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      {/* Desktop Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[#34291E] bg-[#201A15] px-5 py-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded border px-3 py-1.5 text-xs transition-colors ${
                category === c.id
                  ? "border-[#C8A355] bg-[#3A2B1D] font-semibold text-[#E8C982]"
                  : "border-[#3E3226] bg-[#191410] text-[#9A8F7D] hover:text-[#E6DAC0]"
              }`}
            >
              {c.label} <span className="ml-0.5 opacity-70">{counts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8372]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="检索武器、马匹、书籍、兵符或特效..."
            className="w-full rounded border border-[#4A3B2C] bg-[#16120F] py-1.5 pl-8 pr-7 text-xs text-[#E6DAC0] placeholder-[#6E6456] focus:border-[#C8A355] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8E8372]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#A89E8C]">
          <span>需求等级 ≤ {maxReqLevel}</span>
          <input
            type="range"
            min={1}
            max={40}
            value={maxReqLevel}
            onChange={(e) => setMaxReqLevel(Number(e.target.value))}
            className="w-24"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded border border-[#4A3B2C] bg-[#16120F] px-2 py-1.5 text-xs text-[#E6DAC0]"
          >
            <option value="bonus">按属性强度</option>
            <option value="level">按使用等级</option>
            <option value="id">按编号</option>
          </select>
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className="inline-flex items-center gap-1 rounded border border-[#4A3B2C] bg-[#26201B] px-2 py-1.5 text-xs text-[#C8A355]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortAsc ? "升" : "降"}
          </button>
        </div>
      </div>

      {/* Desktop High-Density Table */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="card-surface overflow-hidden rounded-xl">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-[#3E3226] bg-[#191410] text-[11px] text-[#8E8372]">
              <tr>
                <th className="py-2.5 pl-4 pr-2 font-medium">宝物名称</th>
                <th className="px-2 py-2.5 font-medium">品类</th>
                <th className="px-2 py-2.5 font-medium text-right">使用等级</th>
                <th className="px-2 py-2.5 font-medium">属性加成与特效</th>
                <th className="py-2.5 pl-2 pr-4 font-medium">原版典籍说明</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2C241D]">
              {filtered.map((item) => {
                const legend = isLegendary(item);
                return (
                  <tr
                    key={item.id}
                    className={`transition-colors hover:bg-[#2A221B] ${
                      legend ? "bg-[#33271A]/45" : ""
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-serif-cn text-sm font-bold text-[#F0E3C8] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {item.category === "weapon" ? (
                          <Sword className="h-3.5 w-3.5 text-[#D04E40]" />
                        ) : item.category === "book" ? (
                          <Book className="h-3.5 w-3.5 text-[#569CD6]" />
                        ) : legend ? (
                          <Sparkles className="h-3.5 w-3.5 text-[#FFD700]" />
                        ) : null}
                        {item.name}
                        {legend && (
                          <span className="rounded border border-[#FFD700]/45 bg-[#FFD700]/15 px-1 py-0.5 font-sans text-[9px] text-[#FFD700]">
                            名品
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      <span className="rounded border border-[#3E3226] bg-[#1B1612] px-2 py-0.5 text-[11px] text-[#B8AC97]">
                        {item.categoryLabel}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono text-[#E8C982] whitespace-nowrap">
                      Lv.{item.reqLevel}
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {statBadges(item).map((b) => (
                          <span
                            key={b.text}
                            className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${b.cls}`}
                          >
                            {b.text}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-[#A89E8C]">
                      {item.description}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
