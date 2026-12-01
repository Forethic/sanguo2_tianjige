import { useEffect, useRef, type RefObject } from "react";

/**
 * Unified modal + Android/mobile back-gesture stack.
 *
 * Every BottomSheet, ConfirmDialog, CommandPalette, and Drawer registers here.
 * On Android WebView (Tauri v2), edge-swipe Back invokes `history.back()` -> `popstate`.
 * Pushing a synthetic history entry per open modal ensures swiping back closes ONLY
 * the topmost modal/sheet instead of exiting the application.
 */
interface ModalEntry {
  token: symbol;
  onClose: () => void;
  closedByPopstate: boolean;
}

const modalStack: ModalEntry[] = [];
let programmaticBackCount = 0;
let rootBackHandler: (() => "rearm" | "exit-window" | "allow-exit") | null = null;
let popstateBound = false;

function ensurePopstateListener() {
  if (popstateBound || typeof window === "undefined") return;
  popstateBound = true;

  window.addEventListener("popstate", () => {
    if (programmaticBackCount > 0) {
      programmaticBackCount--;
      return;
    }

    // 1. If any modal / BottomSheet / Dialog is open, dismiss ONLY the topmost one
    const top = modalStack[modalStack.length - 1];
    if (top) {
      top.closedByPopstate = true;
      top.onClose();
      return;
    }

    // 2. Otherwise delegate to root mobile back handler.
    // Returning "rearm" re-pushes the guard immediately (e.g. switched tab back to home).
    // Returning "exit-window" leaves history at root for 2s so a second Android swipe exits natively,
    // then auto-rearms if the user stays in the app.
    if (rootBackHandler) {
      const action = rootBackHandler();
      if (action === "rearm") {
        try {
          window.history.pushState({ tianjigeRootGuard: true }, "");
        } catch {
          // Ignore in restricted contexts
        }
      } else if (action === "exit-window") {
        if (rearmTimer != null) window.clearTimeout(rearmTimer);
        rearmTimer = window.setTimeout(() => {
          rearmTimer = null;
          if (rootBackHandler && modalStack.length === 0) {
            const st = window.history.state as Record<string, unknown> | null;
            if (!st?.tianjigeRootGuard) {
              try {
                window.history.pushState({ tianjigeRootGuard: true }, "");
              } catch {
                // Ignore
              }
            }
          }
        }, 2000);
      }
    }
  });
}

let rearmTimer: number | null = null;

/**
 * Arms a single root history guard on mobile so back-swiping at root level
 * returns to the main tab or gives a 2s window for a second back swipe to exit.
 */
export function useMobileRootBackGuard(
  enabled: boolean,
  onRootBack: () => "rearm" | "exit-window" | "allow-exit"
) {
  const cbRef = useRef(onRootBack);
  cbRef.current = onRootBack;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    ensurePopstateListener();

    // Push a single guard state if not already armed
    const st = window.history.state as Record<string, unknown> | null;
    if (!st?.tianjigeRootGuard) {
      try {
        window.history.pushState({ tianjigeRootGuard: true }, "");
      } catch {
        // Ignore
      }
    }

    const handler = () => cbRef.current();
    rootBackHandler = handler;
    return () => {
      if (rootBackHandler === handler) {
        rootBackHandler = null;
      }
    };
  }, [enabled]);
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export function useAccessibleModal(
  open: boolean,
  onClose: () => void,
  containerRef: RefObject<HTMLElement | null>,
  initialFocusRef?: RefObject<HTMLElement | null>
) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    ensurePopstateListener();

    const token = Symbol("modal");
    const entry: ModalEntry = {
      token,
      onClose: () => onCloseRef.current(),
      closedByPopstate: false,
    };
    modalStack.push(entry);

    // Push synthetic history state so Android back-swipe closes this modal instead of the app
    let pushedHistory = false;
    try {
      window.history.pushState({ tianjigeModal: modalStack.length }, "");
      pushedHistory = true;
    } catch {
      pushedHistory = false;
    }

    const previouslyFocused = document.activeElement as HTMLElement | null;

    const focusTimer = window.setTimeout(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else {
        const first =
          containerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
        first?.focus();
      }
    }, 10);

    const onKeyDown = (e: KeyboardEvent) => {
      const currentTop = modalStack[modalStack.length - 1];
      if (!currentTop || currentTop.token !== token) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && containerRef.current) {
        const focusables = Array.from(
          containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown, true);
      const idx = modalStack.findIndex((m) => m.token === token);
      if (idx >= 0) modalStack.splice(idx, 1);

      // Clean up synthetic history entry if dismissed via UI button/backdrop/Escape (not popstate)
      if (pushedHistory && !entry.closedByPopstate) {
        programmaticBackCount++;
        try {
          window.history.back();
        } catch {
          programmaticBackCount = Math.max(0, programmaticBackCount - 1);
        }
      }

      previouslyFocused?.focus?.();
    };
  }, [open, containerRef, initialFocusRef]);
}
