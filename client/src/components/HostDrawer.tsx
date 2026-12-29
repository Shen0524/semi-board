import { useEffect, useState } from 'react';
import {
  Columns3,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  KeyRound,
  LayoutGrid,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { BoardColumn, BoardLayout, NoteItem, PublicBoard } from '@shared/types';
import { ApiError, updateBoard, verifyBoardPin } from '../api';
import { useI18n } from '../i18n';
import { exportBoardAsCsv, exportBoardAsMarkdown } from '../utils/export';

interface HostDrawerProps {
  board: PublicBoard;
  notes: NoteItem[];
  storageMode: 'json' | 'firestore';
  hostToken: string | null;
  onUnlock: (token: string) => void;
  onLogout: () => void;
  onBoardUpdated: (board: PublicBoard) => void;
  onClose: () => void;
}

export function HostDrawer({
  board,
  notes,
  storageMode,
  hostToken,
  onUnlock,
  onLogout,
  onBoardUpdated,
  onClose,
}: HostDrawerProps) {
  const { t } = useI18n();

  // PIN unlock state
  const [pinInput, setPinInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  // Settings form state
  const [title, setTitle] = useState(board.title);
  const [subtitle, setSubtitle] = useState(board.subtitle);
  const [layout, setLayout] = useState<BoardLayout>(board.layout);
  const [locked, setLocked] = useState(board.locked);
  const [columns, setColumns] = useState<BoardColumn[]>(board.columns);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setTitle(board.title);
    setSubtitle(board.subtitle);
    setLayout(board.layout);
    setLocked(board.locked);
    setColumns(board.columns);
  }, [board]);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    if (!pinInput.trim()) return;
    setVerifying(true);
    try {
      const res = await verifyBoardPin(board.slug, pinInput.trim());
      onUnlock(res.hostToken);
      setPinInput('');
    } catch {
      setPinError(t.wrongPin);
    } finally {
      setVerifying(false);
    }
  };

  const handleSave = async () => {
    if (!hostToken) return;
    setSaveError(null);
    setSaving(true);
    try {
      const cleanedColumns = columns
        .map((c, idx) => ({ ...c, title: c.title.trim(), order: idx }))
        .filter((c) => c.title.length > 0);
      const res = await updateBoard(
        board.slug,
        {
          title: title.trim(),
          subtitle: subtitle.trim(),
          layout,
          locked,
          columns: cleanedColumns,
        },
        hostToken
      );
      onBoardUpdated(res.board);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1800);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
      } else {
        setSaveError(t.errors.GENERIC);
      }
    } finally {
      setSaving(false);
    }
  };

  const addColumn = () => {
    if (columns.length >= 8) return;
    const id = `col-${Date.now().toString(36)}`;
    setColumns((prev) => [...prev, { id, title: '', order: prev.length }]);
  };

  const updateColumnTitle = (id: string, value: string) => {
    setColumns((prev) => prev.map((c) => (c.id === id ? { ...c, title: value } : c)));
  };

  const removeColumn = (id: string) => {
    setColumns((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#2C302E]/35 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        className="semi-scroll flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#E7E1D7] bg-[#FFFDFA] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3B18A]/20 text-[#3F4B30]">
              {hostToken ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <KeyRound className="h-5 w-5" />
              )}
            </div>
            <h2 className="font-display text-xl font-semibold text-[#2C302E]">
              {t.hostDrawerTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#666C68] transition hover:bg-[#F3EFE8]"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!hostToken ? (
          <form onSubmit={handleVerifyPin} className="space-y-4">
            <p className="text-sm leading-relaxed text-[#555B57]">{t.enterPinPrompt}</p>

            {board.slug === 'demo-seminar' ? (
              <div className="rounded-xl border border-[#D4A373]/40 bg-[#D4A373]/12 px-3.5 py-2.5 text-xs font-medium text-[#7A542B]">
                {t.demoPinNote}
              </div>
            ) : null}

            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder={t.pinPlaceholder}
              autoFocus
              className="h-12 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/70 px-4 text-center font-mono text-lg tracking-widest text-[#2C302E] outline-none focus:border-[#2C302E]"
            />

            {pinError ? (
              <p className="text-sm font-medium text-[#964F3B]">{pinError}</p>
            ) : null}

            <button
              type="submit"
              disabled={verifying}
              className="h-11 w-full rounded-full bg-[#2C302E] text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542] disabled:opacity-60"
            >
              {verifying ? t.verifying : t.unlock}
            </button>
          </form>
        ) : (
          <div className="flex flex-1 flex-col gap-6">
            {/* Storage indicator */}
            <div className="flex items-center justify-between rounded-2xl border border-[#E7E1D7] bg-[#FAF7F2] px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#555B57]">
                <Database className="h-4 w-4 text-[#7A93AC]" />
                {t.storageMode}
              </span>
              <span className="rounded-full bg-[#FFFDFA] px-2.5 py-0.5 font-semibold text-[#2C302E] ring-1 ring-[#E7E1D7]">
                {storageMode === 'firestore' ? t.storageFirestore : t.storageJson}
              </span>
            </div>

            {/* Settings */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#8C8F8B]">
                {t.boardSettings}
              </h3>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2C302E]">
                  {t.boardTitleLabel}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={80}
                  className="h-10 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3 text-sm outline-none focus:border-[#2C302E]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2C302E]">
                  {t.boardSubtitleLabel}
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  maxLength={180}
                  className="h-10 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3 text-sm outline-none focus:border-[#2C302E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLayout('wall')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                    layout === 'wall'
                      ? 'border-[#2C302E] bg-[#2C302E] text-[#FAF7F2]'
                      : 'border-[#DFD8CC] bg-[#FFFDFA] text-[#555B57] hover:bg-[#F3EFE8]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  {t.wallLayout}
                </button>
                <button
                  type="button"
                  onClick={() => setLayout('shelf')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                    layout === 'shelf'
                      ? 'border-[#2C302E] bg-[#2C302E] text-[#FAF7F2]'
                      : 'border-[#DFD8CC] bg-[#FFFDFA] text-[#555B57] hover:bg-[#F3EFE8]'
                  }`}
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  {t.shelfLayout}
                </button>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E7E1D7] bg-[#FAF7F2]/60 px-3.5 py-2.5 text-xs font-semibold text-[#2C302E]">
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#C97B63]" />
                  {t.lockBoardLabel}
                </span>
                <input
                  type="checkbox"
                  checked={locked}
                  onChange={(e) => setLocked(e.target.checked)}
                  className="h-4 w-4 accent-[#2C302E]"
                />
              </label>

              {layout === 'shelf' ? (
                <div className="space-y-2 rounded-2xl border border-[#E7E1D7] bg-[#FAF7F2]/50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#2C302E]">
                      {t.manageColumns}
                    </span>
                    <button
                      type="button"
                      onClick={addColumn}
                      className="inline-flex items-center gap-1 rounded-full bg-[#FFFDFA] px-2.5 py-1 text-[11px] font-semibold text-[#2C302E] ring-1 ring-[#DFD8CC] hover:bg-[#F3EFE8]"
                    >
                      <Plus className="h-3 w-3" />
                      {t.addColumn}
                    </button>
                  </div>
                  {columns.map((col, idx) => (
                    <div key={col.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={col.title}
                        onChange={(e) => updateColumnTitle(col.id, e.target.value)}
                        placeholder={t.columnPlaceholder(idx + 1)}
                        maxLength={60}
                        className="h-9 flex-1 rounded-lg border border-[#DFD8CC] bg-[#FFFDFA] px-2.5 text-xs outline-none focus:border-[#2C302E]"
                      />
                      <button
                        type="button"
                        onClick={() => removeColumn(col.id)}
                        className="rounded-lg p-1.5 text-[#8C8F8B] hover:bg-[#C97B63]/15 hover:text-[#964F3B]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              {saveError ? (
                <p className="text-xs font-medium text-[#964F3B]">{saveError}</p>
              ) : null}

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="h-10 w-full rounded-full bg-[#2C302E] text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542] disabled:opacity-60"
              >
                {savedNotice ? t.saved : t.saveSettings}
              </button>
            </section>

            {/* Export */}
            <section className="space-y-3 border-t border-[#EAE4D9] pt-5">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8C8F8B]">
                <Download className="h-3.5 w-3.5" />
                <span>{t.exportData}</span>
              </div>
              <p className="text-xs leading-relaxed text-[#666C68]">{t.exportHint}</p>
              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => exportBoardAsMarkdown(board, notes, t.anonymous)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#DFD8CC] bg-[#FAF7F2] text-xs font-semibold text-[#2C302E] transition hover:border-[#2C302E]/40 hover:bg-[#F2ECE2]"
                >
                  <FileText className="h-4 w-4 text-[#7A93AC]" />
                  <span>{t.exportMarkdown}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportBoardAsCsv(board, notes, t.anonymous)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#DFD8CC] bg-[#FAF7F2] text-xs font-semibold text-[#2C302E] transition hover:border-[#2C302E]/40 hover:bg-[#F2ECE2]"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#A3B18A]" />
                  <span>{t.exportCsv}</span>
                </button>
              </div>
            </section>

            {/* Logout */}
            <div className="mt-auto border-t border-[#EAE4D9] pt-4">
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#DFD8CC] text-xs font-semibold text-[#666C68] transition hover:bg-[#F3EFE8] hover:text-[#2C302E]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t.lockHost}</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
