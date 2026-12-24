import React, { useState } from 'react';
import { Check, Copy, Download, FileCode2, Sparkles, X } from 'lucide-react';
import { DELIVERABLE_FILES } from '../data/projectDeliverables';
import { Language } from '../types/mixer';
import { t } from '../utils/i18n';
import {
  LogoVariant,
  buildDrMixLogoSvg,
  downloadLogoPng,
  downloadLogoSvg,
  triggerFileDownload,
} from '../utils/logoGenerator';
import { DayakRibbon } from './DayakRibbon';

export function LogoStudioModal({
  open,
  lang,
  onClose,
}: {
  open: boolean;
  lang: Language;
  onClose: () => void;
}) {
  const [variant, setVariant] = useState<LogoVariant>('dark');
  if (!open) return null;

  const previewSvg = encodeURIComponent(buildDrMixLogoSvg(variant, 256));
  const pngSizes = [16, 32, 48, 128, 256, 512];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'logoStudioTitle')}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[580px] overflow-hidden rounded-[6px] border border-[#b5afa2] bg-[#f4f1ea] text-slate-900 shadow-2xl dark:border-[#434852] dark:bg-[#262a31] dark:text-[#e2e8f0]"
      >
        <div className="flex h-[38px] items-center justify-between border-b border-[#c5bfb3] bg-[#e6e1d7] px-3 dark:border-[#1c1e22] dark:bg-[#202328]">
          <span className="flex items-center gap-2 text-[13px] font-bold">
            <Sparkles className="h-4 w-4 text-amber-500" />
            {t(lang, 'logoStudioTitle')}
          </span>
          <button type="button" onClick={onClose} aria-label={t(lang, 'close')}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <DayakRibbon />

        <div className="p-4">
          <p className="mb-4 text-[12px] text-slate-600 dark:text-[#b4bbc7]">
            {t(lang, 'logoStudioDesc')}
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="flex h-[200px] w-[200px] shrink-0 items-center justify-center rounded-[8px] border border-[#c5bfb3] bg-[#dedad0] p-3 dark:border-[#434852] dark:bg-[#16181d]">
              <img
                src={`data:image/svg+xml;utf8,${previewSvg}`}
                alt={`DR MIX Logo ${variant}`}
                className="h-[168px] w-[168px]"
              />
            </div>

            <div className="flex flex-1 flex-col gap-3 w-full">
              <div className="flex gap-1.5">
                {(['dark', 'gold', 'light'] as LogoVariant[]).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVariant(v)}
                    className={`flex-1 rounded-[3px] px-2 py-1.5 text-[11px] font-semibold ${
                      variant === v
                        ? 'bg-[#b91c1c] text-white'
                        : 'border border-[#b5afa2] bg-white/70 dark:border-[#4d5360] dark:bg-[#31353d]'
                    }`}
                  >
                    {v === 'dark'
                      ? t(lang, 'variantDark')
                      : v === 'gold'
                      ? t(lang, 'variantGold')
                      : t(lang, 'variantLight')}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => downloadLogoSvg(variant)}
                className="flex h-[34px] items-center justify-center gap-2 rounded-[3px] bg-[#2563eb] text-[12px] font-semibold text-white hover:bg-[#1d4ed8]"
              >
                <Download className="h-4 w-4" />
                {t(lang, 'downloadSvg')}
              </button>

              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  {t(lang, 'downloadPngPack')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {pngSizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => void downloadLogoPng(variant, sz)}
                      className="rounded-[3px] border border-[#b5afa2] bg-white/80 py-1 font-mono-tabular text-[11px] font-semibold hover:border-amber-500 dark:border-[#4d5360] dark:bg-[#31353d]"
                    >
                      {sz}×{sz}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BlueprintModal({
  open,
  lang,
  onClose,
}: {
  open: boolean;
  lang: Language;
  onClose: () => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const file = DELIVERABLE_FILES[selectedIdx] ?? DELIVERABLE_FILES[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const filename = file.path.split('/').pop() ?? 'drmix-file.txt';
    triggerFileDownload(new Blob([file.content], { type: 'text/plain;charset=utf-8' }), filename);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'blueprintTitle')}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[82vh] w-full max-w-[900px] flex-col overflow-hidden rounded-[6px] border border-[#b5afa2] bg-[#f4f1ea] text-slate-900 shadow-2xl dark:border-[#434852] dark:bg-[#23262c] dark:text-[#e2e8f0]"
      >
        <div className="flex h-[40px] shrink-0 items-center justify-between border-b border-[#c5bfb3] bg-[#e6e1d7] px-3 dark:border-[#1c1e22] dark:bg-[#1a1d22]">
          <span className="flex items-center gap-2 text-[13px] font-bold">
            <FileCode2 className="h-4 w-4 text-amber-500" />
            {t(lang, 'blueprintTitle')}
          </span>
          <button type="button" onClick={onClose} aria-label={t(lang, 'close')}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <DayakRibbon />

        <div className="flex flex-1 min-h-0 flex-col md:flex-row">
          <div className="w-full md:w-[250px] shrink-0 overflow-y-auto console-scroll border-b md:border-b-0 md:border-r border-[#c5bfb3] bg-[#ebe7df] p-2 dark:border-[#373c46] dark:bg-[#1e2127]">
            <p className="mb-2 px-1 text-[10.5px] leading-snug text-slate-600 dark:text-slate-400">
              {t(lang, 'blueprintDesc')}
            </p>
            <div className="flex flex-col gap-1">
              {DELIVERABLE_FILES.map((item, idx) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`rounded-[3px] px-2.5 py-2 text-left text-[11.5px] transition-colors ${
                    idx === selectedIdx
                      ? 'bg-[#2563eb] font-semibold text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="truncate">{item.label}</div>
                  <div className="truncate font-mono-tabular text-[9.5px] opacity-75">{item.path}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-1 min-h-0 flex-col">
            <div className="flex h-[38px] shrink-0 items-center justify-between border-b border-[#c5bfb3] bg-[#e2ddd3] px-3 dark:border-[#373c46] dark:bg-[#262a31]">
              <span className="truncate font-mono-tabular text-[11.5px] font-semibold text-amber-700 dark:text-amber-400">
                {file.path}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="flex items-center gap-1 rounded-[3px] border border-[#b5afa2] bg-white/80 px-2.5 py-1 text-[11px] font-semibold dark:border-[#4d5360] dark:bg-[#343840]"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  {copied ? t(lang, 'copied') : t(lang, 'copyCode')}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="flex items-center gap-1 rounded-[3px] bg-[#b91c1c] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#991b1b]"
                >
                  <Download className="h-3 w-3" />
                  {t(lang, 'download')}
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto console-scroll bg-[#14161a] p-3 font-mono-tabular text-[11px] leading-relaxed text-[#e2e8f0]">
              <code>{file.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
