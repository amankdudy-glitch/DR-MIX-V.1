import React from 'react';
import { Language, MixerChannel } from '../types/mixer';
import { t } from '../utils/i18n';

interface ArrangeEditViewProps {
  channels: MixerChannel[];
  selectedChannelId: string;
  elapsedSec: number;
  bpm: number;
  lang: Language;
  onSelectChannel: (id: string) => void;
  onUpdateChannel: (id: string, patch: Partial<MixerChannel>) => void;
  onOpenRename: (channel: MixerChannel) => void;
}

export function ArrangeEditView({
  channels,
  selectedChannelId,
  elapsedSec,
  bpm,
  lang,
  onSelectChannel,
  onUpdateChannel,
  onOpenRename,
}: ArrangeEditViewProps) {
  const playheadPct = Math.min(96, ((elapsedSec * (bpm / 60)) % 16) * 6.25);

  return (
    <div className="flex flex-1 min-w-0 flex-col overflow-hidden bg-[#dcd7cc] dark:bg-[#23262c]">
      {/* Timeline Ruler */}
      <div className="flex h-[26px] shrink-0 border-b border-[#bdb7ab] bg-[#e6e1d7] dark:border-[#181a1e] dark:bg-[#2c3037]">
        <div className="w-[180px] shrink-0 border-r border-[#bdb7ab] px-3 flex items-center text-[11px] font-semibold text-slate-600 dark:border-[#181a1e] dark:text-slate-300">
          {t(lang, 'viewEdit')} — Tracks ({channels.length})
        </div>
        <div className="relative flex flex-1 items-center px-2 font-mono-tabular text-[10px] text-slate-600 dark:text-slate-400">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="flex-1 border-l border-[#c0b9ac] pl-1 dark:border-[#3c414b]">
              {i + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Track Lanes */}
      <div className="relative flex-1 overflow-y-auto console-scroll">
        {channels.map((ch) => {
          const active = ch.id === selectedChannelId;
          return (
            <div
              key={ch.id}
              onClick={() => onSelectChannel(ch.id)}
              className={`flex h-[48px] border-b border-[#c5bfb3] transition-colors dark:border-[#1d2025] ${
                active
                  ? 'bg-[#f4f1ea] dark:bg-[#353a44]'
                  : 'bg-[#ebe7df] hover:bg-[#f0ece4] dark:bg-[#2a2e35] dark:hover:bg-[#30353e]'
              }`}
            >
              {/* Track Header */}
              <div className="flex w-[180px] shrink-0 items-center gap-2 border-r border-[#bdb7ab] px-2 dark:border-[#181a1e]">
                <div
                  className="h-7 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: ch.color }}
                />
                <div className="min-w-0 flex-1 leading-tight">
                  <button
                    type="button"
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onOpenRename(ch);
                    }}
                    className="truncate text-left text-[11.5px] font-bold text-slate-900 dark:text-white"
                  >
                    {ch.index}. {ch.name}
                  </button>
                  <div className="truncate text-[9.5px] text-slate-500 dark:text-slate-400">
                    {ch.inputRouting}
                  </div>
                </div>
                <div className="flex gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateChannel(ch.id, { mute: !ch.mute });
                    }}
                    className={`h-5 w-5 rounded-[2px] text-[9.5px] font-bold ${
                      ch.mute ? 'bg-red-600 text-white' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateChannel(ch.id, { solo: !ch.solo });
                    }}
                    className={`h-5 w-5 rounded-[2px] text-[9.5px] font-bold ${
                      ch.solo ? 'bg-emerald-500 text-slate-950' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    S
                  </button>
                </div>
              </div>

              {/* Stylized Waveform Clip */}
              <div className="relative flex flex-1 items-center px-2">
                <div
                  className="flex h-[34px] w-[72%] items-center gap-[2px] overflow-hidden rounded-[3px] border px-2 opacity-90"
                  style={{
                    borderColor: ch.color,
                    backgroundColor: `${ch.color}33`,
                  }}
                >
                  {Array.from({ length: 48 }).map((_, idx) => {
                    const h = 20 + Math.abs(Math.sin(idx * 0.55 + ch.index * 1.3)) * 68;
                    return (
                      <div
                        key={idx}
                        className="flex-1 rounded-full"
                        style={{
                          height: `${h}%`,
                          backgroundColor: ch.color,
                          opacity: ch.mute ? 0.25 : 0.85,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Moving Playhead */}
        <div
          className="pointer-events-none absolute bottom-0 top-0 w-[1.5px] bg-amber-400 shadow"
          style={{ left: `calc(180px + ${playheadPct}%)` }}
        />
      </div>
    </div>
  );
}
