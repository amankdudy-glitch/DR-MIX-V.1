import React, { useState } from 'react';
import {
  Cpu,
  Disc3,
  ExternalLink,
  FolderOpen,
  HardDrive,
  RefreshCw,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { AudioDriverId, AudioSetupConfig, Language, OptionsTab, ThemeMode } from '../types/mixer';
import { calculateLatency } from '../utils/audioMath';
import { AUDIO_DRIVERS } from '../utils/defaultState';
import { t } from '../utils/i18n';
import { DayakRibbon, DrMixEmblem } from './DayakRibbon';

interface OptionsDialogProps {
  open: boolean;
  initialTab: OptionsTab;
  config: AudioSetupConfig;
  lang: Language;
  theme: ThemeMode;
  pluginLatencySamples: number;
  onClose: () => void;
  onSave: (next: AudioSetupConfig) => void;
  onSetLang: (lang: Language) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onLaunchBrowser: (browser: 'brave' | 'chrome') => void;
}

const BLOCK_SIZES = [32, 64, 128, 256, 512, 1024, 2048];
const SAMPLE_RATES = [44100, 48000, 96000];

export function OptionsDialog({
  open,
  initialTab,
  config,
  lang,
  theme,
  pluginLatencySamples,
  onClose,
  onSave,
  onSetLang,
  onSetTheme,
  onLaunchBrowser,
}: OptionsDialogProps) {
  const [tab, setTab] = useState<OptionsTab>(initialTab);
  const [audioSubTab, setAudioSubTab] = useState<'device' | 'processing'>('device');
  const [draft, setDraft] = useState<AudioSetupConfig>(config);
  const [showControlPanel, setShowControlPanel] = useState(false);
  const [newPath, setNewPath] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState('');

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setDraft(config);
      setScanMessage('');
    }
  }, [open, initialTab, config]);

  if (!open) return null;

  const selectedDriver = AUDIO_DRIVERS.find((d) => d.id === draft.driverId) ?? AUDIO_DRIVERS[0];
  const latency = calculateLatency(selectedDriver, draft.blockSize, draft.sampleRate, 0);

  const tabs: { id: OptionsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'general', label: t(lang, 'tabGeneral'), icon: <Settings2 className="h-6 w-6" /> },
    { id: 'locations', label: t(lang, 'tabLocations'), icon: <HardDrive className="h-6 w-6" /> },
    { id: 'audio', label: t(lang, 'tabAudio'), icon: <Disc3 className="h-6 w-6" /> },
    { id: 'external', label: t(lang, 'tabExternal'), icon: <Smartphone className="h-6 w-6" /> },
    { id: 'advanced', label: t(lang, 'tabAdvanced'), icon: <SlidersHorizontal className="h-6 w-6" /> },
  ];

  const handleScanVst3 = () => {
    setScanning(true);
    setScanMessage(t(lang, 'scanning'));
    setTimeout(() => {
      setScanning(false);
      setScanMessage(`${t(lang, 'scanDone')} — 18 VST3 ready, ${draft.vst3Blacklist.length} quarantined.`);
    }, 650);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'optionsTitle')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[680px] flex-col overflow-hidden rounded-[6px] border border-[#aba599] bg-[#f4f1ea] text-slate-900 shadow-2xl dark:border-[#181a1f] dark:bg-[#2d3036] dark:text-[#e2e8f0]"
      >
        {/* Title bar matching Screenshot 3 */}
        <div className="flex h-[34px] items-center justify-between border-b border-[#c5bfb3] bg-[#e6e1d7] px-3 dark:border-[#1f2228] dark:bg-[#202328]">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold">
            <DrMixEmblem size={18} variant={theme === 'dark' ? 'dark' : 'light'} />
            <span>{t(lang, 'optionsTitle')} — DR MIX</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="rounded p-1 hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <DayakRibbon />

        {/* Icon Tab Header matching Screenshot 3 */}
        <div className="grid grid-cols-5 border-b border-[#c0b9ac] bg-[#e8e4db] dark:border-[#1f2228] dark:bg-[#3a3e46]">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1.5 py-3 text-[11.5px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#2563eb] text-white'
                    : 'text-slate-700 hover:bg-black/5 dark:text-[#cbd2dc] dark:hover:bg-white/5'
                }`}
              >
                {item.icon}
                <span className="truncate px-1">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="min-h-[340px] max-h-[60vh] overflow-y-auto console-scroll p-4 text-[12.5px]">
          {tab === 'audio' && (
            <div className="flex flex-col gap-3">
              {/* Sub tabs */}
              <div className="flex items-center gap-1 border-b border-[#c5bfb3] dark:border-[#434852]">
                <button
                  type="button"
                  onClick={() => setAudioSubTab('device')}
                  className={`rounded-t-[3px] px-3 py-1.5 text-[12px] font-semibold ${
                    audioSubTab === 'device'
                      ? 'bg-[#2563eb] text-white'
                      : 'text-slate-600 hover:bg-black/5 dark:text-[#b4bbc7] dark:hover:bg-white/5'
                  }`}
                >
                  {t(lang, 'subAudioDevice')}
                </button>
                <button
                  type="button"
                  onClick={() => setAudioSubTab('processing')}
                  className={`rounded-t-[3px] px-3 py-1.5 text-[12px] font-semibold ${
                    audioSubTab === 'processing'
                      ? 'bg-[#2563eb] text-white'
                      : 'text-slate-600 hover:bg-black/5 dark:text-[#b4bbc7] dark:hover:bg-white/5'
                  }`}
                >
                  {t(lang, 'subProcessing')}
                </button>
              </div>

              {audioSubTab === 'device' ? (
                <>
                  {/* Audio Device Selector (Maono PSS22 pre-integrated!) */}
                  <div className="grid grid-cols-[135px_1fr_auto] items-center gap-2 rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-3 dark:border-[#434852] dark:bg-[#343840]">
                    <label htmlFor="audio-device-select" className="font-medium text-slate-700 dark:text-[#cbd2dc]">
                      {t(lang, 'audioDeviceLabel')}
                    </label>
                    <select
                      id="audio-device-select"
                      value={draft.driverId}
                      onChange={(e) => setDraft({ ...draft, driverId: e.target.value as AudioDriverId })}
                      className="h-[30px] rounded-[3px] border border-[#b5afa2] bg-white px-2 text-[12px] font-medium text-slate-900 focus:border-amber-500 focus:outline-none dark:border-[#4d5360] dark:bg-[#23262c] dark:text-[#f1f5f9]"
                    >
                      {AUDIO_DRIVERS.map((drv) => (
                        <option key={drv.id} value={drv.id}>
                          {drv.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowControlPanel(true)}
                      disabled={!selectedDriver.controlPanelAvailable}
                      className="h-[30px] rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] px-3 text-[12px] font-semibold text-slate-800 hover:border-amber-500 disabled:opacity-40 dark:border-[#4d5360] dark:bg-[#434852] dark:text-white whitespace-nowrap"
                    >
                      {t(lang, 'controlPanel')}
                    </button>
                    <div className="col-span-3 pt-1 text-[11px] text-slate-600 dark:text-[#a8b0bd]">
                      <span className="font-semibold text-amber-600 dark:text-amber-400">
                        {selectedDriver.protocol}
                      </span>{' '}
                      · {lang === 'id' ? selectedDriver.descriptionId : selectedDriver.descriptionEn}
                    </div>
                  </div>

                  {/* Block Size / Sample Rate / Latency Readout matching Screenshot 3 */}
                  <div className="flex flex-col gap-2.5 rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-3 dark:border-[#434852] dark:bg-[#343840]">
                    <div className="grid grid-cols-[150px_1fr] items-center gap-2">
                      <label htmlFor="block-size-select" className="font-medium text-slate-700 dark:text-[#cbd2dc]">
                        {t(lang, 'deviceBlockSize')}
                      </label>
                      <select
                        id="block-size-select"
                        value={draft.blockSize}
                        onChange={(e) => setDraft({ ...draft, blockSize: Number(e.target.value) })}
                        className="h-[28px] max-w-[240px] rounded-[3px] border border-[#b5afa2] bg-white px-2 font-mono-tabular text-[12px] dark:border-[#4d5360] dark:bg-[#23262c] dark:text-white"
                      >
                        {BLOCK_SIZES.map((sz) => (
                          <option key={sz} value={sz}>
                            {sz} samples
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-[150px_1fr] items-center gap-2">
                      <label htmlFor="sample-rate-select" className="font-medium text-slate-700 dark:text-[#cbd2dc]">
                        {t(lang, 'sampleRate')}
                      </label>
                      <select
                        id="sample-rate-select"
                        value={draft.sampleRate}
                        onChange={(e) => setDraft({ ...draft, sampleRate: Number(e.target.value) })}
                        className="h-[28px] max-w-[240px] rounded-[3px] border border-[#b5afa2] bg-white px-2 font-mono-tabular text-[12px] dark:border-[#4d5360] dark:bg-[#23262c] dark:text-white"
                      >
                        {SAMPLE_RATES.map((sr) => (
                          <option key={sr} value={sr}>
                            {(sr / 1000).toFixed(1)} kHz
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-[150px_1fr] items-center gap-2">
                      <span className="font-medium text-slate-700 dark:text-[#cbd2dc]">
                        {t(lang, 'inputLatency')}
                      </span>
                      <div
                        data-testid="input-latency-readout"
                        className="flex h-[28px] max-w-[240px] items-center justify-center rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] font-mono-tabular text-[12px] font-semibold dark:border-[#4d5360] dark:bg-[#434852] dark:text-[#f1f5f9]"
                      >
                        {latency.inputMs.toFixed(2)} ms / {latency.inputSamples} samples
                      </div>
                    </div>

                    <div className="grid grid-cols-[150px_1fr] items-center gap-2">
                      <span className="font-medium text-slate-700 dark:text-[#cbd2dc]">
                        {t(lang, 'outputLatency')}
                      </span>
                      <div
                        data-testid="output-latency-readout"
                        className="flex h-[28px] max-w-[240px] items-center justify-center rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] font-mono-tabular text-[12px] font-semibold dark:border-[#4d5360] dark:bg-[#434852] dark:text-[#f1f5f9]"
                      >
                        {latency.outputMs.toFixed(2)} ms / {latency.outputSamples} samples
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 text-[12px]">
                    <input
                      type="checkbox"
                      checked={draft.releaseInBackground}
                      onChange={(e) => setDraft({ ...draft, releaseInBackground: e.target.checked })}
                      className="h-4 w-4 accent-[#2563eb]"
                    />
                    <span>{t(lang, 'releaseBackground')}</span>
                  </label>
                </>
              ) : (
                <div className="flex flex-col gap-3 rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-3.5 dark:border-[#434852] dark:bg-[#343840]">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{t(lang, 'dropoutProtection')}</span>
                    <select
                      value={draft.dropoutProtection}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          dropoutProtection: e.target.value as AudioSetupConfig['dropoutProtection'],
                        })
                      }
                      className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-white px-2 text-[12px] dark:border-[#4d5360] dark:bg-[#23262c]"
                    >
                      <option value="minimum">Minimum (Ultra-Low Latency)</option>
                      <option value="low">Low (Recommended Live)</option>
                      <option value="medium">Medium (Safe Streaming)</option>
                      <option value="high">High (Heavy VST3 Racks)</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={draft.delayCompensation}
                      onChange={(e) => setDraft({ ...draft, delayCompensation: e.target.checked })}
                      className="h-4 w-4 accent-[#2563eb]"
                    />
                    <span>{t(lang, 'delayCompensation')} ({pluginLatencySamples} samples)</span>
                  </label>
                </div>
              )}
            </div>
          )}

          {tab === 'general' && (
            <div className="flex flex-col gap-4 rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-4 dark:border-[#434852] dark:bg-[#343840]">
              <div className="flex items-center justify-between">
                <span className="font-medium">{t(lang, 'languageLabel')}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetLang('id')}
                    className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold ${
                      lang === 'id' ? 'bg-[#b91c1c] text-white' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    Bahasa Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetLang('en')}
                    className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold ${
                      lang === 'en' ? 'bg-[#2563eb] text-white' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-medium">{t(lang, 'themeLabel')}</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetTheme('dark')}
                    className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold ${
                      theme === 'dark' ? 'bg-[#181a1f] text-amber-400 border border-amber-500' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    {t(lang, 'appThemeDark')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTheme('light')}
                    className={`rounded-[3px] px-3 py-1 text-[12px] font-semibold ${
                      theme === 'light' ? 'bg-[#f2efe9] text-[#b91c1c] border border-[#b91c1c]' : 'bg-black/10 dark:bg-white/10'
                    }`}
                  >
                    {t(lang, 'appThemeLight')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'locations' && (
            <div className="flex flex-col gap-3">
              <div className="rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-3 dark:border-[#434852] dark:bg-[#343840]">
                <div className="mb-2 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <FolderOpen className="h-4 w-4 text-amber-500" />
                    {t(lang, 'vst3Folders')}
                  </span>
                  <button
                    type="button"
                    onClick={handleScanVst3}
                    disabled={scanning}
                    className="flex items-center gap-1 rounded-[3px] bg-[#2563eb] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1d4ed8]"
                  >
                    <RefreshCw className={`h-3 w-3 ${scanning ? 'animate-spin' : ''}`} />
                    {t(lang, 'scanVst3')}
                  </button>
                </div>
                <div className="flex flex-col gap-1.5">
                  {draft.vst3Paths.map((p) => (
                    <div
                      key={p}
                      className="flex items-center justify-between rounded-[2px] border border-[#c0b9ac] bg-white px-2.5 py-1 font-mono-tabular text-[11px] dark:border-[#4d5360] dark:bg-[#23262c]"
                    >
                      <span className="truncate">{p}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, vst3Paths: draft.vst3Paths.filter((item) => item !== p) })
                        }
                        aria-label={`Remove ${p}`}
                        className="ml-2 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-2 flex gap-1.5">
                  <input
                    type="text"
                    value={newPath}
                    onChange={(e) => setNewPath(e.target.value)}
                    placeholder="D:\Audio\VST3Plugins"
                    className="h-[28px] flex-1 rounded-[3px] border border-[#b5afa2] bg-white px-2 font-mono-tabular text-[11.5px] dark:border-[#4d5360] dark:bg-[#23262c]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = newPath.trim();
                      if (!trimmed || draft.vst3Paths.includes(trimmed)) return;
                      setDraft({ ...draft, vst3Paths: [...draft.vst3Paths, trimmed] });
                      setNewPath('');
                    }}
                    className="rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] px-3 text-[11px] font-semibold dark:border-[#4d5360] dark:bg-[#434852]"
                  >
                    {t(lang, 'addPath')}
                  </button>
                </div>
                {scanMessage && (
                  <p className="mt-2 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    {scanMessage}
                  </p>
                )}
              </div>

              <div className="rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-3 dark:border-[#434852] dark:bg-[#343840]">
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-red-600 dark:text-red-400">
                  <ShieldAlert className="h-4 w-4" />
                  {t(lang, 'blacklistTitle')}
                </div>
                {draft.vst3Blacklist.length === 0 ? (
                  <p className="text-[11px] text-slate-500">All VST3 plugins passed validation.</p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {draft.vst3Blacklist.map((item) => (
                      <div
                        key={item}
                        className="flex items-center justify-between rounded-[2px] border border-red-500/30 bg-red-500/10 px-2.5 py-1 text-[11px]"
                      >
                        <span className="truncate font-mono-tabular">{item}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({ ...draft, vst3Blacklist: draft.vst3Blacklist.filter((x) => x !== item) })
                          }
                          className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
                        >
                          {t(lang, 'restorePlugin')}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'external' && (
            <div className="flex flex-col gap-3 rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-4 dark:border-[#434852] dark:bg-[#343840]">
              <div className="flex items-center gap-2 text-[13px] font-semibold">
                <Cpu className="h-4 w-4 text-emerald-500" />
                {t(lang, 'androidBridgeTitle')}
              </div>
              <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-[#b4bbc7]">
                {t(lang, 'androidBridgeDesc')}
              </p>
              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={draft.androidBridgeEnabled}
                  onChange={(e) => setDraft({ ...draft, androidBridgeEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[#2563eb]"
                />
                <span className="font-medium">{t(lang, 'enableBridge')}</span>
              </label>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium">{t(lang, 'hostAddress')}</span>
                  <input
                    type="text"
                    value={draft.androidBridgeHost}
                    onChange={(e) => setDraft({ ...draft, androidBridgeHost: e.target.value })}
                    className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-white px-2 font-mono-tabular text-[12px] dark:border-[#4d5360] dark:bg-[#23262c]"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium">{t(lang, 'port')}</span>
                  <input
                    type="number"
                    value={draft.androidBridgePort}
                    onChange={(e) => setDraft({ ...draft, androidBridgePort: Number(e.target.value) })}
                    className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-white px-2 font-mono-tabular text-[12px] dark:border-[#4d5360] dark:bg-[#23262c]"
                  />
                </label>
              </div>
            </div>
          )}

          {tab === 'advanced' && (
            <div className="flex flex-col gap-3 rounded-[4px] border border-[#c8c2b6] bg-[#ebe7df] p-4 dark:border-[#434852] dark:bg-[#343840]">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[13px]">{t(lang, 'browserBridgeTitle')}</span>
                <button
                  type="button"
                  onClick={() => onLaunchBrowser(draft.preferredBrowser)}
                  className="flex items-center gap-1 rounded-[3px] bg-[#b91c1c] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#991b1b]"
                >
                  <ExternalLink className="h-3 w-3" />
                  {t(lang, 'launchNow')}
                </button>
              </div>
              <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-[#b4bbc7]">
                {t(lang, 'browserBridgeDesc')}
              </p>

              <div className="flex items-center gap-2 pt-1">
                <span className="w-[140px] font-medium">{t(lang, 'preferredBrowser')}</span>
                {(['brave', 'chrome'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setDraft({ ...draft, preferredBrowser: b })}
                    className={`rounded-[3px] px-3 py-1 text-[11.5px] font-semibold capitalize ${
                      draft.preferredBrowser === b
                        ? 'bg-[#2563eb] text-white'
                        : 'border border-[#b5afa2] bg-white/70 dark:border-[#4d5360] dark:bg-[#23262c]'
                    }`}
                  >
                    {b === 'brave' ? 'Brave Browser' : 'Google Chrome'}
                  </button>
                ))}
              </div>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.autoLaunchBrowser}
                  onChange={(e) => setDraft({ ...draft, autoLaunchBrowser: e.target.checked })}
                  className="h-4 w-4 accent-[#2563eb]"
                />
                <span>{t(lang, 'autoLaunchBrowser')}</span>
              </label>

              <div className="rounded-[3px] border border-amber-500/40 bg-amber-500/10 p-2 font-mono-tabular text-[10.5px] text-amber-800 dark:text-amber-300">
                {t(lang, 'antiCrackleNote')}
              </div>
            </div>
          )}
        </div>

        {/* Footer Buttons matching Screenshot 3 */}
        <div className="flex h-[46px] items-center justify-between border-t border-[#c0b9ac] bg-[#e6e1d7] px-3 dark:border-[#1c1e22] dark:bg-[#22252b]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('audio')}
              className="h-[28px] rounded-[3px] bg-[#2563eb] px-4 text-[12px] font-semibold text-white"
            >
              {t(lang, 'optionsTitle')}
            </button>
            <button
              type="button"
              onClick={() => setTab('locations')}
              className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] px-3 text-[12px] font-medium dark:border-[#434852] dark:bg-[#3a3e47]"
            >
              {t(lang, 'songSetup')}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSave(draft)}
              className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] px-4 text-[12px] font-medium hover:border-amber-500 dark:border-[#434852] dark:bg-[#3a3e47]"
            >
              {t(lang, 'apply')}
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="h-[28px] rounded-[3px] bg-[#2563eb] px-4 text-[12px] font-semibold text-white hover:bg-[#1d4ed8]"
            >
              {t(lang, 'ok')}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-[28px] rounded-[3px] border border-[#b5afa2] bg-[#dcd7cc] px-4 text-[12px] font-medium dark:border-[#434852] dark:bg-[#3a3e47]"
            >
              {t(lang, 'cancel')}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-modal: Virtual Control Panel for Maono PSS22 / ASIO4ALL */}
      {showControlPanel && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-[380px] rounded-[6px] border border-amber-500/60 bg-[#1e2127] p-4 text-[#f3f1ec] shadow-2xl">
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-[13px] font-bold text-amber-400">
                {draft.driverId === 'maono_pss22' ? t(lang, 'maonoPanelTitle') : t(lang, 'asioPanelTitle')}
              </span>
              <button type="button" onClick={() => setShowControlPanel(false)} className="p-0.5 hover:text-amber-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-2.5 text-[12px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Interface</span>
                <span className="font-semibold">{selectedDriver.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Buffer / Clock</span>
                <span className="font-mono-tabular">{draft.blockSize} smp @ {(draft.sampleRate / 1000).toFixed(1)} kHz</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Direct Monitoring</span>
                <span className="font-semibold text-emerald-400">Zero-Latency ON</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Loopback Routing</span>
                <span className="font-semibold text-sky-400">Ch 2 (MUSIK / Browser)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">48V Phantom Power</span>
                <span className="font-semibold text-amber-300">Ready (Mic In 1/2)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowControlPanel(false)}
              className="mt-4 w-full rounded-[3px] bg-amber-500 py-1.5 text-[12px] font-bold text-slate-950 hover:bg-amber-400"
            >
              {t(lang, 'ok')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
