import { useState, type ReactNode } from "react";
import {
  Crown,
  Users,
  BookOpen,
  Compass,
  Sword,
  Monitor,
  Search,
  Maximize2,
  Minimize2,
  Power,
} from "lucide-react";
import type { NavTab } from "../../types/encyclopedia";
import type { PlatformOverride } from "../../hooks/usePlatformLayout";
import { MobilePortalContext } from "../common/PortalContext";

interface MobileShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  squadCount: number;
  isSimulatedFrame: boolean;
  canSwitchToDesktop: boolean;
  onOverrideChange: (mode: PlatformOverride) => void;
  onOpenCommandPalette: () => void;
  isFullscreen: boolean;
  canControlFullscreen: boolean;
  canExitApp: boolean;
  onToggleFullscreen: () => void;
  onRequestExitApp: () => void;
  children: ReactNode;
}

const MOBILE_TABS: Array<{
  id: NavTab;
  label: string;
  title: string;
  icon: typeof Users;
}> = [
  { id: "campaigns", label: "征程", title: "君主征程", icon: Crown },
  { id: "generals", label: "武将", title: "武将图鉴", icon: Users },
  { id: "skills", label: "技谋", title: "技谋典籍", icon: BookOpen },
  { id: "tactics", label: "兵阵", title: "兵阵克制", icon: Compass },
  { id: "items", label: "宝物", title: "神兵宝物", icon: Sword },
];

export function MobileShell({
  activeTab,
  onTabChange,
  squadCount,
  isSimulatedFrame,
  canSwitchToDesktop,
  onOverrideChange,
  onOpenCommandPalette,
  isFullscreen,
  canControlFullscreen,
  canExitApp,
  onToggleFullscreen,
  onRequestExitApp,
  children,
}: MobileShellProps) {
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);
  const current = MOBILE_TABS.find((t) => t.id === activeTab) ?? MOBILE_TABS[0];

  const shellContent = (
    <div
      ref={setPortalEl}
      className="relative flex h-full w-full flex-col overflow-hidden wood-surface text-ink-primary"
    >
      {/* Mobile Compact Header */}
      <header className="pt-safe shrink-0 border-b border-border-subtle bg-[#17120E]/94 backdrop-blur-md">
        <div className="flex h-14 items-center justify-between px-3.5">
          <div className="flex items-center gap-2.5">
            <div className="cinnabar-seal flex h-8 w-8 items-center justify-center rounded-[4px]">
              <span className="font-serif-cn text-sm font-bold leading-none text-[#FAF0DC]">
                天
              </span>
            </div>
            <div>
              <h1 className="font-serif-cn text-base font-bold leading-tight tracking-wide text-gold-bright">
                {current.title}
              </h1>
              <div className="text-[10px] tracking-wider text-ink-muted">
                群英策 · 掌中典籍
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              aria-label="全局典籍检索"
              className="touch-target flex h-10 w-10 items-center justify-center rounded-lg border border-border-default bg-surface-card text-gold-bright active:scale-95"
            >
              <Search className="h-4 w-4" />
            </button>
            {(isSimulatedFrame || canSwitchToDesktop) && (
              <button
                type="button"
                onClick={() => onOverrideChange("auto")}
                className="touch-target inline-flex h-10 items-center gap-1 rounded-lg border border-border-default bg-surface-card px-2.5 text-xs font-medium text-gold-bright active:scale-95"
              >
                <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                <span>桌面版</span>
              </button>
            )}
            {canControlFullscreen && !isSimulatedFrame && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? "退出全屏" : "进入全屏"}
                title={isFullscreen ? "退出全屏" : "进入全屏"}
                className="touch-target flex h-10 w-10 items-center justify-center rounded-lg border border-border-default bg-surface-card text-gold-bright active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}
            {canExitApp && isFullscreen && !isSimulatedFrame && (
              <button
                type="button"
                onClick={onRequestExitApp}
                aria-label="退出程序"
                title="关闭天机阁"
                className="touch-target flex h-10 w-10 items-center justify-center rounded-lg border border-[#612525] bg-[#301616] text-cinnabar-bright active:scale-95"
              >
                <Power className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Scroll Viewport */}
      <MobilePortalContext.Provider value={portalEl}>
        <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </main>
      </MobilePortalContext.Provider>

      {/* Mobile Bottom 5-Tab Bar */}
      <nav
        aria-label="底部主导航"
        className="pb-safe shrink-0 border-t border-border-default/80 bg-[#16120E]/96 backdrop-blur-md"
      >
        <div className="grid h-15 grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors active:bg-surface-elevated ${
                  active ? "text-gold-bright" : "text-ink-muted"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-3.5 right-3.5 h-[2.5px] rounded-b bg-cinnabar shadow-[0_1px_6px_rgba(181,56,43,0.85)]"
                  />
                )}
                <div className="relative">
                  <Icon
                    aria-hidden="true"
                    className={`h-5 w-5 transition-transform ${
                      active ? "scale-105 text-gold-bright" : "text-ink-muted"
                    }`}
                  />
                  {tab.id === "campaigns" && squadCount > 0 && (
                    <span className="absolute -right-2.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cinnabar px-1 font-mono text-[9px] font-bold text-[#FAF0DC]">
                      {squadCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );

  if (isSimulatedFrame) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#100D0A] p-4">
        <div className="mb-3 flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-gold/45 bg-surface-card px-3 py-1.5 font-medium text-gold-bright">
            <span className="h-1.5 w-1.5 rounded-full bg-jade-bright" />
            手机端独立 UI 预览 (412 × 820)
          </span>
          <button
            type="button"
            onClick={() => onOverrideChange("auto")}
            className="rounded-md border border-border-default bg-surface-elevated px-3 py-1.5 font-medium text-ink-primary transition-colors hover:border-gold hover:text-gold-bright"
          >
            切回桌面端工作台
          </button>
        </div>

        {/* Realistic Phone Device Bezel */}
        <div className="relative flex h-[820px] max-h-[calc(100vh-76px)] w-[412px] max-w-full flex-col overflow-hidden rounded-[34px] border-[7px] border-[#372D23] bg-[#16120E] shadow-[0_28px_90px_rgba(0,0,0,0.82),0_0_0_1px_rgba(200,163,85,0.18)]">
          {/* Top Speaker Pill */}
          <div
            aria-hidden="true"
            className="flex h-5 shrink-0 items-center justify-center bg-[#15110E]"
          >
            <div className="h-1.5 w-16 rounded-full bg-[#2F261E]" />
          </div>
          <div className="min-h-0 flex-1">{shellContent}</div>
          {/* Bottom Home Indicator */}
          <div
            aria-hidden="true"
            className="flex h-4 shrink-0 items-center justify-center bg-[#16120E]"
          >
            <div className="h-1 w-28 rounded-full bg-[#4A3C2D]" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen h-[100dvh] w-screen overflow-hidden">{shellContent}</div>
  );
}
