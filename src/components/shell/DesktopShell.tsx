import { useState, type ReactNode } from "react";
import {
  Users,
  BookOpen,
  Compass,
  Sword,
  Shield,
  PanelLeftClose,
  PanelLeftOpen,
  Monitor,
  Smartphone,
} from "lucide-react";
import type { NavTab } from "../../types/encyclopedia";
import type { PlatformOverride } from "../../hooks/usePlatformLayout";
import { isTauriRuntime } from "../../services/api";

interface DesktopShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  stats: {
    generals: number;
    skills: number;
    items: number;
    squads: number;
  };
  platformOverride: PlatformOverride;
  onOverrideChange: (mode: PlatformOverride) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  sub: string;
  icon: typeof Users;
}> = [
  { id: "generals", label: "武将图鉴", sub: "四百名将 · 多维过滤", icon: Users },
  { id: "skills", label: "技谋典籍", sub: "武将技 · 军师技反查", icon: BookOpen },
  { id: "tactics", label: "兵阵罗盘", sub: "十三兵种 · 九大阵法", icon: Compass },
  { id: "items", label: "神兵宝物", sub: "武器 · 宝马 · 兵书", icon: Sword },
  { id: "squads", label: "灵活编队", sub: "五将运筹 · 协同推演", icon: Shield },
];

export function DesktopShell({
  activeTab,
  onTabChange,
  stats,
  platformOverride,
  onOverrideChange,
  children,
}: DesktopShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const current = NAV_ITEMS.find((i) => i.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="flex h-screen w-screen overflow-hidden wood-surface text-[#E6DAC0]">
      {/* Left Navigation Sidebar */}
      <aside
        className={`flex shrink-0 flex-col border-r border-[#3C3024] bg-[#191410]/95 transition-all duration-200 ${
          collapsed ? "w-[72px]" : "w-[232px]"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[#34291E] px-3.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#C8A355]/70 bg-gradient-to-br from-[#A63428] to-[#6B1C14] shadow-inner">
              <span className="font-serif-cn text-lg font-bold text-[#F5E6C8]">
                天
              </span>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-serif-cn text-base font-bold tracking-wider text-[#E8C982]">
                  群英策·天机阁
                </div>
                <div className="truncate text-[10px] tracking-widest text-[#8E8372]">
                  SANGUO II ENCYCLOPEDIA
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="收起侧栏"
              className="rounded p-1.5 text-[#8E8372] hover:bg-[#2B241E] hover:text-[#E8C982]"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Nav List */}
        <nav className="flex-1 space-y-1 p-2.5">
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="展开侧栏"
              className="mb-2 flex w-full items-center justify-center rounded py-2 text-[#8E8372] hover:bg-[#2B241E] hover:text-[#E8C982]"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const count =
              item.id === "generals"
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
                onClick={() => onTabChange(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "border border-[#C8A355]/60 bg-gradient-to-r from-[#3A2B1D] to-[#292018] text-[#E8C982]"
                    : "border border-transparent text-[#A89E8C] hover:bg-[#26201B] hover:text-[#E6DAC0]"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#C7483C]" />
                )}
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? "text-[#E8C982]" : "text-[#8E8372] group-hover:text-[#C8A355]"
                  }`}
                />
                {!collapsed && (
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-serif-cn text-sm font-semibold tracking-wide">
                        {item.label}
                      </span>
                      {count != null && (
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                            active
                              ? "bg-[#A63428]/35 text-[#F2B8A2]"
                              : "bg-[#26201B] text-[#7D7262]"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[11px] text-[#786E5E]">
                      {item.sub}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Platform Mode Switcher & Engine Info */}
        <div className="border-t border-[#34291E] p-2.5 space-y-2">
          {!collapsed ? (
            <>
              <div className="rounded-md border border-[#3A2F24] bg-[#211B16] p-1 flex gap-1">
                <button
                  type="button"
                  onClick={() => onOverrideChange("desktop")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium transition-colors ${
                    platformOverride !== "mobile"
                      ? "bg-[#3A2B1D] text-[#E8C982] border border-[#C8A355]/40"
                      : "text-[#8E8372] hover:text-[#E6DAC0]"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  桌面端
                </button>
                <button
                  type="button"
                  onClick={() => onOverrideChange("mobile")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded py-1.5 text-xs font-medium transition-colors ${
                    platformOverride === "mobile"
                      ? "bg-[#3A2B1D] text-[#E8C982] border border-[#C8A355]/40"
                      : "text-[#8E8372] hover:text-[#E6DAC0]"
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  手机端
                </button>
              </div>
              <div className="flex items-center justify-between px-1 text-[10px] text-[#706657]">
                <span>{isTauriRuntime() ? "Rust + Tauri v2" : "Web 预览模式"}</span>
                <span>离线典籍 v2.0</span>
              </div>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onOverrideChange("mobile")}
              title="切换至手机端 UI 预览"
              className="flex w-full items-center justify-center rounded border border-[#3A2F24] bg-[#211B16] py-2 text-[#A89E8C] hover:text-[#E8C982]"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Desktop Workbench */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Slim Titlebar */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#34291E] bg-[#1E1915]/90 px-5">
          <div className="flex items-center gap-3">
            <h1 className="font-serif-cn text-base font-bold tracking-wider text-[#E8C982]">
              {current.label}
            </h1>
            <span className="h-3.5 w-px bg-[#3C3024]" />
            <span className="text-xs text-[#8E8372]">{current.sub}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#8E8372]">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#3A2F24] bg-[#26201B] px-2.5 py-1 text-[11px] text-[#C8A355]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3CB371]" />
              桌面端工作台视图
            </span>
          </div>
        </header>

        {/* Active Module Workspace */}
        <main className="min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
