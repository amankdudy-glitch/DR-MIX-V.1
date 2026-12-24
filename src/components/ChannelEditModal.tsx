import React, { useState, useEffect } from 'react';
import { Trash2, X } from 'lucide-react';
import { Language, MixerChannel } from '../types/mixer';
import { DAYAK_COLOR_SWATCHES } from '../utils/defaultState';
import { t } from '../utils/i18n';

interface ChannelEditModalProps {
  channel: MixerChannel | null;
  lang: Language;
  onClose: () => void;
  onSave: (id: string, patch: Partial<MixerChannel>) => void;
  onRemove: (id: string) => void;
}

export function ChannelEditModal({ channel, lang, onClose, onSave, onRemove }: ChannelEditModalProps) {
  const [name, setName] = useState('');
  const [color, setColor] = useState('#2563eb');
  const [faderCap, setFaderCap] = useState<MixerChannel['faderCap']>('light');
  const [inputRouting, setInputRouting] = useState('');
  const [outputRouting, setOutputRouting] = useState('');

  useEffect(() => {
    if (channel) {
      setName(channel.name);
      setColor(channel.color);
      setFaderCap(channel.faderCap);
      setInputRouting(channel.inputRouting);
      setOutputRouting(channel.outputRouting);
    }
  }, [channel]);

  if (!channel) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim().toUpperCase().slice(0, 14) || channel.name;
    onSave(channel.id, { name: clean, color, faderCap, inputRouting, outputRouting });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'renameChannelTitle')}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] overflow-hidden rounded-[6px] border border-[#b5afa2] bg-[#f4f1ea] text-slate-900 shadow-2xl dark:border-[#434852] dark:bg-[#262a31] dark:text-[#e2e8f0]"
      >
        <div
          className="flex h-[36px] items-center justify-between px-3 text-white"
          style={{ backgroundColor: color }}
        >
          <span className="text-[12.5px] font-bold">
            {t(lang, 'renameChannelTitle')} #{channel.index}
          </span>
          <button type="button" onClick={onClose} aria-label={t(lang, 'close')}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3 p-4 text-[12px]">
          <label className="flex flex-col gap-1">
            <span className="font-semibold">{t(lang, 'channelName')}</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={14}
              autoFocus
              className="h-[32px] rounded-[3px] border border-[#b5afa2] bg-white px-2.5 font-bold uppercase tracking-wide text-slate-900 focus:border-amber-500 focus:outline-none dark:border-[#4d5360] dark:bg-[#1b1e23] dark:text-white"
            />
          </label>

          <div>
            <span className="mb-1.5 block font-semibold">{t(lang, 'channelColor')}</span>
            <div className="grid grid-cols-6 gap-1.5">
              {DAYAK_COLOR_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.name}
                  aria-label={`Color ${sw.name}`}
                  onClick={() => setColor(sw.hex)}
                  className={`h-7 rounded-[3px] border-2 transition-transform hover:scale-105 ${
                    color === sw.hex ? 'border-white ring-2 ring-amber-500' : 'border-black/20'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-semibold">{t(lang, 'faderCapColor')}</span>
            <div className="grid grid-cols-4 gap-1.5">
              {(['light', 'blue', 'gold', 'red'] as const).map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => setFaderCap(cap)}
                  className={`rounded-[3px] border py-1 text-[11px] font-semibold capitalize ${
                    faderCap === cap
                      ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'border-[#b5afa2] dark:border-[#4d5360]'
                  }`}
                >
                  {cap}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium">{t(lang, 'inputRoute')}</span>
              <input
                type="text"
                value={inputRouting}
                onChange={(e) => setInputRouting(e.target.value)}
                className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-white px-2 text-[11px] dark:border-[#4d5360] dark:bg-[#1b1e23]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium">{t(lang, 'outputRoute')}</span>
              <input
                type="text"
                value={outputRouting}
                onChange={(e) => setOutputRouting(e.target.value)}
                className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-white px-2 text-[11px] dark:border-[#4d5360] dark:bg-[#1b1e23]"
              />
            </label>
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-[#c5bfb3] pt-3 dark:border-[#3e434d]">
            <button
              type="button"
              onClick={() => {
                onRemove(channel.id);
                onClose();
              }}
              className="flex items-center gap-1 rounded-[3px] px-2.5 py-1.5 text-[11.5px] font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t(lang, 'removeChannel')}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-[3px] border border-[#b5afa2] px-3 py-1.5 text-[11.5px] font-semibold dark:border-[#4d5360]"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                type="submit"
                className="rounded-[3px] bg-[#2563eb] px-4 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#1d4ed8]"
              >
                {t(lang, 'save')}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
