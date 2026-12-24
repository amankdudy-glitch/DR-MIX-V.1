import React, { useState } from 'react';
import { BookmarkPlus, Disc3, Layers, Plus, Sparkles } from 'lucide-react';
import { AudioSetupConfig, Language, MixerChannel, PluginTypeId, SceneSnapshot } from '../types/mixer';
import { AUDIO_DRIVERS, PLUGIN_CATALOG } from '../utils/defaultState';
import { t } from '../utils/i18n';

interface BrowserSidebarProps {
  open: boolean;
  lang: Language;
  selectedChannel: MixerChannel | undefined;
  scenes: SceneSnapshot[];
  activeSceneId: string;
  audioSetup: AudioSetupConfig;
  onInsertPlugin: (typeId: PluginTypeId) => void;
  onSelectScene: (sceneId: string) => void;
  onSaveScene: (name: string) => void;
  onOpenOptions: () => void;
}

export function BrowserSidebar({
  open,
  lang,
  selectedChannel,
  scenes,
  activeSceneId,
  audioSetup,
  onInsertPlugin,
  onSelectScene,
  onSaveScene,
  onOpenOptions,
}: BrowserSidebarProps) {
  const [subTab, setSubTab] = useState<'fx' | 'scenes' | 'drivers'>('fx');
  const [newSceneName, setNewSceneName] = useState('');

  if (!open) return null;

  return (
    <aside className="flex h-full w-[240px] shrink-0 flex-col border-l border-[#bdb7ab] bg-[#ebe7df] text-[11.5px] dark:border-[#1c1e22] dark:bg-[#262a31]">
      {/* Sub-tabs */}
      <div className="grid grid-cols-3 border-b border-[#c5bfb3] bg-[#e2ddd3] dark:border-[#1d2025] dark:bg-[#202328]">
        {[
          { id: 'fx', label: 'FX / VST3', icon: <Sparkles className="h-3 w-3" /> },
          { id: 'scenes', label: 'Scenes', icon: <Layers className="h-3 w-3" /> },
          { id: 'drivers', label: 'Drivers', icon: <Disc3 className="h-3 w-3" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id as 'fx' | 'scenes' | 'drivers')}
            className={`flex items-center justify-center gap-1 py-2 text-[10.5px] font-semibold transition-colors ${
              subTab === tab.id
                ? 'border-b-2 border-amber-500 bg-[#f4f1ea] text-slate-900 dark:bg-[#2d3139] dark:text-amber-400'
                : 'text-slate-600 hover:bg-black/5 dark:text-slate-400'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto console-scroll p-2.5">
        {subTab === 'fx' && (
          <div className="flex flex-col gap-1.5">
            <div className="mb-1 text-[10.5px] text-slate-500 dark:text-slate-400">
              {t(lang, 'selectedTrack')}:{' '}
              <strong className="text-slate-900 dark:text-white">
                {selectedChannel?.name ?? 'Master'}
              </strong>
            </div>
            {PLUGIN_CATALOG.map((fx) => (
              <div
                key={fx.typeId}
                className="flex items-center justify-between rounded-[3px] border border-[#ccc6ba] bg-[#f4f1ea] px-2 py-1.5 dark:border-[#3b404a] dark:bg-[#31353d]"
              >
                <div className="min-w-0 pr-1">
                  <div className="truncate font-semibold text-[11px]">{fx.shortName}</div>
                  <div className="text-[9.5px] text-slate-500 dark:text-slate-400">{fx.category}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onInsertPlugin(fx.typeId)}
                  aria-label={`Insert ${fx.name}`}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-[#2563eb] text-white hover:bg-[#1d4ed8]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {subTab === 'scenes' && (
          <div className="flex flex-col gap-2">
            <div className="flex gap-1">
              <input
                type="text"
                value={newSceneName}
                onChange={(e) => setNewSceneName(e.target.value)}
                placeholder={t(lang, 'newScenePlaceholder')}
                className="h-[28px] min-w-0 flex-1 rounded-[3px] border border-[#b5afa2] bg-white px-2 text-[11px] dark:border-[#4d5360] dark:bg-[#1a1d22]"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = newSceneName.trim();
                  if (!trimmed) return;
                  onSaveScene(trimmed);
                  setNewSceneName('');
                }}
                aria-label={t(lang, 'saveAsScene')}
                className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[3px] bg-[#b91c1c] text-white hover:bg-[#991b1b]"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
              </button>
            </div>
            {scenes.map((sc) => {
              const active = sc.id === activeSceneId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScene(sc.id)}
                  className={`flex flex-col rounded-[3px] border p-2 text-left transition-colors ${
                    active
                      ? 'border-amber-500 bg-amber-500/15'
                      : 'border-[#ccc6ba] bg-[#f4f1ea] hover:border-amber-500 dark:border-[#3b404a] dark:bg-[#31353d]'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: sc.accentColor }} />
                      {sc.name}
                    </span>
                    {active && <span className="text-[9.5px] text-amber-600 dark:text-amber-400">{t(lang, 'activeScene')}</span>}
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-slate-600 dark:text-slate-400">
                    {lang === 'id' ? sc.descriptionId : sc.descriptionEn}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {subTab === 'drivers' && (
          <div className="flex flex-col gap-2">
            {AUDIO_DRIVERS.map((drv) => {
              const active = drv.id === audioSetup.driverId;
              return (
                <button
                  key={drv.id}
                  type="button"
                  onClick={onOpenOptions}
                  className={`flex flex-col rounded-[3px] border p-2 text-left ${
                    active
                      ? 'border-[#2563eb] bg-[#2563eb]/15'
                      : 'border-[#ccc6ba] bg-[#f4f1ea] hover:border-amber-500 dark:border-[#3b404a] dark:bg-[#31353d]'
                  }`}
                >
                  <div className="font-bold text-[11px]">{drv.name}</div>
                  <div className="text-[9.5px] text-amber-600 dark:text-amber-400">
                    {drv.protocol} · {drv.platform}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
