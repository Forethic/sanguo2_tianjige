import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { useMobilePortalContainer } from "./PortalContext";

export interface SelectOption {
  value: string;
  label: string;
  badge?: string;
  iconSrc?: string;
}

interface ThemedSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  prefix?: string;
  placeholder?: string;
  size?: "xs" | "sm" | "md";
  className?: string;
  menuMinWidth?: number;
  align?: "left" | "right";
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export function ThemedSelect({
  id,
  ariaLabel,
  value,
  options,
  onChange,
  prefix,
  placeholder = "请选择...",
  size = "sm",
  className = "",
  menuMinWidth = 152,
  align = "left",
}: ThemedSelectProps) {
  const autoId = useId();
  const listboxId = `${autoId}-listbox`;
  const portalTarget = useMobilePortalContainer();

  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();

    // If portaling inside a simulated mobile frame, coordinates are relative to that frame
    const hostRect = portalTarget
      ? portalTarget.getBoundingClientRect()
      : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

    const relTop = rect.top - hostRect.top;
    const relBottom = rect.bottom - hostRect.top;
    const relLeft = rect.left - hostRect.left;
    const relRight = rect.right - hostRect.left;

    const spaceBelow = hostRect.height - relBottom - 10;
    const spaceAbove = relTop - 10;
    const openUpward = spaceBelow < 180 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(
      120,
      Math.min(272, openUpward ? spaceAbove : spaceBelow)
    );

    const width = Math.min(
      hostRect.width - 16,
      Math.max(rect.width, menuMinWidth)
    );

    let left = align === "right" ? relRight - width : relLeft;
    left = Math.max(8, Math.min(left, hostRect.width - width - 8));

    setCoords({
      top: openUpward ? relTop - 5 : relBottom + 5,
      left,
      width,
      maxHeight,
      openUpward,
    });
  }, [portalTarget, menuMinWidth, align]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    setActiveIdx(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % Math.max(1, options.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx(
          (i) => (i - 1 + Math.max(1, options.length)) % Math.max(1, options.length)
        );
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveIdx(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveIdx(Math.max(0, options.length - 1));
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const opt = options[activeIdx];
        if (opt) {
          onChange(opt.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };

    const onScrollOrResize = () => updatePosition();

    window.addEventListener("mousedown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      window.removeEventListener("mousedown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open, options, activeIdx, onChange, updatePosition]);

  // Keep highlighted option scrolled into view
  useEffect(() => {
    if (!open || !menuRef.current) return;
    const activeEl = menuRef.current.querySelector<HTMLElement>(
      `[data-option-idx="${activeIdx}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [open, activeIdx]);

  const sizeClass =
    size === "xs"
      ? "px-2 py-1 text-[11px] rounded-md gap-1.5"
      : size === "md"
        ? "px-3 py-2 text-xs rounded-lg gap-2"
        : "px-2.5 py-1.5 text-xs rounded-md gap-1.5";

  const portalHost = portalTarget ?? (typeof document !== "undefined" ? document.body : null);

  const menu =
    open && coords && portalHost
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: portalTarget ? "absolute" : "fixed",
              left: `${coords.left}px`,
              top: `${coords.top}px`,
              width: `${coords.width}px`,
              maxHeight: `${coords.maxHeight}px`,
              transform: coords.openUpward ? "translateY(-100%)" : undefined,
            }}
            className="z-[80] overflow-y-auto rounded-lg border border-gold/65 bg-[#201A14]/98 p-1 shadow-[0_14px_38px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(236,208,139,0.12)] backdrop-blur-md animate-fade-in"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === activeIdx;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-option-idx={idx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`relative flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                    isSelected
                      ? "bg-gradient-to-r from-[#423120] to-[#312519] font-semibold text-gold-bright"
                      : isHighlighted
                        ? "bg-surface-elevated text-ink-primary"
                        : "text-ink-secondary hover:bg-surface-elevated hover:text-ink-primary"
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-cinnabar"
                    />
                  )}
                  {opt.iconSrc && (
                    <img
                      src={opt.iconSrc}
                      alt=""
                      loading="lazy"
                      className="h-5 w-5 shrink-0 rounded-[3px] border border-border-subtle bg-[#15110E] object-contain"
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate">{opt.label}</span>
                  {opt.badge && (
                    <span className="shrink-0 font-mono text-[10px] text-gold/90">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-gold-bright"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>,
          portalHost
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`inline-flex items-center justify-between border font-medium transition-all focus:outline-none ${sizeClass} ${
          open
            ? "border-gold bg-surface-active text-gold-bright shadow-[0_0_0_1px_rgba(200,163,85,0.28)]"
            : "border-border-default bg-gradient-to-b from-[#261F19] to-[#1D1712] text-ink-primary hover:border-gold/70 hover:text-gold-bright"
        } ${className}`}
      >
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {selectedOption?.iconSrc && (
            <img
              src={selectedOption.iconSrc}
              alt=""
              className="h-4 w-4 shrink-0 rounded-[3px] border border-border-subtle bg-[#15110E] object-contain"
            />
          )}
          {prefix && (
            <span className="shrink-0 text-ink-muted font-normal">{prefix}</span>
          )}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-3.5 w-3.5 shrink-0 text-gold transition-transform duration-150 ${
            open ? "rotate-180 text-gold-bright" : ""
          }`}
        />
      </button>
      {menu}
    </>
  );
}
