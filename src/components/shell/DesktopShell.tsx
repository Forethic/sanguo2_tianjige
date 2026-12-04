import { useEffect, useState, type ReactNode } from "react";
import {
  Crown,
  Users,
  BookOpen,
  Compass,
  Sword,
  Shield,
  PanelLeftClose,
  PanelLeftOpen,
  Monitor,
  Smartphone,
  Search,
  Maximize2,
  Minimize2,
  Hand,
  Power,
} from "lucide-react";
import type { NavTab } from "../../types/encyclopedia";
import type { PlatformOverride } from "../../hooks/usePlatformLayout";
import { isTauriRuntime } from "../../services/api";

interface DesktopShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  stats: {
    campaigns: number;
    generals: number;
    skills: number;
    items: number;
    squads: number;
  };
  platformOverride: PlatformOverride;
  onOverrideChange: (mode: PlatformOverride) => void;
  onOpenCommandPalette: () => void;
  isCompactLandscape: boolean;
  touchMode: boolean;
  onToggleTouchMode: () => void;
  isFullscreen: boolean;
  canControlFullscreen: boolean;
  canExitApp: boolean;
  onToggleFullscreen: () => void;
  onRequestExitApp: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  sub: string;
  icon: typeof Users;
}> = [
  { id: "campaigns", label: "君主征程", sub: "多档切换 · 势力编队", icon: Crown },
  { id: "generals", label: "武将图鉴", sub: "培养价值 · 终极技快筛", icon: Users },
  { id: "skills", label: "技谋典籍", sub: "进化链路 · 参数反查", icon: BookOpen },
  { id: "tactics", label: "兵阵罗盘", sub: "十三兵种 · 九大阵法", icon: Compass },
  { id: "items", label: "神兵宝物", sub: "武器 · 宝马 · 兵书", icon: Sword },
  { id: "squads", label: "模板编队", sub: "全图鉴推演 · 一键导入", icon: Shield },
];

export function DesktopShell({
  activeTab,
  onTabChange,
  stats,
  platformOverride,
  onOverrideChange,
  onOpenCommandPalette,
  isCompactLandscape,
  touchMode,
  onToggleTouchMode,
  isFullscreen,
  canControlFullscreen,
  canExitApp,
  onToggleFullscreen,
  onRequestExitApp,
  children,
}: DesktopShellProps) {
  const [collapsed, setCollapsed] = useState<boolean>(isCompactLandscape);
  const current = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];

  // Auto-collapse left rail on compact landscape screens (e.g. Surface Go 10.5" 3:2)
  useEffect(() => {
    setCollapsed(isCompactLandscape);
  }, [isCompactLandscape]);

  return (
    <div className="flex h-screen w-screen overflow-hidden wood-surface text-ink-primary">
      {/* Left Navigation Rail */}
      <aside
        aria-label="主导航栏"
        className={`flex shrink-0 flex-col border-r border-border-subtle bg-[#17120E]/92 backdrop-blur-sm transition-all duration-200 ${
          collapsed ? "w-[74px]" : "w-[238px]"
        }`}
      >
        {/* Brand Emblem */}
        <div className="flex h-16 items-center justify-between px-3.5">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="cinnabar-seal flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px]">
              <span className="font-serif-cn text-xl font-bold leading-none text-[#FAF0DC]">
                天
              </span>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-serif-cn text-[17px] font-bold tracking-[0.12em] text-gold-bright">
                  群英策·天机阁
                </div>
                <div className="truncate text-[10px] tracking-[0.18em] text-ink-muted">
                  SANGUO II · ARCHIVE
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="收起侧栏"
              title="收起侧栏"
              className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-surface-elevated hover:text-gold-bright"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="gold-divider mx-3 opacity-60" />

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 p-2.5 pt-3">
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="展开侧栏"
              title="展开侧栏"
              className="mb-2 flex w-full items-center justify-center rounded-md py-2 text-ink-muted hover:bg-surface-elevated hover:text-gold-bright"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count =
              item.id === "campaigns"
                ? stats.campaigns
                : item.id === "generals"
                  ? stats.generals
                  : item.id === "skills"
                    ? stats.skills
                    : item.id === "items"
                      ? stats.items
                      : item.id === "squads"
                        ? stats.squads
                        : null;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onTabChange(item.id)}
                title={collapsed ? `${item.label} — ${item.sub}` : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all ${
                  active
                    ? "border border-gold/55 bg-gradient-to-r from-[#3D2E1E] via-[#312519] to-[#261E17] text-gold-bright shadow-[inset_0_1px_0_rgba(236,208,139,0.12)]"
                    : "border border-transparent text-ink-secondary hover:bg-surface-panel hover:text-ink-primary"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-cinnabar shadow-[0_0_8px_rgba(181,56,43,0.8)]"
                  />
                )}
                <Icon
                  aria-hidden="true"
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    active ? "text-gold-bright" : "text-ink-muted group-hover:text-gold"
                  }`}
                />
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif-cn text-[14px] font-bold tracking-wider">
                        {item.label}
                      </span>
                      {count != null && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            active
                              ? "bg-cinnabar/35 text-[#FFD2C7]"
                              : "bg-surface-card text-ink-muted"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </div>
                    <div
                      className={`truncate text-[11px] ${
                        active ? "text-ink-secondary" : "text-ink-muted"
                      }`}
                    >
                      {item.sub}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Platform Switcher & Engine Badge */}
        <div className="border-t border-border-subtle p-3 space-y-2.5">
          {!collapsed ? (
            <>
              <div
                role="group"
                aria-label="界面形态切换"
                className="flex gap-1 rounded-lg border border-border-subtle bg-surface-base p-1"
              >
                <button
                  type="button"
                  onClick={() => onOverrideChange("auto")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    platformOverride !== "mobile"
                      ? "border border-gold/45 bg-surface-active text-gold-bright"
                      : "text-ink-muted hover:text-ink-primary"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
                  桌面端
                </button>
                <button
                  type="button"
                  onClick={() => onOverrideChange("mobile")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    platformOverride === "mobile"
                      ? "border border-gold/45 bg-surface-active text-gold-bright"
                      : "text-ink-muted hover:text-ink-primary"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                  手机端
                </button>
              </div>
              <div className="flex items-center justify-between px-1 text-[11px] text-ink-muted">
                <span>{isTauriRuntime() ? "Rust + Tauri v2" : "Web 预览模式"}</span>
                <span className="font-mono">v2.0</span>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOverrideChange("mobile")}
              aria-label="切换至手机端 UI 预览"
              title="切换至手机端 UI 预览"
              className="flex w-full items-center justify-center rounded-lg border border-border-default bg-surface-panel py-2 text-ink-secondary hover:border-gold hover:text-gold-bright"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Desktop Workbench */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Command Header */}
        <header className="flex h-13 shrink-0 items-center justify-between border-b border-border-subtle bg-[#1D1712]/88 px-5 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-serif-cn text-lg font-bold tracking-wider text-gold-bright">
              {current.label}
            </h1>
            <span aria-hidden="true" className="h-3.5 w-px bg-border-default" />
            <span className="truncate text-xs text-ink-secondary">{current.sub}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className={`touch-target flex items-center gap-2 rounded-lg border border-border-default bg-surface-base/90 text-xs text-ink-secondary transition-colors hover:border-gold hover:text-ink-primary active:scale-[0.98] ${
                touchMode ? "px-3.5 py-2" : "px-3 py-1.5"
              }`}
            >
              <Search className="h-4 w-4 text-gold" aria-hidden="true" />
              <span>全局速查典籍...</span>
              {!touchMode && (
                <kbd className="rounded border border-border-subtle bg-surface-card px-1.5 py-0.5 font-mono text-[10px] text-gold-bright">
                  Ctrl K
                </kbd>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTouchMode}
              aria-pressed={touchMode}
              title={touchMode ? "触控平板模式已开启（点击切换鼠键紧凑模式）" : "切换至触控平板模式（放大热区与防误触）"}
              className={`touch-target inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors active:scale-95 ${
                touchMode
                  ? "border-gold/70 bg-surface-active text-gold-bright"
                  : "border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
              }`}
            >
              <Hand className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{touchMode ? "触控模式" : "触控"}</span>
            </button>

            {canControlFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? "退出全屏" : "进入全屏"}
                title={isFullscreen ? "退出全屏 (F11)" : "进入全屏 (F11)"}
                className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-gold hover:text-gold-bright active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5 text-gold-bright" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                )}
                <span className="hidden md:inline">
                  {isFullscreen ? "退出全屏" : "全屏"}
                </span>
              </button>
            )}

            {canExitApp && isFullscreen && (
              <button
                type="button"
                onClick={onRequestExitApp}
                aria-label="退出程序"
                title="关闭天机阁"
                className="touch-target inline-flex items-center gap-1 rounded-lg border border-[#612525] bg-[#301616] px-2.5 py-1.5 text-xs font-medium text-cinnabar-bright transition-colors hover:border-[#F87171] active:scale-95"
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">退出</span>
              </button>
            )}
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
