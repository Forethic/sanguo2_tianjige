import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useAccessibleModal } from "./modalStack";
import { useMobilePortalContainer } from "./PortalContext";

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
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const portalTarget = useMobilePortalContainer();

  // Touch drag-down on sheet header to dismiss smoothly
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const dragStartYRef = useRef<number | null>(null);

  useAccessibleModal(open, onClose, sheetRef, closeBtnRef);

  if (!open) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    dragStartYRef.current = e.touches[0]?.clientY ?? null;
    setDragOffsetY(0);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragStartYRef.current == null) return;
    const dy = (e.touches[0]?.clientY ?? 0) - dragStartYRef.current;
    if (dy > 0) {
      setDragOffsetY(dy);
    }
  };

  const handleTouchEnd = () => {
    if (dragOffsetY > 75) {
      setDragOffsetY(0);
      dragStartYRef.current = null;
      onClose();
      return;
    }
    setDragOffsetY(0);
    dragStartYRef.current = null;
  };

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`${contained && portalTarget ? "absolute" : "fixed"} inset-0 z-50 flex flex-col justify-end bg-black/72 backdrop-blur-[3px] animate-fade-in`}
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: "none" }
            : undefined
        }
        className={`w-full ${maxHeightClass} flex flex-col rounded-t-2xl border-t border-gold/60 bg-gradient-to-b from-[#28211B] to-[#1E1914] shadow-[0_-12px_40px_rgba(0,0,0,0.65)] pb-safe animate-sheet-up`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="touch-none select-none"
        >
          <div className="flex justify-center pt-2.5 pb-1.5">
            <div className="h-1 w-11 rounded-full bg-[#685641]" />
          </div>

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
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3.5">
          {children}
        </div>
      </div>
    </div>
  );

  if (contained && portalTarget) {
    return createPortal(overlay, portalTarget);
  }
  return overlay;
}
