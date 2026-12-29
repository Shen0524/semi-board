import { useState } from 'react';
import { Pin, Trash2 } from 'lucide-react';
import type { BoardColumn, NoteColor, NoteItem, ReactionKey } from '@shared/types';
import { REACTION_KEYS } from '@shared/types';
import { useI18n } from '../i18n';

export const NOTE_PALETTE: Record<
  NoteColor,
  { card: string; border: string; swatch: string; badge: string }
> = {
  ivory: {
    card: 'bg-[#FFFDFA]',
    border: 'border-[#E6E0D6]',
    swatch: 'bg-[#FFFDFA] ring-[#D6CFC2]',
    badge: 'bg-[#F3EFE8] text-[#555B57]',
  },
  sage: {
    card: 'bg-[#EFF2EA]',
    border: 'border-[#C9D2BA]',
    swatch: 'bg-[#B9C5A5] ring-[#9EAA8B]',
    badge: 'bg-[#DCE3D1] text-[#3E4C2E]',
  },
  terracotta: {
    card: 'bg-[#F9EDE8]',
    border: 'border-[#E4C2B6]',
    swatch: 'bg-[#D79985] ring-[#BE7C67]',
    badge: 'bg-[#F0D9D0] text-[#7B402E]',
  },
  sky: {
    card: 'bg-[#ECF1F6]',
    border: 'border-[#C4D2DF]',
    swatch: 'bg-[#99AFC4] ring-[#7A93AC]',
    badge: 'bg-[#D9E3ED] text-[#394D60]',
  },
  sand: {
    card: 'bg-[#FBF3E7]',
    border: 'border-[#E6D1B3]',
    swatch: 'bg-[#DFBB8E] ring-[#C79D6B]',
    badge: 'bg-[#F2E2C9] text-[#6D4C23]',
  },
  lavender: {
    card: 'bg-[#F2EFF5]',
    border: 'border-[#D4CCDE]',
    swatch: 'bg-[#BEB3CE] ring-[#9E91B0]',
    badge: 'bg-[#E4DEEC] text-[#4E4260]',
  },
};

const REACTION_EMOJI: Record<ReactionKey, string> = {
  like: '👍',
  love: '❤️',
  idea: '💡',
  clap: '👏',
};

interface NoteCardProps {
  note: NoteItem;
  visitorId: string;
  isHost: boolean;
  columns?: BoardColumn[];
  showMoveColumn?: boolean;
  onReact: (noteId: string, reaction: ReactionKey) => void;
  onTogglePin: (noteId: string, nextPinned: boolean) => void;
  onDelete: (noteId: string) => void;
  onMoveColumn: (noteId: string, columnId: string) => void;
  onPreviewImage: (src: string) => void;
}

export function NoteCard({
  note,
  visitorId,
  isHost,
  columns = [],
  showMoveColumn,
  onReact,
  onTogglePin,
  onDelete,
  onMoveColumn,
  onPreviewImage,
}: NoteCardProps) {
  const { t } = useI18n();
  const [poppedKey, setPoppedKey] = useState<ReactionKey | null>(null);
  const palette = NOTE_PALETTE[note.color] || NOTE_PALETTE.ivory;

  const formatTime = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return t.justNow;
    if (diffMin < 60) return t.minutesAgo(diffMin);
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return t.hoursAgo(diffHr);
    return new Date(iso).toLocaleDateString();
  };

  const handleReactClick = (key: ReactionKey) => {
    setPoppedKey(key);
    onReact(note.id, key);
    window.setTimeout(() => setPoppedKey((cur) => (cur === key ? null : cur)), 240);
  };

  const handleDeleteClick = () => {
    if (window.confirm(t.confirmDeleteNote)) {
      onDelete(note.id);
    }
  };

  return (
    <article
      className={`animate-note-enter group relative rounded-2xl border p-4 semi-card-shadow transition duration-200 ${palette.card} ${palette.border}`}
    >
      {/* Card Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {note.pinned ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2C302E] px-2 py-0.5 text-[10px] font-semibold text-[#FAF7F2]">
                <Pin className="h-2.5 w-2.5" />
                {t.pinned}
              </span>
            ) : null}
            <span className="truncate text-xs font-semibold text-[#2C302E]">
              {note.author.trim() || t.anonymous}
            </span>
          </div>
          <span className="mt-0.5 block text-[11px] text-[#666C68]">
            {formatTime(note.createdAt)}
          </span>
        </div>

        {isHost ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onTogglePin(note.id, !note.pinned)}
              className={`rounded-lg p-1.5 transition ${
                note.pinned
                  ? 'bg-[#2C302E] text-[#FAF7F2]'
                  : 'text-[#666C68] hover:bg-[#2C302E]/10 hover:text-[#2C302E]'
              }`}
              title={note.pinned ? t.unpinNote : t.pinNote}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDeleteClick}
              className="rounded-lg p-1.5 text-[#666C68] transition hover:bg-[#C97B63]/20 hover:text-[#8F3F29]"
              title={t.deleteNote}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Image */}
      {note.imageDataUrl ? (
        <button
          type="button"
          onClick={() => onPreviewImage(note.imageDataUrl!)}
          className="mt-3 block w-full overflow-hidden rounded-xl border border-[#2C302E]/8 bg-[#FAF7F2]"
        >
          <img
            src={note.imageDataUrl}
            alt=""
            className="max-h-72 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        </button>
      ) : null}

      {/* Content */}
      {note.content ? (
        <p className="mt-3 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-[#2C302E]/92">
          {note.content}
        </p>
      ) : null}

      {/* Host move column selector */}
      {isHost && showMoveColumn && columns.length > 1 ? (
        <div className="mt-3 border-t border-[#2C302E]/8 pt-2.5">
          <select
            value={note.columnId || ''}
            onChange={(e) => onMoveColumn(note.id, e.target.value)}
            aria-label={t.moveToColumn}
            className="w-full rounded-lg border border-[#2C302E]/12 bg-[#FFFDFA]/80 px-2.5 py-1 text-[11px] font-medium text-[#555B57] outline-none focus:border-[#2C302E]"
          >
            {columns.map((col) => (
              <option key={col.id} value={col.id}>
                → {col.title}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* Reactions */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-[#2C302E]/8 pt-3">
        {REACTION_KEYS.map((key) => {
          const users = note.reactions?.[key] || [];
          const active = users.includes(visitorId);
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleReactClick(key)}
              title={t.reactions[key]}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition active:scale-95 ${
                active
                  ? 'bg-[#2C302E] text-[#FAF7F2] shadow-xs'
                  : 'bg-[#FFFDFA]/75 text-[#555B57] ring-1 ring-[#2C302E]/10 hover:bg-[#FFFDFA]'
              } ${poppedKey === key ? 'animate-reaction-pop' : ''}`}
            >
              <span className="leading-none">{REACTION_EMOJI[key]}</span>
              {users.length > 0 ? <span className="tabular-nums">{users.length}</span> : null}
            </button>
          );
        })}
      </div>
    </article>
  );
}
