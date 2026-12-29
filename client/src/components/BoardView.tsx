import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Lock,
  MessageSquareText,
  Plus,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  NOTE_COLORS,
  type NoteColor,
  type NoteItem,
  type PublicBoard,
  type ReactionKey,
  type SseEvent,
} from '@shared/types';
import {
  ApiError,
  deleteNote,
  getBoard,
  getHostToken,
  getVisitorId,
  setHostToken,
  toggleReaction,
  updateNote,
} from '../api';
import { useI18n } from '../i18n';
import { HostDrawer } from './HostDrawer';
import { ImageLightbox } from './ImageLightbox';
import { NOTE_PALETTE, NoteCard } from './NoteCard';
import { NoteComposerModal } from './NoteComposerModal';
import { QrProjectorModal } from './QrProjectorModal';

interface BoardViewProps {
  slug: string;
  onGoHome: () => void;
  onHeaderMeta: (meta: { title: string; isLive: boolean; isHost: boolean }) => void;
  qrOpen: boolean;
  setQrOpen: (open: boolean) => void;
  hostOpen: boolean;
  setHostOpen: (open: boolean) => void;
}

function sortNotes(list: NoteItem[]): NoteItem[] {
  return [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function BoardView({
  slug,
  onGoHome,
  onHeaderMeta,
  qrOpen,
  setQrOpen,
  hostOpen,
  setHostOpen,
}: BoardViewProps) {
  const { t } = useI18n();
  const visitorId = useMemo(() => getVisitorId(), []);

  const [board, setBoard] = useState<PublicBoard | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [storageMode, setStorageMode] = useState<'json' | 'firestore'>('json');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [isLive, setIsLive] = useState(false);

  const [hostToken, setHostTokenState] = useState<string | null>(() => getHostToken(slug));
  const [composerOpen, setComposerOpen] = useState(false);
  const [composerColumnId, setComposerColumnId] = useState<string | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [colorFilter, setColorFilter] = useState<NoteColor | 'all'>('all');

  const loadBoard = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const res = await getBoard(slug);
      setBoard(res.board);
      setNotes(sortNotes(res.notes));
      setStorageMode(res.storage);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNotFound(true);
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setHostTokenState(getHostToken(slug));
    void loadBoard();
  }, [slug, loadBoard]);

  // Real-time SSE sync
  useEffect(() => {
    if (!slug || notFound) return;
    const source = new EventSource(`/api/boards/${encodeURIComponent(slug)}/stream`);

    source.onopen = () => {
      setIsLive(true);
    };

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as SseEvent;
        if (data.type === 'note_created') {
          setNotes((prev) => {
            if (prev.some((n) => n.id === data.note.id)) return prev;
            return sortNotes([data.note, ...prev]);
          });
        } else if (data.type === 'note_updated') {
          setNotes((prev) =>
            sortNotes(prev.map((n) => (n.id === data.note.id ? data.note : n)))
          );
        } else if (data.type === 'note_deleted') {
          setNotes((prev) => prev.filter((n) => n.id !== data.noteId));
        } else if (data.type === 'board_updated') {
          setBoard(data.board);
        }
      } catch {
        // ignore malformed events
      }
    };

    source.onerror = () => {
      setIsLive(false);
    };

    return () => {
      source.close();
    };
  }, [slug, notFound]);

  useEffect(() => {
    if (board) {
      onHeaderMeta({ title: board.title, isLive, isHost: Boolean(hostToken) });
    }
  }, [board, isLive, hostToken, onHeaderMeta]);

  const handleUnlock = (token: string) => {
    setHostToken(slug, token);
    setHostTokenState(token);
  };

  const handleLogout = () => {
    setHostToken(slug, null);
    setHostTokenState(null);
  };

  const handleReact = async (noteId: string, reaction: ReactionKey) => {
    // Optimistic update
    setNotes((prev) =>
      prev.map((n) => {
        if (n.id !== noteId) return n;
        const list = [...(n.reactions?.[reaction] || [])];
        const idx = list.indexOf(visitorId);
        if (idx === -1) list.push(visitorId);
        else list.splice(idx, 1);
        return { ...n, reactions: { ...n.reactions, [reaction]: list } };
      })
    );
    try {
      const res = await toggleReaction(slug, noteId, reaction, visitorId);
      setNotes((prev) => sortNotes(prev.map((n) => (n.id === noteId ? res.note : n))));
    } catch {
      void loadBoard();
    }
  };

  const handleTogglePin = async (noteId: string, nextPinned: boolean) => {
    if (!hostToken) return;
    try {
      const res = await updateNote(slug, noteId, { pinned: nextPinned }, hostToken);
      setNotes((prev) => sortNotes(prev.map((n) => (n.id === noteId ? res.note : n))));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
    }
  };

  const handleMoveColumn = async (noteId: string, columnId: string) => {
    if (!hostToken) return;
    try {
      const res = await updateNote(slug, noteId, { columnId }, hostToken);
      setNotes((prev) => sortNotes(prev.map((n) => (n.id === noteId ? res.note : n))));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!hostToken) return;
    try {
      await deleteNote(slug, noteId, hostToken);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleLogout();
    }
  };

  const openComposer = (columnId: string | null = null) => {
    setComposerColumnId(columnId);
    setComposerOpen(true);
  };

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((note) => {
      if (colorFilter !== 'all' && note.color !== colorFilter) return false;
      if (q) {
        const hay = `${note.author} ${note.content}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, search, colorFilter]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="h-24 animate-pulse rounded-3xl border border-[#E7E1D7] bg-[#FFFDFA]/70" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-[#E7E1D7] bg-[#FFFDFA]/60"
            />
          ))}
        </div>
      </div>
    );
  }

  if (notFound || !board) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <img
          src="/assets/empty-board.png"
          alt=""
          className="mb-5 h-40 w-auto rounded-2xl object-contain mix-blend-multiply"
        />
        <h2 className="font-display text-2xl font-semibold text-[#2C302E]">
          {t.errors.BOARD_NOT_FOUND}
        </h2>
        <p className="mt-2 font-mono text-xs text-[#8C8F8B]">/{slug}</p>
        <button
          type="button"
          onClick={onGoHome}
          className="mt-6 rounded-full bg-[#2C302E] px-6 py-2.5 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542]"
        >
          {t.backHome}
        </button>
      </div>
    );
  }

  const orderedColumns = [...board.columns].sort((a, b) => a.order - b.order);

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-28 pt-6 sm:px-6">
      {/* Board Hero Strip */}
      <section className="rounded-[24px] border border-[#E7E1D7] bg-[#FFFDFA]/92 px-5 py-5 semi-card-shadow backdrop-blur-xs sm:px-7 sm:py-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#555B57]">
                <MessageSquareText className="h-3 w-3 text-[#A3B18A]" />
                {t.notesCount(notes.length)}
              </span>
              {board.locked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#C97B63]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#964F3B]">
                  <Lock className="h-3 w-3" />
                  {t.lockedBadge}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#A3B18A]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#3F4B30]">
                  <Sparkles className="h-3 w-3" />
                  {t.openBadge}
                </span>
              )}
              <span className="font-mono text-[11px] text-[#8C8F8B]">/{board.slug}</span>
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#2C302E] sm:text-3xl">
              {board.title}
            </h1>
            {board.subtitle ? (
              <p className="mt-1 text-sm text-[#555B57]">{board.subtitle}</p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#DFD8CC] bg-[#FAF7F2] px-4 text-xs font-semibold text-[#2C302E] transition hover:bg-[#F2ECE2]"
            >
              <QrCode className="h-4 w-4 text-[#C97B63]" />
              <span>{t.qrProject}</span>
            </button>

            {!board.locked ? (
              <button
                type="button"
                onClick={() => openComposer(null)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2C302E] px-5 text-xs font-semibold text-[#FAF7F2] shadow-xs transition hover:bg-[#3F4542]"
              >
                <Plus className="h-4 w-4" />
                <span>{t.addNote}</span>
              </button>
            ) : null}
          </div>
        </div>

        {board.locked ? (
          <div className="mt-4 rounded-xl border border-[#C97B63]/35 bg-[#C97B63]/10 px-3.5 py-2 text-xs font-medium text-[#8C3D28]">
            {t.boardLockedHint}
          </div>
        ) : null}

        {/* Filter bar */}
        <div className="mt-5 flex flex-col gap-3 border-t border-[#EFE9DE] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C8F8B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-9 w-full rounded-full border border-[#E7E1D7] bg-[#FAF7F2]/80 pl-9 pr-3 text-xs text-[#2C302E] outline-none transition focus:border-[#2C302E]/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setColorFilter('all')}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                colorFilter === 'all'
                  ? 'bg-[#2C302E] text-[#FAF7F2]'
                  : 'bg-[#F3EFE8] text-[#555B57] hover:bg-[#E7E1D7]'
              }`}
            >
              {t.allColors}
            </button>
            {NOTE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColorFilter(c)}
                title={t.colorNames[c]}
                className={`h-6 w-6 rounded-full ring-1 transition ${NOTE_PALETTE[c].swatch} ${
                  colorFilter === c ? 'scale-110 ring-2 ring-[#2C302E] ring-offset-2' : 'opacity-85 hover:opacity-100'
                }`}
                aria-label={t.colorNames[c]}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Main Board Area */}
      {board.layout === 'shelf' && orderedColumns.length > 0 ? (
        <section className="semi-scroll mt-6 flex gap-5 overflow-x-auto pb-4">
          {orderedColumns.map((col) => {
            const colNotes = filteredNotes.filter((n) => n.columnId === col.id);
            return (
              <div
                key={col.id}
                className="flex w-[86vw] shrink-0 flex-col rounded-3xl border border-[#E7E1D7] bg-[#FAF7F2]/75 p-4 sm:w-[340px]"
              >
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-bold text-[#2C302E]">
                      {col.title}
                    </h2>
                    <span className="text-[11px] font-medium text-[#8C8F8B]">
                      {t.notesCount(colNotes.length)}
                    </span>
                  </div>
                  {!board.locked ? (
                    <button
                      type="button"
                      onClick={() => openComposer(col.id)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFD8CC] bg-[#FFFDFA] text-[#2C302E] transition hover:bg-[#2C302E] hover:text-[#FAF7F2]"
                      title={t.addToColumn}
                      aria-label={t.addToColumn}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>

                {colNotes.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD8CC] bg-[#FFFDFA]/60 px-4 py-10 text-center">
                    <img
                      src="/assets/empty-board.png"
                      alt=""
                      className="mb-2 h-20 w-auto rounded-lg object-contain opacity-85 mix-blend-multiply"
                    />
                    <p className="text-xs text-[#8C8F8B]">{t.emptyColumnDesc}</p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {colNotes.map((note) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        visitorId={visitorId}
                        isHost={Boolean(hostToken)}
                        columns={orderedColumns}
                        showMoveColumn
                        onReact={handleReact}
                        onTogglePin={handleTogglePin}
                        onDelete={handleDeleteNote}
                        onMoveColumn={handleMoveColumn}
                        onPreviewImage={(src) => setPreviewSrc(src)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section className="mt-6">
          {filteredNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D8D0C3] bg-[#FFFDFA]/70 px-6 py-16 text-center">
              <img
                src="/assets/empty-board.png"
                alt=""
                className="mb-4 h-36 w-auto rounded-2xl object-contain mix-blend-multiply"
              />
              <h3 className="font-display text-xl font-semibold text-[#2C302E]">
                {search || colorFilter !== 'all' ? t.noSearchResults : t.emptyWallTitle}
              </h3>
              <p className="mt-1.5 text-sm text-[#666C68]">{t.emptyWallDesc}</p>
              {!board.locked ? (
                <button
                  type="button"
                  onClick={() => openComposer(null)}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#2C302E] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.addNote}</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="semi-masonry columns-1 sm:columns-2 lg:columns-3 xl:columns-4">
              {filteredNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  visitorId={visitorId}
                  isHost={Boolean(hostToken)}
                  columns={orderedColumns}
                  onReact={handleReact}
                  onTogglePin={handleTogglePin}
                  onDelete={handleDeleteNote}
                  onMoveColumn={handleMoveColumn}
                  onPreviewImage={(src) => setPreviewSrc(src)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Floating Action Button */}
      {!board.locked ? (
        <button
          type="button"
          onClick={() => openComposer(board.layout === 'shelf' ? orderedColumns[0]?.id ?? null : null)}
          className="fixed bottom-6 right-5 z-40 inline-flex h-14 items-center gap-2 rounded-full bg-[#2C302E] px-5 text-sm font-semibold text-[#FAF7F2] shadow-xl transition hover:-translate-y-0.5 hover:bg-[#3F4542] active:scale-95 sm:bottom-8 sm:right-8"
          aria-label={t.addNote}
        >
          <Plus className="h-5 w-5" />
          <span>{t.addNote}</span>
        </button>
      ) : null}

      {/* Modals */}
      {composerOpen ? (
        <NoteComposerModal
          board={board}
          initialColumnId={composerColumnId}
          onClose={() => setComposerOpen(false)}
          onSubmitted={() => setComposerOpen(false)}
        />
      ) : null}

      {qrOpen ? (
        <QrProjectorModal
          board={board}
          noteCount={notes.length}
          onClose={() => setQrOpen(false)}
        />
      ) : null}

      {hostOpen ? (
        <HostDrawer
          board={board}
          notes={notes}
          storageMode={storageMode}
          hostToken={hostToken}
          onUnlock={handleUnlock}
          onLogout={handleLogout}
          onBoardUpdated={(next) => setBoard(next)}
          onClose={() => setHostOpen(false)}
        />
      ) : null}

      {previewSrc ? (
        <ImageLightbox src={previewSrc} onClose={() => setPreviewSrc(null)} />
      ) : null}
    </main>
  );
}
