import { useCallback, useEffect, useState } from "react";

export type PlatformOverride = "auto" | "desktop" | "mobile";
export type ScreenOrientationKind = "portrait" | "landscape";

const MOBILE_BREAKPOINT = 840;
// Portrait tablets (Surface Go 1/2/3/4 portrait 800-853px, iPad Mini/Air portrait 768-834px)
// automatically rotate into the thumb-friendly portrait shell, and rotate back into the
// wide desktop workbench when turned landscape.
const PORTRAIT_TABLET_MAX_WIDTH = 1024;
// Surface Go landscape (1200x800 / 1280x853) benefits from a compact collapsed left rail.
const COMPACT_LANDSCAPE_MAX_WIDTH = 1320;
const TOUCH_PREF_KEY = "tianjige_touch_mode";

function detectHardwareTouch(): boolean {
  if (typeof window === "undefined") return false;
  const coarsePointer =
    typeof window.matchMedia === "function" &&
    (window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(any-pointer: coarse)").matches);
  const touchPoints =
    typeof navigator !== "undefined" && (navigator.maxTouchPoints ?? 0) > 0;
  return coarsePointer || touchPoints;
}

function readViewport() {
  if (typeof window === "undefined") {
    return { width: 1280, height: 800 };
  }
  return { width: window.innerWidth, height: window.innerHeight };
}

function readStoredTouchOverride(): boolean | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOUCH_PREF_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    // Ignore storage errors
  }
  return null;
}

export function usePlatformLayout(nativePlatform: "desktop" | "mobile" = "desktop") {
  const [override, setOverride] = useState<PlatformOverride>("auto");
  const [viewport, setViewport] = useState(readViewport);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(detectHardwareTouch);
  const [touchOverride, setTouchOverride] = useState<boolean | null>(
    readStoredTouchOverride
  );

  useEffect(() => {
    let rafId: number | null = null;
    const syncViewport = () => {
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setViewport(readViewport());
      });
    };

    const onOrientationChange = () => {
      syncViewport();
      // Windows/Android WebView sometimes settles final rotated dimensions a frame later
      window.setTimeout(syncViewport, 120);
    };

    window.addEventListener("resize", syncViewport);
    window.addEventListener("orientationchange", onOrientationChange);
    const screenOrientation = window.screen?.orientation;
    screenOrientation?.addEventListener?.("change", onOrientationChange);

    // Watch pointer type changes (e.g. detaching/attaching Surface Go Type Cover)
    const coarseMql =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(pointer: coarse)")
        : null;
    const onPointerMediaChange = () => setIsTouchDevice(detectHardwareTouch());
    coarseMql?.addEventListener?.("change", onPointerMediaChange);

    // Upgrade detection immediately if the user actually touches the screen
    const onFirstTouch = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        setIsTouchDevice(true);
      }
    };
    window.addEventListener("pointerdown", onFirstTouch, { passive: true });

    return () => {
      if (rafId != null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncViewport);
      window.removeEventListener("orientationchange", onOrientationChange);
      screenOrientation?.removeEventListener?.("change", onOrientationChange);
      coarseMql?.removeEventListener?.("change", onPointerMediaChange);
      window.removeEventListener("pointerdown", onFirstTouch);
    };
  }, []);

  const isPortrait = viewport.height > viewport.width;
  const orientation: ScreenOrientationKind = isPortrait ? "portrait" : "landscape";

  // Surface Go / tablet portrait rotates automatically to MobileShell; landscape uses DesktopShell
  const isPortraitTablet = isPortrait && viewport.width < PORTRAIT_TABLET_MAX_WIDTH;
  const canSwitchToDesktop = viewport.width >= MOBILE_BREAKPOINT && !isPortraitTablet;

  const detectedIsMobile = viewport.width < MOBILE_BREAKPOINT || isPortraitTablet;

  const isMobile =
    override === "auto"
      ? detectedIsMobile
      : override === "mobile" || !canSwitchToDesktop;

  // Phone-bezel simulation only when desktop user manually previews Mobile on a wide landscape monitor
  const isSimulatedMobileFrame =
    nativePlatform !== "mobile" && override === "mobile" && canSwitchToDesktop;

  // Compact landscape (e.g., Surface Go 10.5" 1200x800 or 1280x853) auto-collapses left rail
  const isCompactLandscape =
    !isMobile && viewport.width <= COMPACT_LANDSCAPE_MAX_WIDTH;

  const touchMode =
    nativePlatform === "mobile"
      ? true
      : touchOverride !== null
        ? touchOverride
        : isTouchDevice;

  const setTouchMode = useCallback((next: boolean) => {
    setTouchOverride(next);
    try {
      window.localStorage.setItem(TOUCH_PREF_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Expose touch mode on <html data-touch="..."> so CSS can scale touch ergonomics cleanly
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.touch = touchMode ? "true" : "false";
    document.documentElement.dataset.orientation = orientation;
  }, [touchMode, orientation]);

  return {
    isMobile,
    override,
    setOverride,
    isSimulatedMobileFrame,
    canSwitchToDesktop,
    orientation,
    isPortrait,
    isCompactLandscape,
    isTouchDevice,
    touchMode,
    setTouchMode,
  };
}
