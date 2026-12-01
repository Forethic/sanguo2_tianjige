import { useRef, useState } from "react";
import { X, ExternalLink, UserPlus, UserMinus } from "lucide-react";
import type {
  General,
  SkillCategory,
  SkillMaster,
} from "../../types/encyclopedia";
import { tianjigeApi } from "../../services/api";
import { BottomSheet } from "../common/BottomSheet";
import { useAccessibleModal } from "../common/modalStack";
import { GeneralDetailContent } from "../generals/GeneralDetailContent";
import {
  SkillLookupModal,
  type SkillLookupTarget,
} from "../generals/SkillLookupModal";

interface SquadGeneralDrawerProps {
  general: General | null;
  allGenerals: General[];
  inSquad: boolean;
  isSquadFull: boolean;
  isMobile: boolean;
  isSimulatedFrame: boolean;
  onClose: () => void;
  onSelectGeneral: (general: General) => void;
  onToggleMember: (general: General) => void;
  onJumpToGeneralsPage?: (generalId: number) => void;
}

export function SquadGeneralDrawer({
  general,
  allGenerals,
  inSquad,
  isSquadFull,
  isMobile,
  isSimulatedFrame,
  onClose,
  onSelectGeneral,
  onToggleMember,
  onJumpToGeneralsPage,
}: SquadGeneralDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const [lookupTarget, setLookupTarget] = useState<SkillLookupTarget | null>(null);
  const [lookupMasters, setLookupMasters] = useState<SkillMaster[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const lookupReqId = useRef(0);

  useAccessibleModal(
    !isMobile && general != null && lookupTarget == null,
    onClose,
    drawerRef,
    closeBtnRef
  );

  const handleInspectSkill = async (skillName: string, category: SkillCategory) => {
    const reqId = ++lookupReqId.current;
    setLookupTarget({ name: skillName, category });
    setLookupMasters([]);
    setLookupLoading(true);
    try {
      const list = await tianjigeApi.getSkillMasters(skillName, category);
      if (lookupReqId.current === reqId) setLookupMasters(list);
    } catch {
      if (lookupReqId.current === reqId) setLookupMasters([]);
    } finally {
      if (lookupReqId.current === reqId) setLookupLoading(false);
    }
  };

  const handleSelectFromLookup = (generalId: number) => {
    const found = allGenerals.find((g) => g.id === generalId);
    if (found) {
      setLookupTarget(null);
      onSelectGeneral(found);
    }
  };

  const actionButtons = general && (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={!inSquad && isSquadFull}
        onClick={() => onToggleMember(general)}
        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
          inSquad
            ? "border border-cinnabar/70 bg-cinnabar/28 text-cinnabar-bright hover:bg-cinnabar/40"
            : isSquadFull
              ? "cursor-not-allowed border border-border-subtle bg-surface-base text-ink-muted"
              : "btn-cinnabar"
        }`}
      >
        {inSquad ? (
          <>
            <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
            移出当前编队
          </>
        ) : isSquadFull ? (
          "当前编队已满 (5/5)"
        ) : (
          <>
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            征召「{general.name}」入队
          </>
        )}
      </button>

      {onJumpToGeneralsPage && (
        <button
          type="button"
          onClick={() => {
            onClose();
            onJumpToGeneralsPage(general.id);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-border-default bg-surface-card px-3 py-2 text-xs font-medium text-gold-bright hover:border-gold"
        >
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          图鉴页
        </button>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <>
        <BottomSheet
          open={general != null}
          onClose={() => {
            setLookupTarget(null);
            onClose();
          }}
          title={general ? `${general.name} · 武将档案` : "武将档案"}
          subtitle={
            general
              ? `${general.sealTier} · ${general.rating.grade} (${general.rating.overallScore}分)`
              : undefined
          }
          maxHeightClass="max-h-[90%]"
          contained={isSimulatedFrame}
        >
          {general && (
            <div className="space-y-3">
              {actionButtons}
              <GeneralDetailContent
                general={general}
                allGenerals={allGenerals}
                compactRadar
                onInspectSkill={handleInspectSkill}
              />
            </div>
          )}
        </BottomSheet>

        <SkillLookupModal
          target={lookupTarget}
          masters={lookupMasters}
          loading={lookupLoading}
          isMobile
          isSimulatedFrame={isSimulatedFrame}
          onClose={() => setLookupTarget(null)}
          onSelectGeneral={handleSelectFromLookup}
        />
      </>
    );
  }

  if (!general) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${general.name} 武将详情`}
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={() => {
        setLookupTarget(null);
        onClose();
      }}
    >
      <div
        ref={drawerRef}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden border-l border-gold/55 bg-[#191410] shadow-[-16px_0_48px_rgba(0,0,0,0.75)]"
      >
        {/* Sticky Drawer Header */}
        <div className="shrink-0 space-y-2.5 border-b border-border-subtle bg-[#1D1712] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif-cn text-base font-bold text-gold-bright">
                {general.name} · 武将详情检视
              </h2>
              <p className="text-[11px] text-ink-muted">
                不离开编队沙盘，查阅六维雷达与 1–40 级习技
              </p>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setLookupTarget(null);
                onClose();
              }}
              aria-label="关闭武将详情"
              className="rounded-md border border-border-default bg-surface-card p-1.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {actionButtons}
        </div>

        {/* Scrollable General Profile */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <GeneralDetailContent
            general={general}
            allGenerals={allGenerals}
            onInspectSkill={handleInspectSkill}
          />
        </div>

        {/* In-Drawer Skill Reverse Lookup */}
        <SkillLookupModal
          target={lookupTarget}
          masters={lookupMasters}
          loading={lookupLoading}
          isMobile={false}
          isSimulatedFrame={false}
          onClose={() => setLookupTarget(null)}
          onSelectGeneral={handleSelectFromLookup}
        />
      </div>
    </div>
  );
}
