import { useRef } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { useAccessibleModal } from "./modalStack";
import { useMobilePortalContainer } from "./PortalContext";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  contained?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "确认",
  cancelLabel = "取消",
  destructive = true,
  contained = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const portalTarget = useMobilePortalContainer();

  useAccessibleModal(open, onCancel, boxRef, cancelRef);

  if (!open) return null;

  const dialog = (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={title}
      className={`${contained && portalTarget ? "absolute" : "fixed"} inset-0 z-[55] flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px] animate-fade-in`}
      onClick={onCancel}
    >
      <div
        ref={boxRef}
        className="w-full max-w-sm rounded-xl border border-gold/60 bg-[#231D18] p-5 shadow-2xl animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cinnabar/60 bg-cinnabar/20 text-cinnabar-bright">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-serif-cn text-base font-bold text-gold-bright">
              {title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="rounded-md border border-border-default bg-surface-card px-3.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-gold hover:text-ink-primary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={
              destructive
                ? "btn-cinnabar rounded-md px-3.5 py-1.5 text-xs font-bold"
                : "rounded-md border border-gold bg-surface-active px-3.5 py-1.5 text-xs font-bold text-gold-bright"
            }
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );

  if (contained && portalTarget) {
    return createPortal(dialog, portalTarget);
  }
  return dialog;
}
