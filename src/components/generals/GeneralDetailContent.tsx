import { useState } from "react";
import { ShieldPlus, Users, Sparkles, Sword, ScrollText } from "lucide-react";
import type { General } from "../../types/encyclopedia";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { PotentialPill, SealBadge } from "../common/SealBadge";
import { StatBar } from "../common/StatBar";

interface GeneralDetailContentProps {
  general: General;
  onInspectSkill: (skillName: string) => void;
  onAddToSquad?: (general: General) => void;
}

export function GeneralDetailContent({
  general,
  onInspectSkill,
  onAddToSquad,
}: GeneralDetailContentProps) {
  const [skillTab, setSkillTab] = useState<"all" | "general" | "military">("all");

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
    <div className="space-y-4">
      {/* Top Identity Card */}
      <div className="card-surface rounded-lg p-3.5">
        <div className="flex gap-3.5">
          <GeneralAvatar
            src={general.avatarUrl}
            name={general.name}
            size="xl"
            highlight
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif-cn text-xl font-bold text-[#F0DEC0]">
                {general.name}
              </h2>
              <SealBadge tier={general.sealTier} size="md" />
              <PotentialPill
                tier={general.potential.tierBadge}
                score={general.potential.overallScore}
                color={general.potential.tierColor}
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A89E8C]">
              <span>编号 #{general.id}</span>
              {general.pinyin && (
                <span>
                  拼音 <code className="text-[#C8A355]">{general.pinyin}</code>
                </span>
              )}
              <span>初始忠诚 {general.loyal}</span>
              <span>技能封顶 Lv.{general.potential.maxSkillLevel}</span>
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {general.potential.highlightBadges.map((badge) => (
                <span
                  key={badge}
                  className="rounded border border-[#C8A355]/40 bg-[#C8A355]/12 px-1.5 py-0.5 text-[10px] text-[#E8C982]"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Stat Bars */}
        <div className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#3A2F24] pt-3">
          <StatBar label="基础武力" value={general.baseForce} max={100} color="#D04E40" />
          <StatBar label="基础智力" value={general.baseIntellect} max={100} color="#4A90E2" />
          <StatBar label="初始体力" value={general.baseHp} max={120} color="#3CB371" />
          <StatBar label="初始技力" value={general.baseMp} max={80} color="#C8A355" />
        </div>

        {onAddToSquad && (
          <button
            type="button"
            onClick={() => onAddToSquad(general)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-[#C8A355]/70 bg-gradient-to-r from-[#A63428] to-[#87241A] px-3 py-2 text-xs font-semibold text-[#F7E9CF] transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <ShieldPlus className="h-4 w-4" />
            将「{general.name}」加入当前编队
          </button>
        )}
      </div>

      {/* Potential & Growth Analysis */}
      <div className="card-surface rounded-lg p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold text-[#E8C982]">
            <Sparkles className="h-4 w-4 text-[#C8A355]" />
            <span>成长潜质评鉴</span>
          </div>
          <span className="rounded border border-[#4A3B2C] bg-[#1C1713] px-2 py-0.5 text-[11px] text-[#C8A355]">
            {general.potential.growthStage}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-[#D8CCB4]">
          {general.potential.growthComment}
        </p>
        <p className="text-xs leading-relaxed text-[#A89E8C]">
          {general.potential.tacticalComment}
        </p>

        <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
          {[
            { label: "终局上限", val: general.potential.lateGameScore, max: 35 },
            { label: "技能品质", val: general.potential.skillKitScore, max: 35 },
            { label: "基础属性", val: general.potential.attributeScore, max: 25 },
            { label: "综合多面", val: general.potential.versatilityScore, max: 5 },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded border border-[#3A2F24] bg-[#1A1511] px-1.5 py-1.5"
            >
              <div className="text-[10px] text-[#8E8372]">{item.label}</div>
              <div className="font-mono text-xs font-bold text-[#E8C982]">
                {item.val}
                <span className="text-[10px] font-normal text-[#6E6456]">/{item.max}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Skill Timeline (1~40 Lv) */}
      <div className="card-surface rounded-lg p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-serif-cn text-sm font-bold text-[#E8C982]">
            1–40 级习技长卷
          </div>
          <div className="inline-flex rounded border border-[#3E3226] bg-[#181310] p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSkillTab("all")}
              className={`rounded px-2 py-0.5 ${
                skillTab === "all"
                  ? "bg-[#3A2C1E] text-[#E8C982]"
                  : "text-[#8E8372]"
              }`}
            >
              全部 ({general.skillTree.length})
            </button>
            <button
              type="button"
              onClick={() => setSkillTab("general")}
              className={`rounded px-2 py-0.5 ${
                skillTab === "general"
                  ? "bg-[#A63428]/50 text-[#F8C2BA]"
                  : "text-[#8E8372]"
              }`}
            >
              武将技 ({generalSkillsCount})
            </button>
            <button
              type="button"
              onClick={() => setSkillTab("military")}
              className={`rounded px-2 py-0.5 ${
                skillTab === "military"
                  ? "bg-[#2E6B9E]/50 text-[#B8DCF8]"
                  : "text-[#8E8372]"
              }`}
            >
              军师技 ({militarySkillsCount})
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {displayedSkills.map((node, idx) => {
            const isGeneral = node.category === "general";
            return (
              <div
                key={`${node.category}-${node.skillId}-${idx}`}
                className="group rounded-md border border-[#3A2F24] bg-[#1C1713] p-2.5 transition-colors hover:border-[#6B5832]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="shrink-0 rounded bg-[#2B231B] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#E8C982]">
                      Lv.{node.level}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        isGeneral
                          ? "bg-[#A63428]/30 text-[#F59B8F]"
                          : "bg-[#2E6B9E]/30 text-[#8EC5F0]"
                      }`}
                    >
                      {isGeneral ? (
                        <Sword className="h-2.5 w-2.5" />
                      ) : (
                        <ScrollText className="h-2.5 w-2.5" />
                      )}
                      {isGeneral ? "武" : "军"}
                    </span>
                    <span className="truncate font-serif-cn text-sm font-bold text-[#F0E3C8]">
                      {node.skillName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectSkill(node.skillName)}
                    title="反查哪些武将习得此技能"
                    className="inline-flex shrink-0 items-center gap-1 rounded border border-[#4A3B2C] bg-[#26201B] px-2 py-0.5 text-[10px] text-[#C8A355] hover:border-[#C8A355] hover:bg-[#3A2B1D]"
                  >
                    <Users className="h-3 w-3" />
                    谁会此技
                  </button>
                </div>

                {node.damageDetail && (
                  <div className="mt-1.5 text-[11px] font-medium text-[#C8A355]">
                    {node.damageDetail}
                  </div>
                )}
                <p className="mt-1 text-xs leading-relaxed text-[#A89E8C]">
                  {node.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
