import { createContext, useContext } from "react";

/**
 * Provides the phone-frame DOM container when previewing Mobile UI inside Desktop,
 * allowing BottomSheets and floating buttons to portal outside scrollable <main>.
 */
export const MobilePortalContext = createContext<HTMLElement | null>(null);

export function useMobilePortalContainer(): HTMLElement | null {
  return useContext(MobilePortalContext);
}
