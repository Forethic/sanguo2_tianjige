import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Search, UserPlus, Check, Sparkles } from "lucide-react";
import type { General } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { SealBadge } from "../common/SealBadge";
import { useAccessibleModal } from "../common/modalStack";
import { useMobilePortalContainer } from "../common/PortalContext";
import { toSimplified } from "../../services/fallback/tradToSimp";
import { CULTIVATION_TIER_OPTIONS } from "../generals/GeneralFilterPanel";

interface CampaignRecruitModalProps {
  open: boolean;
  campaignName: string;
  allGenerals: General[];
  ownedIds: Set<number>;
  isMobile?: boolean;
  contained?: boolean;
  onClose: () => void;
  onAddGenerals: (generalIds: number[]) => void;
}

export function CampaignRecruitModal({
  open,
  campaignName,
  allGenerals,
  ownedIds,
  isMobile = false,
  contained = false,
  onClose,
  onAddGenerals,
}: CampaignRecruitModalProps) {
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("ALL");
  const [onlyUltimate, setOnlyUltimate] = useState(false);
  const [picked, setPicked] = useState<Set<number>>(new Set());

  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const portalTarget = useMobilePortalContainer();
  useAccessibleModal(open, onClose, boxRef, inputRef);

  const candidates = useMemo(() => {
    const raw = search.trim().toLowerCase();
    const simp = toSimplified(raw);
    return allGenerals
      .filter((g) => {
        if (tierFilter !== "ALL" && g.cultivation.tier !== tierFilter) return false;
        if (
          onlyUltimate &&
          !g.cultivation.hasUltimateGeneralSkill &&
          !g.cultivation.hasUltimateAdvisorSkill
        ) {
          return false;
        }
        if (raw) {
          const hit =
            g.name.includes(simp) ||
            g.traditionalName.toLowerCase().includes(raw) ||
            g.pinyin.includes(raw) ||
            g.skillTree.some((s) => s.skillName.includes(simp));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aOwned = ownedIds.has(a.id) ? 1 : 0;
        const bOwned = ownedIds.has(b.id) ? 1 : 0;
        if (aOwned !== bOwned) return aOwned - bOwned;
        return b.cultivation.valueScore - a.cultivation.valueScore;
      })
      .slice(0, 80);
  }, [allGenerals, ownedIds, search, tierFilter, onlyUltimate]);

  if (!open) return null;

  const togglePick = (id: number) => {
    if (ownedIds.has(id)) return;
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirm = () => {
    if (picked.size === 0) return;
    onAddGenerals(Array.from(picked));
    setPicked(new Set());
    setSearch("");
    onClose();
  };

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="招募或俘虏武将入麾下"
      onClick={onClose}
      className={`${contained && portalTarget ? "absolute" : "fixed"} inset-0 z-[58] flex ${
        isMobile ? "items-end p-2" : "items-center justify-center p-5"
      } bg-black/78 backdrop-blur-sm animate-fade-in`}
    >
      <div
        ref={boxRef}
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full flex-col overflow-hidden rounded-2xl border border-gold/65 bg-[#1D1712] shadow-2xl animate-pop ${
          isMobile ? "max-h-[92%]" : "max-h-[90vh] max-w-3xl"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle bg-[#17120E] px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <UserPlus className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="truncate font-serif-cn text-base font-bold text-gold-bright">
                从四百名将库招募 / 招降入麾下
              </h2>
              <div className="truncate text-[11px] text-ink-muted">
                目标存档：{campaignName}（当前已有 {ownedIds.size} 将）
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="space-y-2 border-b border-border-subtle bg-[#1B1612] p-3.5">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              ref={inputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="输入武将名 / 拼音 (gy、zgl、tsc) / 技能名秒搜..."
              className="h-10 w-full rounded-lg border border-border-default bg-surface-base pl-9 pr-8 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
            />
            {search && (
              <button
                type="button"
                aria-label="清空"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-gold-bright"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTierFilter("ALL")}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                tierFilter === "ALL"
                  ? "border-gold bg-surface-active text-gold-bright"
                  : "border-border-subtle bg-surface-panel text-ink-secondary"
              }`}
            >
              全部定位
            </button>
            {CULTIVATION_TIER_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setTierFilter(opt.code)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                  tierFilter === opt.code
                    ? "border-gold bg-surface-active text-gold-bright"
                    : "border-border-subtle bg-surface-panel text-ink-secondary"
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyUltimate((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-bold ${
                onlyUltimate
                  ? "border-[#FFD700] bg-[#4A3516] text-[#FFD700]"
                  : "border-gold/40 bg-surface-panel text-gold-bright"
              }`}
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              含终极技
            </button>
          </div>
        </div>

        {/* Candidate List */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
          <div className={`grid gap-2 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
            {candidates.map((g) => {
              const owned = ownedIds.has(g.id);
              const selected = picked.has(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  disabled={owned}
                  onClick={() => togglePick(g.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                    owned
                      ? "cursor-default border-border-subtle/50 bg-surface-base/45 opacity-55"
                      : selected
                        ? "border-[#FFD700] bg-surface-active shadow-[0_0_12px_rgba(255,215,0,0.16)]"
                        : "border-border-subtle bg-surface-card hover:border-gold/70"
                  }`}
                >
                  <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" highlight={selected} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-serif-cn text-sm font-bold text-ink-primary">
                        {g.name}
                      </span>
                      <SealBadge tier={g.sealTier} size="xs" />
                      <span
                        className="rounded px-1.5 py-[1px] text-[10px] font-bold"
                        style={{
                          color: g.cultivation.tierColor,
                          backgroundColor: `${g.cultivation.tierColor}20`,
                          border: `1px solid ${g.cultivation.tierColor}55`,
                        }}
                      >
                        {g.cultivation.tierLabel} {g.cultivation.valueScore}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                      <span className="text-cinnabar-bright">武 {g.baseForce}</span>
                      <span className="text-military-bright">智 {g.baseIntellect}</span>
                      {g.cultivation.ultimateSkills[0] && (
                        <span className="truncate font-sans text-[#FFD700]">
                          ★{g.cultivation.ultimateSkills[0]}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {owned ? (
                      <span className="rounded bg-surface-base px-2 py-0.5 text-[10px] text-ink-muted">
                        已在麾下
                      </span>
                    ) : selected ? (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD700] text-[#191410]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <span className="rounded border border-border-default bg-surface-base px-2 py-0.5 text-[10.5px] text-gold-bright">
                        ＋选中
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle bg-[#17120E] px-3.5 py-2.5">
          <div className="text-xs text-ink-secondary whitespace-nowrap">
            已选 <strong className="font-mono text-[#FFD700]">{picked.size}</strong> 人
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="touch-target whitespace-nowrap rounded-lg border border-border-default bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-secondary hover:border-gold"
            >
              取消
            </button>
            <button
              type="button"
              disabled={picked.size === 0}
              onClick={handleConfirm}
              className="btn-cinnabar touch-target inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-bold disabled:opacity-45"
            >
              <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              确认招募 ({picked.size})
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
