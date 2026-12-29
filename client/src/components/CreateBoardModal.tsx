import { useState } from 'react';
import { Columns3, Eye, EyeOff, LayoutGrid, Plus, Trash2, X } from 'lucide-react';
import type { BoardLayout, PublicBoard } from '@shared/types';
import { ApiError, createBoard, setHostToken } from '../api';
import { useI18n } from '../i18n';

interface CreateBoardModalProps {
  onClose: () => void;
  onCreated: (board: PublicBoard) => void;
}

export function CreateBoardModal({ onClose, onCreated }: CreateBoardModalProps) {
  const { locale, t } = useI18n();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [slug, setSlug] = useState('');
  const [layout, setLayout] = useState<BoardLayout>('shelf');
  const [columns, setColumns] = useState<string[]>(
    locale === 'zh-TW'
      ? ['核心收穫', '延伸提問', '行動想法']
      : ['Key Takeaways', 'Questions', 'Next Steps']
  );
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleColumnChange = (idx: number, val: string) => {
    setColumns((prev) => prev.map((c, i) => (i === idx ? val : c)));
  };

  const addColumn = () => {
    if (columns.length >= 6) return;
    setColumns((prev) => [...prev, '']);
  };

  const removeColumn = (idx: number) => {
    if (columns.length <= 1) return;
    setColumns((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError(t.errors.TITLE_REQUIRED);
      return;
    }
    if (pin.trim().length < 4 || pin.trim().length > 12) {
      setError(t.errors.INVALID_PIN);
      return;
    }

    setSubmitting(true);
    try {
      const cleanedCols =
        layout === 'shelf' ? columns.map((c) => c.trim()).filter(Boolean) : [];
      const res = await createBoard({
        title: title.trim(),
        subtitle: subtitle.trim(),
        slug: slug.trim() || undefined,
        layout,
        columns: cleanedCols,
        pin: pin.trim(),
      });
      setHostToken(res.board.slug, res.hostToken);
      onCreated(res.board);
    } catch (err) {
      if (err instanceof ApiError) {
        const msg = t.errors[err.code as keyof typeof t.errors] || t.errors.GENERIC;
        setError(msg);
      } else {
        setError(t.errors.GENERIC);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#2C302E]/40 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter semi-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] border border-[#E7E1D7] bg-[#FFFDFA] p-6 shadow-2xl sm:rounded-[28px] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#2C302E]">
              {t.createBoardTitle}
            </h2>
            <p className="mt-1 text-sm text-[#666C68]">{t.createBoardDesc}</p>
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

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
              {t.boardTitleLabel} *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.boardTitlePlaceholder}
              maxLength={80}
              className="h-11 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3.5 text-sm text-[#2C302E] outline-none transition focus:border-[#2C302E]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
              {t.boardSubtitleLabel}
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={t.boardSubtitlePlaceholder}
              maxLength={180}
              className="h-11 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3.5 text-sm text-[#2C302E] outline-none transition focus:border-[#2C302E]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
              {t.layoutLabel}
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setLayout('shelf')}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                  layout === 'shelf'
                    ? 'border-[#2C302E] bg-[#A3B18A]/12 ring-1 ring-[#2C302E]'
                    : 'border-[#E7E1D7] bg-[#FAF7F2]/40 hover:border-[#C9BFAF]'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2C302E]">
                  <Columns3 className="h-4 w-4 text-[#7A93AC]" />
                  <span>{t.shelfLayout}</span>
                </div>
                <span className="mt-1 text-xs leading-relaxed text-[#666C68]">
                  {t.shelfLayoutDesc}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLayout('wall')}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                  layout === 'wall'
                    ? 'border-[#2C302E] bg-[#C97B63]/10 ring-1 ring-[#2C302E]'
                    : 'border-[#E7E1D7] bg-[#FAF7F2]/40 hover:border-[#C9BFAF]'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#2C302E]">
                  <LayoutGrid className="h-4 w-4 text-[#C97B63]" />
                  <span>{t.wallLayout}</span>
                </div>
                <span className="mt-1 text-xs leading-relaxed text-[#666C68]">
                  {t.wallLayoutDesc}
                </span>
              </button>
            </div>
          </div>

          {layout === 'shelf' ? (
            <div className="rounded-2xl border border-[#E7E1D7] bg-[#FAF7F2]/60 p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#2C302E]">
                  {t.columnsLabel}
                </label>
                {columns.length < 6 ? (
                  <button
                    type="button"
                    onClick={addColumn}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FFFDFA] px-2.5 py-1 text-xs font-semibold text-[#2C302E] ring-1 ring-[#DFD8CC] transition hover:bg-[#F3EFE8]"
                  >
                    <Plus className="h-3 w-3" />
                    {t.addColumn}
                  </button>
                ) : null}
              </div>

              <div className="space-y-2">
                {columns.map((col, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={col}
                      onChange={(e) => handleColumnChange(idx, e.target.value)}
                      placeholder={t.columnPlaceholder(idx + 1)}
                      maxLength={60}
                      className="h-10 flex-1 rounded-xl border border-[#DFD8CC] bg-[#FFFDFA] px-3 text-sm outline-none focus:border-[#2C302E]"
                    />
                    {columns.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeColumn(idx)}
                        className="rounded-lg p-2 text-[#8C8F8B] transition hover:bg-[#C97B63]/15 hover:text-[#964F3B]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
                {t.hostPinLabel} *
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder={t.hostPinPlaceholder}
                  maxLength={12}
                  className="h-11 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 pl-3.5 pr-10 text-sm text-[#2C302E] outline-none transition focus:border-[#2C302E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C8F8B] hover:text-[#2C302E]"
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#2C302E]">
                {t.boardSlugLabel}
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={t.boardSlugPlaceholder}
                maxLength={48}
                className="h-11 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/60 px-3.5 font-mono text-sm text-[#2C302E] outline-none transition focus:border-[#2C302E]"
              />
            </div>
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
              disabled={submitting}
              className="h-11 rounded-full bg-[#2C302E] px-6 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542] disabled:opacity-60"
            >
              {submitting ? t.creating : t.createAndEnter}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
