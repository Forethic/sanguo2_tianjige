import { useId } from "react";
import { createPortal } from "react-dom";
import { Plus, Trash2, Copy, RotateCcw, UserPlus, Wand2 } from "lucide-react";
import type {
  FormationInfo,
  General,
  ItemInfo,
  SquadAnalysis,
} from "../../types/encyclopedia";
import { BottomSheet } from "../common/BottomSheet";
import { EmptyState } from "../common/EmptyState";
import { useMobilePortalContainer } from "../common/PortalContext";
import { ThemedSelect } from "../common/ThemedSelect";
import { SynergyCard, SynergyRing } from "./SynergyCard";
import {
  SLOT_NUMERALS,
  SLOT_ROLES,
  SquadMemberCard,
  type EquipField,
} from "./SquadMemberCard";
import { RecruitPoolPanel } from "./RecruitPoolPanel";

interface SquadMobileViewProps {
  squads: SquadAnalysis[];
  activeAnalysis: SquadAnalysis | null;
  generals: General[];
  weapons: ItemInfo[];
  horses: ItemInfo[];
  books: ItemInfo[];
  formations: FormationInfo[];
  memberIds: Set<number>;
  equippedOwners: Map<number, string>;
  recruitTag: string;
  nameDraft: string;
  notesDraft: string;
  isSimulatedFrame: boolean;
  recruitOpen: boolean;
  equipGeneralId: number | null;
  onSelectSquad: (id: string) => void;
  onCreateSquad: () => void;
  onDuplicateSquad: () => void;
  onAutoEquip: () => void;
  onRequestDeleteSquad: (id: string) => void;
  onRequestResetDefaults: () => void;
  onSetRecruitOpen: (open: boolean) => void;
  onSetRecruitTag: (tag: string) => void;
  onFilterByGapTag: (tag: string) => void;
  onSetEquipGeneralId: (id: number | null) => void;
  onInspectGeneral: (general: General) => void;
  onCompositionStart: () => void;
  onNameCompositionEnd: (val: string) => void;
  onNotesCompositionEnd: (val: string) => void;
  onNameChange: (val: string) => void;
  onNotesChange: (val: string) => void;
  onBlurDrafts: () => void;
  onFormationChange: (formationId: number | null) => void;
  onToggleMember: (general: General) => void;
  onSetLeader: (generalId: number) => void;
  onMoveMember: (generalId: number, delta: -1 | 1) => void;
  onRemoveMember: (generalId: number) => void;
  onEquipChange: (generalId: number, field: EquipField, itemId: number | null) => void;
}

export function SquadMobileView({
  squads,
  activeAnalysis,
  generals,
  weapons,
  horses,
  books,
  formations,
  memberIds,
  equippedOwners,
  recruitTag,
  nameDraft,
  notesDraft,
  isSimulatedFrame,
  recruitOpen,
  equipGeneralId,
  onSelectSquad,
  onCreateSquad,
  onDuplicateSquad,
  onAutoEquip,
  onRequestDeleteSquad,
  onRequestResetDefaults,
  onSetRecruitOpen,
  onSetRecruitTag,
  onFilterByGapTag,
  onSetEquipGeneralId,
  onInspectGeneral,
  onCompositionStart,
  onNameCompositionEnd,
  onNotesCompositionEnd,
  onNameChange,
  onNotesChange,
  onBlurDrafts,
  onFormationChange,
  onToggleMember,
  onSetLeader,
  onMoveMember,
  onRemoveMember,
  onEquipChange,
}: SquadMobileViewProps) {
  const equipIdPrefix = useId();
  const portalContainer = useMobilePortalContainer();

  const equipSlot =
    equipGeneralId != null
      ? activeAnalysis?.members.find((m) => m.general.id === equipGeneralId) ?? null
      : null;

  const fabElement = activeAnalysis && (
    <div
      className={`${
        isSimulatedFrame ? "absolute" : "fixed"
      } bottom-[76px] right-4 z-30`}
    >
      <button
        type="button"
        onClick={() => onSetRecruitOpen(true)}
        className="btn-cinnabar flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold shadow-xl"
      >
        <UserPlus className="h-4 w-4" aria-hidden="true" />
        征召武将 ({activeAnalysis.members.length}/5)
      </button>
    </div>
  );

  const emptySlotCount = activeAnalysis
    ? Math.max(0, 5 - activeAnalysis.members.length)
    : 0;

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
          onClick={onCreateSquad}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-dashed border-gold/65 bg-surface-card px-3 py-1.5 text-xs font-medium text-gold-bright"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" /> 新建
        </button>
        <button
          type="button"
          onClick={onRequestResetDefaults}
          aria-label="恢复默认编队"
          title="恢复默认编队"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border-default bg-surface-card px-2.5 py-1.5 text-xs text-ink-secondary"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> 恢复预设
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
                  value={nameDraft}
                  onCompositionStart={onCompositionStart}
                  onCompositionEnd={(e) => onNameCompositionEnd(e.currentTarget.value)}
                  onChange={(e) => onNameChange(e.target.value)}
                  onBlur={onBlurDrafts}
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
                  <span className="font-mono text-cinnabar-bright">
                    均武 {activeAnalysis.avgForce}
                  </span>
                  <span className="font-mono text-military-bright">
                    均智 {activeAnalysis.avgIntellect}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-ink-muted">预设阵法</span>
              <ThemedSelect
                ariaLabel="预设阵法"
                size="xs"
                value={
                  activeAnalysis.squad.formationId != null
                    ? String(activeAnalysis.squad.formationId)
                    : ""
                }
                options={formations.map((f) => ({
                  value: String(f.id),
                  label: f.name,
                  badge: f.group,
                }))}
                onChange={(val) => onFormationChange(val ? Number(val) : null)}
                align="right"
                menuMinWidth={172}
              />
            </div>

            <input
              type="text"
              aria-label="战术备注"
              value={notesDraft}
              onCompositionStart={onCompositionStart}
              onCompositionEnd={(e) => onNotesCompositionEnd(e.currentTarget.value)}
              onChange={(e) => onNotesChange(e.target.value)}
              onBlur={onBlurDrafts}
              placeholder="填写编队战术备注（如：伏兵推进、攻坚破阵...）"
              className="w-full rounded-md border border-border-subtle bg-surface-base/90 px-2.5 py-1.5 text-xs text-ink-secondary placeholder-ink-muted focus:border-gold focus:outline-none"
            />

            <SynergyCard
              analysis={activeAnalysis}
              compact
              activeRecruitTag={recruitTag}
              onFilterRecruitByTag={onFilterByGapTag}
            />
          </div>

          {/* 5-Slot Tactical Deck */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <span className="font-serif-cn text-sm font-bold text-gold-bright">
                五将阵位 ({activeAnalysis.members.length}/5)
              </span>
              {activeAnalysis.members.length > 0 && (
                <button
                  type="button"
                  onClick={onAutoEquip}
                  className="inline-flex items-center gap-1 rounded-md border border-gold/55 bg-surface-active px-2.5 py-1 text-[11px] font-semibold text-gold-bright active:scale-95"
                >
                  <Wand2 className="h-3 w-3" aria-hidden="true" />
                  一键智能配装
                </button>
              )}
            </div>

            {activeAnalysis.members.map((m, idx) => (
              <SquadMemberCard
                key={m.general.id}
                member={m}
                index={idx}
                totalMembers={activeAnalysis.members.length}
                isLeader={activeAnalysis.squad.leaderId === m.general.id}
                isMobile
                weapons={weapons}
                horses={horses}
                books={books}
                equippedOwners={equippedOwners}
                onInspectGeneral={onInspectGeneral}
                onSetLeader={onSetLeader}
                onMove={onMoveMember}
                onRemove={onRemoveMember}
                onEquipChange={onEquipChange}
                onOpenMobileEquip={onSetEquipGeneralId}
              />
            ))}

            {/* Interactive Empty Tactical Slots */}
            {Array.from({ length: emptySlotCount }).map((_, offset) => {
              const slotIdx = activeAnalysis.members.length + offset;
              return (
                <button
                  key={`empty-${slotIdx}`}
                  type="button"
                  onClick={() => onSetRecruitOpen(true)}
                  className="flex w-full items-center gap-3 rounded-xl border border-dashed border-border-default bg-surface-base/60 p-3 text-left transition-colors active:border-gold active:bg-surface-panel"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border-default bg-surface-card font-serif-cn text-xs font-bold text-ink-muted">
                    {SLOT_NUMERALS[slotIdx] ?? slotIdx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-ink-secondary">
                      {SLOT_ROLES[slotIdx] ?? "空阵位"} · 虚位以待
                    </div>
                    <div className="text-[11px] text-ink-muted">
                      点击征召名将补入此阵位
                    </div>
                  </div>
                  <Plus className="h-4 w-4 text-gold" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onDuplicateSquad}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border-default bg-surface-card py-2 text-xs font-medium text-ink-secondary"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" /> 复制编队
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteSquad(activeAnalysis.squad.id)}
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
          onAction={onCreateSquad}
        />
      )}

      {isSimulatedFrame && portalContainer
        ? createPortal(fabElement, portalContainer)
        : fabElement}

      <BottomSheet
        open={recruitOpen}
        onClose={() => onSetRecruitOpen(false)}
        title="征召名将入队"
        subtitle={`已编入 ${activeAnalysis?.members.length ?? 0}/5 位武将 · 点击头像查详情`}
        contained={isSimulatedFrame}
      >
        <RecruitPoolPanel
          generals={generals}
          memberIds={memberIds}
          isSquadFull={(activeAnalysis?.squad.members.length ?? 0) >= 5}
          selectedTag={recruitTag}
          onTagChange={onSetRecruitTag}
          onInspectGeneral={onInspectGeneral}
          onToggleMember={onToggleMember}
        />
      </BottomSheet>

      <BottomSheet
        open={equipSlot != null}
        onClose={() => onSetEquipGeneralId(null)}
        title={equipSlot ? `${equipSlot.general.name} · 神兵宝物配置` : "配置装备"}
        subtitle="实时演算装备武力/智力/速度/体技加成"
        contained={isSimulatedFrame}
      >
        {equipSlot && (
          <div className="space-y-3 text-xs">
            <div>
              <label
                htmlFor={`${equipIdPrefix}-weapon`}
                className="mb-1 block text-ink-secondary"
              >
                佩带武器
              </label>
              <ThemedSelect
                id={`${equipIdPrefix}-weapon`}
                ariaLabel="佩带武器"
                size="md"
                value={
                  equipSlot.slot.weaponId != null ? String(equipSlot.slot.weaponId) : ""
                }
                options={[
                  { value: "", label: "无武器" },
                  ...weapons.map((w) => ({
                    value: String(w.id),
                    label: w.name,
                    badge: `+${w.strBonus}武 · Lv.${w.reqLevel}`,
                    iconSrc: w.iconUrl,
                  })),
                ]}
                onChange={(val) =>
                  onEquipChange(equipSlot.general.id, "weaponId", val ? Number(val) : null)
                }
                className="w-full"
                menuMinWidth={260}
              />
            </div>
            <div>
              <label
                htmlFor={`${equipIdPrefix}-horse`}
                className="mb-1 block text-ink-secondary"
              >
                坐骑宝马
              </label>
              <ThemedSelect
                id={`${equipIdPrefix}-horse`}
                ariaLabel="坐骑宝马"
                size="md"
                value={
                  equipSlot.slot.horseId != null ? String(equipSlot.slot.horseId) : ""
                }
                options={[
                  { value: "", label: "无坐骑" },
                  ...horses.map((h) => ({
                    value: String(h.id),
                    label: h.name,
                    badge: `+${h.speedBonus}速 · Lv.${h.reqLevel}`,
                    iconSrc: h.iconUrl,
                  })),
                ]}
                onChange={(val) =>
                  onEquipChange(equipSlot.general.id, "horseId", val ? Number(val) : null)
                }
                className="w-full"
                menuMinWidth={260}
              />
            </div>
            <div>
              <label
                htmlFor={`${equipIdPrefix}-book`}
                className="mb-1 block text-ink-secondary"
              >
                研习书籍
              </label>
              <ThemedSelect
                id={`${equipIdPrefix}-book`}
                ariaLabel="研习书籍"
                size="md"
                value={equipSlot.slot.bookId != null ? String(equipSlot.slot.bookId) : ""}
                options={[
                  { value: "", label: "无书籍" },
                  ...books.map((b) => ({
                    value: String(b.id),
                    label: b.name,
                    badge: b.specialEffect,
                    iconSrc: b.iconUrl,
                  })),
                ]}
                onChange={(val) =>
                  onEquipChange(equipSlot.general.id, "bookId", val ? Number(val) : null)
                }
                className="w-full"
                menuMinWidth={260}
              />
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
