import { useEffect, useState } from "react";
import { ShieldPlus, Users, Sparkles, Sword, ScrollText, ArrowLeftRight } from "lucide-react";
import type { General, SkillCategory } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { StatBar } from "../common/StatBar";
import { GeneralRadarChart } from "./GeneralRadarChart";

interface GeneralDetailContentProps {
  general: General;
  allGenerals?: General[];
  compactRadar?: boolean;
  onInspectSkill: (skillName: string, category: SkillCategory) => void;
  onAddToSquad?: (general: General) => void;
  onOpenCompare?: (general: General) => void;
}

export function GeneralDetailContent({
  general,
  allGenerals = [],
  compactRadar = false,
  onInspectSkill,
  onAddToSquad,
  onOpenCompare,
}: GeneralDetailContentProps) {
  const [skillTab, setSkillTab] = useState<"all" | "general" | "military">("all");
  const [compareGeneral, setCompareGeneral] = useState<General | null>(null);

  useEffect(() => {
    if (compareGeneral && compareGeneral.id === general.id) {
      setCompareGeneral(null);
    }
  }, [general.id, compareGeneral]);

  const generalSkillsCount = general.skillTree.filter(
    (s) => s.category === "general"
  ).length;
  const militarySkillsCount = general.skillTree.filter(
    (s) => s.category === "military"
  ).length;

  const displayedSkills = general.skillTree.filter((s) =>
    skillTab === "all" ? true : s.category === skillTab
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Hero Identity Card with Bronze Corner Ornaments */}
      <div className="card-surface ornate-frame rounded-xl p-4">
        <div className="flex gap-4">
          <GeneralAvatar
            src={general.avatarUrl}
            name={general.name}
            size="xl"
            highlight
          />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif-cn text-2xl font-bold tracking-wider text-ink-primary">
                {general.name}
              </h2>
              <SealBadge tier={general.sealTier} size="md" />
              <PotentialPill
                tier={`${general.rating.grade} 总评`}
                score={general.rating.overallScore}
                color={general.rating.gradeColor}
              />
              <span
                className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold"
                style={{
                  color: general.cultivation.tierColor,
                  backgroundColor: `${general.cultivation.tierColor}20`,
                  border: `1px solid ${general.cultivation.tierColor}66`,
                }}
              >
                {general.cultivation.tierLabel} · {general.cultivation.bracketLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
              <span className="font-mono text-ink-muted">#{String(general.id).padStart(3, "0")}</span>
              {general.pinyin && (
                <span>
                  拼音 <code className="font-mono font-semibold text-gold-bright">{general.pinyin}</code>
                </span>
              )}
              <span>初始忠诚 <strong className="font-mono text-ink-primary">{general.loyal}</strong></span>
              <span>技能上限 <strong className="font-mono text-gold-bright">Lv.{general.potential.maxSkillLevel}</strong></span>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {general.potential.highlightBadges.map((badge) => (
                <span
                  key={badge}
                  className="rounded border border-gold/45 bg-gold/12 px-2 py-0.5 text-[11px] font-medium text-gold-bright"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Stat Bars */}
        <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-border-subtle pt-3.5">
          <StatBar label="基础武力" value={general.baseForce} max={100} color="#E05C4E" />
          <StatBar label="基础智力" value={general.baseIntellect} max={100} color="#58A6E8" />
          <StatBar label="初始体力" value={general.baseHp} max={120} color="#4CC982" />
          <StatBar label="初始技力" value={general.baseMp} max={80} color="#E2B95F" />
        </div>

        {/* Cultivation Actionable Role Advice Card */}
        <div
          className="mt-3.5 rounded-lg p-3 text-xs leading-relaxed"
          style={{
            backgroundColor: `${general.cultivation.tierColor}12`,
            border: `1px solid ${general.cultivation.tierColor}45`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="font-serif-cn text-[13px] font-bold"
              style={{ color: general.cultivation.tierColor }}
            >
              培养定档：{general.cultivation.tierLabel} · {general.cultivation.bracketLabel}（{general.cultivation.valueScore} 分）
            </span>
            <span className="font-mono text-[10.5px] text-ink-muted">
              技能 {general.cultivation.skillValueScore}/40 · 成长 {general.cultivation.growthValueScore}/25 · 面板 {general.cultivation.statValueScore}/25 · 功能 {general.cultivation.utilityValueScore}/10
            </span>
          </div>
          <p className="mt-1 text-ink-primary/95">{general.cultivation.roleAdvice}</p>
        </div>

        {(onAddToSquad || onOpenCompare) && (
          <div className="mt-3.5 flex flex-wrap gap-2">
            {onAddToSquad && (
              <button
                type="button"
                onClick={() => onAddToSquad(general)}
                className="btn-cinnabar flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-bold tracking-wide"
              >
                <ShieldPlus className="h-4 w-4" aria-hidden="true" />
                将「{general.name}」加入当前编队
              </button>
            )}
            {onOpenCompare && (
              <button
                type="button"
                onClick={() => onOpenCompare(general)}
                className="touch-target inline-flex items-center justify-center gap-1.5 rounded-lg border border-gold/55 bg-surface-active px-3.5 py-2.5 text-xs font-bold text-gold-bright transition-colors hover:border-[#FFD700]"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                双将培养 PK
              </button>
            )}
          </div>
        )}
      </div>

      {/* 6-Axis Radar Chart + Dual-General Compare */}
      <GeneralRadarChart
        general={general}
        compareGeneral={compareGeneral}
        allGenerals={allGenerals}
        onSelectCompare={setCompareGeneral}
        compact={compactRadar}
      />

      {/* Potential & Growth Analysis */}
      <div className="card-surface rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold tracking-wide text-gold-bright">
            <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>成长潜质评鉴</span>
          </div>
          <span className="rounded-md border border-gold/40 bg-surface-base px-2.5 py-0.5 text-[11px] font-semibold text-gold-bright">
            {general.potential.growthStage}
          </span>
        </div>

        <div className="space-y-1.5 text-xs leading-relaxed">
          <p className="text-ink-primary">{general.potential.growthComment}</p>
          <p className="text-ink-secondary">{general.potential.tacticalComment}</p>
        </div>

        <div className="grid grid-cols-4 gap-2 pt-1 text-center">
          {[
            { label: "终局上限", val: general.potential.lateGameScore, max: 35 },
            { label: "技能品质", val: general.potential.skillKitScore, max: 35 },
            { label: "基础属性", val: general.potential.attributeScore, max: 25 },
            { label: "综合多面", val: general.potential.versatilityScore, max: 5 },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border-subtle bg-surface-base/90 px-1.5 py-2"
            >
              <div className="text-[10px] text-ink-muted">{item.label}</div>
              <div className="mt-0.5 font-mono text-xs font-bold text-gold-bright">
                {item.val}
                <span className="text-[10px] font-normal text-ink-muted">/{item.max}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 1~40 Level Vertical Connected Skill Timeline */}
      <div className="card-surface rounded-xl p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif-cn text-sm font-bold tracking-wide text-gold-bright">
            1–40 级习技长卷
          </h3>
          <div
            role="tablist"
            aria-label="技能分类筛选"
            className="inline-flex rounded-md border border-border-subtle bg-surface-base p-0.5 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={skillTab === "all"}
              onClick={() => setSkillTab("all")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                skillTab === "all"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              全部 ({general.skillTree.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={skillTab === "general"}
              onClick={() => setSkillTab("general")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                skillTab === "general"
                  ? "bg-cinnabar/45 text-[#FFD2C7]"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              武将技 ({generalSkillsCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={skillTab === "military"}
              onClick={() => setSkillTab("military")}
              className={`rounded px-2 py-0.5 font-medium transition-colors ${
                skillTab === "military"
                  ? "bg-military/45 text-[#CBE7FC]"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              军师技 ({militarySkillsCount})
            </button>
          </div>
        </div>

        <ol className="relative space-y-2.5 pl-4 before:absolute before:left-[6px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-gradient-to-b before:from-gold/60 before:via-border-default before:to-gold/25">
          {displayedSkills.map((node, idx) => {
            const isGeneral = node.category === "general";
            const isEndgame = node.level >= 34;
            return (
              <li
                key={`${node.category}-${node.skillId}-${idx}`}
                className="relative"
              >
                {/* Timeline Dot */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[15px] top-3.5 h-2.5 w-2.5 rounded-full border-2 border-[#1C1713] ${
                    isEndgame
                      ? "bg-[#FFD700] shadow-[0_0_8px_rgba(255,215,0,0.7)]"
                      : isGeneral
                        ? "bg-cinnabar-bright"
                        : "bg-military-bright"
                  }`}
                />

                <div
                  className={`rounded-lg border p-3 transition-colors ${
                    node.isUltimate
                      ? "border-[#FFD700]/65 bg-gradient-to-r from-[#2D2214]/95 to-surface-base/95"
                      : "border-border-subtle bg-surface-base/90 hover:border-gold-dim"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                          node.isUltimate || isEndgame
                            ? "bg-[#FFD700]/18 text-[#FFD700]"
                            : "bg-surface-elevated text-gold-bright"
                        }`}
                      >
                        Lv.{node.level}
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          isGeneral
                            ? "bg-cinnabar/28 text-cinnabar-bright"
                            : "bg-military/28 text-military-bright"
                        }`}
                      >
                        {isGeneral ? (
                          <Sword className="h-2.5 w-2.5" aria-hidden="true" />
                        ) : (
                          <ScrollText className="h-2.5 w-2.5" aria-hidden="true" />
                        )}
                        {isGeneral ? "武将" : "军师"}
                      </span>
                      <span className="font-serif-cn text-[15px] font-bold text-ink-primary">
                        {node.skillName}
                      </span>
                      {node.isUltimate && (
                        <span className="rounded border border-[#FFD700]/70 bg-[#4A3516] px-1.5 py-[1px] text-[10px] font-bold text-[#FFD700]">
                          终极
                        </span>
                      )}
                      {node.familyName && (
                        <span className="rounded border border-border-subtle bg-surface-card px-1.5 py-[1px] text-[9.5px] text-ink-muted">
                          {node.familyName}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspectSkill(node.skillName, node.category)}
                      title={`反查所有可习得「${node.skillName}」的武将`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] font-medium text-gold-bright transition-colors hover:border-gold hover:bg-surface-active"
                    >
                      <Users className="h-3 w-3" aria-hidden="true" />
                      谁会此技
                    </button>
                  </div>

                  {node.damageDetail && (
                    <div className="mt-1.5 text-[11px] font-semibold text-gold">
                      {node.damageDetail}
                    </div>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    {node.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
