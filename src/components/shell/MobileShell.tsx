import type { ReactNode } from "react";
import {
  Users,
  BookOpen,
  Compass,
  Sword,
  Shield,
  Monitor,
} from "lucide-react";
import type { NavTab } from "../../types/encyclopedia";
import type { PlatformOverride } from "../../hooks/usePlatformLayout";

interface MobileShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  squadCount: number;
  isSimulatedFrame: boolean;
  onOverrideChange: (mode: PlatformOverride) => void;
  children: ReactNode;
}

const MOBILE_TABS: Array<{
  id: NavTab;
  label: string;
  title: string;
  icon: typeof Users;
}> = [
  { id: "generals", label: "武将", title: "武将图鉴", icon: Users },
  { id: "skills", label: "技谋", title: "技谋典籍", icon: BookOpen },
  { id: "tactics", label: "兵阵", title: "兵阵克制", icon: Compass },
  { id: "items", label: "宝物", title: "神兵宝物", icon: Sword },
  { id: "squads", label: "编队", title: "灵活编队", icon: Shield },
];

export function MobileShell({
  activeTab,
  onTabChange,
  squadCount,
  isSimulatedFrame,
  onOverrideChange,
  children,
}: MobileShellProps) {
  const current = MOBILE_TABS.find((t) => t.id === activeTab) ?? MOBILE_TABS[0];

  const shellContent = (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#1D1814] text-[#E6DAC0]">
      {/* Mobile Compact Top Header */}
      <header className="pt-safe shrink-0 border-b border-[#382C21] bg-[#191410]/95 backdrop-blur-md">
        <div className="flex h-13 items-center justify-between px-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#C8A355]/70 bg-gradient-to-br from-[#A63428] to-[#6B1C14]">
              <span className="font-serif-cn text-sm font-bold text-[#F5E6C8]">
                天
              </span>
            </div>
            <div>
              <h1 className="font-serif-cn text-base font-bold leading-tight text-[#E8C982]">
                {current.title}
              </h1>
              <div className="text-[10px] text-[#8E8372]">群英策 · 移动典籍</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOverrideChange("desktop")}
            className="inline-flex items-center gap-1 rounded-md border border-[#4A3B2C] bg-[#26201B] px-2.5 py-1.5 text-[11px] text-[#C8A355] active:scale-95"
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>桌面版</span>
          </button>
        </div>
      </header>

      {/* Mobile Scrollable Content Viewport */}
      <main className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {children}
      </main>

      {/* Mobile Bottom 5-Tab Navigation Bar */}
      <nav className="pb-safe shrink-0 border-t border-[#3C3024] bg-[#171310]/98 backdrop-blur-md">
        <div className="grid h-15 grid-cols-5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors active:bg-[#2B241E] ${
                  active ? "text-[#E8C982]" : "text-[#8A7F6E]"
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-3 right-3 h-[2.5px] rounded-b bg-[#C7483C]" />
                )}
                <div className="relative">
                  <Icon
                    className={`h-5 w-5 ${active ? "text-[#E8C982]" : "text-[#7E7363]"}`}
                  />
                  {tab.id === "squads" && squadCount > 0 && (
                    <span className="absolute -right-2.5 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A63428] px-1 text-[9px] font-bold text-[#F5E6C8]">
                      {squadCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );

  // If previewing Mobile UI on a desktop screen, display inside a crisp phone frame
  if (isSimulatedFrame) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-[#120F0C] p-4">
        <div className="mb-3 flex items-center gap-3 text-xs text-[#A89E8C]">
          <span className="rounded border border-[#C8A355]/40 bg-[#26201B] px-2.5 py-1 text-[#E8C982]">
            手机端 UI 独立布局预览 (412 × 820)
          </span>
          <button
            type="button"
            onClick={() => onOverrideChange("desktop")}
            className="rounded border border-[#4A3B2C] bg-[#2B241E] px-2.5 py-1 text-[#E6DAC0] hover:border-[#C8A355]"
          >
            切回桌面端工作台
          </button>
        </div>
        <div className="relative h-[820px] max-h-[calc(100vh-72px)] w-[412px] max-w-full overflow-hidden rounded-[28px] border-[6px] border-[#362C23] shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
          {shellContent}
        </div>
      </div>
    );
  }

  return <div className="h-[100dvh] w-screen overflow-hidden">{shellContent}</div>;
}
