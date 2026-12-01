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

  // Any wide screen (Desktop, iPad / Android tablet >= 840px) can use the full workbench
  const canSwitchToDesktop = viewportWidth >= MOBILE_BREAKPOINT;

  const detectedIsMobile = !canSwitchToDesktop;

  const isMobile =
    override === "auto"
      ? detectedIsMobile
      : override === "mobile" || !canSwitchToDesktop;

  // Phone-bezel simulation only when desktop user manually previews Mobile on a wide monitor
  const isSimulatedMobileFrame =
    nativePlatform !== "mobile" && override === "mobile" && canSwitchToDesktop;

  return {
    isMobile,
    override,
    setOverride,
    isSimulatedMobileFrame,
    canSwitchToDesktop,
  };
}
