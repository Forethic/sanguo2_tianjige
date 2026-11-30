import { useEffect, type ReactNode } from "react";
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
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`${contained ? "absolute" : "fixed"} inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-[2px]`}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxHeightClass} flex flex-col rounded-t-xl border-t border-[#C8A355]/50 bg-[#221C17] shadow-2xl pb-safe`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2.5 pb-1">
          <div className="h-1 w-10 rounded-full bg-[#5C4C3A]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#3A2F24] px-4 pb-3 pt-1">
          <div className="min-w-0">
            <h3 className="truncate font-serif-cn text-base font-bold text-[#E8C982]">
              {title}
            </h3>
            {subtitle && (
              <p className="truncate text-xs text-[#A89E8C]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#4A3B2C] bg-[#2B241E] text-[#A89E8C] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
      </div>
    </div>
  );
}
