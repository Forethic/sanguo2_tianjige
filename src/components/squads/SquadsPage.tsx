import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, Copy, RotateCcw } from "lucide-react";
import type {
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
import { SquadMemberCard, type EquipField } from "./SquadMemberCard";
import { RecruitPoolPanel } from "./RecruitPoolPanel";
import { SquadMobileView } from "./SquadMobileView";

interface SquadsPageProps {
  squads: SquadAnalysis[];
  activeSquadId: string | null;
  onSelectSquad: (id: string) => void;
  onSaveSquad: (squad: Squad) => Promise<SquadAnalysis | void>;
  onDeleteSquad: (squadId: string) => Promise<void>;
  onResetDefaults: () => Promise<void>;
  generals: General[];
  items: ItemInfo[];
  formations: FormationInfo[];
  isMobile: boolean;
  isSimulatedFrame: boolean;
}

export function SquadsPage({
  squads,
  activeSquadId,
  onSelectSquad,
  onSaveSquad,
  onDeleteSquad,
  onResetDefaults,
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
  const [recruitPoolCount, setRecruitPoolCount] = useState(generals.length);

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

  // Sync drafts when switching active squad & close stale mobile equip sheet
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

  // Clean up pending draft timer on unmount
  useEffect(() => {
    return () => {
      if (draftTimerRef.current != null) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, []);

  const weapons = useMemo(() => items.filter((i) => i.category === "weapon"), [items]);
  const horses = useMemo(() => items.filter((i) => i.category === "horse"), [items]);
  const books = useMemo(() => items.filter((i) => i.category === "book"), [items]);

  const memberIds = useMemo(
    () => new Set(activeAnalysis?.squad.members.map((m) => m.generalId) ?? []),
    [activeAnalysis]
  );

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
    if (!isComposingRef.current) {
      scheduleDraftCommit(val, notesDraft);
    }
  };

  const handleNotesChange = (val: string) => {
    setNotesDraft(val);
    if (!isComposingRef.current) {
      scheduleDraftCommit(nameDraft, val);
    }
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

  const handleSetLeader = useCallback(
    (generalId: number) => {
      enqueueUpdate((sq) => ({ ...sq, leaderId: generalId }));
    },
    [enqueueUpdate]
  );

  const handleRemoveMember = useCallback(
    (generalId: number) => {
      if (mobileEquipGeneralId === generalId) {
        setMobileEquipGeneralId(null);
      }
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

  const handleFormationChange = useCallback(
    (formationId: number | null) => {
      enqueueUpdate((sq) => ({ ...sq, formationId }));
    },
    [enqueueUpdate]
  );

  const squadToDelete = squads.find((s) => s.squad.id === confirmDeleteId);

  const confirmModals = (
    <>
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
          void onResetDefaults();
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
          nameDraft={nameDraft}
          notesDraft={notesDraft}
          isSimulatedFrame={isSimulatedFrame}
          recruitOpen={mobileRecruitOpen}
          equipGeneralId={mobileEquipGeneralId}
          onSelectSquad={onSelectSquad}
          onCreateSquad={() => void handleCreateSquad()}
          onDuplicateSquad={() => void handleDuplicateSquad()}
          onRequestDeleteSquad={setConfirmDeleteId}
          onRequestResetDefaults={() => setConfirmResetOpen(true)}
          onSetRecruitOpen={setMobileRecruitOpen}
          onSetEquipGeneralId={setMobileEquipGeneralId}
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
        {confirmModals}
      </>
    );
  }

  // =========================================================================
  // DESKTOP PRESENTATION (3-Column Tactical War Table)
  // =========================================================================
  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Left Squad List */}
      <aside className="flex w-[256px] shrink-0 flex-col border-r border-border-subtle bg-[#191410]/94">
        <div className="flex items-center justify-between border-b border-border-subtle px-3.5 py-3">
          <span className="font-serif-cn text-sm font-bold text-gold-bright">
            我的编队 ({squads.length})
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => void handleCreateSquad()}
              className="btn-cinnabar inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold"
            >
              <Plus className="h-3 w-3" aria-hidden="true" /> 新建
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              aria-label="恢复经典预设编队"
              title="恢复经典预设编队"
              className="rounded-md border border-border-default bg-surface-card p-1.5 text-ink-secondary hover:border-gold hover:text-gold-bright"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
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
            <div className="card-surface rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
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
                  className="min-w-[220px] flex-1 rounded-md border border-border-default bg-surface-base px-3 py-1.5 font-serif-cn text-lg font-bold text-ink-primary focus:border-gold focus:outline-none"
                />
                <div className="flex items-center gap-2">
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

            {/* Live Synergy Dashboard with Gauge Ring */}
            <SynergyCard analysis={activeAnalysis} />

            {/* 5-Member Deck */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span className="font-serif-cn text-sm font-bold text-gold-bright">
                  出战编队阵位 ({activeAnalysis.members.length} / 5)
                </span>
                <span>支持调序、设为主将及神兵宝马兵书模拟配装</span>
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
                  onSetLeader={handleSetLeader}
                  onMove={handleMoveMember}
                  onRemove={handleRemoveMember}
                  onEquipChange={handleEquipChange}
                />
              ))}

              {activeAnalysis.members.length === 0 && (
                <EmptyState
                  title="虚席以待名将"
                  description="请从右侧「名将征召池」按标签或拼音挑选最多 5 名武将加入本编队。"
                />
              )}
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
      <aside className="flex w-[344px] shrink-0 flex-col border-l border-border-subtle bg-[#191410]/94">
        <div className="border-b border-border-subtle px-4 py-3">
          <div className="font-serif-cn text-sm font-bold text-gold-bright">
            名将征召池 ({recruitPoolCount})
          </div>
          <div className="text-[11px] text-ink-muted">
            按标签或拼音秒搜，一键征召入队
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <RecruitPoolPanel
            generals={generals}
            memberIds={memberIds}
            isSquadFull={(activeAnalysis?.squad.members.length ?? 0) >= 5}
            onToggleMember={handleToggleMember}
            onCountChange={setRecruitPoolCount}
          />
        </div>
      </aside>

      {confirmModals}
    </div>
  );
}
