import { useEffect, useState } from "react";

export type PlatformOverride = "auto" | "desktop" | "mobile";

const MOBILE_BREAKPOINT = 840;

export function usePlatformLayout(nativePlatform: "desktop" | "mobile" = "desktop") {
  const [override, setOverride] = useState<PlatformOverride>("auto");
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const detectedIsMobile =
    nativePlatform === "mobile" || viewportWidth < MOBILE_BREAKPOINT;

  const isMobile =
    override === "auto" ? detectedIsMobile : override === "mobile";

  // When a desktop user manually toggles Mobile preview on a wide monitor,
  // frame it cleanly inside a phone-proportioned container.
  const isSimulatedMobileFrame =
    override === "mobile" && viewportWidth >= MOBILE_BREAKPOINT;

  return {
    isMobile,
    override,
    setOverride,
    detectedIsMobile,
    isSimulatedMobileFrame,
    viewportWidth,
  };
}
