import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, ArrowLeftRight, Sparkles, Sword, ScrollText, Search } from "lucide-react";
import type { General } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { SealBadge } from "../common/SealBadge";
import { useAccessibleModal } from "../common/modalStack";
import { useMobilePortalContainer } from "../common/PortalContext";
import { toSimplified } from "../../services/fallback/tradToSimp";

interface GeneralCompareModalProps {
  open: boolean;
  leftGeneral: General | null;
  rightGeneral: General | null;
  allGenerals: General[];
  isMobile?: boolean;
  contained?: boolean;
  onChangeLeft: (g: General) => void;
  onChangeRight: (g: General) => void;
  onClose: () => void;
}

function PickerDropdown({
  label,
  current,
  excludeId,
  allGenerals,
  onSelect,
}: {
  label: string;
  current: General | null;
  excludeId?: number;
  allGenerals: General[];
  onSelect: (g: General) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const matches = useMemo(() => {
    const raw = q.trim().toLowerCase();
    const simp = toSimplified(raw);
    return allGenerals
      .filter((g) => {
        if (g.id === excludeId) return false;
        if (!raw) return true;
        return (
          g.name.includes(simp) ||
          g.pinyin.includes(raw) ||
          g.cultivation.tierLabel.includes(simp)
        );
      })
      .sort((a, b) => b.cultivation.valueScore - a.cultivation.valueScore)
      .slice(0, 24);
  }, [allGenerals, excludeId, q]);

  return (
    <div className="relative flex-1 min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 rounded-xl border border-border-default bg-surface-card p-2.5 text-left transition-colors hover:border-gold"
      >
        {current ? (
          <>
            <GeneralAvatar src={current.avatarUrl} name={current.name} size="md" highlight />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate font-serif-cn text-base font-bold text-ink-primary">
                  {current.name}
                </span>
                <SealBadge tier={current.sealTier} size="xs" />
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                <span
                  className="rounded px-1.5 py-[1px] font-bold"
                  style={{
                    color: current.cultivation.tierColor,
                    backgroundColor: `${current.cultivation.tierColor}20`,
                    border: `1px solid ${current.cultivation.tierColor}55`,
                  }}
                >
                  {current.cultivation.bracketLabel} · {current.cultivation.valueScore}分
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="py-1 text-xs text-ink-muted">点击选择{label}...</div>
        )}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-xl border border-gold/65 bg-[#201A15] p-2.5 shadow-2xl">
          <div className="relative mb-2">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="搜武将名或拼音..."
              className="w-full rounded-md border border-border-default bg-surface-base py-1.5 pl-8 pr-3 text-xs text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
            />
          </div>
          <div className="max-h-56 space-y-1 overflow-y-auto">
            {matches.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onSelect(g);
                  setOpen(false);
                  setQ("");
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-surface-active"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GeneralAvatar src={g.avatarUrl} name={g.name} size="sm" />
                  <span className="truncate font-serif-cn font-bold text-ink-primary">
                    {g.name}
                  </span>
                </div>
                <span
                  className="shrink-0 font-mono text-[11px] font-bold"
                  style={{ color: g.cultivation.tierColor }}
                >
                  {g.cultivation.tierLabel} {g.cultivation.valueScore}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function GeneralCompareModal({
  open,
  leftGeneral,
  rightGeneral,
  allGenerals,
  isMobile = false,
  contained = false,
  onChangeLeft,
  onChangeRight,
  onClose,
}: GeneralCompareModalProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const portalTarget = useMobilePortalContainer();
  useAccessibleModal(open, onClose, boxRef, closeRef);

  const levelBuckets = useMemo(() => {
    if (!leftGeneral || !rightGeneral) return [];
    const brackets = [
      { label: "前期 (Lv.1–15)", min: 1, max: 15 },
      { label: "中前期 (Lv.16–25)", min: 16, max: 25 },
      { label: "中后期 (Lv.26–33)", min: 26, max: 33 },
      { label: "终局大招 (Lv.34–45)", min: 34, max: 99 },
    ];
    return brackets.map((b) => ({
      ...b,
      left: leftGeneral.skillTree.filter((s) => s.level >= b.min && s.level <= b.max),
      right: rightGeneral.skillTree.filter((s) => s.level >= b.min && s.level <= b.max),
    }));
  }, [leftGeneral, rightGeneral]);

  if (!open || !leftGeneral) return null;

  const right = rightGeneral ?? allGenerals.find((g) => g.id !== leftGeneral.id) ?? leftGeneral;
  const diff = leftGeneral.cultivation.valueScore - right.cultivation.valueScore;
  const winner =
    diff > 3 ? leftGeneral : diff < -3 ? right : null;

  const statRows = [
    { label: "培养价值总分", a: leftGeneral.cultivation.valueScore, b: right.cultivation.valueScore, max: 100 },
    { label: "基础武力", a: leftGeneral.baseForce, b: right.baseForce, max: 100 },
    { label: "基础智力", a: leftGeneral.baseIntellect, b: right.baseIntellect, max: 100 },
    { label: "技能最高上限", a: leftGeneral.potential.maxSkillLevel, b: right.potential.maxSkillLevel, max: 45, prefix: "Lv." },
    { label: "总技能槽位", a: leftGeneral.rating.totalSkillCount, b: right.rating.totalSkillCount, max: 16 },
    { label: "核心技能含金量", a: leftGeneral.cultivation.skillValueScore, b: right.cultivation.skillValueScore, max: 40 },
    { label: "成长曲线分", a: leftGeneral.cultivation.growthValueScore, b: right.cultivation.growthValueScore, max: 25 },
  ];

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="双将培养价值对比"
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
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-gold" aria-hidden="true" />
            <h2 className="font-serif-cn text-base font-bold tracking-wider text-gold-bright">
              双将培养价值 PK 对比
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="关闭对比"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {/* Pickers */}
          <div
            className={`flex items-stretch gap-2 ${
              isMobile ? "flex-col" : "flex-row items-center"
            }`}
          >
            <PickerDropdown
              label="左侧武将"
              current={leftGeneral}
              excludeId={right.id}
              allGenerals={allGenerals}
              onSelect={onChangeLeft}
            />
            <button
              type="button"
              onClick={() => {
                onChangeLeft(right);
                onChangeRight(leftGeneral);
              }}
              aria-label="交换左右武将"
              className="touch-target mx-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/55 bg-surface-active text-gold-bright hover:border-[#FFD700]"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
            <PickerDropdown
              label="右侧武将"
              current={right}
              excludeId={leftGeneral.id}
              allGenerals={allGenerals}
              onSelect={onChangeRight}
            />
          </div>

          {/* Practical Verdict Banner */}
          <div className="rounded-xl border border-gold/50 bg-gradient-to-r from-[#2D2217] via-[#241C15] to-[#1D252C] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 font-serif-cn text-sm font-bold text-[#FFD700]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {winner ? (
                  <span>
                    培养推荐：优先投入经验培养「{winner.name}」（领先 {Math.abs(diff)} 分）
                  </span>
                ) : (
                  <span>
                    培养结论：「{leftGeneral.name}」与「{right.name}」培养价值旗鼓相当，按阵容缺口择优
                  </span>
                )}
              </div>
            </div>
            <div className={`grid gap-2 text-[11px] ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
              <div className="rounded-lg border border-gold/30 bg-surface-base/80 p-2.5">
                <span className="font-bold text-gold-bright">{leftGeneral.name}：</span>
                <span className="text-ink-secondary">{leftGeneral.cultivation.roleAdvice}</span>
              </div>
              <div className="rounded-lg border border-military/35 bg-surface-base/80 p-2.5">
                <span className="font-bold text-military-bright">{right.name}：</span>
                <span className="text-ink-secondary">{right.cultivation.roleAdvice}</span>
              </div>
            </div>
          </div>

          {/* Numeric Delta Bars */}
          <div className="card-surface rounded-xl p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-gold-bright">核心维度对比</div>
            {statRows.map((row) => {
              const aWin = row.a > row.b;
              const bWin = row.b > row.a;
              return (
                <div
                  key={row.label}
                  className={`grid items-center gap-1.5 text-xs ${
                    isMobile ? "grid-cols-[1fr_76px_1fr]" : "grid-cols-[1fr_92px_1fr]"
                  }`}
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span
                      className={`font-mono font-bold ${
                        aWin ? "text-[#FFD700]" : "text-ink-secondary"
                      }`}
                    >
                      {row.prefix ?? ""}
                      {row.a}
                    </span>
                    <div
                      className={`h-2 overflow-hidden rounded-full bg-surface-base ${
                        isMobile ? "w-14" : "w-32"
                      }`}
                    >
                      <div
                        className="ml-auto h-full rounded-full bg-gradient-to-l from-[#E0B956] to-[#B5382B]"
                        style={{ width: `${Math.min(100, (row.a / row.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-center text-[10.5px] text-ink-muted whitespace-nowrap">
                    {row.label}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`h-2 overflow-hidden rounded-full bg-surface-base ${
                        isMobile ? "w-14" : "w-32"
                      }`}
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#3576AD] to-[#7CE8A8]"
                        style={{ width: `${Math.min(100, (row.b / row.max) * 100)}%` }}
                      />
                    </div>
                    <span
                      className={`font-mono font-bold ${
                        bWin ? "text-[#7CE8A8]" : "text-ink-secondary"
                      }`}
                    >
                      {row.prefix ?? ""}
                      {row.b}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Aligned Lv.1 -> Lv.40+ Skill Milestone Timeline */}
          <div className="card-surface rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="font-serif-cn text-sm font-bold text-gold-bright">
                成长阶段习技时间轴对照
              </span>
              <span className="text-[10px] text-ink-muted">终极技金框高亮</span>
            </div>

            <div className="space-y-2.5">
              {levelBuckets.map((bucket) => (
                <div
                  key={bucket.label}
                  className="rounded-lg border border-border-subtle bg-surface-base/75 p-2.5 space-y-2"
                >
                  <div className="text-[11px] font-semibold text-gold">{bucket.label}</div>
                  <div className={`grid gap-2 ${isMobile ? "grid-cols-1" : "grid-cols-2"}`}>
                    {[
                      { name: leftGeneral.name, list: bucket.left, tone: "text-gold-bright" },
                      { name: right.name, list: bucket.right, tone: "text-military-bright" },
                    ].map((side) => (
                      <div key={side.name} className="space-y-1">
                        <div className={`text-[10px] font-semibold ${side.tone}`}>{side.name}</div>
                        {side.list.length === 0 ? (
                          <div className="rounded border border-dashed border-border-subtle px-2 py-1 text-[10.5px] text-ink-muted">
                            此阶段无新技能习得
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {side.list.map((sk, idx) => (
                              <span
                                key={`${sk.category}-${sk.skillId}-${idx}`}
                                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] ${
                                  sk.isUltimate
                                    ? "border-[#FFD700]/80 bg-[#4A3516] font-bold text-[#FFD700]"
                                    : sk.category === "general"
                                      ? "border-cinnabar/45 bg-cinnabar/15 text-cinnabar-bright"
                                      : "border-military/45 bg-military/15 text-military-bright"
                                }`}
                              >
                                {sk.category === "general" ? (
                                  <Sword className="h-2.5 w-2.5" aria-hidden="true" />
                                ) : (
                                  <ScrollText className="h-2.5 w-2.5" aria-hidden="true" />
                                )}
                                <span className="font-mono text-[10px]">L{sk.level}</span>
                                <span>{sk.skillName}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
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
