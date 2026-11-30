import { useEffect, useMemo, useState } from "react";
import { Search, Sword, ScrollText, Users, X } from "lucide-react";
import type { SkillInfo, SkillMaster } from "../../types/encyclopedia";
import { tianjigeApi } from "../../services/api";
import { GeneralAvatar } from "../common/GeneralAvatar";
import { SealBadge } from "../common/SealBadge";
import { BottomSheet } from "../common/BottomSheet";

interface SkillsPageProps {
  skills: SkillInfo[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
  onJumpToGeneral?: (generalId: number) => void;
}

export function SkillsPage({
  skills,
  isMobile,
  isSimulatedFrame,
}: SkillsPageProps) {
  const [category, setCategory] = useState<"all" | "general" | "military">("general");
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>("全部");
  const [sortBy, setSortBy] = useState<"id" | "mp" | "masters">("id");
  const [selected, setSelected] = useState<SkillInfo | null>(null);
  const [masters, setMasters] = useState<SkillMaster[]>([]);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const s of skills) {
      if (category !== "all" && s.category !== category) continue;
      for (const t of s.effectTags) set.add(t);
    }
    return ["全部", ...Array.from(set)];
  }, [skills, category]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = skills.filter((s) => {
      if (category !== "all" && s.category !== category) return false;
      if (selectedTag !== "全部" && !s.effectTags.includes(selectedTag)) return false;
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.damageDetail.toLowerCase().includes(q) ||
          s.effectTags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "mp") return b.mpCost - a.mpCost || b.proficiencyLevel - a.proficiencyLevel;
      if (sortBy === "masters") return b.masterCount - a.masterCount;
      return a.id - b.id;
    });
  }, [skills, category, selectedTag, search, sortBy]);

  useEffect(() => {
    if (!selected && filtered.length > 0) {
      setSelected(filtered[0]);
    } else if (selected && !filtered.some((s) => s.id === selected.id) && filtered.length > 0) {
      setSelected(filtered[0]);
    }
  }, [filtered, selected]);

  useEffect(() => {
    if (!selected) {
      setMasters([]);
      return;
    }
    let alive = true;
    tianjigeApi.getSkillMasters(selected.name).then((list) => {
      if (alive) setMasters(list);
    });
    return () => {
      alive = false;
    };
  }, [selected]);

  const generalCount = useMemo(() => skills.filter((s) => s.category === "general").length, [skills]);
  const militaryCount = useMemo(() => skills.filter((s) => s.category === "military").length, [skills]);

  const renderSkillDetailBody = (skill: SkillInfo) => {
    const isGeneral = skill.category === "general";
    return (
      <div className="space-y-4">
        <div className="card-surface rounded-lg p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ${
                  isGeneral
                    ? "bg-[#A63428]/30 text-[#F59B8F] border border-[#A63428]/60"
                    : "bg-[#2E6B9E]/30 text-[#8EC5F0] border border-[#2E6B9E]/60"
                }`}
              >
                {isGeneral ? <Sword className="h-3.5 w-3.5" /> : <ScrollText className="h-3.5 w-3.5" />}
                {isGeneral ? "武将技" : "军师技"}
              </span>
              <h2 className="font-serif-cn text-xl font-bold text-[#F0E3C8]">
                {skill.name}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#8E8372]">{skill.code}</span>
          </div>

          <div className="rounded border border-[#C8A355]/35 bg-[#1B1612] px-3 py-2 text-xs font-semibold text-[#E8C982]">
            {skill.damageDetail}
          </div>

          <p className="text-sm leading-relaxed text-[#D8CCB4]">
            {skill.description}
          </p>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            {isGeneral ? (
              <>
                <div className="rounded border border-[#3A2F24] bg-[#191410] p-2">
                  <div className="text-[10px] text-[#8E8372]">技力消耗</div>
                  <div className="font-mono text-sm font-bold text-[#E8C982]">
                    {skill.mpCost} MP
                  </div>
                </div>
                <div className="rounded border border-[#3A2F24] bg-[#191410] p-2">
                  <div className="text-[10px] text-[#8E8372]">基础威力</div>
                  <div className="font-mono text-sm font-bold text-[#F2796B]">
                    {skill.power}
                  </div>
                </div>
                <div className="rounded border border-[#3A2F24] bg-[#191410] p-2">
                  <div className="text-[10px] text-[#8E8372]">对将杀伤</div>
                  <div className="font-mono text-sm font-bold text-[#7CC0F5]">
                    {skill.attack || "范围"}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded border border-[#3A2F24] bg-[#191410] p-2">
                  <div className="text-[10px] text-[#8E8372]">军师阶位</div>
                  <div className="font-mono text-sm font-bold text-[#8EC5F0]">
                    {skill.wiseLevel === 1 ? "初级" : skill.wiseLevel === 2 ? "中级" : skill.wiseLevel === 3 ? "高级" : "专属奇策"}
                  </div>
                </div>
                <div className="rounded border border-[#3A2F24] bg-[#191410] p-2">
                  <div className="text-[10px] text-[#8E8372]">熟练系数</div>
                  <div className="font-mono text-sm font-bold text-[#E8C982]">
                    {skill.proficiencyLevel}
                  </div>
                </div>
                <div className="rounded border border-[#3A2F24] bg-[#191410] p-2">
                  <div className="text-[10px] text-[#8E8372]">习得武将</div>
                  <div className="font-mono text-sm font-bold text-[#3CB371]">
                    {masters.length} 人
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {skill.effectTags.map((t) => (
              <span
                key={t}
                className="rounded border border-[#4A3B2C] bg-[#241E19] px-2 py-0.5 text-[11px] text-[#C8A355]"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Masters Roster */}
        <div className="card-surface rounded-lg p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-serif-cn text-sm font-bold text-[#E8C982]">
              <Users className="h-4 w-4 text-[#C8A355]" />
              <span>习得武将名册 ({masters.length})</span>
            </div>
            <span className="text-[11px] text-[#8E8372]">按解锁等级排序</span>
          </div>

          {masters.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#7D7262]">
              暂无武将默认习得此技
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {masters.map((m) => (
                <div
                  key={`${m.generalId}-${m.learnLevel}`}
                  className="flex items-center gap-2.5 rounded border border-[#3A2F24] bg-[#1B1612] p-2"
                >
                  <GeneralAvatar src={m.avatarUrl} name={m.generalName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-serif-cn text-sm font-bold text-[#F0E3C8]">
                        {m.generalName}
                      </span>
                      <SealBadge tier={m.sealTier} size="xs" />
                    </div>
                    <div className="font-mono text-[11px] text-[#A89E8C]">
                      武{m.baseForce} · 智{m.baseIntellect}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-[#3A2B1D] px-2 py-0.5 font-mono text-xs font-bold text-[#E8C982]">
                    Lv.{m.learnLevel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // MOBILE PRESENTATION
  // =========================================================================
  if (isMobile) {
    return (
      <div className="flex flex-col pb-4">
        <div className="sticky top-0 z-20 space-y-2 border-b border-[#34291E] bg-[#1D1814]/95 px-3 py-2.5 backdrop-blur-md">
          {/* Segmented Switcher */}
          <div className="grid grid-cols-3 rounded-lg border border-[#3E3226] bg-[#15110E] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => { setCategory("general"); setSelectedTag("全部"); }}
              className={`rounded-md py-1.5 transition-colors ${
                category === "general" ? "bg-[#A63428] text-[#F5E6C8]" : "text-[#9A8F7D]"
              }`}
            >
              武将技 ({generalCount})
            </button>
            <button
              type="button"
              onClick={() => { setCategory("military"); setSelectedTag("全部"); }}
              className={`rounded-md py-1.5 transition-colors ${
                category === "military" ? "bg-[#2E6B9E] text-[#E6F2FA]" : "text-[#9A8F7D]"
              }`}
            >
              军师技 ({militaryCount})
            </button>
            <button
              type="button"
              onClick={() => { setCategory("all"); setSelectedTag("全部"); }}
              className={`rounded-md py-1.5 transition-colors ${
                category === "all" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D]"
              }`}
            >
              全部 ({skills.length})
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8372]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜技能名、效果说明（如伏兵、回血、封武将技）..."
              className="h-9 w-full rounded-lg border border-[#4A3B2C] bg-[#15110E] pl-9 pr-8 text-xs text-[#E6DAC0] placeholder-[#706657] focus:border-[#C8A355] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E8372]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {availableTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTag(t)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${
                  selectedTag === t
                    ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                    : "border-[#3E3226] bg-[#241E19] text-[#A89E8C]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 px-3 pt-2.5">
          {filtered.map((s) => {
            const isGen = s.category === "general";
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelected(s);
                  setMobileSheetOpen(true);
                }}
                className="card-surface w-full rounded-lg p-3 text-left active:scale-[0.99] active:border-[#C8A355]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        isGen
                          ? "bg-[#A63428]/30 text-[#F59B8F]"
                          : "bg-[#2E6B9E]/30 text-[#8EC5F0]"
                      }`}
                    >
                      {isGen ? "武" : "军"}
                    </span>
                    <span className="truncate font-serif-cn text-base font-bold text-[#F0E3C8]">
                      {s.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-[11px]">
                    {isGen && (
                      <span className="rounded bg-[#191410] px-1.5 py-0.5 font-mono text-[#E8C982]">
                        MP {s.mpCost}
                      </span>
                    )}
                    <span className="rounded bg-[#2B241E] px-1.5 py-0.5 text-[#A89E8C]">
                      {s.masterCount}将
                    </span>
                  </div>
                </div>
                <div className="mt-1 text-[11px] font-medium text-[#C8A355]">
                  {s.damageDetail}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[#A89E8C]">
                  {s.description}
                </p>
              </button>
            );
          })}
        </div>

        <BottomSheet
          open={mobileSheetOpen && selected != null}
          onClose={() => setMobileSheetOpen(false)}
          title={selected?.name ?? "技能详情"}
          subtitle={selected?.category === "general" ? "武将技典籍 · 习得反查" : "军师技典籍 · 习得反查"}
          contained={isSimulatedFrame}
        >
          {selected && renderSkillDetailBody(selected)}
        </BottomSheet>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION (2-Pane Encyclopedia & Live Mastery Lookup)
  // =========================================================================
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Left Skill List & Filters */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className="space-y-2.5 border-b border-[#34291E] bg-[#201A15] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded border border-[#3E3226] bg-[#16120F] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setCategory("general"); setSelectedTag("全部"); }}
                className={`rounded px-3 py-1.5 ${
                  category === "general" ? "bg-[#A63428] text-[#F5E6C8]" : "text-[#9A8F7D] hover:text-[#E6DAC0]"
                }`}
              >
                武将技 ({generalCount})
              </button>
              <button
                type="button"
                onClick={() => { setCategory("military"); setSelectedTag("全部"); }}
                className={`rounded px-3 py-1.5 ${
                  category === "military" ? "bg-[#2E6B9E] text-[#E6F2FA]" : "text-[#9A8F7D] hover:text-[#E6DAC0]"
                }`}
              >
                军师技 ({militaryCount})
              </button>
              <button
                type="button"
                onClick={() => { setCategory("all"); setSelectedTag("全部"); }}
                className={`rounded px-3 py-1.5 ${
                  category === "all" ? "bg-[#3A2B1D] text-[#E8C982]" : "text-[#9A8F7D] hover:text-[#E6DAC0]"
                }`}
              >
                全部 ({skills.length})
              </button>
            </div>

            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8372]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="检索技能名称、效果说明或数值..."
                className="w-full rounded border border-[#4A3B2C] bg-[#16120F] py-1.5 pl-8 pr-7 text-xs text-[#E6DAC0] placeholder-[#6E6456] focus:border-[#C8A355] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8E8372]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded border border-[#4A3B2C] bg-[#16120F] px-2.5 py-1.5 text-xs text-[#E6DAC0] focus:outline-none"
            >
              <option value="id">按编号排序</option>
              <option value="mp">按消耗/阶位降序</option>
              <option value="masters">按习得人数降序</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {availableTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTag(t)}
                className={`rounded border px-2 py-0.5 text-[11px] transition-colors ${
                  selectedTag === t
                    ? "border-[#C8A355] bg-[#3A2B1D] text-[#E8C982]"
                    : "border-[#3A2F24] bg-[#1B1612] text-[#9A8F7D] hover:border-[#6B5832]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Desktop Skill Table */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-[#3E3226] bg-[#1A1511] text-[11px] text-[#8E8372]">
              <tr>
                <th className="py-2 pl-4 pr-2 font-medium">名称</th>
                <th className="px-2 py-2 font-medium">分类</th>
                <th className="px-2 py-2 font-medium">数值 / 消耗</th>
                <th className="px-2 py-2 font-medium">效果摘要</th>
                <th className="py-2 pl-2 pr-4 font-medium text-right">习得武将</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2C241D]">
              {filtered.map((s) => {
                const isSel = selected?.id === s.id;
                const isGen = s.category === "general";
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelected(s)}
                    className={`cursor-pointer transition-colors ${
                      isSel ? "bg-[#3A2B1D]/75" : "hover:bg-[#27201A]"
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 font-serif-cn text-sm font-bold text-[#F0E3C8] whitespace-nowrap">
                      {s.name}
                    </td>
                    <td className="px-2 py-2.5 whitespace-nowrap">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          isGen
                            ? "bg-[#A63428]/25 text-[#F59B8F]"
                            : "bg-[#2E6B9E]/25 text-[#8EC5F0]"
                        }`}
                      >
                        {isGen ? "武将技" : "军师技"}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-[#E8C982] whitespace-nowrap">
                      {isGen ? `MP ${s.mpCost}` : `熟练 ${s.proficiencyLevel}`}
                    </td>
                    <td className="px-2 py-2.5 text-[#A89E8C] max-w-[360px] truncate">
                      {s.description}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-mono text-[#C8A355] whitespace-nowrap">
                      {s.masterCount} 人
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Right Skill Detail & Mastery Panel */}
      <aside className="w-[460px] shrink-0 overflow-y-auto border-l border-[#34291E] bg-[#1B1612]/95 p-4">
        {selected ? (
          renderSkillDetailBody(selected)
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-[#7D7262]">
            选择技能查阅典籍详情与习得武将
          </div>
        )}
      </aside>
    </div>
  );
}
