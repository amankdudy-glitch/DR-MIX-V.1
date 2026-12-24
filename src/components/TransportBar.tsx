import React from 'react';
import {
  Circle,
  Play,
  Repeat,
  Rewind,
  FastForward,
  Square,
  Activity,
} from 'lucide-react';
import { Language, ViewMode } from '../types/mixer';
import { formatBarBeatTimecode } from '../utils/audioMath';
import { t } from '../utils/i18n';

interface TransportBarProps {
  lang: Language;
  isPlaying: boolean;
  isRecording: boolean;
  loopEnabled: boolean;
  elapsedSec: number;
  bpm: number;
  viewMode: ViewMode;
  driverName: string;
  onPlay: () => void;
  onStop: () => void;
  onToggleRecord: () => void;
  onToggleLoop: () => void;
  onChangeBpm: (bpm: number) => void;
  onSetViewMode: (mode: ViewMode) => void;
  onOpenOptions: () => void;
}

export function TransportBar({
  lang,
  isPlaying,
  isRecording,
  loopEnabled,
  elapsedSec,
  bpm,
  viewMode,
  driverName,
  onPlay,
  onStop,
  onToggleRecord,
  onToggleLoop,
  onChangeBpm,
  onSetViewMode,
  onOpenOptions,
}: TransportBarProps) {
  const timecode = formatBarBeatTimecode(elapsedSec, bpm);

  return (
    <footer className="flex h-[44px] shrink-0 items-center justify-between gap-2 border-t border-[#bdb7ab] bg-[#e2ddd3] px-3 select-none dark:border-[#181a1f] dark:bg-[#22252b]">
      {/* Left: Driver shortcut & timecode */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenOptions}
          className="hidden lg:flex items-center gap-1.5 text-[11px] font-medium text-slate-600 hover:text-amber-600 dark:text-[#9da5b4] dark:hover:text-amber-400 whitespace-nowrap"
          title={driverName}
        >
          <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="max-w-[140px] truncate">{driverName}</span>
        </button>

        <div
          data-testid="transport-timecode"
          className="font-mono-tabular text-[17px] font-semibold tracking-wider text-slate-900 dark:text-[#f1f5f9] whitespace-nowrap"
        >
          {timecode}
        </div>
      </div>

      {/* Center: Studio One 7 Transport Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onStop}
          aria-label="Rewind"
          className="flex h-7 w-7 items-center justify-center rounded-[2px] text-slate-700 hover:bg-black/10 dark:text-[#cbd2dc] dark:hover:bg-white/10"
        >
          <Rewind className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onPlay}
          aria-label="Fast forward"
          className="hidden sm:flex h-7 w-7 items-center justify-center rounded-[2px] text-slate-700 hover:bg-black/10 dark:text-[#cbd2dc] dark:hover:bg-white/10"
        >
          <FastForward className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onStop}
          aria-label="Stop playback"
          className={`flex h-7 w-7 items-center justify-center rounded-[2px] border transition-colors ${
            !isPlaying
              ? 'border-[#1d4ed8] bg-[#38bdf8] text-slate-950'
              : 'border-transparent text-slate-700 hover:bg-black/10 dark:text-[#cbd2dc] dark:hover:bg-white/10'
          }`}
        >
          <Square className="h-3 w-3 fill-current" />
        </button>

        <button
          type="button"
          onClick={onPlay}
          aria-label="Play audio engine"
          aria-pressed={isPlaying}
          className={`flex h-7 w-8 items-center justify-center rounded-[2px] border transition-colors ${
            isPlaying
              ? 'border-emerald-700 bg-emerald-500 text-slate-950'
              : 'border-transparent text-slate-800 hover:bg-black/10 dark:text-[#e2e8f0] dark:hover:bg-white/10'
          }`}
        >
          <Play className="h-3.5 w-3.5 fill-current" />
        </button>

        <button
          type="button"
          onClick={onToggleRecord}
          aria-label="Record WAV mix"
          aria-pressed={isRecording}
          className={`flex h-7 w-7 items-center justify-center rounded-[2px] border transition-colors ${
            isRecording
              ? 'border-red-700 bg-red-600 text-white'
              : 'border-transparent text-slate-700 hover:bg-black/10 dark:text-[#cbd2dc] dark:hover:bg-white/10'
          }`}
        >
          <Circle className={`h-3.5 w-3.5 ${isRecording ? 'fill-white' : 'fill-red-500/80 text-red-500'}`} />
        </button>

        <button
          type="button"
          onClick={onToggleLoop}
          aria-label="Toggle loop"
          aria-pressed={loopEnabled}
          className={`flex h-7 w-7 items-center justify-center rounded-[2px] border transition-colors ${
            loopEnabled
              ? 'border-sky-600 bg-[#38bdf8]/20 text-sky-700 dark:text-[#38bdf8]'
              : 'border-transparent text-slate-700 hover:bg-black/10 dark:text-[#cbd2dc] dark:hover:bg-white/10'
          }`}
        >
          <Repeat className="h-3.5 w-3.5" />
        </button>

        <div className="mx-2 hidden md:flex items-center gap-3 border-l border-[#bdb7ab] pl-3 text-[11px] dark:border-[#393e47]">
          <div className="flex flex-col leading-tight">
            <span className="font-mono-tabular font-semibold text-slate-900 dark:text-[#f1f5f9]">4 / 4</span>
            <span className="text-[9px] text-slate-500 dark:text-[#98a0ad]">{t(lang, 'timing')}</span>
          </div>
          <label className="flex flex-col leading-tight">
            <input
              type="number"
              min={60}
              max={200}
              value={bpm}
              onChange={(e) => onChangeBpm(Number(e.target.value) || 120)}
              aria-label="Tempo BPM"
              className="w-[54px] bg-transparent font-mono-tabular text-[11.5px] font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500 dark:text-[#f1f5f9]"
            />
            <span className="text-[9px] text-slate-500 dark:text-[#98a0ad]">{t(lang, 'tempo')}</span>
          </label>
        </div>
      </div>

      {/* Right: Studio One 7 Edit / Mix / Browse Mode Switcher */}
      <div className="flex h-full items-center gap-0.5 shrink-0">
        {(['edit', 'mix', 'browse'] as ViewMode[]).map((mode) => {
          const active = viewMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => onSetViewMode(mode)}
              className={`h-[30px] rounded-[2px] px-3 text-[12px] font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#2563eb] text-white'
                  : 'text-slate-700 hover:bg-black/10 dark:text-[#cbd2dc] dark:hover:bg-white/10'
              }`}
            >
              {t(lang, mode === 'edit' ? 'viewEdit' : mode === 'mix' ? 'viewMix' : 'viewBrowse')}
            </button>
          );
        })}
      </div>
    </footer>
  );
}
