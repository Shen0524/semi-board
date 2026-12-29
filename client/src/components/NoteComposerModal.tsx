import { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { NOTE_COLORS, type NoteColor, type PublicBoard } from '@shared/types';
import { ApiError, createNote } from '../api';
import { useI18n } from '../i18n';
import { compressImageToDataUrl } from '../utils/image';
import { NOTE_PALETTE } from './NoteCard';

const AUTHOR_STORAGE_KEY = 'semi-board-author';

interface NoteComposerModalProps {
  board: PublicBoard;
  initialColumnId?: string | null;
  onClose: () => void;
  onSubmitted: () => void;
}

export function NoteComposerModal({
  board,
  initialColumnId,
  onClose,
  onSubmitted,
}: NoteComposerModalProps) {
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [author, setAuthor] = useState(() => {
    try {
      return localStorage.getItem(AUTHOR_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [content, setContent] = useState('');
  const [color, setColor] = useState<NoteColor>('ivory');
  const [columnId, setColumnId] = useState<string>(
    initialColumnId || board.columns[0]?.id || ''
  );
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [imageSizeKb, setImageSizeKb] = useState<number | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const result = await compressImageToDataUrl(file);
      setImageDataUrl(result.dataUrl);
      setImageSizeKb(result.sizeKb);
    } catch {
      setError(t.errors.INVALID_IMAGE);
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!content.trim() && !imageDataUrl) {
      setError(t.errors.CONTENT_REQUIRED);
      return;
    }

    setSubmitting(true);
    try {
      try {
        localStorage.setItem(AUTHOR_STORAGE_KEY, author.trim());
      } catch {
        // ignore storage errors
      }
      await createNote(board.slug, {
        author: author.trim(),
        content: content.trim(),
        color,
        columnId: board.layout === 'shelf' ? columnId || null : null,
        ...(imageDataUrl ? { imageDataUrl } : {}),
      });
      onSubmitted();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(t.errors[err.code as keyof typeof t.errors] || t.errors.GENERIC);
      } else {
        setError(t.errors.GENERIC);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const previewPalette = NOTE_PALETTE[color];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C302E]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter semi-scroll max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-[#E7E1D7] bg-[#FFFDFA] p-6 shadow-2xl sm:rounded-[28px] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2C302E]">
              {t.composerTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#666C68]">{t.composerSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-[#666C68] transition hover:bg-[#F3EFE8] hover:text-[#2C302E]"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {board.layout === 'shelf' && board.columns.length > 0 ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
                {t.columnSelectLabel}
              </label>
              <select
                value={columnId}
                onChange={(e) => setColumnId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3 text-sm font-medium text-[#2C302E] outline-none focus:border-[#2C302E]"
              >
                {board.columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
              {t.authorLabel}
            </label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder={t.authorPlaceholder}
              maxLength={40}
              className="h-11 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3.5 text-sm text-[#2C302E] outline-none transition focus:border-[#2C302E]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#2C302E]">
                {t.contentLabel}
              </label>
              <span className="text-[11px] tabular-nums text-[#8C8F8B]">
                {content.length}/1000
              </span>
            </div>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t.contentPlaceholder}
              maxLength={1000}
              rows={4}
              autoFocus
              className={`w-full resize-none rounded-2xl border p-3.5 text-sm leading-relaxed text-[#2C302E] outline-none transition focus:border-[#2C302E] ${previewPalette.card} ${previewPalette.border}`}
            />
          </div>

          {/* Color Picker */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#2C302E]">
              {t.colorLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {NOTE_COLORS.map((c) => {
                const selected = c === color;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    title={t.colorNames[c]}
                    className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'border-[#2C302E] bg-[#2C302E]/5 text-[#2C302E] ring-1 ring-[#2C302E]'
                        : 'border-[#E7E1D7] bg-[#FFFDFA] text-[#666C68] hover:border-[#C9BFAF]'
                    }`}
                  >
                    <span
                      className={`h-4 w-4 rounded-full ring-1 ${NOTE_PALETTE[c].swatch}`}
                    />
                    <span className="hidden sm:inline">{t.colorNames[c]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photo upload / mobile camera */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
              {t.imageLabel}
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {imageDataUrl ? (
              <div className="relative overflow-hidden rounded-2xl border border-[#DFD8CC] bg-[#FAF7F2]">
                <img
                  src={imageDataUrl}
                  alt=""
                  className="max-h-52 w-full object-cover"
                />
                <div className="absolute bottom-2 left-2 rounded-full bg-[#2C302E]/75 px-2.5 py-0.5 text-[11px] font-medium text-[#FAF7F2] backdrop-blur-xs">
                  {imageSizeKb} KB
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(null);
                    setImageSizeKb(null);
                  }}
                  className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#2C302E]/80 px-2.5 py-1 text-xs font-semibold text-[#FAF7F2] transition hover:bg-[#964F3B]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.removeImage}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={compressing}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#CFC6B8] bg-[#FAF7F2]/60 px-4 py-3.5 text-sm font-medium text-[#555B57] transition hover:border-[#2C302E]/40 hover:bg-[#F3EFE8]"
              >
                {compressing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t.compressingImage}</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4 text-[#C97B63]" />
                    <ImagePlus className="h-4 w-4 text-[#7A93AC]" />
                    <span>{t.uploadImage}</span>
                  </>
                )}
              </button>
            )}
            <p className="mt-1 text-[11px] text-[#8C8F8B]">{t.imageTip}</p>
          </div>

          {error ? (
            <div className="rounded-xl border border-[#C97B63]/40 bg-[#C97B63]/12 px-3.5 py-2.5 text-sm font-medium text-[#8C3D28]">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-full border border-[#DFD8CC] px-5 text-sm font-semibold text-[#555B57] transition hover:bg-[#F3EFE8]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="h-11 rounded-full bg-[#2C302E] px-6 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542] disabled:opacity-60"
            >
              {submitting ? t.submitting : t.submitNote}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
