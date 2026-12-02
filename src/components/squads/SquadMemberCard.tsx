import { Crown, ArrowUp, ArrowDown, Trash2, GripVertical, Eye } from "lucide-react";
import type { General, ItemInfo, SquadMemberResolved } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { ThemedSelect } from "../common/ThemedSelect";

export const SLOT_NUMERALS = ["壹", "贰", "叁", "肆", "伍"];
export const SLOT_ROLES = ["阵首", "前锋", "中军", "军师", "殿后"];

export type EquipField = "weaponId" | "horseId" | "bookId";

interface SquadMemberCardProps {
  member: SquadMemberResolved;
  index: number;
  totalMembers: number;
  isLeader: boolean;
  isMobile: boolean;
  weapons: ItemInfo[];
  horses: ItemInfo[];
  books: ItemInfo[];
  equippedOwners: Map<number, string>;
  isDropTarget?: boolean;
  onInspectGeneral: (general: General) => void;
  onSetLeader: (generalId: number) => void;
  onMove: (generalId: number, delta: -1 | 1) => void;
  onRemove: (generalId: number) => void;
  onEquipChange: (generalId: number, field: EquipField, itemId: number | null) => void;
  onOpenMobileEquip?: (generalId: number) => void;
  onDragStartSlot?: (generalId: number) => void;
  onDragOverSlot?: (generalId: number) => void;
  onDropOnSlot?: (targetGeneralId: number, draggedGeneralId: number) => void;
  onDragEndSlot?: () => void;
}

export function SquadMemberCard({
  member,
  index,
  totalMembers,
  isLeader,
  isMobile,
  weapons,
  horses,
  books,
  equippedOwners,
  isDropTarget = false,
  onInspectGeneral,
  onSetLeader,
  onMove,
  onRemove,
  onEquipChange,
  onOpenMobileEquip,
  onDragStartSlot,
  onDragOverSlot,
  onDropOnSlot,
  onDragEndSlot,
}: SquadMemberCardProps) {
  const g = member.general;

  const ownerHint = (itemId: number, defaultBadge: string) => {
    const owner = equippedOwners.get(itemId);
    if (owner && owner !== g.name) {
      return `${defaultBadge} · ${owner}已配`;
    }
    return defaultBadge;
  };

  if (isMobile) {
    return (
      <div
        className={`rounded-xl p-3 space-y-2.5 ${
          isLeader ? "card-surface-active ornate-frame" : "card-surface"
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-gold/40 bg-surface-base font-serif-cn text-xs font-bold text-gold-bright">
            {SLOT_NUMERALS[index] ?? index + 1}
          </span>

          {/* Clickable portrait + identity -> inspect general */}
          <button
            type="button"
            onClick={() => onInspectGeneral(g)}
            aria-label={`查看${g.name}完整档案`}
            className="group flex min-w-0 flex-1 items-center gap-2.5 text-left"
          >
            <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" highlight={isLeader} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-serif-cn text-base font-bold text-ink-primary group-hover:text-gold-bright">
                  {g.name}
                </span>
                {isLeader && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-gold/25 px-1.5 py-0.5 text-[10px] font-bold text-[#FFD700]">
                    <Crown className="h-2.5 w-2.5" aria-hidden="true" /> 主将
                  </span>
                )}
                <SealBadge tier={g.sealTier} size="xs" />
              </div>
              <div className="mt-0.5 flex flex-wrap gap-2.5 font-mono text-xs">
                <span className="text-cinnabar-bright">武 {member.effectiveForce}</span>
                <span className="text-military-bright">智 {member.effectiveIntellect}</span>
                {member.speedBonus > 0 && (
                  <span className="text-jade-bright">速+{member.speedBonus}</span>
                )}
              </div>
              {g.capabilityTags.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">
                  {g.capabilityTags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-border-subtle bg-surface-base px-1.5 py-[1px] text-[9.5px] text-ink-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(g.id, -1)}
              aria-label={`上移${g.name}阵位`}
              className="rounded-md border border-border-default bg-surface-base p-1.5 text-ink-secondary disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={index === totalMembers - 1}
              onClick={() => onMove(g.id, 1)}
              aria-label={`下移${g.name}阵位`}
              className="rounded-md border border-border-default bg-surface-base p-1.5 text-ink-secondary disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSetLeader(g.id)}
              aria-label={`设${g.name}为主将`}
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
              aria-label={`移出${g.name}`}
              onClick={() => onRemove(g.id)}
              className="rounded-md border border-[#612525] bg-[#301616] p-1.5 text-cinnabar-bright"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onOpenMobileEquip?.(g.id)}
          className="flex w-full items-center justify-between rounded-lg border border-border-subtle bg-surface-base px-3 py-1.5 text-[11px] text-ink-secondary active:border-gold"
        >
          <span className="truncate">
            装备：{member.weapon?.name ?? "无武器"} · {member.horse?.name ?? "无坐骑"} ·{" "}
            {member.book?.name ?? "无书籍"}
          </span>
          <span className="shrink-0 font-semibold text-gold-bright">配置 ▸</span>
        </button>
      </div>
    );
  }

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", String(g.id));
        e.dataTransfer.effectAllowed = "move";
        onDragStartSlot?.(g.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        onDragOverSlot?.(g.id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        const raw = e.dataTransfer.getData("text/plain");
        const draggedId = Number(raw);
        if (Number.isFinite(draggedId) && draggedId > 0) {
          onDropOnSlot?.(g.id, draggedId);
        }
      }}
      onDragEnd={() => onDragEndSlot?.()}
      className={`rounded-xl p-3.5 transition-all ${
        isDropTarget
          ? "card-surface-active ring-2 ring-[#FFD700] shadow-[0_0_18px_rgba(255,215,0,0.28)]"
          : isLeader
            ? "card-surface-active ornate-frame"
            : "card-surface"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Drag Handle + Slot Numeral */}
        <div
          title="拖拽调整阵位顺序"
          className="flex shrink-0 cursor-grab items-center gap-1 text-ink-muted active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4 opacity-60 hover:text-gold-bright" aria-hidden="true" />
          <div className="flex flex-col items-center">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-gold/40 bg-surface-base font-serif-cn text-xs font-bold text-gold-bright">
              {SLOT_NUMERALS[index] ?? index + 1}
            </span>
            <span className="mt-0.5 text-[9px] text-ink-muted">
              {SLOT_ROLES[index] ?? ""}
            </span>
          </div>
        </div>

        {/* Clickable General Identity -> Open In-Context Inspector Drawer */}
        <button
          type="button"
          onClick={() => onInspectGeneral(g)}
          title={`点击查看「${g.name}」六维雷达与 1–40 级习技详情`}
          className="group flex min-w-[180px] flex-1 items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-surface-elevated/60"
        >
          <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" highlight={isLeader} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-serif-cn text-base font-bold text-ink-primary transition-colors group-hover:text-gold-bright">
                {g.name}
              </span>
              {isLeader && (
                <span className="inline-flex items-center gap-0.5 rounded bg-gold/25 px-2 py-0.5 text-[10px] font-bold text-[#FFD700]">
                  <Crown className="h-3 w-3" aria-hidden="true" /> 主将
                </span>
              )}
              <SealBadge tier={g.sealTier} size="xs" />
              <PotentialPill
                tier={g.rating.grade}
                score={g.rating.overallScore}
                color={g.rating.gradeColor}
              />
              <span className="inline-flex items-center gap-0.5 text-[10px] text-gold opacity-0 transition-opacity group-hover:opacity-100">
                <Eye className="h-3 w-3" aria-hidden="true" /> 详情
              </span>
            </div>

            <div className="mt-1 flex flex-wrap gap-3 font-mono text-xs">
              <span className="text-cinnabar-bright">
                武 {member.effectiveForce}
                {member.effectiveForce > g.baseForce && (
                  <span className="text-jade-bright">
                    (+{member.effectiveForce - g.baseForce})
                  </span>
                )}
              </span>
              <span className="text-military-bright">
                智 {member.effectiveIntellect}
                {member.effectiveIntellect > g.baseIntellect && (
                  <span className="text-jade-bright">
                    (+{member.effectiveIntellect - g.baseIntellect})
                  </span>
                )}
              </span>
              <span className="text-jade-bright">体 {member.effectiveHp}</span>
              <span className="text-gold-bright">技 {member.effectiveMp}</span>
              {member.speedBonus > 0 && (
                <span className="text-[#FFD700]">速+{member.speedBonus}</span>
              )}
            </div>

            {g.capabilityTags.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {g.capabilityTags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-border-subtle bg-surface-base/90 px-1.5 py-[1px] text-[10px] text-ink-secondary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </button>

        {/* Slot Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onInspectGeneral(g)}
            aria-label={`查看${g.name}档案`}
            title="查看武将详情与技能树"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-surface-base text-ink-secondary hover:border-gold hover:text-gold-bright active:scale-95"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onSetLeader(g.id)}
            aria-label={`设${g.name}为主将`}
            title="设为主将"
            className={`touch-target flex h-8 w-8 items-center justify-center rounded-md border active:scale-95 ${
              isLeader
                ? "border-[#FFD700] bg-surface-active text-[#FFD700]"
                : "border-border-default bg-surface-base text-ink-muted hover:text-[#FFD700]"
            }`}
          >
            <Crown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(g.id, -1)}
            aria-label={`上移${g.name}阵位`}
            title="上移阵位"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-surface-base text-ink-secondary hover:text-gold-bright active:scale-95 disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalMembers - 1}
            onClick={() => onMove(g.id, 1)}
            aria-label={`下移${g.name}阵位`}
            title="下移阵位"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-md border border-border-default bg-surface-base text-ink-secondary hover:text-gold-bright active:scale-95 disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(g.id)}
            aria-label={`移出${g.name}`}
            title="移出编队"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-md border border-[#612525] bg-[#301616] text-cinnabar-bright hover:border-[#F87171] active:scale-95"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Equipment Dropdown Row with Original Sprites & Duplicate-Owner Warnings */}
      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border-subtle/80 pt-2.5 text-[11px]">
        <ThemedSelect
          ariaLabel={`${g.name}武器`}
          size="xs"
          prefix={member.slot.weaponId ? undefined : "武器："}
          value={member.slot.weaponId != null ? String(member.slot.weaponId) : ""}
          options={[
            { value: "", label: "无武器" },
            ...weapons.map((w) => ({
              value: String(w.id),
              label: w.name,
              badge: ownerHint(w.id, `+${w.strBonus}武`),
              iconSrc: w.iconUrl,
            })),
          ]}
          onChange={(val) => onEquipChange(g.id, "weaponId", val ? Number(val) : null)}
          className="w-full"
          menuMinWidth={230}
        />

        <ThemedSelect
          ariaLabel={`${g.name}坐骑`}
          size="xs"
          prefix={member.slot.horseId ? undefined : "坐骑："}
          value={member.slot.horseId != null ? String(member.slot.horseId) : ""}
          options={[
            { value: "", label: "无坐骑" },
            ...horses.map((h) => ({
              value: String(h.id),
              label: h.name,
              badge: ownerHint(h.id, `+${h.speedBonus}速`),
              iconSrc: h.iconUrl,
            })),
          ]}
          onChange={(val) => onEquipChange(g.id, "horseId", val ? Number(val) : null)}
          className="w-full"
          menuMinWidth={215}
        />

        <ThemedSelect
          ariaLabel={`${g.name}书籍`}
          size="xs"
          prefix={member.slot.bookId ? undefined : "书籍："}
          value={member.slot.bookId != null ? String(member.slot.bookId) : ""}
          options={[
            { value: "", label: "无书籍" },
            ...books.map((b) => ({
              value: String(b.id),
              label: b.name,
              badge: ownerHint(
                b.id,
                b.intBonus > 0
                  ? `+${b.intBonus}智`
                  : b.hpBonus > 0
                    ? `+${b.hpBonus}体`
                    : `+${b.mpBonus}技`
              ),
              iconSrc: b.iconUrl,
            })),
          ]}
          onChange={(val) => onEquipChange(g.id, "bookId", val ? Number(val) : null)}
          className="w-full"
          align="right"
          menuMinWidth={225}
        />
      </div>
    </div>
  );
}
