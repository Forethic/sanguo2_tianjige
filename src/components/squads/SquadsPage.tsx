import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Copy, RotateCcw, Wand2, Eraser, UserPlus, ArrowRightCircle } from "lucide-react";
import type {
  CampaignAnalysis,
  FormationInfo,
  General,
  ItemInfo,
  Squad,
  SquadAnalysis,
} from "../../types/encyclopedia";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { EmptyState } from "../common/EmptyState";
import { ThemedSelect } from "../common/ThemedSelect";
import { SynergyCard } from "./SynergyCard";
import {
  SLOT_NUMERALS,
  SLOT_ROLES,
  SquadMemberCard,
  type EquipField,
} from "./SquadMemberCard";
import { RecruitPoolPanel } from "./RecruitPoolPanel";
import { SquadMobileView } from "./SquadMobileView";
import { SquadGeneralDrawer } from "./SquadGeneralDrawer";

interface SquadsPageProps {
  mode?: "template" | "campaign";
  campaignLabel?: string;
  activeCampaign?: CampaignAnalysis | null;
  onImportTemplateToCampaign?: (squad: Squad, recruitMissing: boolean) => void;
  onOpenRecruitGeneral?: () => void;
  squads: SquadAnalysis[];
  activeSquadId: string | null;
  onSelectSquad: (id: string) => void;
  onSaveSquad: (squad: Squad) => Promise<SquadAnalysis | void>;
  onDeleteSquad: (squadId: string) => Promise<void>;
  onResetDefaults?: () => Promise<void>;
  onJumpToGeneral?: (generalId: number) => void;
  generals: General[];
  items: ItemInfo[];
  formations: FormationInfo[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
}

export function SquadsPage({
  mode = "template",
  campaignLabel,
  activeCampaign,
  onImportTemplateToCampaign,
  onOpenRecruitGeneral,
  squads,
  activeSquadId,
  onSelectSquad,
  onSaveSquad,
  onDeleteSquad,
  onResetDefaults,
  onJumpToGeneral,
  generals,
  items,
  formations,
  isMobile,
  isSimulatedFrame,
}: SquadsPageProps) {
  const activeAnalysis =
    squads.find((s) => s.squad.id === activeSquadId) ?? squads[0] ?? null;

  const [mobileRecruitOpen, setMobileRecruitOpen] = useState(false);
  const [mobileEquipGeneralId, setMobileEquipGeneralId] = useState<number | null>(
    null
  );
  const [inspectedGeneral, setInspectedGeneral] = useState<General | null>(null);
  const [recruitTag, setRecruitTag] = useState("全部");
  const [recruitPoolCount, setRecruitPoolCount] = useState(generals.length);
  const [dragTargetId, setDragTargetId] = useState<number | null>(null);
  const [emptyDropActive, setEmptyDropActive] = useState(false);
  const recruitSearchRef = useRef<HTMLInputElement>(null);

  // Confirm dialogs for destructive actions
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Local text drafts with IME composition guard + debounced save
  const [nameDraft, setNameDraft] = useState(activeAnalysis?.squad.name ?? "");
  const [notesDraft, setNotesDraft] = useState(activeAnalysis?.squad.notes ?? "");
  const isComposingRef = useRef(false);
  const draftTimerRef = useRef<number | null>(null);

  // Authoritative latest squad ref + serialized save chain so rapid clicks never clobber
  const latestSquadRef = useRef<Squad | null>(activeAnalysis?.squad ?? null);
  const saveChainRef = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    latestSquadRef.current = activeAnalysis?.squad ?? null;
  }, [activeAnalysis?.squad]);

  useEffect(() => {
    setNameDraft(activeAnalysis?.squad.name ?? "");
    setNotesDraft(activeAnalysis?.squad.notes ?? "");
    setMobileEquipGeneralId(null);
    if (draftTimerRef.current != null) {
      window.clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAnalysis?.squad.id]);

  useEffect(() => {
    return () => {
      if (draftTimerRef.current != null) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, []);

  const weapons = useMemo(
    () =>
      items
        .filter((i) => i.category === "weapon")
        .sort((a, b) => b.strBonus - a.strBonus || a.reqLevel - b.reqLevel),
    [items]
  );
  const horses = useMemo(
    () =>
      items
        .filter((i) => i.category === "horse")
        .sort(
          (a, b) =>
            b.speedBonus - a.speedBonus ||
            Number(b.specialEffect.includes("免疫")) -
              Number(a.specialEffect.includes("免疫"))
        ),
    [items]
  );
  const books = useMemo(
    () =>
      items
        .filter((i) => i.category === "book")
        .sort(
          (a, b) =>
            b.intBonus * 3 +
            b.mpBonus +
            b.hpBonus -
            (a.intBonus * 3 + a.mpBonus + a.hpBonus)
        ),
    [items]
  );

  const generalsById = useMemo(
    () => new Map(generals.map((g) => [g.id, g])),
    [generals]
  );

  const memberIds = useMemo(
    () => new Set(activeAnalysis?.squad.members.map((m) => m.generalId) ?? []),
    [activeAnalysis]
  );

  // Track which member holds each unique item to display friendly hints
  const equippedOwners = useMemo(() => {
    const map = new Map<number, string>();
    for (const m of activeAnalysis?.members ?? []) {
      if (m.slot.weaponId != null) map.set(m.slot.weaponId, m.general.name);
      if (m.slot.horseId != null) map.set(m.slot.horseId, m.general.name);
      if (m.slot.bookId != null) map.set(m.slot.bookId, m.general.name);
    }
    return map;
  }, [activeAnalysis]);

  const enqueueUpdate = useCallback(
    (mutator: (sq: Squad) => Squad) => {
      const base = latestSquadRef.current;
      if (!base) return;
      const cloned: Squad = {
        ...base,
        members: base.members.map((m) => ({ ...m })),
        tags: [...base.tags],
      };
      const next = mutator(cloned);
      latestSquadRef.current = next;
      saveChainRef.current = saveChainRef.current
        .catch(() => {})
        .then(() => onSaveSquad(next));
    },
    [onSaveSquad]
  );

  const scheduleDraftCommit = useCallback(
    (nextName: string, nextNotes: string, immediate = false) => {
      if (draftTimerRef.current != null) {
        window.clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
      const commit = () => {
        enqueueUpdate((sq) => ({ ...sq, name: nextName, notes: nextNotes }));
      };
      if (immediate) {
        commit();
      } else {
        draftTimerRef.current = window.setTimeout(commit, 280);
      }
    },
    [enqueueUpdate]
  );

  const handleNameChange = (val: string) => {
    setNameDraft(val);
    if (!isComposingRef.current) scheduleDraftCommit(val, notesDraft);
  };

  const handleNotesChange = (val: string) => {
    setNotesDraft(val);
    if (!isComposingRef.current) scheduleDraftCommit(nameDraft, val);
  };

  const handleCreateSquad = async () => {
    const sq: Squad = {
      id: "",
      name: `新编军团 ${squads.length + 1}`,
      leaderId: null,
      members: [],
      formationId: formations[0]?.id ?? 1,
      notes: "",
      tags: ["自定义"],
    };
    await onSaveSquad(sq);
  };

  const handleDuplicateSquad = async () => {
    const base = latestSquadRef.current;
    if (!base) return;
    const sq: Squad = {
      ...base,
      id: "",
      name: `${base.name} (副本)`,
      members: base.members.map((m) => ({ ...m })),
    };
    await onSaveSquad(sq);
  };

  const handleToggleMember = useCallback(
    (g: General) => {
      enqueueUpdate((sq) => {
        const exists = sq.members.some((m) => m.generalId === g.id);
        if (exists) {
          return {
            ...sq,
            members: sq.members.filter((m) => m.generalId !== g.id),
          };
        }
        if (sq.members.length >= 5) return sq;
        return {
          ...sq,
          members: [
            ...sq.members,
            {
              generalId: g.id,
              weaponId: null,
              horseId: null,
              bookId: null,
              roleNote: "",
            },
          ],
        };
      });
    },
    [enqueueUpdate]
  );

  const handleMoveMember = useCallback(
    (generalId: number, delta: -1 | 1) => {
      enqueueUpdate((sq) => {
        const idx = sq.members.findIndex((m) => m.generalId === generalId);
        const target = idx + delta;
        if (idx < 0 || target < 0 || target >= sq.members.length) return sq;
        const arr = [...sq.members];
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        return { ...sq, members: arr };
      });
    },
    [enqueueUpdate]
  );

  // Drag-and-drop: reorder existing members OR drop a recruit into a specific slot
  const handleDropOnSlot = useCallback(
    (targetGeneralId: number, draggedGeneralId: number) => {
      setDragTargetId(null);
      setEmptyDropActive(false);
      if (targetGeneralId === draggedGeneralId) return;
      enqueueUpdate((sq) => {
        const fromIdx = sq.members.findIndex((m) => m.generalId === draggedGeneralId);
        const toIdx = sq.members.findIndex((m) => m.generalId === targetGeneralId);
        if (toIdx < 0) return sq;
        const arr = [...sq.members];
        if (fromIdx >= 0) {
          const [moved] = arr.splice(fromIdx, 1);
          arr.splice(toIdx, 0, moved);
          return { ...sq, members: arr };
        }
        // Dropped a new recruit onto a slot: insert if < 5
        if (arr.length < 5 && generalsById.has(draggedGeneralId)) {
          arr.splice(toIdx, 0, {
            generalId: draggedGeneralId,
            weaponId: null,
            horseId: null,
            bookId: null,
            roleNote: "",
          });
          return { ...sq, members: arr };
        }
        return sq;
      });
    },
    [enqueueUpdate, generalsById]
  );

  const handleDropOnEmptySlot = useCallback(
    (draggedGeneralId: number) => {
      setDragTargetId(null);
      setEmptyDropActive(false);
      if (!generalsById.has(draggedGeneralId)) return;
      enqueueUpdate((sq) => {
        if (sq.members.some((m) => m.generalId === draggedGeneralId)) return sq;
        if (sq.members.length >= 5) return sq;
        return {
          ...sq,
          members: [
            ...sq.members,
            {
              generalId: draggedGeneralId,
              weaponId: null,
              horseId: null,
              bookId: null,
              roleNote: "",
            },
          ],
        };
      });
    },
    [enqueueUpdate, generalsById]
  );

  const handleSetLeader = useCallback(
    (generalId: number) => {
      enqueueUpdate((sq) => ({ ...sq, leaderId: generalId }));
    },
    [enqueueUpdate]
  );

  const handleRemoveMember = useCallback(
    (generalId: number) => {
      if (mobileEquipGeneralId === generalId) setMobileEquipGeneralId(null);
      enqueueUpdate((sq) => ({
        ...sq,
        members: sq.members.filter((m) => m.generalId !== generalId),
      }));
    },
    [enqueueUpdate, mobileEquipGeneralId]
  );

  const handleEquipChange = useCallback(
    (generalId: number, field: EquipField, itemId: number | null) => {
      enqueueUpdate((sq) => ({
        ...sq,
        members: sq.members.map((m) =>
          m.generalId === generalId ? { ...m, [field]: itemId } : m
        ),
      }));
    },
    [enqueueUpdate]
  );

  // Smart Auto-Equip: assigns best non-duplicate weapons (by Force), books (by Int), horses (by Leader/Rating)
  const handleAutoEquip = useCallback(() => {
    enqueueUpdate((sq) => {
      if (sq.members.length === 0) return sq;
      const byForce = [...sq.members].sort((a, b) => {
        const ga = generalsById.get(a.generalId);
        const gb = generalsById.get(b.generalId);
        return (gb?.baseForce ?? 0) - (ga?.baseForce ?? 0);
      });
      const byInt = [...sq.members].sort((a, b) => {
        const ga = generalsById.get(a.generalId);
        const gb = generalsById.get(b.generalId);
        return (gb?.baseIntellect ?? 0) - (ga?.baseIntellect ?? 0);
      });
      const byPriority = [...sq.members].sort((a, b) => {
        const aLeader = sq.leaderId === a.generalId ? 1 : 0;
        const bLeader = sq.leaderId === b.generalId ? 1 : 0;
        if (aLeader !== bLeader) return bLeader - aLeader;
        const ga = generalsById.get(a.generalId);
        const gb = generalsById.get(b.generalId);
        return (gb?.rating.overallScore ?? 0) - (ga?.rating.overallScore ?? 0);
      });

      const weaponAssign = new Map<number, number>();
      byForce.forEach((m, i) => {
        if (weapons[i]) weaponAssign.set(m.generalId, weapons[i].id);
      });

      const bookAssign = new Map<number, number>();
      byInt.forEach((m, i) => {
        if (books[i]) bookAssign.set(m.generalId, books[i].id);
      });

      const horseAssign = new Map<number, number>();
      byPriority.forEach((m, i) => {
        if (horses[i]) horseAssign.set(m.generalId, horses[i].id);
      });

      return {
        ...sq,
        members: sq.members.map((m) => ({
          ...m,
          weaponId: weaponAssign.get(m.generalId) ?? null,
          horseId: horseAssign.get(m.generalId) ?? null,
          bookId: bookAssign.get(m.generalId) ?? null,
        })),
      };
    });
  }, [enqueueUpdate, generalsById, weapons, books, horses]);

  const handleClearEquip = useCallback(() => {
    enqueueUpdate((sq) => ({
      ...sq,
      members: sq.members.map((m) => ({
        ...m,
        weaponId: null,
        horseId: null,
        bookId: null,
      })),
    }));
  }, [enqueueUpdate]);

  const handleFormationChange = useCallback(
    (formationId: number | null) => {
      enqueueUpdate((sq) => ({ ...sq, formationId }));
    },
    [enqueueUpdate]
  );

  // Clicking a missing synergy badge filters the Recruit Pool to fill that gap
  const handleFilterByGapTag = useCallback(
    (tag: string) => {
      setRecruitTag((prev) => (prev === tag && !isMobile ? "全部" : tag));
      if (isMobile) {
        setMobileRecruitOpen(true);
      } else {
        recruitSearchRef.current?.focus();
      }
    },
    [isMobile]
  );

  const squadToDelete = squads.find((s) => s.squad.id === confirmDeleteId);

  const sharedOverlays = (
    <>
      <SquadGeneralDrawer
        general={inspectedGeneral}
        allGenerals={generals}
        inSquad={inspectedGeneral != null && memberIds.has(inspectedGeneral.id)}
        isSquadFull={(activeAnalysis?.squad.members.length ?? 0) >= 5}
        isMobile={isMobile}
        isSimulatedFrame={isSimulatedFrame}
        onClose={() => setInspectedGeneral(null)}
        onSelectGeneral={setInspectedGeneral}
        onToggleMember={handleToggleMember}
        onJumpToGeneralsPage={onJumpToGeneral}
      />

      <ConfirmDialog
        open={confirmDeleteId != null}
        title="确认删除编队"
        description={
          squadToDelete
            ? `确定要删除「${squadToDelete.squad.name}」吗？该编队的阵位与配装记录将被永久移除。`
            : "确定要删除当前编队吗？"
        }
        confirmLabel="确认删除"
        destructive
        contained={isSimulatedFrame}
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) void onDeleteSquad(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
      <ConfirmDialog
        open={confirmResetOpen}
        title="恢复五支经典名将编队"
        description="该操作会覆盖您当前的全部自建与修改编队，恢复为默认五支经典名将阵容，是否继续？"
        confirmLabel="确认恢复"
        destructive
        contained={isSimulatedFrame}
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setConfirmResetOpen(false);
          if (onResetDefaults) void onResetDefaults();
        }}
      />
    </>
  );

  if (isMobile) {
    return (
      <>
        <SquadMobileView
          squads={squads}
          activeAnalysis={activeAnalysis}
          generals={generals}
          weapons={weapons}
          horses={horses}
          books={books}
          formations={formations}
          memberIds={memberIds}
          equippedOwners={equippedOwners}
          recruitTag={recruitTag}
          nameDraft={nameDraft}
          notesDraft={notesDraft}
          isSimulatedFrame={isSimulatedFrame}
          recruitOpen={mobileRecruitOpen}
          equipGeneralId={mobileEquipGeneralId}
          onSelectSquad={onSelectSquad}
          onCreateSquad={() => void handleCreateSquad()}
          onDuplicateSquad={() => void handleDuplicateSquad()}
          onAutoEquip={handleAutoEquip}
          onRequestDeleteSquad={setConfirmDeleteId}
          onRequestResetDefaults={
            onResetDefaults ? () => setConfirmResetOpen(true) : undefined
          }
          onSetRecruitOpen={setMobileRecruitOpen}
          onSetRecruitTag={setRecruitTag}
          onFilterByGapTag={handleFilterByGapTag}
          onSetEquipGeneralId={setMobileEquipGeneralId}
          onInspectGeneral={setInspectedGeneral}
          onCompositionStart={() => {
            isComposingRef.current = true;
          }}
          onNameCompositionEnd={(val) => {
            isComposingRef.current = false;
            scheduleDraftCommit(val, notesDraft);
          }}
          onNotesCompositionEnd={(val) => {
            isComposingRef.current = false;
            scheduleDraftCommit(nameDraft, val);
          }}
          onNameChange={handleNameChange}
          onNotesChange={handleNotesChange}
          onBlurDrafts={() => scheduleDraftCommit(nameDraft, notesDraft, true)}
          onFormationChange={handleFormationChange}
          onToggleMember={handleToggleMember}
          onSetLeader={handleSetLeader}
          onMoveMember={handleMoveMember}
          onRemoveMember={handleRemoveMember}
          onEquipChange={handleEquipChange}
        />
        {sharedOverlays}
      </>
    );
  }

  const emptySlotCount = activeAnalysis
    ? Math.max(0, 5 - activeAnalysis.members.length)
    : 0;

  // =========================================================================
  // DESKTOP PRESENTATION (3-Column Tactical War Table)
  // =========================================================================
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Left Squad List */}
      <aside className="flex w-[250px] shrink-0 flex-col border-r border-border-subtle bg-[#191410]/94">
        <div className="flex items-center justify-between border-b border-border-subtle px-3.5 py-3">
          <span className="font-serif-cn text-sm font-bold text-gold-bright">
            {mode === "campaign" ? "本势力编队" : "模板编队"} ({squads.length})
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => void handleCreateSquad()}
              className="btn-cinnabar inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold"
            >
              <Plus className="h-3 w-3" aria-hidden="true" /> 新建
            </button>
            {onResetDefaults && (
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                aria-label="恢复经典预设编队"
                title="恢复经典预设编队"
                className="rounded-md border border-border-default bg-surface-card p-1.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-2 overflow-y-auto p-3">
          {squads.map((sq) => {
            const active = sq.squad.id === activeAnalysis?.squad.id;
            return (
              <button
                key={sq.squad.id}
                type="button"
                onClick={() => onSelectSquad(sq.squad.id)}
                className={`w-full rounded-xl p-3 text-left transition-all ${
                  active ? "card-surface-active" : "card-surface-interactive"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate font-serif-cn text-sm font-bold text-ink-primary">
                    {sq.squad.name}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                    {sq.members.length}/5
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span style={{ color: sq.synergyColor }} className="font-bold">
                    {sq.synergyGrade}
                  </span>
                  <span className="font-mono text-ink-secondary">
                    武{sq.avgForce} · 智{sq.avgIntellect}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Center Tactical Deck & Synergy Dashboard */}
      <section className="min-w-0 flex-1 overflow-y-auto p-5">
        {activeAnalysis ? (
          <div className="mx-auto max-w-4xl space-y-4">
            {/* Template Mode: Active Campaign Ownership Match & One-Click Import */}
            {mode === "template" && activeCampaign && onImportTemplateToCampaign && (() => {
              const ownedSet = new Set(activeCampaign.campaign.ownedGeneralIds);
              const ownedMembers = activeAnalysis.members.filter((m) =>
                ownedSet.has(m.general.id)
              );
              const missingMembers = activeAnalysis.members.filter(
                (m) => !ownedSet.has(m.general.id)
              );
              return (
                <div className="rounded-xl border border-gold/50 bg-gradient-to-r from-[#2B2016] to-[#1E1914] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-serif-cn font-bold text-gold-bright">
                        对照当前君主档「{activeCampaign.campaign.name}」：
                      </span>
                      <span className="ml-1.5 font-mono font-bold text-jade-bright">
                        已拥有 {ownedMembers.length} / {activeAnalysis.members.length} 将
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ownedMembers.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onImportTemplateToCampaign(activeAnalysis.squad, false)
                          }
                          className="inline-flex items-center gap-1 rounded-md border border-gold/60 bg-surface-active px-2.5 py-1 text-[11px] font-bold text-gold-bright hover:border-[#FFD700]"
                        >
                          <ArrowRightCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          按已拥有导入势力编队
                        </button>
                      )}
                      {missingMembers.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onImportTemplateToCampaign(activeAnalysis.squad, true)
                          }
                          className="btn-cinnabar inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold"
                        >
                          完整导入（缺将同步入麾下）
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    {activeAnalysis.members.map((m) => {
                      const has = ownedSet.has(m.general.id);
                      return (
                        <span
                          key={m.general.id}
                          className={`rounded-md border px-2 py-0.5 font-medium ${
                            has
                              ? "border-[#2D6A44] bg-[#163120] text-jade-bright"
                              : "border-dashed border-cinnabar/60 bg-[#2E1616] text-cinnabar-bright"
                          }`}
                        >
                          {m.general.name} · {has ? "已有" : "未得"}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="card-surface rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <input
                  type="text"
                  aria-label="编队名称"
                  value={nameDraft}
                  onCompositionStart={() => {
                    isComposingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    isComposingRef.current = false;
                    scheduleDraftCommit(e.currentTarget.value, notesDraft);
                  }}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onBlur={() => scheduleDraftCommit(nameDraft, notesDraft, true)}
                  className="min-w-[200px] flex-1 rounded-md border border-border-default bg-surface-base px-3 py-1.5 font-serif-cn text-lg font-bold text-ink-primary focus:border-gold focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <ThemedSelect
                    ariaLabel="编队阵法"
                    prefix="阵法："
                    value={
                      activeAnalysis.squad.formationId != null
                        ? String(activeAnalysis.squad.formationId)
                        : ""
                    }
                    options={formations.map((f) => ({
                      value: String(f.id),
                      label: f.name,
                      badge: f.group,
                    }))}
                    onChange={(val) =>
                      handleFormationChange(val ? Number(val) : null)
                    }
                    align="right"
                    menuMinWidth={184}
                  />
                  <button
                    type="button"
                    onClick={() => void handleDuplicateSquad()}
                    className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2.5 py-1.5 text-xs text-ink-secondary hover:border-gold hover:text-gold-bright"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" /> 复制
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(activeAnalysis.squad.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#612525] bg-[#301616] px-2.5 py-1.5 text-xs text-cinnabar-bright hover:border-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> 删除
                  </button>
                </div>
              </div>

              <input
                type="text"
                aria-label="战术备注"
                value={notesDraft}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  isComposingRef.current = false;
                  scheduleDraftCommit(nameDraft, e.currentTarget.value);
                }}
                onChange={(e) => handleNotesChange(e.target.value)}
                onBlur={() => scheduleDraftCommit(nameDraft, notesDraft, true)}
                placeholder="填写编队战术备注（如：前锋破阵、伏兵连发、专攻城池...）"
                className="w-full rounded-md border border-border-subtle bg-surface-base/90 px-3 py-1.5 text-xs text-ink-secondary placeholder-ink-muted focus:border-gold focus:outline-none"
              />
            </div>

            {/* Interactive Synergy Dashboard (click uncovered tags to fill gaps!) */}
            <SynergyCard
              analysis={activeAnalysis}
              activeRecruitTag={recruitTag}
              onFilterRecruitByTag={handleFilterByGapTag}
            />

            {/* 5-Slot Tactical Member Deck */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-serif-cn text-sm font-bold text-gold-bright">
                    五将出战阵位 ({activeAnalysis.members.length} / 5)
                  </span>
                  <span className="ml-2 text-[11px] text-ink-muted">
                    点击武将查看雷达与技能 · 拖拽可调整阵位顺序
                  </span>
                </div>
                {activeAnalysis.members.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleAutoEquip}
                      title="按武力/智力/主将优先级自动分配队内不重复的最强神兵宝马兵书"
                      className="inline-flex items-center gap-1 rounded-md border border-gold/60 bg-surface-active px-2.5 py-1 text-[11px] font-semibold text-gold-bright transition-colors hover:bg-[#4B3724]"
                    >
                      <Wand2 className="h-3 w-3" aria-hidden="true" />
                      一键智能配装
                    </button>
                    <button
                      type="button"
                      onClick={handleClearEquip}
                      title="清空本编队所有成员装备"
                      className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-card px-2 py-1 text-[11px] text-ink-secondary hover:border-gold hover:text-ink-primary"
                    >
                      <Eraser className="h-3 w-3" aria-hidden="true" />
                      卸下装备
                    </button>
                  </div>
                )}
              </div>

              {activeAnalysis.members.map((m, idx) => (
                <SquadMemberCard
                  key={m.general.id}
                  member={m}
                  index={idx}
                  totalMembers={activeAnalysis.members.length}
                  isLeader={activeAnalysis.squad.leaderId === m.general.id}
                  isMobile={false}
                  weapons={weapons}
                  horses={horses}
                  books={books}
                  equippedOwners={equippedOwners}
                  isDropTarget={dragTargetId === m.general.id}
                  onInspectGeneral={setInspectedGeneral}
                  onSetLeader={handleSetLeader}
                  onMove={handleMoveMember}
                  onRemove={handleRemoveMember}
                  onEquipChange={handleEquipChange}
                  onDragStartSlot={() => setDragTargetId(null)}
                  onDragOverSlot={setDragTargetId}
                  onDropOnSlot={handleDropOnSlot}
                  onDragEndSlot={() => {
                    setDragTargetId(null);
                    setEmptyDropActive(false);
                  }}
                />
              ))}

              {/* Empty Tactical Slots (click to focus Recruit Pool OR drop recruit directly) */}
              {Array.from({ length: emptySlotCount }).map((_, offset) => {
                const slotIdx = activeAnalysis.members.length + offset;
                return (
                  <button
                    key={`empty-${slotIdx}`}
                    type="button"
                    onClick={() => recruitSearchRef.current?.focus()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setEmptyDropActive(true);
                    }}
                    onDragLeave={() => setEmptyDropActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      const draggedId = Number(e.dataTransfer.getData("text/plain"));
                      if (Number.isFinite(draggedId) && draggedId > 0) {
                        handleDropOnEmptySlot(draggedId);
                      }
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl border border-dashed px-4 py-3 text-left transition-colors ${
                      emptyDropActive
                        ? "border-gold bg-surface-active/60"
                        : "border-border-default/80 bg-surface-base/55 hover:border-gold/70 hover:bg-surface-panel/70"
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border-default bg-surface-card font-serif-cn text-xs font-bold text-ink-muted">
                      {SLOT_NUMERALS[slotIdx] ?? slotIdx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="font-serif-cn text-sm font-semibold text-ink-secondary">
                        {SLOT_ROLES[slotIdx] ?? "阵位"} · 虚位以待
                      </span>
                      <span className="ml-2 text-xs text-ink-muted">
                        点击聚焦右侧征召池，或将名将直接拖入此阵位
                      </span>
                    </div>
                    <Plus className="h-4 w-4 text-gold" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <EmptyState
            title="暂无自建编队"
            description="点击下方按钮创建您的第一支精锐军团。"
            actionLabel="创建新编队"
            onAction={() => void handleCreateSquad()}
          />
        )}
      </section>

      {/* Right Live Recruitment Pool */}
      <aside className="flex w-[348px] shrink-0 flex-col border-l border-border-subtle bg-[#191410]/94">
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-3">
          <div className="min-w-0">
            <div className="truncate font-serif-cn text-sm font-bold text-gold-bright">
              {mode === "campaign"
                ? `${campaignLabel ?? "麾下"}待命将 (${recruitPoolCount})`
                : `全图鉴征召池 (${recruitPoolCount})`}
            </div>
            <div className="text-[11px] text-ink-muted">
              点击查档案 · 点「+征召」或拖拽入阵位
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {mode === "campaign" && onOpenRecruitGeneral && (
              <button
                type="button"
                onClick={onOpenRecruitGeneral}
                className="inline-flex items-center gap-1 rounded-md border border-gold/60 bg-surface-active px-2 py-1 text-[10.5px] font-bold text-gold-bright hover:border-[#FFD700]"
              >
                <UserPlus className="h-3 w-3" aria-hidden="true" />
                招募新将
              </button>
            )}
            {recruitTag !== "全部" && (
              <button
                type="button"
                onClick={() => setRecruitTag("全部")}
                className="rounded border border-gold/50 bg-surface-active px-2 py-0.5 text-[10px] font-medium text-gold-bright"
              >
                {recruitTag} ✕
              </button>
            )}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <RecruitPoolPanel
            generals={generals}
            memberIds={memberIds}
            isSquadFull={(activeAnalysis?.squad.members.length ?? 0) >= 5}
            selectedTag={recruitTag}
            onTagChange={setRecruitTag}
            searchInputRef={recruitSearchRef}
            onInspectGeneral={setInspectedGeneral}
            onToggleMember={handleToggleMember}
            onCountChange={setRecruitPoolCount}
          />
        </div>
      </aside>

      {sharedOverlays}
    </div>
  );
}
