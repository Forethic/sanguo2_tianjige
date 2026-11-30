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

const RECRUIT_TAGS = ["全部", "伏兵系", "恢复技力", "恢复体力", "终极必杀", "强控清兵", "封武将技", "金蝉脱壳"];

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
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8372]" />
        <input
          type="text"
          value={recruitSearch}
          onChange={(e) => setRecruitSearch(e.target.value)}
          placeholder="搜名将 / 拼音 / 技能征召..."
          className="w-full rounded border border-[#4A3B2C] bg-[#16120F] py-1.5 pl-8 pr-7 text-xs text-[#E6DAC0] placeholder-[#6E6456] focus:border-[#C8A355] focus:outline-none"
        />
        {recruitSearch && (
          <button
            type="button"
            onClick={() => setRecruitSearch("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8E8372]"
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
            className={`rounded border px-2 py-0.5 text-[10px] ${
              recruitTag === t
                ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                : "border-[#3A2F24] bg-[#1C1713] text-[#9A8F7D]"
            }`}
          >
            {t}
          </button>
        ))}
        <select
          value={recruitSort}
          onChange={(e) => setRecruitSort(e.target.value as any)}
          className="ml-auto rounded border border-[#3E3226] bg-[#16120F] px-1.5 py-0.5 text-[10px] text-[#C8A355]"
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
              className={`flex items-center gap-2.5 rounded border p-2 transition-colors ${
                inSquad
                  ? "border-[#C8A355]/60 bg-[#35281C]/70"
                  : "border-[#34291E] bg-[#1E1915] hover:border-[#6B5832]"
              }`}
            >
              <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" highlight={inSquad} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate font-serif-cn text-sm font-bold text-[#F0E3C8]">
                    {g.name}
                  </span>
                  <SealBadge tier={g.sealTier} size="xs" />
                  <PotentialPill
                    tier={g.potential.tier}
                    color={g.potential.tierColor}
                    compact
                  />
                </div>
                <div className="font-mono text-[11px] text-[#A89E8C]">
                  武{g.baseForce} · 智{g.baseIntellect} · Lv.{g.potential.maxSkillLevel}
                </div>
              </div>
              <button
                type="button"
                disabled={!inSquad && full}
                onClick={() => handleToggleMember(g)}
                className={`shrink-0 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  inSquad
                    ? "border border-[#A63428] bg-[#A63428]/25 text-[#F59B8F]"
                    : full
                      ? "cursor-not-allowed border border-[#34291E] bg-[#1A1511] text-[#635A4E]"
                      : "border border-[#C8A355]/60 bg-[#3A2B1D] text-[#E8C982] hover:bg-[#4B3724]"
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
  // MOBILE PRESENTATION (Swipeable Squad Pills + Cards + Recruitment Sheet)
  // =========================================================================
  if (isMobile) {
    const equipSlot =
      mobileEquipSlotIdx != null ? activeAnalysis?.members[mobileEquipSlotIdx] : null;

    return (
      <div className="flex flex-col pb-20">
        {/* Horizontal Squad Selector */}
        <div className="sticky top-0 z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[#34291E] bg-[#1D1814]/95 px-3 py-2.5 backdrop-blur-md">
          {squads.map((sq) => {
            const active = sq.squad.id === activeAnalysis?.squad.id;
            return (
              <button
                key={sq.squad.id}
                type="button"
                onClick={() => onSelectSquad(sq.squad.id)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                    : "border-[#3E3226] bg-[#241E19] text-[#A89E8C]"
                }`}
              >
                {sq.squad.name} ({sq.members.length}/5)
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCreateSquad}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-[#C8A355]/60 bg-[#26201B] px-3 py-1.5 text-xs text-[#E8C982]"
          >
            <Plus className="h-3.5 w-3.5" /> 新建
          </button>
        </div>

        {activeAnalysis ? (
          <div className="space-y-3 px-3 pt-3">
            {/* Squad Meta & Synergy Card */}
            <div className="card-surface rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={activeAnalysis.squad.name}
                  onChange={(e) =>
                    updateActive((sq) => ({ ...sq, name: e.target.value }))
                  }
                  className="min-w-0 flex-1 rounded border border-transparent bg-transparent font-serif-cn text-lg font-bold text-[#F0E3C8] focus:border-[#C8A355] focus:bg-[#191410] focus:px-2 focus:outline-none"
                />
                <span
                  className="shrink-0 rounded border px-2 py-0.5 text-xs font-bold"
                  style={{
                    color: activeAnalysis.synergyColor,
                    borderColor: `${activeAnalysis.synergyColor}66`,
                    backgroundColor: `${activeAnalysis.synergyColor}1A`,
                  }}
                >
                  {activeAnalysis.synergyGrade} · {activeAnalysis.synergyScore}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded border border-[#3A2F24] bg-[#191410] py-1.5">
                  <div className="text-[10px] text-[#8E8372]">均武</div>
                  <div className="font-mono text-sm font-bold text-[#F2796B]">
                    {activeAnalysis.avgForce}
                  </div>
                </div>
                <div className="rounded border border-[#3A2F24] bg-[#191410] py-1.5">
                  <div className="text-[10px] text-[#8E8372]">均智</div>
                  <div className="font-mono text-sm font-bold text-[#7CC0F5]">
                    {activeAnalysis.avgIntellect}
                  </div>
                </div>
                <div className="rounded border border-[#3A2F24] bg-[#191410] py-1.5">
                  <div className="text-[10px] text-[#8E8372]">均潜</div>
                  <div className="font-mono text-sm font-bold text-[#E8C982]">
                    {activeAnalysis.avgPotential}
                  </div>
                </div>
              </div>

              {/* Preferred Formation */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#8E8372]">预设阵法</span>
                <select
                  value={activeAnalysis.squad.formationId ?? ""}
                  onChange={(e) =>
                    updateActive((sq) => ({
                      ...sq,
                      formationId: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="rounded border border-[#4A3B2C] bg-[#191410] px-2 py-1 text-xs text-[#E8C982]"
                >
                  {formations.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.group})
                    </option>
                  ))}
                </select>
              </div>

              {/* 6-Dim Coverage Pills */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {activeAnalysis.coverage.map((c) => (
                  <div
                    key={c.key}
                    className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                      c.covered
                        ? "border-[#2D6A44] bg-[#173021] text-[#86EFAC]"
                        : "border-[#3A2F24] bg-[#191410] text-[#706657]"
                    }`}
                  >
                    {c.covered ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0" />
                    ) : (
                      <CircleDashed className="h-3 w-3 shrink-0" />
                    )}
                    <span className="truncate">{c.label}</span>
                  </div>
                ))}
              </div>

              {activeAnalysis.suggestions[0] && (
                <p className="rounded bg-[#191410] px-2.5 py-1.5 text-[11px] text-[#C8BBA4]">
                  💡 {activeAnalysis.suggestions[0]}
                </p>
              )}
            </div>

            {/* 5-Slot Squad Members */}
            <div className="space-y-2">
              {activeAnalysis.members.map((m, idx) => {
                const isLeader = activeAnalysis.squad.leaderId === m.general.id;
                return (
                  <div
                    key={m.general.id}
                    className={`rounded-lg p-3 space-y-2 ${
                      isLeader ? "card-surface-active" : "card-surface"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <GeneralAvatar
                        src={m.general.avatarUrl}
                        name={m.general.name}
                        size="md"
                        highlight={isLeader}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif-cn text-base font-bold text-[#F0E3C8]">
                            {m.general.name}
                          </span>
                          {isLeader && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#C8A355]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD700]">
                              <Crown className="h-2.5 w-2.5" /> 主将
                            </span>
                          )}
                          <SealBadge tier={m.general.sealTier} size="xs" />
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-2 font-mono text-xs">
                          <span className="text-[#F2796B]">武 {m.effectiveForce}</span>
                          <span className="text-[#7CC0F5]">智 {m.effectiveIntellect}</span>
                          {m.speedBonus > 0 && (
                            <span className="text-[#86EFAC]">速+{m.speedBonus}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((sq) => ({ ...sq, leaderId: m.general.id }))
                          }
                          title="设为主将"
                          className={`rounded border p-1.5 ${
                            isLeader
                              ? "border-[#FFD700] bg-[#3D2E1E] text-[#FFD700]"
                              : "border-[#4A3B2C] bg-[#1C1713] text-[#8E8372]"
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((sq) => ({
                              ...sq,
                              members: sq.members.filter((x) => x.generalId !== m.general.id),
                            }))
                          }
                          className="rounded border border-[#5C2323] bg-[#2D1515] p-1.5 text-[#FF8A80]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Equipped items preview + tap to equip */}
                    <button
                      type="button"
                      onClick={() => setMobileEquipSlotIdx(idx)}
                      className="flex w-full items-center justify-between rounded border border-[#3E3226] bg-[#181310] px-2.5 py-1.5 text-[11px] text-[#A89E8C]"
                    >
                      <span className="truncate">
                        装备：{m.weapon?.name ?? "无武器"} · {m.horse?.name ?? "无坐骑"} ·{" "}
                        {m.book?.name ?? "无书籍"}
                      </span>
                      <span className="shrink-0 text-[#E8C982]">配置 ▸</span>
                    </button>
                  </div>
                );
              })}

              {activeAnalysis.members.length === 0 && (
                <div className="card-surface rounded-lg py-10 text-center text-xs text-[#8E8372]">
                  当前编队为空，点击下方按钮征召名将
                </div>
              )}
            </div>

            {/* Delete / Reset actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleDuplicateSquad}
                className="flex flex-1 items-center justify-center gap-1 rounded border border-[#4A3B2C] bg-[#241E19] py-2 text-xs text-[#C8BBA4]"
              >
                <Copy className="h-3.5 w-3.5" /> 复制编队
              </button>
              <button
                type="button"
                onClick={() => void onDeleteSquad(activeAnalysis.squad.id)}
                className="flex flex-1 items-center justify-center gap-1 rounded border border-[#5C2323] bg-[#2D1515] py-2 text-xs text-[#FF8A80]"
              >
                <Trash2 className="h-3.5 w-3.5" /> 删除编队
              </button>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center">
            <button
              type="button"
              onClick={handleCreateSquad}
              className="rounded-lg bg-[#A63428] px-4 py-2 text-sm font-bold text-[#F5E6C8]"
            >
              创建第一个编队
            </button>
          </div>
        )}

        {/* Mobile Floating Recruit Button */}
        {activeAnalysis && (
          <div className="fixed bottom-[76px] right-4 z-30">
            <button
              type="button"
              onClick={() => setMobileRecruitOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-[#C8A355] bg-gradient-to-r from-[#A63428] to-[#842218] px-4 py-2.5 text-xs font-bold text-[#F8EBD2] shadow-lg active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
              征召武将 ({activeAnalysis.members.length}/5)
            </button>
          </div>
        )}

        {/* Mobile Recruitment Bottom Sheet */}
        <BottomSheet
          open={mobileRecruitOpen}
          onClose={() => setMobileRecruitOpen(false)}
          title="征召名将入队"
          subtitle={`已编入 ${activeAnalysis?.members.length ?? 0}/5 位武将`}
          contained={isSimulatedFrame}
        >
          {renderRecruitList()}
        </BottomSheet>

        {/* Mobile Equipment Picker Bottom Sheet */}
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
                <label className="mb-1 block text-[#A89E8C]">佩带武器</label>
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
                  className="w-full rounded border border-[#4A3B2C] bg-[#191410] p-2 text-[#E6DAC0]"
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
                <label className="mb-1 block text-[#A89E8C]">坐骑宝马</label>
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
                  className="w-full rounded border border-[#4A3B2C] bg-[#191410] p-2 text-[#E6DAC0]"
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
                <label className="mb-1 block text-[#A89E8C]">研习书籍</label>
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
                  className="w-full rounded border border-[#4A3B2C] bg-[#191410] p-2 text-[#E6DAC0]"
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
      {/* Left Squad List Column */}
      <aside className="flex w-[248px] shrink-0 flex-col border-r border-[#34291E] bg-[#1A1511]/95">
        <div className="flex items-center justify-between border-b border-[#34291E] px-3.5 py-3">
          <span className="font-serif-cn text-sm font-bold text-[#E8C982]">
            我的编队 ({squads.length})
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={handleCreateSquad}
              title="新建编队"
              className="inline-flex items-center gap-1 rounded border border-[#C8A355]/60 bg-[#A63428]/35 px-2 py-1 text-[11px] font-semibold text-[#F5E6C8] hover:bg-[#A63428]/60"
            >
              <Plus className="h-3 w-3" /> 新建
            </button>
            <button
              type="button"
              onClick={() => void onResetDefaults()}
              title="恢复经典预设编队"
              className="rounded border border-[#4A3B2C] bg-[#241E19] p-1 text-[#A89E8C] hover:text-[#E8C982]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
          {squads.map((sq) => {
            const active = sq.squad.id === activeAnalysis?.squad.id;
            return (
              <button
                key={sq.squad.id}
                type="button"
                onClick={() => onSelectSquad(sq.squad.id)}
                className={`w-full rounded-lg p-2.5 text-left transition-all ${
                  active ? "card-surface-active" : "card-surface hover:border-[#6B5832]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-serif-cn text-sm font-bold text-[#F0E3C8]">
                    {sq.squad.name}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-[#A89E8C]">
                    {sq.members.length}/5
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span style={{ color: sq.synergyColor }} className="font-semibold">
                    {sq.synergyGrade}
                  </span>
                  <span className="font-mono text-[#8E8372]">
                    武{sq.avgForce} · 智{sq.avgIntellect}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Squad Formation & Synergy Workbench */}
      <section className="min-w-0 flex-1 overflow-y-auto p-5">
        {activeAnalysis ? (
          <div className="mx-auto max-w-4xl space-y-4">
            {/* Header Bar */}
            <div className="card-surface rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={activeAnalysis.squad.name}
                  onChange={(e) =>
                    updateActive((sq) => ({ ...sq, name: e.target.value }))
                  }
                  className="min-w-[220px] flex-1 rounded border border-[#3E3226] bg-[#191410] px-3 py-1.5 font-serif-cn text-lg font-bold text-[#F0E3C8] focus:border-[#C8A355] focus:outline-none"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={activeAnalysis.squad.formationId ?? ""}
                    onChange={(e) =>
                      updateActive((sq) => ({
                        ...sq,
                        formationId: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="rounded border border-[#4A3B2C] bg-[#191410] px-2.5 py-1.5 text-xs text-[#E8C982]"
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
                    className="inline-flex items-center gap-1 rounded border border-[#4A3B2C] bg-[#241E19] px-2.5 py-1.5 text-xs text-[#C8BBA4] hover:border-[#C8A355]"
                  >
                    <Copy className="h-3.5 w-3.5" /> 复制
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteSquad(activeAnalysis.squad.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#5C2323] bg-[#2D1515] px-2.5 py-1.5 text-xs text-[#FF8A80] hover:border-[#FF5252]"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> 删除
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={activeAnalysis.squad.notes}
                onChange={(e) =>
                  updateActive((sq) => ({ ...sq, notes: e.target.value }))
                }
                placeholder="填写编队战术备注（如：前锋破阵、伏兵连发、专攻城池...）"
                className="w-full rounded border border-[#34291E] bg-[#171310] px-3 py-1.5 text-xs text-[#C8BBA4] placeholder-[#685F52] focus:border-[#C8A355] focus:outline-none"
              />
            </div>

            {/* Live Synergy Analysis Dashboard */}
            <div className="card-surface rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C8A355]" />
                  <span className="font-serif-cn text-base font-bold text-[#E8C982]">
                    实时阵容协同推演
                  </span>
                  <span
                    className="rounded border px-2 py-0.5 text-xs font-bold"
                    style={{
                      color: activeAnalysis.synergyColor,
                      borderColor: `${activeAnalysis.synergyColor}66`,
                      backgroundColor: `${activeAnalysis.synergyColor}1A`,
                    }}
                  >
                    {activeAnalysis.synergyGrade} · {activeAnalysis.synergyScore} 分
                  </span>
                </div>
                <div className="flex gap-4 font-mono text-xs">
                  <span>
                    均武 <strong className="text-[#F2796B]">{activeAnalysis.avgForce}</strong>
                  </span>
                  <span>
                    均智 <strong className="text-[#7CC0F5]">{activeAnalysis.avgIntellect}</strong>
                  </span>
                  <span>
                    均潜 <strong className="text-[#E8C982]">{activeAnalysis.avgPotential}</strong>
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#C8BBA4]">{activeAnalysis.synergyComment}</p>

              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {activeAnalysis.coverage.map((c) => (
                  <div
                    key={c.key}
                    className={`rounded border px-2.5 py-2 text-xs ${
                      c.covered
                        ? "border-[#2D6A44] bg-[#162C1E]"
                        : "border-[#3A2F24] bg-[#1A1511]"
                    }`}
                  >
                    <div
                      className={`flex items-center gap-1.5 font-semibold ${
                        c.covered ? "text-[#86EFAC]" : "text-[#706657]"
                      }`}
                    >
                      {c.covered ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <CircleDashed className="h-3.5 w-3.5" />
                      )}
                      {c.label}
                    </div>
                    <div className="mt-1 truncate text-[11px] text-[#A89E8C]">
                      {c.covered ? c.providers.join("、") : "暂无覆盖"}
                    </div>
                  </div>
                ))}
              </div>

              {activeAnalysis.suggestions.length > 0 && (
                <div className="space-y-1 rounded border border-[#3A2F24] bg-[#191410] px-3 py-2 text-xs text-[#C8BBA4]">
                  {activeAnalysis.suggestions.map((s, i) => (
                    <div key={i}>• {s}</div>
                  ))}
                </div>
              )}
            </div>

            {/* 5-Member Formation Deck */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#A89E8C]">
                <span className="font-serif-cn text-sm font-bold text-[#E8C982]">
                  出战编队阵位 ({activeAnalysis.members.length} / 5)
                </span>
                <span>支持自由调序、设为主将及神兵宝马兵书模拟配装</span>
              </div>

              {activeAnalysis.members.map((m, idx) => {
                const isLeader = activeAnalysis.squad.leaderId === m.general.id;
                return (
                  <div
                    key={m.general.id}
                    className={`rounded-xl p-3.5 ${
                      isLeader ? "card-surface-active" : "card-surface"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="w-5 text-center font-mono text-xs font-bold text-[#8E8372]">
                        {idx + 1}
                      </span>
                      <GeneralAvatar
                        src={m.general.avatarUrl}
                        name={m.general.name}
                        size="md"
                        highlight={isLeader}
                      />
                      <div className="min-w-[160px] flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-serif-cn text-base font-bold text-[#F0E3C8]">
                            {m.general.name}
                          </span>
                          {isLeader && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#C8A355]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD700]">
                              <Crown className="h-3 w-3" /> 主将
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
                          <span className="text-[#F2796B]">
                            武 {m.effectiveForce}
                            {m.effectiveForce > m.general.baseForce && (
                              <span className="text-[#69F0AE]">
                                (+{m.effectiveForce - m.general.baseForce})
                              </span>
                            )}
                          </span>
                          <span className="text-[#7CC0F5]">
                            智 {m.effectiveIntellect}
                            {m.effectiveIntellect > m.general.baseIntellect && (
                              <span className="text-[#69F0AE]">
                                (+{m.effectiveIntellect - m.general.baseIntellect})
                              </span>
                            )}
                          </span>
                          <span className="text-[#86EFAC]">体 {m.effectiveHp}</span>
                          <span className="text-[#E8C982]">技 {m.effectiveMp}</span>
                          {m.speedBonus > 0 && (
                            <span className="text-[#FFD700]">速+{m.speedBonus}</span>
                          )}
                        </div>
                      </div>

                      {/* Slot Action Buttons */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateActive((sq) => ({ ...sq, leaderId: m.general.id }))
                          }
                          title="设为主将"
                          className={`rounded border p-1.5 ${
                            isLeader
                              ? "border-[#FFD700] bg-[#3D2E1E] text-[#FFD700]"
                              : "border-[#4A3B2C] bg-[#1C1713] text-[#8E8372] hover:text-[#FFD700]"
                          }`}
                        >
                          <Crown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveMember(idx, -1)}
                          title="上移阵位"
                          className="rounded border border-[#4A3B2C] bg-[#1C1713] p-1.5 text-[#A89E8C] hover:text-[#E8C982] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === activeAnalysis.members.length - 1}
                          onClick={() => handleMoveMember(idx, 1)}
                          title="下移阵位"
                          className="rounded border border-[#4A3B2C] bg-[#1C1713] p-1.5 text-[#A89E8C] hover:text-[#E8C982] disabled:opacity-30"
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
                          title="移出编队"
                          className="rounded border border-[#5C2323] bg-[#2D1515] p-1.5 text-[#FF8A80] hover:border-[#FF5252]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Inline Equipment Simulators (Weapon / Horse / Book) */}
                    <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[#3A2F24]/70 pt-2.5 text-[11px]">
                      <select
                        value={m.slot.weaponId ?? ""}
                        onChange={(e) =>
                          updateActive((sq) => {
                            sq.members[idx].weaponId = e.target.value
                              ? Number(e.target.value)
                              : null;
                            return sq;
                          })
                        }
                        className="rounded border border-[#3E3226] bg-[#181310] px-2 py-1 text-[#E6DAC0] focus:border-[#C8A355] focus:outline-none"
                      >
                        <option value="">武器：无</option>
                        {weapons.map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name} (+{w.strBonus}武)
                          </option>
                        ))}
                      </select>

                      <select
                        value={m.slot.horseId ?? ""}
                        onChange={(e) =>
                          updateActive((sq) => {
                            sq.members[idx].horseId = e.target.value
                              ? Number(e.target.value)
                              : null;
                            return sq;
                          })
                        }
                        className="rounded border border-[#3E3226] bg-[#181310] px-2 py-1 text-[#E6DAC0] focus:border-[#C8A355] focus:outline-none"
                      >
                        <option value="">马匹：无</option>
                        {horses.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.name} (+{h.speedBonus}速)
                          </option>
                        ))}
                      </select>

                      <select
                        value={m.slot.bookId ?? ""}
                        onChange={(e) =>
                          updateActive((sq) => {
                            sq.members[idx].bookId = e.target.value
                              ? Number(e.target.value)
                              : null;
                            return sq;
                          })
                        }
                        className="rounded border border-[#3E3226] bg-[#181310] px-2 py-1 text-[#E6DAC0] focus:border-[#C8A355] focus:outline-none"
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
                <div className="card-surface rounded-xl py-12 text-center text-sm text-[#8E8372]">
                  请从右侧「名将征召池」挑选最多 5 名武将加入本编队
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <button
              type="button"
              onClick={handleCreateSquad}
              className="rounded-lg bg-[#A63428] px-5 py-2.5 text-sm font-bold text-[#F5E6C8]"
            >
              创建第一个编队
            </button>
          </div>
        )}
      </section>

      {/* Right Live Recruitment Pool */}
      <aside className="flex w-[336px] shrink-0 flex-col border-l border-[#34291E] bg-[#1A1511]/95">
        <div className="border-b border-[#34291E] px-3.5 py-3">
          <div className="font-serif-cn text-sm font-bold text-[#E8C982]">
            名将征召池 ({recruitPool.length})
          </div>
          <div className="text-[11px] text-[#8E8372]">
            按标签或拼音秒搜，一键征召入队
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">{renderRecruitList()}</div>
      </aside>
    </div>
  );
}
