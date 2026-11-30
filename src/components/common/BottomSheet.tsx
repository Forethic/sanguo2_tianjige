import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxHeightClass?: string;
  contained?: boolean;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxHeightClass = "max-h-[86%]",
  contained = false,
}: BottomSheetProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`${contained ? "absolute" : "fixed"} inset-0 z-50 flex flex-col justify-end bg-black/72 backdrop-blur-[3px] animate-fade-in`}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxHeightClass} flex flex-col rounded-t-2xl border-t border-gold/60 bg-gradient-to-b from-[#28211B] to-[#1E1914] shadow-[0_-12px_40px_rgba(0,0,0,0.65)] pb-safe animate-sheet-up`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5 pb-1.5">
          <div className="h-1 w-11 rounded-full bg-[#685641]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-4 pb-3 pt-1">
          <div className="min-w-0 pr-2">
            <h2 className="truncate font-serif-cn text-base font-bold tracking-wide text-gold-bright">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-ink-secondary">
                {subtitle}
              </p>
            )}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="关闭抽屉"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-default bg-surface-elevated text-ink-secondary transition-colors hover:border-gold hover:text-gold-bright active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5">{children}</div>
      </div>
    </div>
  );
}
