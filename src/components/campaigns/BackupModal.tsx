import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Download, Upload, Copy, Check, FileJson } from "lucide-react";
import { useAccessibleModal } from "../common/modalStack";
import { useMobilePortalContainer } from "../common/PortalContext";

interface BackupModalProps {
  open: boolean;
  isMobile?: boolean;
  contained?: boolean;
  onClose: () => void;
  onExportJson: () => Promise<string>;
  onImportJson: (json: string, replace: boolean) => Promise<void>;
}

export function BackupModal({
  open,
  isMobile = false,
  contained = false,
  onClose,
  onExportJson,
  onImportJson,
}: BackupModalProps) {
  const [tab, setTab] = useState<"export" | "import">("export");
  const [exportedText, setExportedText] = useState("");
  const [importText, setImportText] = useState("");
  const [replaceMode, setReplaceMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const portalTarget = useMobilePortalContainer();
  useAccessibleModal(open, onClose, boxRef, closeRef);

  if (!open) return null;

  const handleGenerateExport = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const json = await onExportJson();
      setExportedText(json);
      setStatusMsg("已生成最新存档备份 JSON，可直接下载文件或复制。");
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "导出失败");
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadFile = async () => {
    const json = exportedText || (await onExportJson());
    setExportedText(json);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `tianjige_backup_${stamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("已触发备份文件下载。");
  };

  const handleCopy = async () => {
    const json = exportedText || (await onExportJson());
    setExportedText(json);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setStatusMsg("已复制到剪贴板，可在 Surface Go / 手机端直接粘贴导入。");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setErrorMsg("系统限制剪贴板访问，请长按下方文本框手动全选复制。");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImportText(String(reader.result ?? ""));
      setStatusMsg(`已读取文件「${file.name}」，点击确认导入即可恢复。`);
      setErrorMsg(null);
    };
    reader.readAsText(file, "utf-8");
  };

  const handleDoImport = async () => {
    if (!importText.trim()) {
      setErrorMsg("请先选择备份 JSON 文件或粘贴存档内容。");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onImportJson(importText, replaceMode);
      setImportText("");
      onClose();
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "导入失败，请检查 JSON 格式");
    } finally {
      setBusy(false);
    }
  };

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="存档导出与导入备份"
      onClick={onClose}
      className={`${contained && portalTarget ? "absolute" : "fixed"} inset-0 z-[58] flex ${
        isMobile ? "items-end p-2" : "items-center justify-center p-5"
      } bg-black/78 backdrop-blur-sm animate-fade-in`}
    >
      <div
        ref={boxRef}
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full flex-col overflow-hidden rounded-2xl border border-gold/65 bg-[#1D1712] shadow-2xl animate-pop ${
          isMobile ? "max-h-[90%]" : "max-h-[88vh] max-w-xl"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border-subtle bg-[#17120E] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileJson className="h-4 w-4 text-gold" aria-hidden="true" />
            <h2 className="font-serif-cn text-base font-bold text-gold-bright">
              离线存档导出 / 跨设备恢复
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="touch-target flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-surface-card text-ink-secondary hover:border-gold hover:text-gold-bright"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto">
          <div className="grid grid-cols-2 rounded-lg border border-border-subtle bg-surface-base p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setTab("export");
                setErrorMsg(null);
              }}
              className={`rounded-md py-2 transition-colors ${
                tab === "export"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              导出存档备份
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("import");
                setErrorMsg(null);
              }}
              className={`rounded-md py-2 transition-colors ${
                tab === "import"
                  ? "bg-surface-active text-gold-bright"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              导入存档恢复
            </button>
          </div>

          {tab === "export" ? (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-ink-secondary">
                将全部君主征程存档（麾下武将、备注与势力编队）以及外部模板编队打包为单个 JSON 文件，方便在电脑、Surface Go 与手机之间同步。
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDownloadFile()}
                  className="btn-cinnabar touch-target inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  下载 JSON 备份文件
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCopy()}
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-gold/55 bg-surface-active px-3.5 py-2 text-xs font-semibold text-gold-bright"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-jade-bright" aria-hidden="true" />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  )}
                  {copied ? "已复制 JSON" : "复制 JSON 文本"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleGenerateExport()}
                  className="touch-target inline-flex items-center gap-1 rounded-lg border border-border-default bg-surface-card px-3 py-2 text-xs text-ink-secondary hover:border-gold"
                >
                  预览内容
                </button>
              </div>
              {exportedText && (
                <textarea
                  readOnly
                  rows={8}
                  value={exportedText}
                  className="w-full rounded-lg border border-border-default bg-surface-base p-2.5 font-mono text-[11px] text-ink-secondary focus:outline-none"
                />
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="touch-target inline-flex items-center gap-1.5 rounded-lg border border-gold/55 bg-surface-active px-3.5 py-2 text-xs font-semibold text-gold-bright"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  选择本地 .json 文件
                </button>
                <span className="text-[11px] text-ink-muted">
                  或直接将备份 JSON 粘贴到下方文本框
                </span>
              </div>

              <textarea
                rows={7}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder='{"schemaVersion": 1, "campaigns": [...], ...}'
                className="w-full rounded-lg border border-border-default bg-surface-base p-2.5 font-mono text-[11px] text-ink-primary placeholder-ink-muted focus:border-gold focus:outline-none"
              />

              <div className="flex flex-wrap gap-3 text-xs">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-ink-primary">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={!replaceMode}
                    onChange={() => setReplaceMode(false)}
                    className="accent-gold"
                  />
                  <span>合并新增存档（推荐，保留现有存档）</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-cinnabar-bright">
                  <input
                    type="radio"
                    name="import-mode"
                    checked={replaceMode}
                    onChange={() => setReplaceMode(true)}
                    className="accent-cinnabar"
                  />
                  <span>完全覆盖恢复</span>
                </label>
              </div>

              <button
                type="button"
                disabled={busy || !importText.trim()}
                onClick={() => void handleDoImport()}
                className="btn-cinnabar touch-target w-full rounded-lg py-2.5 text-xs font-bold disabled:opacity-45"
              >
                {busy ? "正在校验并导入..." : "确认导入存档"}
              </button>
            </div>
          )}

          {statusMsg && (
            <div className="rounded-lg border border-jade/50 bg-[#142C1F] px-3 py-2 text-xs text-jade-bright">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-lg border border-cinnabar/60 bg-[#321616] px-3 py-2 text-xs text-cinnabar-bright">
              {errorMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (contained && portalTarget) {
    return createPortal(modal, portalTarget);
  }
  return createPortal(modal, document.body);
}
