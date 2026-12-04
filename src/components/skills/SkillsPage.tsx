import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Sword,
  ScrollText,
  Users,
  X,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  GitBranch,
} from "lucide-react";
import type {
  SkillCategory,
  SkillInfo,
  SkillMaster,
} from "../../types/encyclopedia";
import { tianjigeApi } from "../../services/api";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { SealBadge } from "../common/SealBadge";
import { BottomSheet } from "../common/BottomSheet";
import { EmptyState } from "../common/EmptyState";
import { ThemedSelect } from "../common/ThemedSelect";

export interface SkillJumpRequest {
  skillId?: number;
  skillCategory?: SkillCategory;
  skillName?: string;
  nonce: number;
}

type SkillSortBy = "id" | "mp" | "masters";

interface SkillsPageProps {
  skills: SkillInfo[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
  jumpRequest?: SkillJumpRequest | null;
  onJumpToGeneral?: (generalId: number) => void;
}

function findJumpSkill(
  skills: SkillInfo[],
  req?: SkillJumpRequest | null
): SkillInfo | null {
  if (!req) return null;
  if (req.skillId != null) {
    const byId = skills.find(
      (s) =>
        s.id === req.skillId &&
        (!req.skillCategory || s.category === req.skillCategory)
    );
    if (byId) return byId;
  }
  if (req.skillName) {
    if (req.skillCategory) {
      const exact = skills.find(
        (s) => s.name === req.skillName && s.category === req.skillCategory
      );
      if (exact) return exact;
    }
    return skills.find((s) => s.name === req.skillName) ?? null;
  }
  return null;
}

export function SkillsPage({
  skills,
  isMobile,
  isSimulatedFrame,
  jumpRequest,
  onJumpToGeneral,
}: SkillsPageProps) {
  const initialHit = findJumpSkill(skills, jumpRequest);
  const [category, setCategory] = useState<"all" | SkillCategory>(
    initialHit ? initialHit.category : "general"
  );
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("全部");
  const [onlyUltimate, setOnlyUltimate] = useState(false);
  const [sortBy, setSortBy] = useState<SkillSortBy>("id");
  const [selected, setSelected] = useState<SkillInfo | null>(initialHit);
  const [masters, setMasters] = useState<SkillMaster[]>([]);
  const [mastersLoading, setMastersLoading] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(
    Boolean(isMobile && initialHit)
  );
  const mastersReqId = useRef(0);
  const pinnedSkillKeyRef = useRef<string | null>(
    initialHit ? `${initialHit.category}-${initialHit.id}` : null
  );

  useEffect(() => {
    const hit = findJumpSkill(skills, jumpRequest);
    if (!hit) return;
    pinnedSkillKeyRef.current = `${hit.category}-${hit.id}`;
    setCategory(hit.category);
    setSelectedTag("全部");
    setSearch("");
    setSelected(hit);
    if (isMobile) setMobileSheetOpen(true);
  }, [jumpRequest, skills, isMobile]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const s of skills) {
      if (category !== "all" && s.category !== category) continue;
      for (const t of s.effectTags) set.add(t);
    }
    return ["全部", ...Array.from(set)];
  }, [skills, category]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = skills.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (onlyUltimate && !s.isUltimate) return false;
      if (selectedTag !== "全部" && !s.effectTags.includes(selectedTag)) return false;
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.damageDetail.toLowerCase().includes(q) ||
          (s.familyName ?? "").toLowerCase().includes(q) ||
          s.effectTags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "mp") {
        return b.mpCost - a.mpCost || b.proficiencyLevel - a.proficiencyLevel;
      }
      if (sortBy === "masters") return b.masterCount - a.masterCount;
      return a.id - b.id;
    });
  }, [skills, category, onlyUltimate, selectedTag, search, sortBy]);

  // Precompute evolution family chains sorted by tier
  const familyChains = useMemo(() => {
    const map = new Map<string, SkillInfo[]>();
    for (const s of skills) {
      if (!s.familyId) continue;
      const key = `${s.category}:${s.familyId}`;
      const arr = map.get(key) ?? [];
      arr.push(s);
      map.set(key, arr);
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => a.tier - b.tier || a.id - b.id);
    }
    return map;
  }, [skills]);

  useEffect(() => {
    if (filtered.length === 0) return;
    const pinned = pinnedSkillKeyRef.current;
    if (pinned) {
      const match = filtered.find((s) => `${s.category}-${s.id}` === pinned);
      if (match) {
        pinnedSkillKeyRef.current = null;
        if (!selected || selected.id !== match.id || selected.category !== match.category) {
          setSelected(match);
        }
        return;
      }
      // Wait for category state update to flush before falling back
      return;
    }

    if (
      !selected ||
      !filtered.some((s) => s.id === selected.id && s.category === selected.category)
    ) {
      setSelected(filtered[0]);
    }
  }, [filtered, selected]);

  useEffect(() => {
    const reqId = ++mastersReqId.current;
    if (!selected) {
      setMasters([]);
      setMastersLoading(false);
      return;
    }
    setMasters([]);
    setMastersLoading(true);
    tianjigeApi
      .getSkillMasters(selected.name, selected.category)
      .then((list) => {
        if (mastersReqId.current === reqId) {
          setMasters(list);
          setMastersLoading(false);
        }
      })
      .catch(() => {
        if (mastersReqId.current === reqId) {
          setMasters([]);
          setMastersLoading(false);
        }
      });
  }, [selected]);

  const generalCount = useMemo(
    () => skills.filter((s) => s.category === "general").length,
    [skills]
  );
  const militaryCount = useMemo(
    () => skills.filter((s) => s.category === "military").length,
    [skills]
  );

  const handleSortChange = (val: string) => {
    if (val === "id" || val === "mp" || val === "masters") {
      setSortBy(val);
    }
  };

  const renderSkillDetailBody = (skill: SkillInfo) => {
    const isGeneral = skill.category === "general";
    const chain = skill.familyId
      ? familyChains.get(`${skill.category}:${skill.familyId}`) ?? []
      : [];
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="card-surface ornate-frame rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                  isGeneral
                    ? "border-cinnabar/60 bg-cinnabar/28 text-cinnabar-bright"
                    : "border-military/60 bg-military/28 text-military-bright"
                }`}
              >
                {isGeneral ? (
                  <Sword className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isGeneral ? "武将技" : "军师技"}
              </span>
              <h2 className="font-serif-cn text-xl font-bold tracking-wide text-ink-primary">
                {skill.name}
              </h2>
              {skill.isUltimate && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#FFD700]/70 bg-[#4A3516] px-2 py-0.5 text-[11px] font-bold text-[#FFD700]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  {isGeneral ? "终极武将技" : "终极军师技"}
                </span>
              )}
              {skill.familyName && skill.maxTier > 1 && (
                <span className="rounded border border-border-default bg-surface-base px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary">
                  {skill.familyName} · 第 {skill.tier}/{skill.maxTier} 阶
                </span>
              )}
            </div>
            <span className="font-mono text-xs text-ink-muted">{skill.code}</span>
          </div>

          <div className="rounded-lg border border-gold/45 bg-surface-base px-3.5 py-2.5 text-xs font-semibold text-gold-bright">
            {skill.paramSummary || skill.damageDetail}
          </div>

          <p className="text-sm leading-relaxed text-ink-primary/95">
            {skill.description}
          </p>

          {/* Interactive Skill Evolution Chain */}
          {chain.length > 1 && (
            <div className="rounded-lg border border-gold/35 bg-[#1B1510]/90 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-serif-cn font-bold text-gold-bright">
                  <GitBranch className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  <span>{skill.familyName} · 升级进阶路线</span>
                </span>
                <span className="text-[10px] text-ink-muted">点击任意阶位直接切换对比</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {chain.map((step, idx) => {
                  const active = step.id === skill.id && step.category === skill.category;
                  return (
                    <div key={`${step.category}-${step.id}`} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(step);
                          if (onlyUltimate && !step.isUltimate) setOnlyUltimate(false);
                        }}
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-all ${
                          active
                            ? "border-[#FFD700] bg-surface-active text-[#FFD700] shadow-[0_0_10px_rgba(255,215,0,0.2)]"
                            : step.isUltimate
                              ? "border-gold/55 bg-[#2F2316] text-gold-bright hover:border-[#FFD700]"
                              : "border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-ink-primary"
                        }`}
                      >
                        <span className="mr-1 font-mono text-[10px] opacity-75">
                          L{step.tier}
                        </span>
                        <span>{step.name}</span>
                        {step.category === "general" && (
                          <span className="ml-1 font-mono text-[10px] text-ink-muted">
                            ({step.mpCost})
                          </span>
                        )}
                        {step.isUltimate && (
                          <span className="ml-1 rounded bg-[#FFD700]/20 px-1 text-[9.5px] font-bold text-[#FFD700]">
                            终极
                          </span>
                        )}
                      </button>
                      {idx < chain.length - 1 && (
                        <ArrowRight
                          className="h-3.5 w-3.5 shrink-0 text-gold-dim"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            {isGeneral ? (
              <>
                <div className="rounded-lg border border-border-subtle bg-surface-base p-2.5">
                  <div className="text-[10px] text-ink-muted">技力消耗</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-gold-bright">
                    {skill.mpCost} MP
                  </div>
                </div>
                <div className="rounded-lg border border-border-subtle bg-surface-base p-2.5">
                  <div className="text-[10px] text-ink-muted">基础威力</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-cinnabar-bright">
                    {skill.power}
                  </div>
                </div>
                <div className="rounded-lg border border-border-subtle bg-surface-base p-2.5">
                  <div className="text-[10px] text-ink-muted">对将杀伤</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-military-bright">
                    {skill.attack || "范围"}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-lg border border-border-subtle bg-surface-base p-2.5">
                  <div className="text-[10px] text-ink-muted">军师阶位</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-military-bright">
                    {skill.wiseLevel === 1
                      ? "初级"
                      : skill.wiseLevel === 2
                        ? "中级"
                        : skill.wiseLevel === 3
                          ? "高级"
                          : "专属奇策"}
                  </div>
                </div>
                <div className="rounded-lg border border-border-subtle bg-surface-base p-2.5">
                  <div className="text-[10px] text-ink-muted">熟练系数</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-gold-bright">
                    {skill.proficiencyLevel}
                  </div>
                </div>
                <div className="rounded-lg border border-border-subtle bg-surface-base p-2.5">
                  <div className="text-[10px] text-ink-muted">习得人数</div>
                  <div className="mt-0.5 font-mono text-sm font-bold text-jade-bright">
                    {skill.masterCount} 人
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {skill.effectTags.map((t) => (
              <span
                key={t}
                className="rounded border border-border-default bg-surface-panel px-2 py-0.5 text-[11px] font-medium text-gold-bright"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Masters Roster */}
        <div className="card-surface rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold text-gold-bright">
              <Users className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>习得武将名册 ({mastersLoading ? "..." : masters.length})</span>
            </div>
            <span className="text-[11px] text-ink-muted">点击武将可直达档案</span>
          </div>

          {mastersLoading ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-lg bg-surface-base/70"
                />
              ))}
            </div>
          ) : masters.length === 0 ? (
            <div className="py-6 text-center text-xs text-ink-muted">
              暂无武将默认习得此技
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {masters.map((m) => (
                <button
                  key={`${m.generalId}-${m.learnLevel}`}
                  type="button"
                  onClick={() => {
                    setMobileSheetOpen(false);
                    onJumpToGeneral?.(m.generalId);
                  }}
                  className="group flex items-center gap-2.5 rounded-lg border border-border-subtle bg-surface-base p-2 text-left transition-colors hover:border-gold hover:bg-surface-active"
                >
                  <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-serif-cn text-sm font-bold text-ink-primary">
                        {m.generalName}
                      </span>
                      <SealBadge tier={m.sealTier} size="xs" />
                    </div>
                    <div className="font-mono text-[11px] text-ink-secondary">
                      武{m.baseForce} · 智{m.baseIntellect}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="rounded bg-surface-active px-2 py-0.5 font-mono text-xs font-bold text-gold-bright">
                      Lv.{m.learnLevel}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                </button>
              ))}
            </div>
          )}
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
          <div className="grid grid-cols-3 rounded-lg border border-border-subtle bg-surface-base p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setCategory("general");
                setSelectedTag("全部");
              }}
              className={`rounded-md py-1.5 transition-colors ${
                category === "general"
                  ? "bg-cinnabar text-[#FAF0DC]"
                  : "text-ink-secondary"
              }`}
            >
              武将技 ({generalCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory("military");
                setSelectedTag("全部");
              }}
              className={`rounded-md py-1.5 transition-colors ${
                category === "military"
                  ? "bg-military text-[#EBF6FF]"
                  : "text-ink-secondary"
              }`}
            >
              军师技 ({militaryCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setSelectedTag("全部");
              }}
              className={`rounded-md py-1.5 transition-colors ${
                category === "all"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-secondary"
              }`}
            >
              全部 ({skills.length})
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                aria-label="搜索技能名称或效果"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜技能名、效果说明（伏兵、回血）..."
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
            <ThemedSelect
              ariaLabel="技能排序"
              size="xs"
              value={sortBy}
              options={[
                { value: "id", label: "按编号" },
                { value: "mp", label: "按消耗" },
                { value: "masters", label: "按人数" },
              ]}
              onChange={handleSortChange}
              className="h-9 shrink-0"
              align="right"
              menuMinWidth={124}
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setOnlyUltimate((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                onlyUltimate
                  ? "border-[#FFD700] bg-[#4A3516] text-[#FFD700]"
                  : "border-gold/40 bg-surface-panel text-gold-bright"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              仅终极技
            </button>
            {availableTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTag(t)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                  selectedTag === t
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5 px-3 pt-3">
          {filtered.map((s) => {
            const isGen = s.category === "general";
            return (
              <button
                key={`${s.category}-${s.id}`}
                type="button"
                onClick={() => {
                  setSelected(s);
                  setMobileSheetOpen(true);
                }}
                className="card-surface-interactive w-full rounded-xl p-3 text-left active:scale-[0.99]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isGen
                          ? "bg-cinnabar/28 text-cinnabar-bright"
                          : "bg-military/28 text-military-bright"
                      }`}
                    >
                      {isGen ? "武将" : "军师"}
                    </span>
                    <span className="truncate font-serif-cn text-base font-bold text-ink-primary">
                      {s.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-[11px]">
                    {isGen && (
                      <span className="rounded bg-surface-base px-1.5 py-0.5 font-mono font-semibold text-gold-bright">
                        MP {s.mpCost}
                      </span>
                    )}
                    <span className="rounded bg-surface-elevated px-1.5 py-0.5 text-ink-secondary">
                      {s.masterCount}将
                    </span>
                  </div>
                </div>
                <div className="mt-1.5 text-[11px] font-semibold text-gold">
                  {s.damageDetail}
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                  {s.description}
                </p>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <EmptyState
              title="未查得匹配技谋"
              description="请尝试清除搜索词或切换技能分类。"
              actionLabel="重置筛选"
              onAction={() => {
                setSearch("");
                setSelectedTag("全部");
              }}
            />
          )}
        </div>

        <BottomSheet
          open={mobileSheetOpen && selected != null}
          onClose={() => setMobileSheetOpen(false)}
          title={selected?.name ?? "技能详情"}
          subtitle={
            selected?.category === "general"
              ? "武将技典籍 · 习得反查"
              : "军师技典籍 · 习得反查"
          }
          contained={isSimulatedFrame}
        >
          {selected && renderSkillDetailBody(selected)}
        </BottomSheet>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION
  // =========================================================================
  return (
    <div className="flex h-full w-full overflow-hidden">
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="space-y-2.5 border-b border-border-subtle bg-[#1E1914]/90 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-md border border-border-subtle bg-surface-base p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setCategory("general");
                  setSelectedTag("全部");
                }}
                className={`rounded px-3 py-1.5 transition-colors ${
                  category === "general"
                    ? "bg-cinnabar text-[#FAF0DC]"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                武将技 ({generalCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategory("military");
                  setSelectedTag("全部");
                }}
                className={`rounded px-3 py-1.5 transition-colors ${
                  category === "military"
                    ? "bg-military text-[#EBF6FF]"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                军师技 ({militaryCount})
              </button>
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setSelectedTag("全部");
                }}
                className={`rounded px-3 py-1.5 transition-colors ${
                  category === "all"
                    ? "bg-surface-active text-gold-bright"
                    : "text-ink-secondary hover:text-ink-primary"
                }`}
              >
                全部 ({skills.length})
              </button>
            </div>

            <div className="relative min-w-[220px] flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                aria-label="检索技能"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="检索技能名称、效果说明或数值..."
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

            <ThemedSelect
              ariaLabel="技能排序"
              value={sortBy}
              options={[
                { value: "id", label: "按编号排序" },
                { value: "mp", label: "按消耗/阶位降序" },
                { value: "masters", label: "按习得人数降序" },
              ]}
              onChange={handleSortChange}
              align="right"
              menuMinWidth={158}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setOnlyUltimate((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                onlyUltimate
                  ? "border-[#FFD700] bg-[#4A3516] text-[#FFD700]"
                  : "border-gold/45 bg-surface-panel text-gold-bright hover:border-[#FFD700]"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              仅终极技能
            </button>
            {availableTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTag(t)}
                className={`rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                  selectedTag === t
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary hover:border-gold-dim hover:text-ink-primary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <EmptyState
              title="未查得匹配技谋"
              description="当前搜索或标签下无对应技能，请重置条件。"
              actionLabel="重置筛选"
              onAction={() => {
                setSearch("");
                setSelectedTag("全部");
              }}
            />
          ) : (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-border-default bg-[#191410]/96 text-[11px] text-ink-muted backdrop-blur-sm">
                <tr>
                  <th className="py-2.5 pl-4 pr-2 font-semibold">名称</th>
                  <th className="px-2 py-2.5 font-semibold">分类</th>
                  <th className="px-2 py-2.5 font-semibold">数值 / 消耗</th>
                  <th className="px-2 py-2.5 font-semibold">效果摘要</th>
                  <th className="py-2.5 pl-2 pr-4 font-semibold text-right">习得武将</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2B231C]">
                {filtered.map((s) => {
                  const isSel =
                    selected?.id === s.id && selected?.category === s.category;
                  const isGen = s.category === "general";
                  return (
                    <tr
                      key={`${s.category}-${s.id}`}
                      tabIndex={0}
                      onClick={() => setSelected(s)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelected(s);
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSel
                          ? "bg-gradient-to-r from-[#3D2D1E]/90 to-[#292018]/60 shadow-[inset_3px_0_0_#C8A355]"
                          : "hover:bg-surface-panel/90"
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-2 font-serif-cn text-[14px] font-bold text-ink-primary whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{s.name}</span>
                          {s.isUltimate && (
                            <span className="rounded border border-[#FFD700]/65 bg-[#4A3516] px-1 py-[1px] font-sans text-[9.5px] font-bold text-[#FFD700]">
                              终极
                            </span>
                          )}
                        </div>
                        {s.familyName && s.maxTier > 1 && (
                          <div className="font-sans text-[10px] font-normal text-ink-muted">
                            {s.familyName} L{s.tier}/{s.maxTier}
                          </div>
                        )}
                      </td>
                      <td className="px-2 py-2.5 whitespace-nowrap">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            isGen
                              ? "bg-cinnabar/28 text-cinnabar-bright"
                              : "bg-military/28 text-military-bright"
                          }`}
                        >
                          {isGen ? "武将技" : "军师技"}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 font-mono text-[11px] font-semibold text-gold-bright whitespace-nowrap">
                        {isGen ? `MP ${s.mpCost}` : `熟练 ${s.proficiencyLevel}`}
                      </td>
                      <td className="max-w-[380px] truncate px-2 py-2.5 text-ink-secondary">
                        {s.paramSummary || s.description}
                      </td>
                      <td className="py-2.5 pl-2 pr-4 text-right font-mono font-semibold text-gold-bright whitespace-nowrap">
                        {s.masterCount} 人
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <aside
        aria-label="技能详情与习得武将"
        className="w-[470px] shrink-0 overflow-y-auto border-l border-border-subtle bg-[#191410]/94 p-4"
      >
        {selected ? (
          renderSkillDetailBody(selected)
        ) : (
          <EmptyState
            title="选择技能"
            description="点击左侧任意武将技或军师技即可查阅完整数值与习得名册。"
          />
        )}
      </aside>
    </div>
  );
}
