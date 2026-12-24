import React, { useRef } from 'react';
import { Headphones, Plus, Power, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Language, MasterBus, MeterLevels, PluginInstance } from '../types/mixer';
import { dbToFaderPos, evaluateYouTubeLoudness, faderPosToDb, formatDb } from '../utils/audioMath';
import { t } from '../utils/i18n';

interface MasterStripProps {
  master: MasterBus;
  meter: MeterLevels['master'];
  globalBypass: boolean;
  lang: Language;
  onUpdate: (patch: Partial<MasterBus>) => void;
  onOpenPluginEditor: (plugin: PluginInstance) => void;
  onTogglePlugin: (pluginId: string) => void;
  onOpenAddInsert: () => void;
}

const MASTER_TICKS = ['6', '3', '-3', '-9', '-24', '-36', '-48', '-60'];

export function MasterStrip({
  master,
  meter,
  globalBypass,
  lang,
  onUpdate,
  onOpenPluginEditor,
  onTogglePlugin,
  onOpenAddInsert,
}: MasterStripProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const faderPos = dbToFaderPos(master.gainDb);

  const loudness = evaluateYouTubeLoudness(
    meter.integratedLufs,
    meter.truePeakDb,
    master.targetLufs,
    master.truePeakCeilingDb
  );

  const handleFaderPointer = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rel = 1 - (clientY - rect.top) / rect.height;
    onUpdate({ gainDb: Math.round(faderPosToDb(rel) * 10) / 10 });
  };

  return (
    <aside
      data-testid="master-strip"
      className="flex h-full w-[122px] shrink-0 flex-col border-l-2 border-[#b91c1c]/60 bg-[#e6e1d7] select-none dark:border-[#b91c1c]/50 dark:bg-[#2c3037]"
    >
      {/* Top Dayak Gold accent */}
      <div className="h-[4px] w-full shrink-0 bg-gradient-to-r from-[#b91c1c] via-[#d97706] to-[#15803d]" />

      {/* Mix FX Header */}
      <div className="flex h-[24px] shrink-0 items-center justify-between border-b border-[#c5bfb3] bg-[#dad5cb] px-2 text-[11px] font-semibold text-slate-800 dark:border-[#22252a] dark:bg-[#25282f] dark:text-[#e2e8f0]">
        <span>{t(lang, 'mixFx')}</span>
        <Headphones className="h-3 w-3 text-amber-600 dark:text-amber-400" />
      </div>

      {/* Master Inserts Header */}
      <div className="flex h-[22px] shrink-0 items-center justify-between border-b border-[#c5bfb3] bg-[#e2ddd3] px-1.5 dark:border-[#22252a] dark:bg-[#2b2f36]">
        <button
          type="button"
          onClick={() => onUpdate({ insertsEnabled: !master.insertsEnabled })}
          className="flex items-center gap-1 text-[10.5px] font-medium text-slate-700 dark:text-[#cdd2dc]"
        >
          <Power
            className={`h-3 w-3 ${
              master.insertsEnabled && !globalBypass ? 'text-sky-600 dark:text-[#38bdf8]' : 'text-slate-400'
            }`}
          />
          <span>{t(lang, 'inserts')}</span>
        </button>
        <button
          type="button"
          onClick={onOpenAddInsert}
          aria-label="Add Master insert effect"
          className="flex h-4 w-4 items-center justify-center rounded hover:bg-black/10 dark:hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Master Inserts: Limiter + WLM Plus Stereo (YouTube Standard) */}
      <div className="flex flex-1 flex-col gap-[2px] overflow-y-auto console-scroll border-b border-[#c5bfb3] p-[3px] dark:border-[#202328]">
        {master.inserts.map((fx) => {
          const active = fx.enabled && master.insertsEnabled && !globalBypass;
          return (
            <div
              key={fx.id}
              className={`flex h-[21px] shrink-0 items-center gap-1 rounded-[2px] px-1.5 text-[10.5px] ${
                active
                  ? 'bg-[#c9d7ea] text-slate-900 dark:bg-[#49576d] dark:text-white'
                  : 'bg-[#d5d0c5] text-slate-500 dark:bg-[#3a3e47] dark:text-slate-400'
              }`}
            >
              <button
                type="button"
                onClick={() => onTogglePlugin(fx.id)}
                aria-label={`Toggle master ${fx.name}`}
              >
                <Power className={`h-2.5 w-2.5 ${active ? 'text-sky-600 dark:text-[#38bdf8]' : 'text-slate-400'}`} />
              </button>
              <button
                type="button"
                onClick={() => onOpenPluginEditor(fx)}
                className="min-w-0 flex-1 truncate text-left font-semibold hover:underline"
              >
                {fx.name}
              </button>
            </div>
          );
        })}

        {/* Compact YouTube WLM + Limiter Compliance Readout */}
        <div className="mt-auto flex flex-col gap-1 rounded-[2px] border border-[#beb8ac] bg-[#181a1f] p-1.5 text-[#f3f1ec] dark:border-[#3c414b]">
          <div className="flex items-center justify-between gap-1 text-[8.5px] font-semibold text-amber-400 whitespace-nowrap">
            <span>YouTube WLM</span>
            {loudness.status === 'compliant' ? (
              <ShieldCheck className="h-3 w-3 shrink-0 text-emerald-400" />
            ) : (
              <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-1 gap-y-0.5 font-mono-tabular text-[9.5px]">
            <span className="text-slate-400">{t(lang, 'lufsIntegrated')}</span>
            <span className="text-right font-bold text-emerald-400">{meter.integratedLufs.toFixed(1)}</span>
            <span className="text-slate-400">{t(lang, 'truePeak')}</span>
            <span
              className={`text-right font-bold ${
                loudness.isTruePeakSafe ? 'text-sky-300' : 'text-red-400'
              }`}
            >
              {meter.truePeakDb <= -40 ? '-∞' : `${meter.truePeakDb.toFixed(1)}`}
            </span>
            <span className="text-slate-400">{t(lang, 'gainReduction')}</span>
            <span className="text-right font-semibold text-amber-300">
              {meter.gainReductionDb.toFixed(1)}
            </span>
          </div>
          <div
            className={`truncate text-center text-[8.5px] font-semibold ${
              loudness.status === 'compliant'
                ? 'text-emerald-400'
                : loudness.status === 'tooLoud'
                ? 'text-red-400'
                : 'text-amber-300'
            }`}
          >
            {loudness.status === 'compliant'
              ? t(lang, 'compliant')
              : loudness.status === 'tooLoud'
              ? t(lang, 'tooLoud')
              : t(lang, 'tooQuiet')}
          </div>
        </div>
      </div>

      {/* Peak / Clip Boxes */}
      <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-[#c5bfb3] p-1 font-mono-tabular text-[9.5px] dark:border-[#202328]">
        <div
          className={`rounded-[2px] border px-1 py-0.5 text-center ${
            meter.clip
              ? 'border-red-500 bg-red-600 font-bold text-white'
              : 'border-[#b5afa2] bg-[#dcd7cc] text-slate-700 dark:border-[#424752] dark:bg-[#23262c] dark:text-[#cbd2dc]'
          }`}
        >
          {meter.truePeakDb <= -40 ? '-∞' : meter.truePeakDb.toFixed(1)}
        </div>
        <div
          className={`rounded-[2px] border px-1 py-0.5 text-center ${
            meter.clip
              ? 'border-red-500 bg-red-600 font-bold text-white'
              : 'border-[#b5afa2] bg-[#dcd7cc] text-slate-700 dark:border-[#424752] dark:bg-[#23262c] dark:text-[#cbd2dc]'
          }`}
        >
          {meter.shortTermLufs <= -40 ? '-∞' : meter.shortTermLufs.toFixed(1)}
        </div>
      </div>

      {/* M / S / Mono Controls */}
      <div className="flex shrink-0 flex-col gap-1 px-1.5 py-1">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onUpdate({ mute: !master.mute })}
            aria-label="Mute master output"
            aria-pressed={master.mute}
            className={`h-[20px] rounded-[2px] border text-[11px] font-bold ${
              master.mute
                ? 'border-red-800 bg-red-600 text-white'
                : 'border-[#aba599] bg-[#dcd7cc] text-slate-700 hover:bg-red-600 hover:text-white dark:border-[#24272c] dark:bg-[#494e59] dark:text-slate-100'
            }`}
          >
            M
          </button>
          <button
            type="button"
            onClick={() => onUpdate({ solo: !master.solo })}
            aria-label="Solo master output"
            aria-pressed={master.solo}
            className={`h-[20px] rounded-[2px] border text-[11px] font-bold ${
              master.solo
                ? 'border-emerald-800 bg-emerald-500 text-slate-950'
                : 'border-[#aba599] bg-[#dcd7cc] text-slate-700 hover:bg-emerald-500 hover:text-slate-950 dark:border-[#24272c] dark:bg-[#494e59] dark:text-slate-100'
            }`}
          >
            S
          </button>
        </div>
        <button
          type="button"
          onClick={() => onUpdate({ mono: !master.mono })}
          className={`h-[18px] rounded-[2px] border text-[9.5px] font-semibold ${
            master.mono
              ? 'border-amber-600 bg-amber-500 text-slate-950'
              : 'border-[#aba599] bg-[#dcd7cc] text-slate-700 dark:border-[#24272c] dark:bg-[#3f444e] dark:text-slate-200'
          }`}
        >
          {master.mono ? t(lang, 'mono') : t(lang, 'stereo')}
        </button>
      </div>

      {/* Master Gain Readout */}
      <div className="shrink-0 py-0.5 text-center font-mono-tabular text-[11px] font-bold text-slate-900 dark:text-white">
        {formatDb(master.gainDb)}
      </div>

      {/* Master Fader + Dual High-Res Peak Meter */}
      <div className="relative flex h-[170px] shrink-0 items-stretch px-1.5 pb-1">
        {/* Master Fader */}
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            handleFaderPointer(e.clientY);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            handleFaderPointer(e.clientY);
          }}
          onDoubleClick={() => onUpdate({ gainDb: 0 })}
          role="slider"
          aria-label="Master HP OUT volume fader"
          aria-valuemin={-60}
          aria-valuemax={10}
          aria-valuenow={Math.round(master.gainDb * 10) / 10}
          className="relative mx-auto flex h-full w-[30px] cursor-ns-resize items-center justify-center touch-none"
        >
          <div className="h-full w-[4px] rounded-full bg-[#b5afa2] shadow-inner dark:bg-[#16181d]" />
          <div
            className="pointer-events-none absolute left-0 right-0 h-[1px] bg-amber-500"
            style={{ bottom: `${0.77 * 100}%` }}
          />
          <div
            className="fader-cap-gold pointer-events-none absolute left-[2px] right-[2px] h-[26px] rounded-[2px] border border-black/45"
            style={{
              bottom: `calc(${faderPos * 100}% - ${faderPos * 26}px)`,
            }}
          >
            <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#7f1d1d]" />
          </div>
        </div>

        {/* High-res Stereo Peak Meter */}
        <div className="ml-1 flex h-full w-[16px] gap-[2px] rounded-[2px] border border-[#b5afa2] bg-[#14161a] p-[2px] dark:border-[#1e2025]">
          {[meter.peakL, meter.peakR].map((lvl, idx) => (
            <div key={idx} className="relative h-full flex-1 overflow-hidden rounded-[1px] bg-[#1f2329]">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, #16a34a 0%, #22c55e 62%, #f59e0b 80%, #dc2626 93%, #ef4444 100%)',
                }}
              />
              <div
                className="absolute inset-x-0 top-0 bg-[#1a1d22] transition-all duration-75"
                style={{ height: `${Math.max(0, Math.min(100, (1 - lvl) * 100))}%` }}
              />
            </div>
          ))}
        </div>

        {/* Scale */}
        <div className="ml-1 flex w-[18px] flex-col justify-between py-[6px] font-mono-tabular text-[8.5px] leading-none text-slate-500 dark:text-[#98a0ad]">
          {MASTER_TICKS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
      </div>

      {/* Output Device Micro Label */}
      <div className="shrink-0 truncate border-t border-[#c5bfb3] px-1 py-0.5 text-center text-[8.5px] font-medium text-slate-600 dark:border-[#22252a] dark:text-[#a7afbc]">
        {master.outputDeviceLabel}
      </div>

      {/* Bottom HP OUT Bar */}
      <div className="flex h-[24px] w-full shrink-0 items-center justify-center bg-[#181a1f] text-[11px] font-bold tracking-wider text-amber-400">
        {master.name}
      </div>
    </aside>
  );
}
