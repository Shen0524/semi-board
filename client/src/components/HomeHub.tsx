import { useState } from 'react';
import {
  ArrowRight,
  Columns3,
  LayoutGrid,
  Lock,
  MessageSquareText,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { PublicBoard } from '@shared/types';
import { useI18n } from '../i18n';

interface HomeHubProps {
  boards: PublicBoard[];
  loading: boolean;
  onOpenBoard: (slug: string) => void;
  onCreateBoard: () => void;
}

export function HomeHub({ boards, loading, onOpenBoard, onCreateBoard }: HomeHubProps) {
  const { t } = useI18n();
  const [joinCode, setJoinCode] = useState('');

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toLowerCase();
    if (!cleaned) return;
    onOpenBoard(cleaned);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      {/* Editorial Hero Card */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#E7E1D7] bg-[#FFFDFA] semi-card-shadow">
        <div className="absolute inset-0">
          <img
            src="/assets/hero-banner.png"
            alt=""
            className="h-full w-full object-cover object-right opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#FFFDFA] via-[#FFFDFA]/92 to-[#FFFDFA]/25 sm:via-[#FFFDFA]/82" />
        </div>

        <div className="relative z-10 max-w-2xl px-6 py-10 sm:px-12 sm:py-16">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#A3B18A]/50 bg-[#A3B18A]/15 px-3 py-1 text-xs font-semibold tracking-wide text-[#425132]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.tagline}</span>
          </div>

          <h1 className="font-display text-3xl font-semibold leading-[1.2] tracking-tight text-[#2C302E] sm:text-5xl">
            {t.heroTitle}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#555B57] sm:text-base">
            {t.heroDesc}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onCreateBoard}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#2C302E] px-6 text-sm font-semibold text-[#FAF7F2] shadow-sm transition hover:bg-[#3F4542] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>{t.createBoard}</span>
            </button>

            <form
              onSubmit={handleJoinSubmit}
              className="flex h-12 flex-1 items-center rounded-full border border-[#DFD8CC] bg-[#FAF7F2]/95 pl-4 pr-1.5 backdrop-blur-xs transition focus-within:border-[#2C302E]/50 sm:max-w-sm"
            >
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder={t.joinPlaceholder}
                className="min-w-0 flex-1 bg-transparent text-sm text-[#2C302E] placeholder-[#8C8F8B] outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#FFFDFA] px-4 text-xs font-semibold text-[#2C302E] shadow-xs ring-1 ring-[#E7E1D7] transition hover:bg-[#F3EFE8]"
              >
                <span>{t.joinButton}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Active Boards Grid */}
      <section className="mt-12">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#2C302E]">
            {t.activeBoards}
          </h2>
          <span className="rounded-full border border-[#E7E1D7] bg-[#FFFDFA] px-3 py-1 text-xs font-medium text-[#666C68]">
            {boards.length}
          </span>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-[#E7E1D7] bg-[#FFFDFA]/70"
              />
            ))}
          </div>
        ) : boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D8D0C3] bg-[#FFFDFA]/70 px-6 py-14 text-center">
            <img
              src="/assets/empty-board.png"
              alt=""
              className="mb-4 h-36 w-auto rounded-2xl object-contain mix-blend-multiply"
            />
            <p className="text-sm text-[#666C68]">{t.noBoardsYet}</p>
            <button
              type="button"
              onClick={onCreateBoard}
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#2C302E] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542]"
            >
              <Plus className="h-4 w-4" />
              <span>{t.createBoard}</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((board) => (
              <button
                key={board.slug}
                type="button"
                onClick={() => onOpenBoard(board.slug)}
                className="group flex flex-col justify-between rounded-2xl border border-[#E7E1D7] bg-[#FFFDFA] p-6 text-left semi-card-shadow transition duration-200 hover:-translate-y-0.5 hover:border-[#C9BFAF]"
              >
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE8] px-2.5 py-0.5 text-[11px] font-semibold text-[#555B57]">
                      {board.layout === 'shelf' ? (
                        <Columns3 className="h-3 w-3 text-[#7A93AC]" />
                      ) : (
                        <LayoutGrid className="h-3 w-3 text-[#C97B63]" />
                      )}
                      {board.layout === 'shelf' ? t.shelfLayout : t.wallLayout}
                    </span>

                    {board.locked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C97B63]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#964F3B]">
                        <Lock className="h-3 w-3" />
                        {t.lockedBadge}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#A3B18A]/20 px-2.5 py-0.5 text-[11px] font-semibold text-[#475835]">
                        {t.openBadge}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-xl font-semibold text-[#2C302E] transition group-hover:text-[#C97B63]">
                    {board.title}
                  </h3>
                  {board.subtitle ? (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#666C68]">
                      {board.subtitle}
                    </p>
                  ) : null}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#F0EAE0] pt-4 text-xs text-[#666C68]">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <MessageSquareText className="h-3.5 w-3.5 text-[#A3B18A]" />
                    {t.notesCount(board.noteCount ?? 0)}
                  </span>

                  <span className="font-mono text-[11px] text-[#8C8F8B]">
                    /{board.slug}
                  </span>
                </div>

                {board.slug === 'demo-seminar' ? (
                  <p className="mt-2.5 text-[11px] font-medium text-[#9B7A4B]">
                    {t.demoHint}
                  </p>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
