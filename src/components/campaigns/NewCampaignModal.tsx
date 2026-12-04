import { useMemo, useRef, useState, type WheelEvent } from "react";
import { createPortal } from "react-dom";
import { X, Crown, MapPin, Users, Sparkles, Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { General, ScenarioInfo } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { useAccessibleModal } from "../common/modalStack";
import { useMobilePortalContainer } from "../common/PortalContext";

interface NewCampaignModalProps {
  open: boolean;
  scenarios: ScenarioInfo[];
  generalsById: Map<number, General>;
  isMobile?: boolean;
  contained?: boolean;
  onClose: () => void;
  onCreate: (scenarioId: number, monarchId: string, customName?: string) => Promise<void>;
}

export function NewCampaignModal({
  open,
  scenarios,
  generalsById,
  isMobile = false,
  contained = false,
  onClose,
  onCreate,
}: NewCampaignModalProps) {
  const [scenarioId, setScenarioId] = useState<number>(scenarios[0]?.id ?? 1);
  const currentScenario = useMemo(
    () => scenarios.find((s) => s.id === scenarioId) ?? scenarios[0],
    [scenarios, scenarioId]
  );

  const [monarchId, setMonarchId] = useState<string>(
    currentScenario?.monarchs[0]?.id ?? ""
  );
  const currentMonarch = useMemo(
    () =>
      currentScenario?.monarchs.find((m) => m.id === monarchId) ??
      currentScenario?.monarchs[0] ??
      null,
    [currentScenario, monarchId]
  );

  const [customName, setCustomName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scenarioScrollRef = useRef<HTMLDivElement>(null);
  const monarchScrollRef = useRef<HTMLDivElement>(null);
  const portalTarget = useMobilePortalContainer();
  useAccessibleModal(open, onClose, boxRef, closeRef);

  const handleHorizontalWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.currentTarget.scrollLeft += e.deltaY;
    }
  };

  const scrollRowBy = (el: HTMLDivElement | null, delta: number) => {
    el?.scrollBy({ left: delta, behavior: "smooth" });
  };

  const previewGenerals = useMemo(() => {
    if (!currentMonarch) return [];
    return currentMonarch.initialGeneralIds
      .map((id) => generalsById.get(id))
      .filter((g): g is General => g != null)
      .sort((a, b) => b.cultivation.valueScore - a.cultivation.valueScore);
  }, [currentMonarch, generalsById]);

  if (!open || !currentScenario) return null;

  const defaultSaveName = currentMonarch
    ? `${currentScenario.name} · ${currentMonarch.name}`
    : currentScenario.name;

  const handleConfirm = async () => {
    if (!currentMonarch || submitting) return;
    setSubmitting(true);
    try {
      await onCreate(
        currentScenario.id,
        currentMonarch.id,
        customName.trim() || undefined
      );
      setCustomName("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="新建君主时期存档"
      onClick={onClose}
      className={`${contained && portalTarget ? "absolute" : "fixed"} inset-0 z-[58] flex ${
        isMobile ? "items-end p-2" : "items-center justify-center p-5"
      } bg-black/78 backdrop-blur-sm animate-fade-in`}
    >
      <div
        ref={boxRef}
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full flex-col overflow-hidden rounded-2xl border border-gold/65 bg-[#1D1712] shadow-2xl animate-pop ${
          isMobile ? "max-h-[92%]" : "max-h-[92vh] max-w-4xl"
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-[#17120E] px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <Crown className="h-4 w-4 shrink-0 text-[#FFD700]" aria-hidden="true" />
            <h2 className="truncate font-serif-cn text-sm font-bold tracking-wider text-gold-bright">
              {isMobile ? "新建君主存档" : "选择历史时期与君主 · 开启新征程存档"}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="touch-target flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-3.5">
          {/* Step 1: 5 Official Scenarios */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-gold-bright">
                第一步：选择历史时期（5 大官方剧本）
              </span>
              {isMobile && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="向左滚动剧本"
                    onClick={() => scrollRowBy(scenarioScrollRef.current, -140)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-border-default bg-surface-card text-gold-bright active:scale-95"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="向右滚动剧本"
                    onClick={() => scrollRowBy(scenarioScrollRef.current, 140)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-border-default bg-surface-card text-gold-bright active:scale-95"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <div
              ref={scenarioScrollRef}
              onWheel={isMobile ? handleHorizontalWheel : undefined}
              className={
                isMobile
                  ? "thin-x-scroll flex gap-2 overflow-x-auto pb-2"
                  : "grid grid-cols-5 gap-2"
              }
            >
              {scenarios.map((sc) => {
                const active = sc.id === currentScenario.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => {
                      setScenarioId(sc.id);
                      setMonarchId(sc.monarchs[0]?.id ?? "");
                    }}
                    className={`rounded-xl border p-2.5 text-left transition-all ${
                      isMobile ? "w-[112px] shrink-0" : ""
                    } ${
                      active
                        ? "border-[#FFD700] bg-gradient-to-b from-[#3D2E1E] to-[#291F16] shadow-[0_0_12px_rgba(255,215,0,0.16)]"
                        : "border-border-subtle bg-surface-card hover:border-gold/60"
                    }`}
                  >
                    <div className="font-mono text-[10px] text-gold whitespace-nowrap">
                      公元 {sc.year} 年
                    </div>
                    <div className="mt-0.5 font-serif-cn text-sm font-bold text-ink-primary whitespace-nowrap">
                      {sc.name}
                    </div>
                    <div className="mt-0.5 text-[10px] text-ink-muted whitespace-nowrap">
                      {sc.monarchs.length} 位君主
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-secondary">
              {currentScenario.description}
            </p>
          </div>

          {/* Step 2: Monarch Picker + Initial Roster Preview */}
          <div
            className={
              isMobile ? "space-y-3" : "grid grid-cols-12 gap-4"
            }
          >
            {/* Monarch List */}
            <div className={isMobile ? "space-y-1.5" : "col-span-5 space-y-2"}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gold-bright">
                  第二步：选择君主（{currentScenario.monarchs.length} 势力）
                </span>
                {isMobile && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="向左滚动君主"
                      onClick={() => scrollRowBy(monarchScrollRef.current, -160)}
                      className="flex h-6 w-6 items-center justify-center rounded border border-border-default bg-surface-card text-gold-bright active:scale-95"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="向右滚动君主"
                      onClick={() => scrollRowBy(monarchScrollRef.current, 160)}
                      className="flex h-6 w-6 items-center justify-center rounded border border-border-default bg-surface-card text-gold-bright active:scale-95"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <div
                ref={monarchScrollRef}
                onWheel={isMobile ? handleHorizontalWheel : undefined}
                className={
                  isMobile
                    ? "thin-x-scroll flex gap-2 overflow-x-auto pb-2"
                    : "grid max-h-[300px] grid-cols-2 gap-1.5 overflow-y-auto pr-1"
                }
              >
                {currentScenario.monarchs.map((m) => {
                  const active = currentMonarch?.id === m.id;
                  const mg = m.monarchGeneralId
                    ? generalsById.get(m.monarchGeneralId)
                    : undefined;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMonarchId(m.id)}
                      className={`flex items-center gap-2 rounded-lg border p-2 text-left transition-all ${
                        isMobile ? "w-[132px] shrink-0" : ""
                      } ${
                        active
                          ? "border-[#FFD700] bg-surface-active text-gold-bright"
                          : "border-border-subtle bg-surface-card text-ink-primary hover:border-gold/60"
                      }`}
                    >
                      {mg ? (
                        <GeneralAvatar src={mg.avatarUrl} name={m.name} size="sm" highlight={active} />
                      ) : (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-base font-serif-cn text-xs font-bold text-gold">
                          {m.name.slice(0, 1)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-serif-cn text-xs font-bold">
                          {m.name}
                        </div>
                        <div className="whitespace-nowrap text-[10px] text-ink-muted">
                          {m.cities.length}城 · {m.initialGeneralIds.length}将
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Monarch Initial Cities & Generals Preview */}
            {currentMonarch && (
              <div
                className={`card-surface rounded-xl p-3 space-y-2.5 ${
                  isMobile ? "" : "col-span-7"
                }`}
              >
                <div className="border-b border-border-subtle pb-2">
                  <div className="font-serif-cn text-sm font-bold text-gold-bright">
                    「{currentMonarch.name}」初始势力概览
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-ink-secondary">
                    <MapPin className="h-3 w-3 shrink-0 text-gold" aria-hidden="true" />
                    <span>初始城池({currentMonarch.cities.length})：</span>
                    {currentMonarch.cities.slice(0, 6).map((c) => (
                      <span
                        key={c}
                        className="rounded border border-border-subtle bg-surface-base px-1.5 py-[1px] text-[10px] text-ink-primary"
                      >
                        {c}
                      </span>
                    ))}
                    {currentMonarch.cities.length > 6 && (
                      <span className="text-[10px] text-ink-muted">
                        等 {currentMonarch.cities.length} 城
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 font-semibold text-gold-bright">
                      <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      初始武将（{previewGenerals.length} 位）
                    </span>
                    <span className="shrink-0 text-[10px] text-ink-muted">
                      核心 {previewGenerals.filter((g) => g.cultivation.tier === "S").length} 人
                    </span>
                  </div>
                  <div
                    className={`grid gap-1.5 overflow-y-auto pr-1 ${
                      isMobile
                        ? "max-h-[190px] grid-cols-1"
                        : "max-h-[210px] grid-cols-2"
                    }`}
                  >
                    {previewGenerals.map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center gap-2 rounded-lg border border-border-subtle bg-surface-base/85 p-2"
                      >
                        <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-serif-cn text-xs font-bold text-ink-primary">
                              {g.name}
                            </span>
                            {g.id === currentMonarch.monarchGeneralId && (
                              <span className="shrink-0 rounded bg-gold/25 px-1 text-[9px] font-bold text-[#FFD700]">
                                君主
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px]">
                            <span className="text-cinnabar-bright">武{g.baseForce}</span>
                            <span className="text-military-bright">智{g.baseIntellect}</span>
                            <span
                              className="truncate font-sans font-bold"
                              style={{ color: g.cultivation.tierColor }}
                            >
                              {g.cultivation.tierLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Save Slot Custom Name */}
          <div
            className={`flex gap-2 rounded-xl border border-border-subtle bg-surface-card/70 p-2.5 ${
              isMobile ? "flex-col" : "flex-row items-center"
            }`}
          >
            <label
              htmlFor="new-campaign-name"
              className="shrink-0 text-xs font-semibold text-gold-bright"
            >
              存档名称：
            </label>
            <input
              id="new-campaign-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder={`留空默认「${defaultSaveName}」`}
              className="w-full flex-1 rounded-lg border border-border-default bg-surface-base px-3 py-2 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div
          className={`flex shrink-0 items-center border-t border-border-subtle bg-[#17120E] px-3.5 py-2.5 ${
            isMobile ? "justify-end gap-2" : "justify-between gap-3"
          }`}
        >
          {!isMobile && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Sparkles className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
              开档后自动导入全部初始武将并按培养价值整编首发主战一队
            </span>
          )}
          <div className={`flex items-center gap-2 ${isMobile ? "w-full" : ""}`}>
            <button
              type="button"
              onClick={onClose}
              className={`touch-target whitespace-nowrap rounded-lg border border-border-default bg-surface-card px-4 py-2 text-xs font-semibold text-ink-secondary hover:border-gold ${
                isMobile ? "flex-1" : ""
              }`}
            >
              取消
            </button>
            <button
              type="button"
              disabled={!currentMonarch || submitting}
              onClick={() => void handleConfirm()}
              className={`btn-cinnabar touch-target inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold disabled:opacity-50 ${
                isMobile ? "flex-[2]" : ""
              }`}
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              {submitting ? "建档中..." : "开启征程存档"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  if (contained && portalTarget) {
    return createPortal(modal, portalTarget);
  }
  return createPortal(modal, document.body);
}
