import React, { useState } from 'react';
import { Power, Search, Sliders, Trash2, X } from 'lucide-react';
import { Language, PluginCategory, PluginInstance, PluginTypeId } from '../types/mixer';
import { PLUGIN_CATALOG } from '../utils/defaultState';
import { t } from '../utils/i18n';

interface AddInsertModalProps {
  open: boolean;
  targetName: string;
  lang: Language;
  onClose: () => void;
  onAdd: (typeId: PluginTypeId) => void;
}

const CATEGORIES: { id: PluginCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'dynamics', label: 'Dynamics' },
  { id: 'eq', label: 'EQ' },
  { id: 'vocal', label: 'Vocal' },
  { id: 'time', label: 'Reverb/Delay' },
  { id: 'color', label: 'Color' },
  { id: 'master', label: 'Master YT' },
];

export function AddInsertModal({ open, targetName, lang, onClose, onAdd }: AddInsertModalProps) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<PluginCategory | 'all'>('all');

  if (!open) return null;

  const filtered = PLUGIN_CATALOG.filter((p) => {
    const matchCat = cat === 'all' || p.category === cat;
    const matchQ =
      !query.trim() ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.vendor.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'addInsertTitle')}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[80vh] w-full max-w-[540px] flex-col overflow-hidden rounded-[6px] border border-[#b5afa2] bg-[#f4f1ea] text-slate-900 shadow-2xl dark:border-[#434852] dark:bg-[#262a31] dark:text-[#e2e8f0]"
      >
        <div className="flex h-[36px] shrink-0 items-center justify-between border-b border-[#c5bfb3] bg-[#e6e1d7] px-3 dark:border-[#1d2026] dark:bg-[#202328]">
          <span className="text-[12.5px] font-bold">
            {t(lang, 'addInsertTitle')} → <span className="text-amber-600 dark:text-amber-400">{targetName}</span>
          </span>
          <button type="button" onClick={onClose} aria-label={t(lang, 'close')}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2 border-b border-[#c5bfb3] p-3 dark:border-[#393e47]">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search DSP / VST3 (Auto-Tune, Reverb, EQ, Limiter...)"
              className="h-[30px] w-full rounded-[3px] border border-[#b5afa2] bg-white pl-8 pr-3 text-[12px] focus:border-amber-500 focus:outline-none dark:border-[#4d5360] dark:bg-[#1a1d22]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={`rounded-[2px] px-2.5 py-1 text-[11px] font-semibold ${
                  cat === c.id
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-black/5 text-slate-700 hover:bg-black/10 dark:bg-white/5 dark:text-[#cbd2dc]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-1.5 overflow-y-auto console-scroll p-3">
          {filtered.map((fx) => (
            <button
              key={fx.typeId}
              type="button"
              onClick={() => {
                onAdd(fx.typeId);
                onClose();
              }}
              className="flex items-start justify-between gap-2 rounded-[4px] border border-[#ccc6ba] bg-[#ebe7df] px-3 py-2 text-left transition-colors hover:border-amber-500 hover:bg-amber-500/10 dark:border-[#3e434d] dark:bg-[#31353d]"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[12px] font-bold">
                  <span className="truncate">{fx.name}</span>
                  <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                    {fx.vendor}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600 dark:text-[#a8b0bd]">
                  {lang === 'id' ? fx.descriptionId : fx.descriptionEn}
                </p>
              </div>
              <span className="shrink-0 font-mono-tabular text-[10px] text-slate-500">
                {fx.latencySamples} smp
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface PluginEditorModalProps {
  ownerName: string;
  plugin: PluginInstance | null;
  lang: Language;
  onClose: () => void;
  onToggle: () => void;
  onUpdateParam: (key: string, value: number) => void;
  onRemove: () => void;
}

export function PluginEditorModal({
  ownerName,
  plugin,
  lang,
  onClose,
  onToggle,
  onUpdateParam,
  onRemove,
}: PluginEditorModalProps) {
  if (!plugin) return null;
  const def = PLUGIN_CATALOG.find((p) => p.typeId === plugin.typeId);
  if (!def) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={def.name}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] overflow-hidden rounded-[6px] border border-amber-500/40 bg-[#1f2228] text-[#eef2f6] shadow-2xl"
      >
        <div className="flex h-[38px] items-center justify-between border-b border-white/10 bg-[#16181d] px-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onToggle}
              aria-label="Toggle plugin bypass"
              className={`flex h-6 w-6 items-center justify-center rounded-[3px] border ${
                plugin.enabled
                  ? 'border-sky-500 bg-sky-500/20 text-sky-400'
                  : 'border-slate-600 bg-slate-800 text-slate-500'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
            </button>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[12.5px] font-bold">{def.name}</div>
              <div className="text-[10px] text-amber-400">
                {ownerName} · {def.vendor} · {def.latencySamples} smp
              </div>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t(lang, 'close')} className="p-1 hover:text-amber-400">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4">
          <p className="mb-4 text-[11.5px] text-slate-400">
            {lang === 'id' ? def.descriptionId : def.descriptionEn}
          </p>

          <div className="flex flex-col gap-3.5">
            {def.params.map((p) => {
              const val = plugin.params[p.key] ?? p.defaultValue;
              return (
                <div key={p.key} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="flex items-center gap-1.5 font-medium text-slate-200">
                      <Sliders className="h-3 w-3 text-amber-400" />
                      {lang === 'id' ? p.labelId : p.labelEn}
                    </span>
                    <span className="font-mono-tabular font-bold text-amber-300">
                      {p.options ? p.options[Math.round(val)] ?? val : `${val} ${p.unit}`}
                    </span>
                  </div>
                  {p.options ? (
                    <div className="flex flex-wrap gap-1">
                      {p.options.map((opt, i) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => onUpdateParam(p.key, i)}
                          className={`rounded-[2px] px-2 py-0.5 text-[10.5px] font-semibold ${
                            Math.round(val) === i
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-[#2c3038] text-slate-300 hover:bg-[#3a3f4a]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="range"
                      min={p.min}
                      max={p.max}
                      step={p.step}
                      value={val}
                      onChange={(e) => onUpdateParam(p.key, Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => {
                onRemove();
                onClose();
              }}
              className="flex items-center gap-1 text-[11.5px] font-semibold text-red-400 hover:text-red-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t(lang, 'remove')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[3px] bg-[#2563eb] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#1d4ed8]"
            >
              {t(lang, 'ok')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
