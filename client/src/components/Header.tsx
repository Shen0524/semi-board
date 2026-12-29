import { Globe, Plus, QrCode, ShieldCheck, Shield, ArrowLeft } from 'lucide-react';
import { useI18n } from '../i18n';

interface HeaderProps {
  mode: 'home' | 'board';
  boardTitle?: string;
  isLive?: boolean;
  isHost?: boolean;
  onGoHome: () => void;
  onCreateBoard?: () => void;
  onOpenQr?: () => void;
  onOpenHost?: () => void;
}

export function Header({
  mode,
  boardTitle,
  isLive,
  isHost,
  onGoHome,
  onCreateBoard,
  onOpenQr,
  onOpenHost,
}: HeaderProps) {
  const { locale, t, toggleLocale } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E1D7]/90 bg-[#FAF7F2]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {mode === 'board' ? (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E7E1D7] bg-[#FFFDFA] text-[#2C302E] transition hover:border-[#2C302E]/30 hover:bg-[#F3EFE8]"
              title={t.backHome}
              aria-label={t.backHome}
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={onGoHome}
            className="flex shrink-0 items-center gap-2.5 text-left transition hover:opacity-85"
          >
            <img
              src="/assets/brand-mark.png"
              alt="Semi Board"
              className="h-9 w-9 rounded-xl border border-[#E7E1D7] object-cover shadow-xs"
            />
            <span className="font-display text-lg font-semibold tracking-tight text-[#2C302E]">
              {t.appName}
            </span>
          </button>

          {mode === 'board' && boardTitle ? (
            <div className="hidden min-w-0 items-center gap-2.5 border-l border-[#E7E1D7] pl-3 md:flex">
              <span className="truncate text-sm font-medium text-[#2C302E]/85">
                {boardTitle}
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  isLive
                    ? 'bg-[#A3B18A]/20 text-[#3F4B30]'
                    : 'bg-[#D4A373]/25 text-[#7A542B]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isLive ? 'bg-[#5E7344] animate-pulse' : 'bg-[#B98249]'
                  }`}
                />
                {isLive ? t.liveConnected : t.liveReconnecting}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {mode === 'board' ? (
            <>
              <button
                type="button"
                onClick={onOpenQr}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E7E1D7] bg-[#FFFDFA] px-3 text-xs font-semibold text-[#2C302E] transition hover:border-[#2C302E]/30 hover:bg-[#F3EFE8] sm:px-3.5 sm:text-sm"
              >
                <QrCode className="h-4 w-4 text-[#C97B63]" />
                <span className="hidden sm:inline">{t.qrProject}</span>
              </button>

              <button
                type="button"
                onClick={onOpenHost}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition sm:px-3.5 sm:text-sm ${
                  isHost
                    ? 'border-[#A3B18A] bg-[#A3B18A]/20 text-[#354027] hover:bg-[#A3B18A]/30'
                    : 'border-[#E7E1D7] bg-[#FFFDFA] text-[#2C302E] hover:border-[#2C302E]/30 hover:bg-[#F3EFE8]'
                }`}
              >
                {isHost ? (
                  <ShieldCheck className="h-4 w-4 text-[#4D6135]" />
                ) : (
                  <Shield className="h-4 w-4 text-[#666C68]" />
                )}
                <span className="hidden sm:inline">{isHost ? t.hostActive : t.hostMode}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onCreateBoard}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#2C302E] px-4 text-xs font-semibold text-[#FAF7F2] shadow-xs transition hover:bg-[#3F4542] sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>{t.createBoard}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E7E1D7] bg-[#FFFDFA] px-2.5 text-xs font-medium text-[#666C68] transition hover:border-[#2C302E]/30 hover:text-[#2C302E]"
            title="Switch Language"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{locale === 'zh-TW' ? 'EN' : '繁中'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
