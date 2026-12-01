import { Crown, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import type { ItemInfo, SquadMemberResolved } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { ThemedSelect } from "../common/ThemedSelect";

const SLOT_NUMERALS = ["壹", "贰", "叁", "肆", "伍"];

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
  onSetLeader: (generalId: number) => void;
  onMove: (generalId: number, delta: -1 | 1) => void;
  onRemove: (generalId: number) => void;
  onEquipChange: (generalId: number, field: EquipField, itemId: number | null) => void;
  onOpenMobileEquip?: (generalId: number) => void;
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
  onSetLeader,
  onMove,
  onRemove,
  onEquipChange,
  onOpenMobileEquip,
}: SquadMemberCardProps) {
  const g = member.general;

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
          <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" highlight={isLeader} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-serif-cn text-base font-bold text-ink-primary">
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
          </div>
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
      className={`rounded-xl p-3.5 ${
        isLeader ? "card-surface-active ornate-frame" : "card-surface"
      }`}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-gold/40 bg-surface-base font-serif-cn text-xs font-bold text-gold-bright">
          {SLOT_NUMERALS[index] ?? index + 1}
        </span>
        <GeneralAvatar src={g.avatarUrl} name={g.name} size="md" highlight={isLeader} />
        <div className="min-w-[160px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif-cn text-base font-bold text-ink-primary">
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
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onSetLeader(g.id)}
            aria-label={`设${g.name}为主将`}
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
            disabled={index === 0}
            onClick={() => onMove(g.id, -1)}
            aria-label={`上移${g.name}阵位`}
            title="上移阵位"
            className="rounded-md border border-border-default bg-surface-base p-1.5 text-ink-secondary hover:text-gold-bright disabled:opacity-30"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalMembers - 1}
            onClick={() => onMove(g.id, 1)}
            aria-label={`下移${g.name}阵位`}
            title="下移阵位"
            className="rounded-md border border-border-default bg-surface-base p-1.5 text-ink-secondary hover:text-gold-bright disabled:opacity-30"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(g.id)}
            aria-label={`移出${g.name}`}
            title="移出编队"
            className="rounded-md border border-[#612525] bg-[#301616] p-1.5 text-cinnabar-bright hover:border-[#F87171]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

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
              badge: `+${w.strBonus}武`,
              iconSrc: w.iconUrl,
            })),
          ]}
          onChange={(val) => onEquipChange(g.id, "weaponId", val ? Number(val) : null)}
          className="w-full"
          menuMinWidth={210}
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
              badge: `+${h.speedBonus}速`,
              iconSrc: h.iconUrl,
            })),
          ]}
          onChange={(val) => onEquipChange(g.id, "horseId", val ? Number(val) : null)}
          className="w-full"
          menuMinWidth={200}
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
              badge: b.intBonus > 0 ? `+${b.intBonus}智` : b.hpBonus > 0 ? `+${b.hpBonus}体` : `+${b.mpBonus}技`,
              iconSrc: b.iconUrl,
            })),
          ]}
          onChange={(val) => onEquipChange(g.id, "bookId", val ? Number(val) : null)}
          className="w-full"
          align="right"
          menuMinWidth={210}
        />
      </div>
    </div>
  );
}
