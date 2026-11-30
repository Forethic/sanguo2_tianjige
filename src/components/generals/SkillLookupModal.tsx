import { useRef } from "react";
import { X } from "lucide-react";
import type { SkillCategory, SkillMaster } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { SealBadge } from "../common/SealBadge";
import { BottomSheet } from "../common/BottomSheet";
import { useAccessibleModal } from "../common/modalStack";

export interface SkillLookupTarget {
  name: string;
  category: SkillCategory;
}

interface SkillLookupModalProps {
  target: SkillLookupTarget | null;
  masters: SkillMaster[];
  loading: boolean;
  isMobile: boolean;
  isSimulatedFrame: boolean;
  onClose: () => void;
  onSelectGeneral: (generalId: number) => void;
}

export function SkillLookupModal({
  target,
  masters,
  loading,
  isMobile,
  isSimulatedFrame,
  onClose,
  onSelectGeneral,
}: SkillLookupModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useAccessibleModal(!isMobile && target != null, onClose, overlayRef, closeBtnRef);

  const categoryLabel =
    target?.category === "general" ? "武将技" : "军师技";

  const listBody = loading ? (
    <div className="space-y-2 py-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-lg bg-surface-card/70" />
      ))}
    </div>
  ) : masters.length === 0 ? (
    <div className="py-8 text-center text-xs text-ink-muted">
      暂无武将习得此{categoryLabel}
    </div>
  ) : (
    <div className="space-y-2">
      {masters.map((m) => (
        <button
          key={`${m.generalId}-${m.learnLevel}`}
          type="button"
          onClick={() => onSelectGeneral(m.generalId)}
          className="card-surface-interactive flex w-full items-center gap-2.5 rounded-lg p-2.5 text-left"
        >
          <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-serif-cn text-sm font-bold text-ink-primary">
                {m.generalName}
              </span>
              <SealBadge tier={m.sealTier} size="xs" />
            </div>
            <div className="font-mono text-[11px] text-ink-secondary">
              武 {m.baseForce} · 智 {m.baseIntellect} · {m.potentialTier}
            </div>
          </div>
          <span className="rounded-md bg-surface-active px-2 py-0.5 font-mono text-xs font-bold text-gold-bright">
            Lv.{m.learnLevel}
          </span>
        </button>
      ))}
    </div>
  );

  if (isMobile) {
    return (
      <BottomSheet
        open={target != null}
        onClose={onClose}
        title={target ? `「${target.name}」习得名册` : "习得名册"}
        subtitle={
          loading
            ? "正在检索习得名册..."
            : `${categoryLabel} · 共 ${masters.length} 位武将可习得此技`
        }
        contained={isSimulatedFrame}
      >
        {listBody}
      </BottomSheet>
    );
  }

  if (!target) return null;

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={`「${target.name}」习得名册`}
      className="absolute inset-0 z-20 flex flex-col bg-[#18130F]/98 p-4 animate-fade-in"
    >
      <div className="flex items-center justify-between border-b border-border-subtle pb-3">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="font-serif-cn text-base font-bold text-gold-bright">
              「{target.name}」习得名册
            </h3>
            <span className="rounded bg-surface-card px-1.5 py-0.5 text-[10px] text-ink-secondary">
              {categoryLabel}
            </span>
          </div>
          <p className="text-xs text-ink-secondary">
            {loading
              ? "正在检索习得名册..."
              : `共 ${masters.length} 位武将可习得 · 点击直达档案`}
          </p>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          aria-label="关闭习得名册"
          onClick={onClose}
          className="rounded-md border border-border-default bg-surface-card p-1.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto">{listBody}</div>
    </div>
  );
}
