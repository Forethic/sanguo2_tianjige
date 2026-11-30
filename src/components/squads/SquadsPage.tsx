import { useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Crown,
  ArrowUp,
  ArrowDown,
  Search,
  CheckCircle2,
  CircleDashed,
  Copy,
  RotateCcw,
  UserPlus,
  X,
  Sparkles,
} from "lucide-react";
import type {
  FormationInfo,
  General,
  ItemInfo,
  Squad,
  SquadAnalysis,
} from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { BottomSheet } from "../common/BottomSheet";
import { EmptyState } from "../common/EmptyState";

interface SquadsPageProps {
  squads: SquadAnalysis[];
  activeSquadId: string | null;
  onSelectSquad: (id: string) => void;
  onSaveSquad: (squad: Squad) => Promise<void>;
  onDeleteSquad: (squadId: string) => Promise<void>;
  onResetDefaults: () => Promise<void>;
  generals: General[];
  items: ItemInfo[];
  formations: FormationInfo[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
}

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
const SLOT_NUMERALS = ["壹", "贰", "叁", "肆", "伍"];

function SynergyRing({
  score,
  color,
  size = 64,
}: {
  score: number;
  color: string;
  size?: number;
}) {
  const stroke = 5;
  const r = (size - stroke * 2) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const offset = c - (pct / 100) * c;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#2E251D"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-base font-bold leading-none" style={{ color }}>
          {score}
        </span>
        <span className="mt-0.5 text-[9px] text-ink-muted">协同分</span>
      </div>
    </div>
  );
}

export function SquadsPage({
  squads,
  activeSquadId,
  onSelectSquad,
  onSaveSquad,
  onDeleteSquad,
  onResetDefaults,
  generals,
  items,
  formations,
  isMobile,
  isSimulatedFrame,
}: SquadsPageProps) {
  const activeAnalysis =
    squads.find((s) => s.squad.id === activeSquadId) ?? squads[0] ?? null;

  const [recruitSearch, setRecruitSearch] = useState("");
  const [recruitTag, setRecruitTag] = useState("全部");
  const [recruitSort, setRecruitSort] = useState<"potential" | "force" | "intellect">("potential");
  const [mobileRecruitOpen, setMobileRecruitOpen] = useState(false);
  const [mobileEquipSlotIdx, setMobileEquipSlotIdx] = useState<number | null>(null);

  const weapons = useMemo(() => items.filter((i) => i.category === "weapon"), [items]);
  const horses = useMemo(() => items.filter((i) => i.category === "horse"), [items]);
  const books = useMemo(() => items.filter((i) => i.category === "book"), [items]);

  const recruitPool = useMemo(() => {
    const q = recruitSearch.trim().toLowerCase();
    return generals
      .filter((g) => {
        if (recruitTag !== "全部" && !g.capabilityTags.includes(recruitTag)) return false;
        if (q) {
          const hit =
            g.name.toLowerCase().includes(q) ||
            g.pinyin.toLowerCase().includes(q) ||
            g.skillTree.some((s) => s.skillName.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (recruitSort === "force") return b.baseForce - a.baseForce;
        if (recruitSort === "intellect") return b.baseIntellect - a.baseIntellect;
        return b.potential.overallScore - a.potential.overallScore;
      });
  }, [generals, recruitSearch, recruitTag, recruitSort]);

  const memberIds = useMemo(
    () => new Set(activeAnalysis?.squad.members.map((m) => m.generalId) ?? []),
    [activeAnalysis]
  );

  const updateActive = (mutator: (sq: Squad) => Squad) => {
    if (!activeAnalysis) return;
    const next = mutator({
      ...activeAnalysis.squad,
      members: activeAnalysis.squad.members.map((m) => ({ ...m })),
    });
    void onSaveSquad(next);
  };

  const handleCreateSquad = async () => {
    const sq: Squad = {
      id: "",
      name: `新编军团 ${squads.length + 1}`,
      leaderId: null,
      members: [],
      formationId: formations[0]?.id ?? 1,
      notes: "",
      tags: ["自定义"],
    };
    await onSaveSquad(sq);
  };

  const handleDuplicateSquad = async () => {
    if (!activeAnalysis) return;
    const sq: Squad = {
      ...activeAnalysis.squad,
      id: "",
      name: `${activeAnalysis.squad.name} (副本)`,
      members: activeAnalysis.squad.members.map((m) => ({ ...m })),
    };
    await onSaveSquad(sq);
  };

  const handleToggleMember = (g: General) => {
    if (!activeAnalysis) return;
    if (memberIds.has(g.id)) {
      updateActive((sq) => ({
        ...sq,
        members: sq.members.filter((m) => m.generalId !== g.id),
      }));
    } else if (activeAnalysis.squad.members.length < 5) {
      updateActive((sq) => ({
        ...sq,
        members: [
          ...sq.members,
          { generalId: g.id, weaponId: null, horseId: null, bookId: null, roleNote: "" },
        ],
      }));
    }
  };

  const handleMoveMember = (idx: number, delta: -1 | 1) => {
    updateActive((sq) => {
      const target = idx + delta;
      if (target < 0 || target >= sq.members.length) return sq;
      const arr = [...sq.members];
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...sq, members: arr };
    });
  };

  const renderRecruitList = () => (
    <div className="space-y-2.5">
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
        />
        <input
          type="search"
          aria-label="检索待征召武将"
          value={recruitSearch}
          onChange={(e) => setRecruitSearch(e.target.value)}
          placeholder="搜名将 / 拼音 / 技能征召..."
          className="w-full rounded-md border border-border-default bg-surface-base py-1.5 pl-8.5 pr-7 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
        />
        {recruitSearch && (
          <button
            type="button"
            aria-label="清空"
            onClick={() => setRecruitSearch("")}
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
            onClick={() => setRecruitTag(t)}
            className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
              recruitTag === t
                ? "border-gold bg-surface-active text-gold-bright"
                : "border-border-subtle bg-surface-panel text-ink-secondary hover:text-ink-primary"
            }`}
          >
            {t}
          </button>
        ))}
        <select
          aria-label="征召池排序"
          value={recruitSort}
          onChange={(e) => setRecruitSort(e.target.value as any)}
          className="ml-auto rounded border border-border-default bg-surface-base px-1.5 py-0.5 text-[10px] text-gold-bright"
        >
          <option value="potential">按潜力</option>
          <option value="force">按武力</option>
          <option value="intellect">按智力</option>
        </select>
      </div>

      <div className="space-y-1.5">
        {recruitPool.slice(0, 80).map((g) => {
          const inSquad = memberIds.has(g.id);
          const full = (activeAnalysis?.squad.members.length ?? 0) >= 5;
          return (
            <div
              key={g.id}
              className={`flex items-center gap-2.5 rounded-lg border p-2 transition-colors ${
                inSquad
                  ? "border-gold/65 bg-surface-active/80"
                  : "border-border-subtle bg-surface-panel hover:border-gold-dim"
              }`}
            >
              <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" highlight={inSquad} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-serif-cn text-sm font-bold text-ink-primary">
                    {g.name}
                  </span>
                  <SealBadge tier={g.sealTier} size="xs" />
                  <PotentialPill tier={g.potential.tier} color={g.potential.tierColor} compact />
                </div>
                <div className="font-mono text-[11px] text-ink-secondary">
                  武{g.baseForce} · 智{g.baseIntellect} · Lv.{g.potential.maxSkillLevel}
                </div>
              </div>
              <button
                type="button"
                disabled={!inSquad && full}
                onClick={() => handleToggleMember(g)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  inSquad
                    ? "border border-cinnabar bg-cinnabar/28 text-cinnabar-bright"
                    : full
                      ? "cursor-not-allowed border border-border-subtle bg-surface-base text-ink-muted"
                      : "border border-gold/65 bg-surface-active text-gold-bright hover:bg-[#4B3724]"
                }`}
              >
                {inSquad ? "移出" : full ? "满员" : "+征召"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  // =========================================================================
  // MOBILE PRESENTATION
  // =========================================================================
  if (isMobile) {
    const equipSlot =
      mobileEquipSlotIdx != null ? activeAnalysis?.members[mobileEquipSlotIdx] : null;

    return (
      <div className="flex flex-col pb-24">
        <div className="sticky top-0 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-border-subtle bg-[#1B1612]/94 px-3 py-2.5 backdrop-blur-md">
          {squads.map((sq) => {
            const active = sq.squad.id === activeAnalysis?.squad.id;
            return (
              <button
                key={sq.squad.id}
                type="button"
                onClick={() => onSelectSquad(sq.squad.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary"
                }`}
              >
                {sq.squad.name} ({sq.members.length}/5)
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCreateSquad}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-gold/65 bg-surface-card px-3 py-1.5 text-xs font-medium text-gold-bright"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> 新建
          </button>
        </div>

        {activeAnalysis ? (
          <div className="space-y-3 px-3 pt-3">
            {/* Squad Meta & Synergy Gauge Card */}
            <div className="card-surface ornate-frame rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <SynergyRing
                  score={activeAnalysis.synergyScore}
                  color={activeAnalysis.synergyColor}
                  size={60}
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <input
                    type="text"
                    aria-label="编队名称"
                    value={activeAnalysis.squad.name}
                    onChange={(e) =>
                      updateActive((sq) => ({ ...sq, name: e.target.value }))
                    }
                    className="w-full rounded border border-transparent bg-transparent font-serif-cn text-lg font-bold text-ink-primary focus:border-gold focus:bg-surface-base focus:px-2 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className="rounded border px-2 py-0.5 text-[11px] font-bold"
                      style={{
                        color: activeAnalysis.synergyColor,
                        borderColor: `${activeAnalysis.synergyColor}66`,
                        backgroundColor: `${activeAnalysis.synergyColor}1C`,
                      }}
                    >
                      {activeAnalysis.synergyGrade}
                    </span>
                    <span className="font-mono text-cinnabar-bright">均武 {activeAnalysis.avgForce}</span>
                    <span className="font-mono text-military-bright">均智 {activeAnalysis.avgIntellect}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-ink-muted">预设阵法</span>
                <select
                  aria-label="预设阵法"
                  value={activeAnalysis.squad.formationId ?? ""}
                  onChange={(e) =>
                    updateActive((sq) => ({
                      ...sq,
                      formationId: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="rounded-md border border-border-default bg-surface-base px-2.5 py-1 text-xs font-medium text-gold-bright"
                >
                  {formations.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.group})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                {activeAnalysis.coverage.map((c) => (
                  <div
                    key={c.key}
                    className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
                      c.covered
                        ? "border-[#2D6A44] bg-[#173021] text-jade-bright"
                        : "border-border-subtle bg-surface-base text-ink-muted"
                    }`}
                  >
                    {c.covered ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    ) : (
                      <CircleDashed className="h-3 w-3 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">{c.label}</span>
                  </div>
                ))}
              </div>

              {activeAnalysis.suggestions[0] && (
                <p className="rounded-lg border border-border-subtle bg-surface-base px-3 py-2 text-[11px] leading-relaxed text-ink-secondary">
                  {activeAnalysis.suggestions[0]}
                </p>
              )}
            </div>

            {/* 5-Slot Members */}
            <div className="space-y-2.5">
              {activeAnalysis.members.map((m, idx) => {
                const isLeader = activeAnalysis.squad.leaderId === m.general.id;
                return (
                  <div
                    key={m.general.id}
                    className={`rounded-xl p-3 space-y-2.5 ${
                      isLeader ? "card-surface-active ornate-frame" : "card-surface"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-gold/40 bg-surface-base font-serif-cn text-xs font-bold text-gold-bright">
                        {SLOT_NUMERALS[idx] ?? idx + 1}
                      </span>
                      <GeneralAvatar
                        src={m.general.avatarUrl}
                        name={m.general.name}
                        size="md"
                        highlight={isLeader}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-serif-cn text-base font-bold text-ink-primary">
                            {m.general.name}
                          </span>
                          {isLeader && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-gold/25 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD700]">
                              <Crown className="h-2.5 w-2.5" aria-hidden="true" /> 主将
                            </span>
                          )}
                          <SealBadge tier={m.general.sealTier} size="xs" />
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-2.5 font-mono text-xs">
                          <span className="text-cinnabar-bright">武 {m.effectiveForce}</span>
                          <span className="text-military-bright">智 {m.effectiveIntellect}</span>
                          {m.speedBonus > 0 && (
                            <span className="text-jade-bright">速+{m.speedBonus}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((sq) => ({ ...sq, leaderId: m.general.id }))
                          }
                          aria-label={`设${m.general.name}为主将`}
                          className={`rounded-md border p-1.5 ${
                            isLeader
                              ? "border-[#FFD700] bg-surface-active text-[#FFD700]"
                              : "border-border-default bg-surface-base text-ink-muted"
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`移出${m.general.name}`}
                          onClick={() =>
                            updateActive((sq) => ({
                              ...sq,
                              members: sq.members.filter((x) => x.generalId !== m.general.id),
                            }))
                          }
                          className="rounded-md border border-[#612525] bg-[#301616] p-1.5 text-cinnabar-bright"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMobileEquipSlotIdx(idx)}
                      className="flex w-full items-center justify-between rounded-lg border border-border-subtle bg-surface-base px-3 py-1.5 text-[11px] text-ink-secondary active:border-gold"
                    >
                      <span className="truncate">
                        装备：{m.weapon?.name ?? "无武器"} · {m.horse?.name ?? "无坐骑"} ·{" "}
                        {m.book?.name ?? "无书籍"}
                      </span>
                      <span className="shrink-0 font-semibold text-gold-bright">配置 ▸</span>
                    </button>
                  </div>
                );
              })}

              {activeAnalysis.members.length === 0 && (
                <EmptyState
                  title="编队尚虚席以待"
                  description="点击右下角按钮，按拼音或神技标签征召最多 5 名武将。"
                />
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleDuplicateSquad}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-default bg-surface-card py-2 text-xs font-medium text-ink-secondary"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" /> 复制编队
              </button>
              <button
                type="button"
                onClick={() => void onDeleteSquad(activeAnalysis.squad.id)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#612525] bg-[#301616] py-2 text-xs font-medium text-cinnabar-bright"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> 删除编队
              </button>
            </div>
          </div>
        ) : (
          <EmptyState
            title="暂无自建编队"
            description="点击下方按钮创建您的第一支精锐军团。"
            actionLabel="创建新编队"
            onAction={() => void handleCreateSquad()}
          />
        )}

        {activeAnalysis && (
          <div className={`${isSimulatedFrame ? "absolute" : "fixed"} bottom-[76px] right-4 z-30`}>
            <button
              type="button"
              onClick={() => setMobileRecruitOpen(true)}
              className="btn-cinnabar flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold shadow-xl"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              征召武将 ({activeAnalysis.members.length}/5)
            </button>
          </div>
        )}

        <BottomSheet
          open={mobileRecruitOpen}
          onClose={() => setMobileRecruitOpen(false)}
          title="征召名将入队"
          subtitle={`已编入 ${activeAnalysis?.members.length ?? 0}/5 位武将`}
          contained={isSimulatedFrame}
        >
          {renderRecruitList()}
        </BottomSheet>

        <BottomSheet
          open={equipSlot != null}
          onClose={() => setMobileEquipSlotIdx(null)}
          title={equipSlot ? `${equipSlot.general.name} · 神兵宝物配置` : "配置装备"}
          subtitle="实时演算装备武力/智力/速度/体技加成"
          contained={isSimulatedFrame}
        >
          {equipSlot && mobileEquipSlotIdx != null && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block text-ink-secondary">佩带武器</label>
                <select
                  value={equipSlot.slot.weaponId ?? ""}
                  onChange={(e) =>
                    updateActive((sq) => {
                      sq.members[mobileEquipSlotIdx].weaponId = e.target.value
                        ? Number(e.target.value)
                        : null;
                      return sq;
                    })
                  }
                  className="w-full rounded-lg border border-border-default bg-surface-base p-2.5 text-ink-primary"
                >
                  <option value="">无武器</option>
                  {weapons.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.specialEffect} · Lv.{w.reqLevel})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-ink-secondary">坐骑宝马</label>
                <select
                  value={equipSlot.slot.horseId ?? ""}
                  onChange={(e) =>
                    updateActive((sq) => {
                      sq.members[mobileEquipSlotIdx].horseId = e.target.value
                        ? Number(e.target.value)
                        : null;
                      return sq;
                    })
                  }
                  className="w-full rounded-lg border border-border-default bg-surface-base p-2.5 text-ink-primary"
                >
                  <option value="">无坐骑</option>
                  {horses.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.specialEffect} · Lv.{h.reqLevel})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-ink-secondary">研习书籍</label>
                <select
                  value={equipSlot.slot.bookId ?? ""}
                  onChange={(e) =>
                    updateActive((sq) => {
                      sq.members[mobileEquipSlotIdx].bookId = e.target.value
                        ? Number(e.target.value)
                        : null;
                      return sq;
                    })
                  }
                  className="w-full rounded-lg border border-border-default bg-surface-base p-2.5 text-ink-primary"
                >
                  <option value="">无书籍</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.specialEffect})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </BottomSheet>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION (3-Column Tactical War Table)
  // =========================================================================
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Left Squad List */}
      <aside className="flex w-[256px] shrink-0 flex-col border-r border-border-subtle bg-[#191410]/94">
        <div className="flex items-center justify-between border-b border-border-subtle px-3.5 py-3">
          <span className="font-serif-cn text-sm font-bold text-gold-bright">
            我的编队 ({squads.length})
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={handleCreateSquad}
              className="btn-cinnabar inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold"
            >
              <Plus className="h-3 w-3" aria-hidden="true" /> 新建
            </button>
            <button
              type="button"
              onClick={() => void onResetDefaults()}
              aria-label="恢复经典预设编队"
              title="恢复经典预设编队"
              className="rounded-md border border-border-default bg-surface-card p-1.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {squads.map((sq) => {
            const active = sq.squad.id === activeAnalysis?.squad.id;
            return (
              <button
                key={sq.squad.id}
                type="button"
                onClick={() => onSelectSquad(sq.squad.id)}
                className={`w-full rounded-xl p-3 text-left transition-all ${
                  active ? "card-surface-active" : "card-surface-interactive"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-serif-cn text-sm font-bold text-ink-primary">
                    {sq.squad.name}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                    {sq.members.length}/5
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span style={{ color: sq.synergyColor }} className="font-bold">
                    {sq.synergyGrade}
                  </span>
                  <span className="font-mono text-ink-secondary">
                    武{sq.avgForce} · 智{sq.avgIntellect}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Tactical Deck & Synergy Dashboard */}
      <section className="min-w-0 flex-1 overflow-y-auto p-5">
        {activeAnalysis ? (
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="card-surface rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  aria-label="编队名称"
                  value={activeAnalysis.squad.name}
                  onChange={(e) =>
                    updateActive((sq) => ({ ...sq, name: e.target.value }))
                  }
                  className="min-w-[220px] flex-1 rounded-md border border-border-default bg-surface-base px-3 py-1.5 font-serif-cn text-lg font-bold text-ink-primary focus:border-gold focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <select
                    aria-label="编队阵法"
                    value={activeAnalysis.squad.formationId ?? ""}
                    onChange={(e) =>
                      updateActive((sq) => ({
                        ...sq,
                        formationId: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-xs font-medium text-gold-bright"
                  >
                    {formations.map((f) => (
                      <option key={f.id} value={f.id}>
                        阵法：{f.name} ({f.group})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleDuplicateSquad}
                    className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2.5 py-1.5 text-xs text-ink-secondary hover:border-gold hover:text-gold-bright"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" /> 复制
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteSquad(activeAnalysis.squad.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#612525] bg-[#301616] px-2.5 py-1.5 text-xs text-cinnabar-bright hover:border-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> 删除
                  </button>
                </div>
              </div>

              <input
                type="text"
                aria-label="战术备注"
                value={activeAnalysis.squad.notes}
                onChange={(e) =>
                  updateActive((sq) => ({ ...sq, notes: e.target.value }))
                }
                placeholder="填写编队战术备注（如：前锋破阵、伏兵连发、专攻城池...）"
                className="w-full rounded-md border border-border-subtle bg-surface-base/90 px-3 py-1.5 text-xs text-ink-secondary placeholder-ink-muted focus:border-gold focus:outline-none"
              />
            </div>

            {/* Live Synergy Dashboard with Gauge Ring */}
            <div className="card-surface ornate-frame rounded-xl p-4 space-y-3.5">
              <div className="flex flex-wrap items-center gap-4">
                <SynergyRing
                  score={activeAnalysis.synergyScore}
                  color={activeAnalysis.synergyColor}
                  size={70}
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
                      <span className="font-serif-cn text-base font-bold text-gold-bright">
                        实时阵容协同推演
                      </span>
                      <span
                        className="rounded-md border px-2 py-0.5 text-xs font-bold"
                        style={{
                          color: activeAnalysis.synergyColor,
                          borderColor: `${activeAnalysis.synergyColor}66`,
                          backgroundColor: `${activeAnalysis.synergyColor}1C`,
                        }}
                      >
                        {activeAnalysis.synergyGrade}
                      </span>
                    </div>
                    <div className="flex gap-4 font-mono text-xs">
                      <span className="text-ink-secondary">
                        均武 <strong className="text-cinnabar-bright">{activeAnalysis.avgForce}</strong>
                      </span>
                      <span className="text-ink-secondary">
                        均智 <strong className="text-military-bright">{activeAnalysis.avgIntellect}</strong>
                      </span>
                      <span className="text-ink-secondary">
                        均潜 <strong className="text-gold-bright">{activeAnalysis.avgPotential}</strong>
                      </span>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-ink-primary/90">
                    {activeAnalysis.synergyComment}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {activeAnalysis.coverage.map((c) => (
                  <div
                    key={c.key}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      c.covered
                        ? "border-[#2D6A44] bg-[#162E20]"
                        : "border-border-subtle bg-surface-base"
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1.5 font-semibold ${
                        c.covered ? "text-jade-bright" : "text-ink-muted"
                      }`}
                    >
                      {c.covered ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {c.label}
                    </div>
                    <div className="mt-1 truncate text-[11px] text-ink-secondary">
                      {c.covered ? c.providers.join("、") : "暂无覆盖"}
                    </div>
                  </div>
                ))}
              </div>

              {activeAnalysis.suggestions.length > 0 && (
                <div className="space-y-1 rounded-lg border border-border-subtle bg-surface-base px-3.5 py-2.5 text-xs text-ink-secondary">
                  {activeAnalysis.suggestions.map((s, i) => (
                    <div key={i}>• {s}</div>
                  ))}
                </div>
              )}
            </div>

            {/* 5-Member Deck */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span className="font-serif-cn text-sm font-bold text-gold-bright">
                  出战编队阵位 ({activeAnalysis.members.length} / 5)
                </span>
                <span>支持调序、设为主将及神兵宝马兵书模拟配装</span>
              </div>

              {activeAnalysis.members.map((m, idx) => {
                const isLeader = activeAnalysis.squad.leaderId === m.general.id;
                return (
                  <div
                    key={m.general.id}
                    className={`rounded-xl p-3.5 ${
                      isLeader ? "card-surface-active ornate-frame" : "card-surface"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gold/40 bg-surface-base font-serif-cn text-xs font-bold text-gold-bright">
                        {SLOT_NUMERALS[idx] ?? idx + 1}
                      </span>
                      <GeneralAvatar
                        src={m.general.avatarUrl}
                        name={m.general.name}
                        size="md"
                        highlight={isLeader}
                      />
                      <div className="min-w-[160px] flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-serif-cn text-base font-bold text-ink-primary">
                            {m.general.name}
                          </span>
                          {isLeader && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-gold/25 px-2 py-0.5 text-[10px] font-bold text-[#FFD700]">
                              <Crown className="h-3 w-3" aria-hidden="true" /> 主将
                            </span>
                          )}
                          <SealBadge tier={m.general.sealTier} size="xs" />
                          <PotentialPill
                            tier={m.general.potential.tier}
                            score={m.general.potential.overallScore}
                            color={m.general.potential.tierColor}
                          />
                        </div>
                        <div className="mt-1 flex flex-wrap gap-3 font-mono text-xs">
                          <span className="text-cinnabar-bright">
                            武 {m.effectiveForce}
                            {m.effectiveForce > m.general.baseForce && (
                              <span className="text-jade-bright">
                                (+{m.effectiveForce - m.general.baseForce})
                              </span>
                            )}
                          </span>
                          <span className="text-military-bright">
                            智 {m.effectiveIntellect}
                            {m.effectiveIntellect > m.general.baseIntellect && (
                              <span className="text-jade-bright">
                                (+{m.effectiveIntellect - m.general.baseIntellect})
                              </span>
                            )}
                          </span>
                          <span className="text-jade-bright">体 {m.effectiveHp}</span>
                          <span className="text-gold-bright">技 {m.effectiveMp}</span>
                          {m.speedBonus > 0 && (
                            <span className="text-[#FFD700]">速+{m.speedBonus}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((sq) => ({ ...sq, leaderId: m.general.id }))
                          }
                          aria-label={`设${m.general.name}为主将`}
                          title="设为主将"
                          className={`rounded-md border p-1.5 ${
                            isLeader
                              ? "border-[#FFD700] bg-surface-active text-[#FFD700]"
                              : "border-border-default bg-surface-base text-ink-muted hover:text-[#FFD700]"
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveMember(idx, -1)}
                          aria-label="上移阵位"
                          title="上移阵位"
                          className="rounded-md border border-border-default bg-surface-base p-1.5 text-ink-secondary hover:text-gold-bright disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeAnalysis.members.length - 1}
                          onClick={() => handleMoveMember(idx, 1)}
                          aria-label="下移阵位"
                          title="下移阵位"
                          className="rounded-md border border-border-default bg-surface-base p-1.5 text-ink-secondary hover:text-gold-bright disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((sq) => ({
                              ...sq,
                              members: sq.members.filter((x) => x.generalId !== m.general.id),
                            }))
                          }
                          aria-label={`移出${m.general.name}`}
                          title="移出编队"
                          className="rounded-md border border-[#612525] bg-[#301616] p-1.5 text-cinnabar-bright hover:border-[#F87171]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border-subtle/80 pt-2.5 text-[11px]">
                      <select
                        aria-label={`${m.general.name}武器`}
                        value={m.slot.weaponId ?? ""}
                        onChange={(e) =>
                          updateActive((sq) => {
                            sq.members[idx].weaponId = e.target.value
                              ? Number(e.target.value)
                              : null;
                            return sq;
                          })
                        }
                        className="rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-ink-primary focus:border-gold focus:outline-none"
                      >
                        <option value="">武器：无</option>
                        {weapons.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} (+{w.strBonus}武)
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`${m.general.name}坐骑`}
                        value={m.slot.horseId ?? ""}
                        onChange={(e) =>
                          updateActive((sq) => {
                            sq.members[idx].horseId = e.target.value
                              ? Number(e.target.value)
                              : null;
                            return sq;
                          })
                        }
                        className="rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-ink-primary focus:border-gold focus:outline-none"
                      >
                        <option value="">马匹：无</option>
                        {horses.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} (+{h.speedBonus}速)
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label={`${m.general.name}书籍`}
                        value={m.slot.bookId ?? ""}
                        onChange={(e) =>
                          updateActive((sq) => {
                            sq.members[idx].bookId = e.target.value
                              ? Number(e.target.value)
                              : null;
                            return sq;
                          })
                        }
                        className="rounded-md border border-border-default bg-surface-base px-2.5 py-1.5 text-ink-primary focus:border-gold focus:outline-none"
                      >
                        <option value="">书籍：无</option>
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.specialEffect})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}

              {activeAnalysis.members.length === 0 && (
                <EmptyState
                  title="虚席以待名将"
                  description="请从右侧「名将征召池」按标签或拼音挑选最多 5 名武将加入本编队。"
                />
              )}
            </div>
          </div>
        ) : (
          <EmptyState
            title="暂无自建编队"
            description="点击下方按钮创建您的第一支精锐军团。"
            actionLabel="创建新编队"
            onAction={() => void handleCreateSquad()}
          />
        )}
      </section>

      {/* Right Live Recruitment Pool */}
      <aside className="flex w-[344px] shrink-0 flex-col border-l border-border-subtle bg-[#191410]/94">
        <div className="border-b border-border-subtle px-4 py-3">
          <div className="font-serif-cn text-sm font-bold text-gold-bright">
            名将征召池 ({recruitPool.length})
          </div>
          <div className="text-[11px] text-ink-muted">
            按标签或拼音秒搜，一键征召入队
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">{renderRecruitList()}</div>
      </aside>
    </div>
  );
}
