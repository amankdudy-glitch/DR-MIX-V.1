import React, { useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  Circle,
  Mic,
  MoreVertical,
  Plus,
  Power,
  Send,
  Volume2,
  Waves,
  X,
} from 'lucide-react';
import { AutoMode, Language, MixerChannel, PluginInstance } from '../types/mixer';
import { dbToFaderPos, faderPosToDb, formatDb } from '../utils/audioMath';
import { t } from '../utils/i18n';

interface ChannelStripProps {
  channel: MixerChannel;
  allChannels: MixerChannel[];
  selected: boolean;
  meter?: { peakL: number; peakR: number; clip: boolean; rmsDb: number };
  globalBypass: boolean;
  lang: Language;
  onSelect: (id: string) => void;
  onUpdate: (id: string, patch: Partial<MixerChannel>) => void;
  onOpenRename: (channel: MixerChannel) => void;
  onOpenAddInsert: (channelId: string) => void;
  onOpenPluginEditor: (channelId: string, plugin: PluginInstance) => void;
  onTogglePlugin: (channelId: string, pluginId: string) => void;
  onRemovePlugin: (channelId: string, pluginId: string) => void;
  onAddSend: (channelId: string, targetChannelId: string) => void;
  onUpdateSend: (channelId: string, sendId: string, levelDb: number, enabled?: boolean) => void;
  onRemoveSend: (channelId: string, sendId: string) => void;
}

const FADER_TICKS = [
  { db: 10, label: '10' },
  { db: 6, label: '6' },
  { db: 0, label: '0' },
  { db: -6, label: '-6' },
  { db: -12, label: '-12' },
  { db: -24, label: '-24' },
  { db: -36, label: '-36' },
  { db: -48, label: '-48' },
];

const AUTO_MODES: AutoMode[] = ['Off', 'Read', 'Touch', 'Write'];

export function ChannelStrip({
  channel,
  allChannels,
  selected,
  meter,
  globalBypass,
  lang,
  onSelect,
  onUpdate,
  onOpenRename,
  onOpenAddInsert,
  onOpenPluginEditor,
  onTogglePlugin,
  onRemovePlugin,
  onAddSend,
  onUpdateSend,
  onRemoveSend,
}: ChannelStripProps) {
  const faderTrackRef = useRef<HTMLDivElement | null>(null);
  const panRef = useRef<HTMLDivElement | null>(null);
  const [showSendMenu, setShowSendMenu] = useState(false);

  const faderPos = dbToFaderPos(channel.gainDb);
  const peakL = meter?.peakL ?? 0;
  const peakR = meter?.peakR ?? 0;

  const handleFaderPointer = (clientY: number) => {
    const el = faderTrackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rel = 1 - (clientY - rect.top) / rect.height;
    const nextDb = faderPosToDb(rel);
    onUpdate(channel.id, { gainDb: Math.round(nextDb * 10) / 10 });
  };

  const startFaderDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    handleFaderPointer(e.clientY);
  };

  const moveFaderDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    handleFaderPointer(e.clientY);
  };

  const endFaderDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handlePanPointer = (clientX: number) => {
    const el = panRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const norm = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onUpdate(channel.id, { pan: Math.round((norm * 2 - 1) * 100) / 100 });
  };

  const cycleAutoMode = () => {
    const idx = AUTO_MODES.indexOf(channel.autoMode);
    onUpdate(channel.id, { autoMode: AUTO_MODES[(idx + 1) % AUTO_MODES.length] });
  };

  const availableSendTargets = allChannels.filter(
    (c) =>
      c.id !== channel.id &&
      (c.type === 'fx' || c.type === 'bus') &&
      !channel.sends.some((s) => s.targetChannelId === c.id)
  );

  const capClass =
    channel.faderCap === 'blue'
      ? 'fader-cap-blue'
      : channel.faderCap === 'gold'
      ? 'fader-cap-gold'
      : channel.faderCap === 'red'
      ? 'fader-cap-red'
      : 'fader-cap-light';

  return (
    <div
      data-testid={`channel-strip-${channel.index}`}
      onClick={() => onSelect(channel.id)}
      className={`group flex h-full w-[100px] shrink-0 flex-col border-r border-[#c8c2b6] dark:border-[#1c1e22] select-none transition-colors ${
        selected
          ? 'bg-[#f4f1ea] dark:bg-[#3f444e]'
          : 'bg-[#ebe7df] dark:bg-[#353941] hover:bg-[#f0ece4] dark:hover:bg-[#393e47]'
      }`}
    >
      {/* Top Colored Strip matching Studio One 7 */}
      <div
        className="h-[4px] w-full shrink-0"
        style={{ backgroundColor: channel.color }}
      />

      {/* Inserts Header */}
      <div className="flex h-[24px] shrink-0 items-center justify-between border-b border-[#ccc6ba] bg-[#e2ddd3] px-1.5 dark:border-[#24272c] dark:bg-[#2c3037]">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onUpdate(channel.id, { insertsEnabled: !channel.insertsEnabled });
          }}
          title={t(lang, 'inserts')}
          aria-label={`Toggle inserts power for ${channel.name}`}
          className="flex items-center gap-1 text-[11px] font-medium text-slate-700 dark:text-[#cdd2dc]"
        >
          <Power
            className={`h-3 w-3 ${
              channel.insertsEnabled && !globalBypass
                ? 'text-sky-600 dark:text-[#38bdf8]'
                : 'text-slate-400 dark:text-slate-500'
            }`}
          />
          <span>{t(lang, 'inserts')}</span>
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenAddInsert(channel.id);
          }}
          title={t(lang, 'addInsertTitle')}
          aria-label={`Add insert effect to ${channel.name}`}
          className="flex h-4 w-4 items-center justify-center rounded text-slate-600 hover:bg-black/10 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Insert Plugin Rack */}
      <div className="flex min-h-[124px] flex-1 flex-col gap-[2px] overflow-y-auto console-scroll border-b border-[#c8c2b6] bg-[#e6e1d7] p-[2px] dark:border-[#23262b] dark:bg-[#31353d]">
        {channel.inserts.length === 0 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAddInsert(channel.id);
            }}
            className="flex h-6 items-center justify-center rounded-[2px] border border-dashed border-[#bbb4a6] text-[10px] text-slate-500 hover:border-amber-500 hover:text-amber-600 dark:border-[#4b515c] dark:text-slate-400"
          >
            + {t(lang, 'noInserts')}
          </button>
        ) : (
          channel.inserts.map((fx) => {
            const active = fx.enabled && channel.insertsEnabled && !globalBypass;
            return (
              <div
                key={fx.id}
                className={`group/fx flex h-[19px] shrink-0 items-center gap-0.5 rounded-[2px] px-1 text-[10.5px] leading-none transition-colors ${
                  active
                    ? 'bg-[#d0d9e6] text-slate-900 dark:bg-[#4b5668] dark:text-[#eef2ff]'
                    : 'bg-[#d8d3c8] text-slate-500 dark:bg-[#3d414a] dark:text-slate-400'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePlugin(channel.id, fx.id);
                  }}
                  aria-label={`Toggle ${fx.name} on ${channel.name}`}
                  className="shrink-0"
                >
                  <Power
                    className={`h-2.5 w-2.5 ${
                      active ? 'text-sky-600 dark:text-[#38bdf8]' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPluginEditor(channel.id, fx);
                  }}
                  title={fx.name}
                  className="min-w-0 flex-1 truncate text-left font-medium hover:underline"
                >
                  {fx.name}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemovePlugin(channel.id, fx.id);
                  }}
                  aria-label={`Remove ${fx.name}`}
                  className="hidden shrink-0 rounded text-slate-500 hover:text-red-500 group-hover/fx:block dark:text-slate-300"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Sends Rack (sending efek plugin dari masing masing track) */}
      <div className="relative flex min-h-[54px] max-h-[82px] shrink-0 flex-col border-b border-[#c8c2b6] bg-[#e2ddd3] dark:border-[#23262b] dark:bg-[#2b2f36]">
        <div className="flex h-[18px] items-center justify-between px-1.5 text-[10px] font-medium text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <Send className="h-2.5 w-2.5 text-amber-600 dark:text-amber-500" />
            {t(lang, 'sends')}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowSendMenu((v) => !v);
            }}
            disabled={availableSendTargets.length === 0}
            aria-label={`Add send to ${channel.name}`}
            className="flex h-3.5 w-3.5 items-center justify-center rounded hover:bg-black/10 disabled:opacity-30 dark:hover:bg-white/10"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>

        <div className="flex flex-col gap-[2px] overflow-y-auto console-scroll px-[2px] pb-[2px]">
          {channel.sends.map((s) => {
            const target = allChannels.find((c) => c.id === s.targetChannelId);
            if (!target) return null;
            const pct = Math.max(0, Math.min(100, ((s.levelDb + 40) / 46) * 100));
            return (
              <div
                key={s.id}
                className="group/send relative flex h-[16px] items-center overflow-hidden rounded-[2px] bg-[#d4cfc5] px-1 text-[9.5px] dark:bg-[#3a3f47]"
              >
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 opacity-45"
                  style={{
                    width: `${s.enabled ? pct : 0}%`,
                    backgroundColor: target.color,
                  }}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateSend(channel.id, s.id, s.levelDb, !s.enabled);
                  }}
                  aria-label={`Toggle send to ${target.name}`}
                  className={`relative z-10 mr-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                    s.enabled ? 'bg-amber-400' : 'bg-slate-500'
                  }`}
                />
                <span className="relative z-10 min-w-0 flex-1 truncate pr-1 font-semibold text-slate-900 dark:text-slate-100">
                  {target.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = s.levelDb >= 0 ? -18 : s.levelDb + 6;
                    onUpdateSend(channel.id, s.id, Math.min(6, next));
                  }}
                  title="Click to step send level"
                  className="relative z-10 shrink-0 font-mono-tabular text-[8.5px] text-slate-800 dark:text-slate-200"
                >
                  {formatDb(s.levelDb).replace('dB', '')}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveSend(channel.id, s.id);
                  }}
                  aria-label={`Remove send to ${target.name}`}
                  className="relative z-10 ml-0.5 hidden text-slate-700 hover:text-red-500 group-hover/send:block dark:text-slate-200"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            );
          })}
        </div>

        {showSendMenu && availableSendTargets.length > 0 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-[19px] right-0.5 z-40 w-[86px] rounded border border-[#b5afa2] bg-[#f6f3ed] py-0.5 shadow-xl dark:border-[#4b515c] dark:bg-[#22252b]"
          >
            {availableSendTargets.map((target) => (
              <button
                key={target.id}
                type="button"
                onClick={() => {
                  onAddSend(channel.id, target.id);
                  setShowSendMenu(false);
                }}
                className="flex w-full items-center gap-1.5 px-2 py-1 text-left text-[10px] hover:bg-amber-500/20"
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: target.color }} />
                <span className="truncate">{target.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pan Bar (<L> / <R>) */}
      <div className="shrink-0 border-b border-[#c8c2b6] px-1 pt-1.5 pb-1 dark:border-[#24272c]">
        <div
          ref={panRef}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            handlePanPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            handlePanPointer(e.clientX);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onUpdate(channel.id, { pan: 0 });
          }}
          role="slider"
          aria-label={`Pan for ${channel.name}`}
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={Math.round(channel.pan * 100)}
          className="relative h-[12px] w-full cursor-ew-resize overflow-hidden rounded-[2px] border border-[#b8b2a5] bg-[#d4cfc4] dark:border-[#212429] dark:bg-[#1f2228]"
        >
          {/* Studio One dual cyan pan triangle */}
          <div
            className="absolute inset-y-0 bg-gradient-to-b from-sky-400 to-sky-600/80 opacity-85"
            style={{
              left: `${channel.pan < 0 ? 50 + channel.pan * 50 : 50}%`,
              width: `${Math.max(4, Math.abs(channel.pan) * 50)}%`,
            }}
          />
          <div
            className="absolute inset-y-0 w-[2px] bg-white dark:bg-sky-200"
            style={{ left: `calc(${((channel.pan + 1) / 2) * 100}% - 1px)` }}
          />
        </div>
        <div className="mt-0.5 flex items-center justify-between text-[9px] font-medium text-slate-600 dark:text-[#b0b7c3]">
          <span>&lt;L&gt;</span>
          <span className="font-mono-tabular text-[8.5px]">
            {channel.pan === 0 ? 'C' : channel.pan < 0 ? `L${Math.round(-channel.pan * 100)}` : `R${Math.round(channel.pan * 100)}`}
          </span>
          <span>&lt;R&gt;</span>
        </div>
      </div>

      {/* M / S + Record/Monitor/Stereo Controls */}
      <div className="flex shrink-0 flex-col gap-1 px-1.5 py-1">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate(channel.id, { mute: !channel.mute });
            }}
            aria-label={`Mute ${channel.name}`}
            aria-pressed={channel.mute}
            className={`h-[20px] rounded-[2px] border text-[11px] font-bold transition-colors ${
              channel.mute
                ? 'border-red-700 bg-red-600 text-white'
                : 'border-[#aba599] bg-[#c94a4a] text-white/95 hover:bg-red-600 dark:border-[#24272c] dark:bg-[#a63a3a] dark:hover:bg-[#dc2626]'
            }`}
          >
            M
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate(channel.id, { solo: !channel.solo });
            }}
            aria-label={`Solo ${channel.name}`}
            aria-pressed={channel.solo}
            className={`h-[20px] rounded-[2px] border text-[11px] font-bold transition-colors ${
              channel.solo
                ? 'border-emerald-800 bg-emerald-500 text-slate-950'
                : 'border-[#aba599] bg-[#369e4d] text-white/95 hover:bg-emerald-500 dark:border-[#24272c] dark:bg-[#2a7d3f] dark:hover:bg-[#22c55e]'
            }`}
          >
            S
          </button>
        </div>

        {channel.type === 'audio' || channel.type === 'music' ? (
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(channel.id, { recArm: !channel.recArm });
              }}
              aria-label={`Record arm ${channel.name}`}
              aria-pressed={channel.recArm}
              className={`flex h-[18px] items-center justify-center rounded-[2px] border ${
                channel.recArm
                  ? 'border-red-700 bg-red-600 text-white'
                  : 'border-[#b5afa2] bg-[#d8d3c8] text-slate-600 dark:border-[#23262b] dark:bg-[#494e59] dark:text-slate-200'
              }`}
            >
              <Circle className={`h-2.5 w-2.5 ${channel.recArm ? 'fill-white' : ''}`} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUpdate(channel.id, { monitor: !channel.monitor });
              }}
              aria-label={`Input monitor ${channel.name}`}
              aria-pressed={channel.monitor}
              className={`flex h-[18px] items-center justify-center rounded-[2px] border ${
                channel.monitor
                  ? 'border-sky-600 bg-[#38bdf8] text-slate-950'
                  : 'border-[#b5afa2] bg-[#d8d3c8] text-slate-600 dark:border-[#23262b] dark:bg-[#494e59] dark:text-slate-200'
              }`}
            >
              <Volume2 className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate(channel.id, { stereo: !channel.stereo });
            }}
            aria-label={`Toggle stereo mode on ${channel.name}`}
            className={`h-[18px] w-full rounded-[2px] border text-[10px] font-semibold transition-colors ${
              channel.stereo
                ? 'border-[#1d4ed8] bg-[#2563eb]/90 text-white'
                : 'border-[#b5afa2] bg-[#d8d3c8] text-slate-700 dark:border-[#23262b] dark:bg-[#494e59] dark:text-slate-200'
            }`}
          >
            {channel.stereo ? t(lang, 'stereo') : t(lang, 'mono')}
          </button>
        )}
      </div>

      {/* Numeric Gain dB Readout */}
      <div className="shrink-0 py-0.5 text-center font-mono-tabular text-[11px] font-semibold text-slate-800 dark:text-[#e2e8f0]">
        {formatDb(channel.gainDb)}
      </div>

      {/* Precision Fader + Smooth Peak Meter (Green/Yellow/Red) */}
      <div className="relative flex h-[170px] shrink-0 items-stretch px-1.5 pb-1">
        {/* dB Scale */}
        <div className="relative mr-1 flex w-[18px] flex-col justify-between py-[6px] text-right font-mono-tabular text-[8.5px] leading-none text-slate-500 dark:text-[#98a0ad]">
          {FADER_TICKS.map((tick) => (
            <span key={tick.db}>{tick.label}</span>
          ))}
        </div>

        {/* Fader Track */}
        <div
          ref={faderTrackRef}
          onPointerDown={startFaderDrag}
          onPointerMove={moveFaderDrag}
          onPointerUp={endFaderDrag}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onUpdate(channel.id, { gainDb: 0 });
          }}
          role="slider"
          aria-label={`Volume fader for ${channel.name}`}
          aria-valuemin={-60}
          aria-valuemax={10}
          aria-valuenow={Math.round(channel.gainDb * 10) / 10}
          className="relative mx-auto flex h-full w-[28px] cursor-ns-resize items-center justify-center touch-none"
        >
          {/* Slot groove */}
          <div className="h-full w-[3px] rounded-full bg-[#b5afa2] shadow-inner dark:bg-[#191b20]" />
          {/* 0dB unity tick */}
          <div
            className="pointer-events-none absolute left-0 right-0 h-[1px] bg-amber-500/70"
            style={{ bottom: `${0.77 * 100}%` }}
          />
          {/* Metallic Studio One Fader Cap */}
          <div
            className={`pointer-events-none absolute left-[2px] right-[2px] h-[24px] rounded-[2px] border border-black/40 ${capClass}`}
            style={{
              bottom: `calc(${faderPos * 100}% - ${faderPos * 24}px)`,
            }}
          >
            <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-black/55" />
          </div>
        </div>

        {/* Smooth Stereo Peak Meter (Green / Yellow / Red) */}
        <div className="ml-1 flex h-full w-[11px] gap-[1px] rounded-[2px] border border-[#b5afa2] bg-[#14161a] p-[1px] dark:border-[#202328]">
          {[peakL, peakR].map((lvl, idx) => (
            <div key={idx} className="relative h-full flex-1 overflow-hidden rounded-[1px] bg-[#1f2329]">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, #16a34a 0%, #22c55e 60%, #f59e0b 78%, #dc2626 92%, #ef4444 100%)',
                }}
              />
              {/* Mask covering unlit upper portion for silky 60fps compositor-friendly metering */}
              <div
                className="absolute inset-x-0 top-0 bg-[#1a1d22] transition-all duration-75"
                style={{ height: `${Math.max(0, Math.min(100, (1 - lvl) * 100))}%` }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Meta Row: Channel Number + Type Icon + Automation */}
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-[#c8c2b6] px-1.5 pt-1 pb-1 dark:border-[#24272c]">
        <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-[#b4bbc7]">
          <span className="font-mono-tabular font-semibold">{channel.index}</span>
          <span className="flex items-center gap-0.5 text-[9px] font-bold">
            {channel.type === 'fx' ? (
              'FX'
            ) : channel.type === 'audio' ? (
              <Mic className="h-3 w-3" />
            ) : channel.type === 'music' ? (
              <Waves className="h-3 w-3" />
            ) : (
              <Activity className="h-3 w-3" />
            )}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            cycleAutoMode();
          }}
          className="flex h-[16px] w-full items-center justify-between rounded-[2px] border border-[#b5afa2] bg-[#dcd7cc] px-1 text-[9px] text-slate-700 hover:border-amber-500 dark:border-[#24272c] dark:bg-[#2a2e35] dark:text-[#cbd2dc]"
        >
          <span className="truncate">
            {t(lang, 'autoPrefix')}: {channel.autoMode}
          </span>
          <ChevronDown className="h-2.5 w-2.5 shrink-0 opacity-60" />
        </button>
      </div>

      {/* Bottom Colored Channel Label (Click / Double-Click to Rename & Change Color) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(channel.id);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onOpenRename(channel);
        }}
        title={`${channel.name} — Double-click to rename / color`}
        aria-label={`Edit channel ${channel.name} name and color`}
        className="group/lbl flex h-[24px] w-full shrink-0 items-center justify-center gap-1 px-1 text-[11px] font-bold tracking-wide text-white shadow-inner transition-opacity hover:opacity-95"
        style={{ backgroundColor: channel.color }}
      >
        <span className="truncate">{channel.name}</span>
        <MoreVertical
          onClick={(e) => {
            e.stopPropagation();
            onOpenRename(channel);
          }}
          className="hidden h-3 w-3 shrink-0 opacity-80 group-hover/lbl:block"
        />
      </button>
    </div>
  );
}
