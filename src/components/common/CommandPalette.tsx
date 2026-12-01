import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Users, BookOpen, Sword, Compass, X } from "lucide-react";
import type {
  FormationInfo,
  General,
  ItemInfo,
  NavTab,
  SkillCategory,
  SkillInfo,
  TroopCounterInfo,
} from "../../types/encyclopedia";
import { GeneralAvatar } from "./GeneralAvatar";
import { ItemIcon } from "./ItemIcon";
import { SealBadge } from "./SealBadge";
import { useAccessibleModal } from "./modalStack";

export interface GlobalJumpTarget {
  tab: NavTab;
  generalId?: number;
  skillId?: number;
  skillCategory?: SkillCategory;
  skillName?: string;
  itemName?: string;
  troopName?: string;
  formationName?: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  generals: General[];
  skills: SkillInfo[];
  items: ItemInfo[];
  troops: TroopCounterInfo[];
  formations: FormationInfo[];
  onNavigate: (target: GlobalJumpTarget) => void;
}

export function CommandPalette({
  open,
  onClose,
  generals,
  skills,
  items,
  troops,
  formations,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);

  useAccessibleModal(open, onClose, dialogRef, inputRef);

  // Reset search query ONLY on false -> true transition so parent re-renders
  // (e.g. toast auto-dismiss) never wipe what the user is typing.
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setQuery("");
      setActiveIndex(0);
    }
    wasOpenRef.current = open;
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        generals: generals
          .filter((g) => ["关羽", "诸葛亮", "吕布", "赵云", "周瑜", "曹操"].includes(g.name))
          .slice(0, 6),
        skills: skills
          .filter((s) => ["鬼哭神号", "天地无用", "伏兵班阵", "恢复技力(高)"].includes(s.name))
          .slice(0, 4),
        items: items
          .filter((i) => ["赤兔马", "青龙偃月刀", "方天画戟", "孙子兵法"].includes(i.name))
          .slice(0, 4),
        tactics: [] as Array<{ label: string; sub: string; kind: "troop" | "formation" }>,
      };
    }

    const matchedGenerals = generals
      .filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.pinyin.toLowerCase().includes(q) ||
          g.traditionalName.toLowerCase().includes(q)
      )
      .slice(0, 8);

    const matchedSkills = skills
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedItems = items
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.specialEffect.toLowerCase().includes(q)
      )
      .slice(0, 6);

    const matchedTactics = [
      ...troops
        .filter((t) => t.troopName.toLowerCase().includes(q))
        .map((t) => ({
          label: t.troopName,
          sub: `兵种 · ${t.categoryName}`,
          kind: "troop" as const,
        })),
      ...formations
        .filter((f) => f.name.toLowerCase().includes(q))
        .map((f) => ({
          label: f.name,
          sub: `阵法 · ${f.group}`,
          kind: "formation" as const,
        })),
    ].slice(0, 5);

    return {
      generals: matchedGenerals,
      skills: matchedSkills,
      items: matchedItems,
      tactics: matchedTactics,
    };
  }, [query, generals, skills, items, troops, formations]);

  const flatTargets = useMemo<GlobalJumpTarget[]>(() => {
    const list: GlobalJumpTarget[] = [];
    for (const g of results.generals) {
      list.push({ tab: "generals", generalId: g.id });
    }
    for (const s of results.skills) {
      list.push({
        tab: "skills",
        skillId: s.id,
        skillCategory: s.category,
        skillName: s.name,
      });
    }
    for (const it of results.items) {
      list.push({ tab: "items", itemName: it.name });
    }
    for (const t of results.tactics) {
      list.push(
        t.kind === "troop"
          ? { tab: "tactics", troopName: t.label }
          : { tab: "tactics", formationName: t.label }
      );
    }
    return list;
  }, [results]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const totalHits = flatTargets.length;
  const generalOffset = 0;
  const skillOffset = results.generals.length;
  const itemOffset = skillOffset + results.skills.length;
  const tacticOffset = itemOffset + results.items.length;

  const triggerTarget = (target: GlobalJumpTarget) => {
    onNavigate(target);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (totalHits === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % totalHits);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + totalHits) % totalHits);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      const target = flatTargets[activeIndex];
      if (target) triggerTarget(target);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="天机阁全局典籍检索"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[10vh] backdrop-blur-[3px] animate-fade-in"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-gold/60 bg-[#221C17] shadow-[0_24px_70px_rgba(0,0,0,0.75)] animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-gold" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="全局检索：输入武将名/拼音(gy、zgl)、武将技/军师技、神兵宝马、兵种或阵法..."
            className="min-w-0 flex-1 bg-transparent text-sm text-ink-primary placeholder-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索框"
            className="rounded border border-border-default bg-surface-card p-1 text-ink-muted hover:text-gold-bright"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {!query && (
            <div className="px-1 text-[11px] text-ink-muted">
              热门典籍直达 · 支持{" "}
              <kbd className="rounded border border-border-default bg-surface-base px-1.5 py-0.5 font-mono text-[10px] text-gold-bright">
                ↑↓
              </kbd>{" "}
              选择、
              <kbd className="rounded border border-border-default bg-surface-base px-1.5 py-0.5 font-mono text-[10px] text-gold-bright">
                Enter
              </kbd>{" "}
              直达、
              <kbd className="rounded border border-border-default bg-surface-base px-1.5 py-0.5 font-mono text-[10px] text-gold-bright">
                Ctrl+K
              </kbd>{" "}
              随时唤起
            </div>
          )}

          {totalHits === 0 && (
            <div className="py-10 text-center text-xs text-ink-muted">
              未检索到与「{query}」相关的典籍条目
            </div>
          )}

          {results.generals.length > 0 && (
            <section className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-ink-muted">
                <Users className="h-3.5 w-3.5 text-gold" aria-hidden="true" /> 武将图鉴
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {results.generals.map((g, idx) => {
                  const flatIdx = generalOffset + idx;
                  const isActive = flatIdx === activeIndex;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() => triggerTarget({ tab: "generals", generalId: g.id })}
                      className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors ${
                        isActive
                          ? "border-gold bg-surface-active"
                          : "border-border-subtle bg-surface-panel hover:border-gold hover:bg-surface-active"
                      }`}
                    >
                      <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif-cn text-sm font-bold text-ink-primary">
                            {g.name}
                          </span>
                          <SealBadge tier={g.sealTier} size="xs" />
                        </div>
                        <div className="font-mono text-[11px] text-ink-secondary">
                          武{g.baseForce} · 智{g.baseIntellect} · {g.rating.overallScore}分 ({g.rating.grade})
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {results.skills.length > 0 && (
            <section className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-ink-muted">
                <BookOpen className="h-3.5 w-3.5 text-military-bright" aria-hidden="true" /> 技谋典籍
              </div>
              <div className="space-y-1">
                {results.skills.map((s, idx) => {
                  const flatIdx = skillOffset + idx;
                  const isActive = flatIdx === activeIndex;
                  return (
                    <button
                      key={`${s.category}-${s.id}`}
                      type="button"
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() =>
                        triggerTarget({
                          tab: "skills",
                          skillId: s.id,
                          skillCategory: s.category,
                          skillName: s.name,
                        })
                      }
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                        isActive
                          ? "border-gold bg-surface-active"
                          : "border-border-subtle bg-surface-panel hover:border-gold hover:bg-surface-active"
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            s.category === "general"
                              ? "bg-cinnabar/25 text-[#F6B2A6]"
                              : "bg-military/25 text-military-bright"
                          }`}
                        >
                          {s.category === "general" ? "武技" : "军师"}
                        </span>
                        <span className="font-serif-cn text-sm font-bold text-ink-primary">
                          {s.name}
                        </span>
                        <span className="truncate text-xs text-ink-secondary">
                          {s.damageDetail}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-gold-bright">
                        {s.masterCount} 将习得
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {results.items.length > 0 && (
            <section className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-ink-muted">
                <Sword className="h-3.5 w-3.5 text-cinnabar-bright" aria-hidden="true" /> 神兵宝物
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {results.items.map((it, idx) => {
                  const flatIdx = itemOffset + idx;
                  const isActive = flatIdx === activeIndex;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() => triggerTarget({ tab: "items", itemName: it.name })}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                        isActive
                          ? "border-gold bg-surface-active"
                          : "border-border-subtle bg-surface-panel hover:border-gold hover:bg-surface-active"
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ItemIcon
                          src={it.iconUrl}
                          name={it.name}
                          category={it.category}
                          size="xs"
                        />
                        <span className="truncate font-serif-cn text-sm font-bold text-ink-primary">
                          {it.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-gold-bright">
                        {it.specialEffect}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {results.tactics.length > 0 && (
            <section className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold text-ink-muted">
                <Compass className="h-3.5 w-3.5 text-jade-bright" aria-hidden="true" /> 兵种与阵法
              </div>
              <div className="flex flex-wrap gap-1.5">
                {results.tactics.map((t, idx) => {
                  const flatIdx = tacticOffset + idx;
                  const isActive = flatIdx === activeIndex;
                  return (
                    <button
                      key={`${t.kind}-${t.label}`}
                      type="button"
                      onMouseEnter={() => setActiveIndex(flatIdx)}
                      onClick={() =>
                        triggerTarget(
                          t.kind === "troop"
                            ? { tab: "tactics", troopName: t.label }
                            : { tab: "tactics", formationName: t.label }
                        )
                      }
                      className={`rounded-lg border px-3 py-1.5 text-xs text-ink-primary transition-colors ${
                        isActive
                          ? "border-gold bg-surface-active"
                          : "border-border-subtle bg-surface-panel hover:border-gold hover:bg-surface-active"
                      }`}
                    >
                      <strong>{t.label}</strong>{" "}
                      <span className="text-ink-muted">({t.sub})</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
