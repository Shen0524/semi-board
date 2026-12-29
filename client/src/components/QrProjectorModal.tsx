import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, ChevronDown, Copy, MessageSquareText, X } from 'lucide-react';
import type { PublicBoard } from '@shared/types';
import { useI18n } from '../i18n';

interface QrProjectorModalProps {
  board: PublicBoard;
  noteCount: number;
  onClose: () => void;
}

export function QrProjectorModal({ board, noteCount, onClose }: QrProjectorModalProps) {
  const { t } = useI18n();
  const [baseUrl, setBaseUrl] = useState(() => window.location.origin);
  const [showCustomUrl, setShowCustomUrl] = useState(
    () => window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const normalizedBase = baseUrl.trim().replace(/\/+$/, '') || window.location.origin;
  const joinUrl = `${normalizedBase}/b/${encodeURIComponent(board.slug)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(joinUrl, {
      width: 560,
      margin: 2,
      color: {
        dark: '#2C302E',
        light: '#FFFDFA',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [joinUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#FAF7F2]/96 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="animate-modal-enter relative flex w-full max-w-4xl flex-col items-center gap-8 rounded-[32px] border border-[#E7E1D7] bg-[#FFFDFA] p-6 shadow-2xl md:flex-row md:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E7E1D7] bg-[#FAF7F2] text-[#2C302E] transition hover:bg-[#F0EAE0]"
          aria-label={t.closeProjector}
        >
          <X className="h-5 w-5" />
        </button>

        {/* QR Code Frame */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="rounded-3xl border border-[#E7E1D7] bg-[#FFFDFA] p-4 shadow-md">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR Code"
                className="h-60 w-60 sm:h-72 sm:w-72"
              />
            ) : (
              <div className="h-60 w-60 animate-pulse rounded-2xl bg-[#F3EFE8] sm:h-72 sm:w-72" />
            )}
          </div>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#A3B18A]/20 px-4 py-1.5 text-sm font-semibold text-[#3C4B2C]">
            <MessageSquareText className="h-4 w-4" />
            <span className="tabular-nums">{t.notesCount(noteCount)}</span>
          </div>
        </div>

        {/* Presentation Copy */}
        <div className="flex min-w-0 flex-1 flex-col items-center text-center md:items-start md:text-left">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[#F3EFE8] px-3 py-1 text-xs font-semibold text-[#555B57]">
            <img src="/assets/brand-mark.png" alt="" className="h-4 w-4 rounded-sm" />
            <span>{t.qrTitle}</span>
          </div>

          <h2 className="font-display text-3xl font-semibold leading-tight text-[#2C302E] sm:text-4xl">
            {board.title}
          </h2>
          {board.subtitle ? (
            <p className="mt-2.5 text-base leading-relaxed text-[#555B57]">
              {board.subtitle}
            </p>
          ) : null}

          <p className="mt-4 text-sm text-[#666C68]">{t.qrScanHint}</p>

          <div className="mt-5 w-full rounded-2xl border border-[#E7E1D7] bg-[#FAF7F2] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#666C68]">
              <span>{t.boardCode}</span>
              <span className="rounded-md bg-[#FFFDFA] px-2 py-0.5 font-mono text-sm font-semibold text-[#2C302E] ring-1 ring-[#E7E1D7]">
                {board.slug}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#2C302E]/85 sm:text-sm">
                {joinUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#2C302E] px-4 text-xs font-semibold text-[#FAF7F2] transition hover:bg-[#3F4542]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t.copied : t.copyLink}</span>
              </button>
            </div>
          </div>

          {/* Optional Custom Base URL for LAN testing */}
          <div className="mt-4 w-full">
            <button
              type="button"
              onClick={() => setShowCustomUrl((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#666C68] transition hover:text-[#2C302E]"
            >
              <ChevronDown
                className={`h-3.5 w-3.5 transition ${showCustomUrl ? 'rotate-180' : ''}`}
              />
              <span>{t.customUrlToggle}</span>
            </button>
            {showCustomUrl ? (
              <div className="mt-2 space-y-1.5 text-left">
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="http://192.168.1.20:8080"
                  className="h-10 w-full rounded-xl border border-[#DFD8CC] bg-[#FAF7F2]/70 px-3 font-mono text-xs text-[#2C302E] outline-none focus:border-[#2C302E]"
                />
                <p className="text-[11px] leading-relaxed text-[#8C8F8B]">
                  {t.customUrlHint}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
