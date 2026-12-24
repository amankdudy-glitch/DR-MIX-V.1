import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Code2, SlidersHorizontal, Sparkles, Wrench, X } from 'lucide-react';
import {
  AudioSetupConfig,
  Language,
  MasterBus,
  MeterLevels,
  MixerChannel,
  OptionsTab,
  PluginInstance,
  PluginTypeId,
  SceneSnapshot,
  ThemeMode,
  ViewMode,
} from './types/mixer';
import {
  AUDIO_DRIVERS,
  DEFAULT_AUDIO_SETUP,
  PLUGIN_CATALOG,
  createInitialChannels,
  createInitialMaster,
  createInitialScenes,
  createPluginInstance,
} from './utils/defaultState';
import { cloneSceneSnapshot } from './utils/audioMath';
import { drMixEngine } from './utils/webAudioEngine';
import { triggerFileDownload } from './utils/logoGenerator';
import { t } from './utils/i18n';
import { TopMenuAndToolbar } from './components/TopMenuAndToolbar';
import { ChannelStrip } from './components/ChannelStrip';
import { MasterStrip } from './components/MasterStrip';
import { TransportBar } from './components/TransportBar';
import { OptionsDialog } from './components/OptionsDialog';
import { ChannelEditModal } from './components/ChannelEditModal';
import { AddInsertModal, PluginEditorModal } from './components/PluginModals';
import { BlueprintModal, LogoStudioModal } from './components/LogoStudioAndBlueprint';
import { BrowserSidebar } from './components/BrowserSidebar';
import { ArrangeEditView } from './components/ArrangeEditView';

const STORAGE_KEY = 'drmix_console_state_v1';

interface PersistedState {
  lang: Language;
  theme: ThemeMode;
  channels: MixerChannel[];
  master: MasterBus;
  scenes: SceneSnapshot[];
  activeSceneId: string;
  audioSetup: AudioSetupConfig;
  bpm: number;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.channels?.length && parsed.master) {
        return {
          lang: parsed.lang === 'en' ? 'en' : 'id',
          theme: parsed.theme === 'light' ? 'light' : 'dark',
          channels: parsed.channels,
          master: parsed.master,
          scenes: parsed.scenes?.length ? parsed.scenes : createInitialScenes(),
          activeSceneId: parsed.activeSceneId ?? 'scene_karaoke',
          audioSetup: { ...DEFAULT_AUDIO_SETUP, ...(parsed.audioSetup ?? {}) },
          bpm: parsed.bpm ?? 120,
        };
      }
    }
  } catch {
    // Ignore corrupted storage
  }
  return {
    lang: 'id',
    theme: 'dark',
    channels: createInitialChannels(),
    master: createInitialMaster(),
    scenes: createInitialScenes(),
    activeSceneId: 'scene_karaoke',
    audioSetup: DEFAULT_AUDIO_SETUP,
    bpm: 120,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [lang, setLang] = useState<Language>(initial.lang);
  const [theme, setTheme] = useState<ThemeMode>(initial.theme);
  const [channels, setChannels] = useState<MixerChannel[]>(initial.channels);
  const [master, setMaster] = useState<MasterBus>(initial.master);
  const [scenes, setScenes] = useState<SceneSnapshot[]>(initial.scenes);
  const [activeSceneId, setActiveSceneId] = useState<string>(initial.activeSceneId);
  const [audioSetup, setAudioSetup] = useState<AudioSetupConfig>(initial.audioSetup);
  const [bpm, setBpm] = useState<number>(initial.bpm);

  const [selectedChannelId, setSelectedChannelId] = useState<string>(initial.channels[0]?.id ?? 'ch_1');
  const [viewMode, setViewMode] = useState<ViewMode>('mix');
  const [globalBypass, setGlobalBypass] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(true);
  const [micActive, setMicActive] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(44.2);

  // Modals
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [optionsTab, setOptionsTab] = useState<OptionsTab>('audio');
  const [renameTarget, setRenameTarget] = useState<MixerChannel | null>(null);
  const [addInsertTargetId, setAddInsertTargetId] = useState<string | null>(null); // 'master' or channelId
  const [editingPlugin, setEditingPlugin] = useState<{ ownerId: string; pluginId: string } | null>(null);
  const [logoStudioOpen, setLogoStudioOpen] = useState(false);
  const [blueprintOpen, setBlueprintOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [meters, setMeters] = useState<MeterLevels>({
    channels: {},
    master: {
      peakL: 0.04,
      peakR: 0.04,
      rmsDb: -48,
      shortTermLufs: -48,
      integratedLufs: -14.2,
      truePeakDb: -48,
      gainReductionDb: 0,
      clip: false,
    },
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Apply .dark class to <html> cleanly for Tailwind v4 custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.lang = lang;
  }, [theme, lang]);

  // Persist state in localStorage
  useEffect(() => {
    const payload: PersistedState = {
      lang,
      theme,
      channels,
      master,
      scenes,
      activeSceneId,
      audioSetup,
      bpm,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [lang, theme, channels, master, scenes, activeSceneId, audioSetup, bpm]);

  // Sync master DSP limiter/gain
  useEffect(() => {
    drMixEngine.syncMasterParams(master);
  }, [master]);

  // Ctrl+, opens Options (exact Studio One 7 shortcut!)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault();
        setOptionsTab('audio');
        setOptionsOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Refs for smooth metering loop without recreating RAF
  const stateRef = useRef({ channels, master, globalBypass, isPlaying });
  stateRef.current = { channels, master, globalBypass, isPlaying };

  useEffect(() => {
    let rafId = 0;
    let lastMeterTick = 0;
    let lastClockTick = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastClockTick) * 0.001;
      lastClockTick = now;
      if (stateRef.current.isPlaying) {
        setElapsedSec((prev) => prev + dt);
      }
      if (now - lastMeterTick >= 65) {
        lastMeterTick = now;
        const m = drMixEngine.sampleMeters(
          stateRef.current.channels,
          stateRef.current.master,
          stateRef.current.globalBypass,
          now
        );
        setMeters(m);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const selectedDriver = AUDIO_DRIVERS.find((d) => d.id === audioSetup.driverId) ?? AUDIO_DRIVERS[0];
  const selectedChannel = channels.find((c) => c.id === selectedChannelId);

  const totalPluginLatency = useMemo(() => {
    const allPlugins = [...channels.flatMap((c) => c.inserts), ...master.inserts];
    return allPlugins.reduce((sum, p) => {
      if (!p.enabled) return sum;
      const def = PLUGIN_CATALOG.find((d) => d.typeId === p.typeId);
      return sum + (def?.latencySamples ?? 0);
    }, 0);
  }, [channels, master]);

  const updateChannel = useCallback((id: string, patch: Partial<MixerChannel>) => {
    setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const handleAddChannel = () => {
    if (channels.length >= 16) {
      showToast(lang === 'id' ? 'Maksimal 16 channel aktif.' : 'Maximum 16 active channels reached.');
      return;
    }
    const nextIdx = channels.length + 1;
    const ch: MixerChannel = {
      id: `ch_${Date.now()}`,
      index: nextIdx,
      name: `AUX ${nextIdx}`,
      type: 'audio',
      color: ['#b91c1c', '#d97706', '#0d9488', '#7c3aed'][nextIdx % 4],
      faderCap: 'light',
      gainDb: 0,
      inputTrimDb: 0,
      pan: 0,
      mute: false,
      solo: false,
      recArm: false,
      monitor: false,
      pfl: false,
      afl: false,
      stereo: true,
      autoMode: 'Off',
      insertsEnabled: true,
      inserts: [createPluginInstance('eq6', 'Pro EQ')],
      sends: [],
      inputRouting: `${selectedDriver.name} In ${nextIdx}`,
      outputRouting: 'Main (HP OUT)',
    };
    setChannels((prev) => [...prev, ch]);
    setSelectedChannelId(ch.id);
    showToast(`${t(lang, 'addChannel')}: ${ch.name}`);
  };

  const handleRemoveChannel = (id: string) => {
    if (channels.length <= 2) return;
    setChannels((prev) =>
      prev.filter((c) => c.id !== id).map((c, idx) => ({ ...c, index: idx + 1 }))
    );
  };

  const handleAddInsert = (ownerId: string, typeId: PluginTypeId) => {
    const inst = createPluginInstance(typeId);
    if (ownerId === 'master') {
      setMaster((prev) => ({ ...prev, inserts: [...prev.inserts, inst] }));
    } else {
      setChannels((prev) =>
        prev.map((c) => (c.id === ownerId ? { ...c, inserts: [...c.inserts, inst] } : c))
      );
    }
    showToast(`+ ${inst.name}`);
  };

  const handleTogglePlugin = (ownerId: string, pluginId: string) => {
    if (ownerId === 'master') {
      setMaster((prev) => ({
        ...prev,
        inserts: prev.inserts.map((p) => (p.id === pluginId ? { ...p, enabled: !p.enabled } : p)),
      }));
    } else {
      setChannels((prev) =>
        prev.map((c) =>
          c.id === ownerId
            ? { ...c, inserts: c.inserts.map((p) => (p.id === pluginId ? { ...p, enabled: !p.enabled } : p)) }
            : c
        )
      );
    }
  };

  const handleRemovePlugin = (ownerId: string, pluginId: string) => {
    if (ownerId === 'master') {
      setMaster((prev) => ({ ...prev, inserts: prev.inserts.filter((p) => p.id !== pluginId) }));
    } else {
      setChannels((prev) =>
        prev.map((c) =>
          c.id === ownerId ? { ...c, inserts: c.inserts.filter((p) => p.id !== pluginId) } : c
        )
      );
    }
  };

  const handleUpdatePluginParam = (ownerId: string, pluginId: string, key: string, value: number) => {
    const updater = (p: PluginInstance) =>
      p.id === pluginId ? { ...p, params: { ...p.params, [key]: value } } : p;
    if (ownerId === 'master') {
      setMaster((prev) => ({ ...prev, inserts: prev.inserts.map(updater) }));
    } else {
      setChannels((prev) =>
        prev.map((c) => (c.id === ownerId ? { ...c, inserts: c.inserts.map(updater) } : c))
      );
    }
  };

  const handleAddSend = (channelId: string, targetChannelId: string) => {
    setChannels((prev) =>
      prev.map((c) =>
        c.id === channelId
          ? {
              ...c,
              sends: [
                ...c.sends,
                {
                  id: `send_${Date.now()}`,
                  targetChannelId,
                  levelDb: -12,
                  enabled: true,
                  preFader: false,
                },
              ],
            }
          : c
      )
    );
  };

  const handleUpdateSend = (channelId: string, sendId: string, levelDb: number, enabled?: boolean) => {
    setChannels((prev) =>
      prev.map((c) =>
        c.id === channelId
          ? {
              ...c,
              sends: c.sends.map((s) =>
                s.id === sendId ? { ...s, levelDb, enabled: enabled ?? s.enabled } : s
              ),
            }
          : c
      )
    );
  };

  const handleRemoveSend = (channelId: string, sendId: string) => {
    setChannels((prev) =>
      prev.map((c) =>
        c.id === channelId ? { ...c, sends: c.sends.filter((s) => s.id !== sendId) } : c
      )
    );
  };

  const handleSelectScene = (sceneId: string) => {
    const found = scenes.find((s) => s.id === sceneId);
    if (!found) return;
    setActiveSceneId(found.id);
    setChannels(JSON.parse(JSON.stringify(found.channels)));
    setMaster(JSON.parse(JSON.stringify(found.master)));
    setBpm(found.bpm);
    showToast(`${t(lang, 'sceneLabel')}: ${found.name}`);
  };

  const handleSaveScene = (name: string) => {
    const snap = cloneSceneSnapshot(
      `scene_${Date.now()}`,
      name,
      channels,
      master,
      bpm,
      '#d97706',
      'Custom user scene snapshot',
      'Snapshot scene kustom pengguna'
    );
    setScenes((prev) => [...prev, snap]);
    setActiveSceneId(snap.id);
    showToast(`${t(lang, 'save')}: ${name}`);
  };

  const handlePlay = () => {
    drMixEngine.startGroove(bpm);
    setIsPlaying(true);
  };

  const handleStop = () => {
    drMixEngine.stop();
    setIsPlaying(false);
    if (isRecording) {
      handleToggleRecord();
    }
  };

  const handleToggleRecord = () => {
    if (!isRecording) {
      drMixEngine.startRecording();
      if (!isPlaying) drMixEngine.startGroove(bpm);
      setIsPlaying(true);
      setIsRecording(true);
    } else {
      setIsRecording(false);
      const blob = drMixEngine.stopAndExportWav();
      if (blob) {
        triggerFileDownload(blob, `DR-MIX-Recording-${Date.now()}.wav`);
        showToast(t(lang, 'recordingSaved'));
      }
    }
  };

  const handleExportWav = () => {
    const blob = drMixEngine.stopAndExportWav();
    if (blob) {
      triggerFileDownload(blob, `DR-MIX-Master-${Date.now()}.wav`);
      showToast(t(lang, 'recordingSaved'));
    }
  };

  const handleToggleMic = async () => {
    const next = !micActive;
    const ok = await drMixEngine.toggleMicrophone(next);
    setMicActive(ok);
    if (next && !ok) {
      drMixEngine.startGroove(bpm);
      setIsPlaying(true);
      showToast(t(lang, 'micPermissionDenied'));
    } else if (ok) {
      showToast(lang === 'id' ? 'Input mikrofon aktif!' : 'Live microphone input active!');
    }
  };

  const handleLaunchBrowser = (browser?: 'brave' | 'chrome') => {
    const chosen = browser ?? audioSetup.preferredBrowser;
    const cmd = `${chosen === 'brave' ? 'brave.exe' : 'chrome.exe'} --disable-audio-sandbox --audio-buffer-size=512 https://music.youtube.com`;
    try {
      void navigator.clipboard.writeText(cmd);
    } catch {
      // Ignore clipboard error
    }
    showToast(
      lang === 'id'
        ? `Bridge ${chosen === 'brave' ? 'Brave' : 'Chrome'} anti-keretek disiapkan (perintah disalin).`
        : `Zero-crackle ${chosen === 'brave' ? 'Brave' : 'Chrome'} bridge command copied.`
    );
  };

  const editingPluginObj = useMemo(() => {
    if (!editingPlugin) return null;
    if (editingPlugin.ownerId === 'master') {
      return {
        ownerName: master.name,
        plugin: master.inserts.find((p) => p.id === editingPlugin.pluginId) ?? null,
      };
    }
    const ch = channels.find((c) => c.id === editingPlugin.ownerId);
    return {
      ownerName: ch?.name ?? 'Channel',
      plugin: ch?.inserts.find((p) => p.id === editingPlugin.pluginId) ?? null,
    };
  }, [editingPlugin, channels, master]);

  const addInsertTargetName =
    addInsertTargetId === 'master'
      ? master.name
      : channels.find((c) => c.id === addInsertTargetId)?.name ?? 'Channel';

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#dedad0] text-slate-900 dark:bg-[#1e2025] dark:text-[#d8dbe2]">
      <TopMenuAndToolbar
        lang={lang}
        theme={theme}
        audioSetup={audioSetup}
        scenes={scenes}
        activeSceneId={activeSceneId}
        globalBypass={globalBypass}
        micActive={micActive}
        onSetLang={setLang}
        onSetTheme={setTheme}
        onOpenOptions={(tab = 'audio') => {
          setOptionsTab(tab);
          setOptionsOpen(true);
        }}
        onOpenLogoStudio={() => setLogoStudioOpen(true)}
        onOpenBlueprint={() => setBlueprintOpen(true)}
        onLaunchBrowser={() => handleLaunchBrowser()}
        onAddChannel={handleAddChannel}
        onSelectScene={handleSelectScene}
        onToggleGlobalBypass={() => setGlobalBypass((v) => !v)}
        onToggleMic={() => void handleToggleMic()}
        onExportWav={handleExportWav}
      />

      {/* Main Studio One 7 Workspace */}
      <main className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Compact Studio One Inspector Rail */}
        <aside className="hidden sm:flex w-[34px] shrink-0 flex-col items-center gap-1.5 border-r border-[#bdb7ab] bg-[#dbd6cb] py-2 dark:border-[#181a1e] dark:bg-[#23262c]">
          <button
            type="button"
            onClick={() => {
              setOptionsTab('audio');
              setOptionsOpen(true);
            }}
            title={t(lang, 'appAudioSetup')}
            aria-label={t(lang, 'appAudioSetup')}
            className="flex h-7 w-7 items-center justify-center rounded-[3px] text-slate-600 hover:bg-black/10 hover:text-amber-600 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-amber-400"
          >
            <Wrench className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'browse' ? 'mix' : 'browse')}
            title="Toggle Browser / FX / Scenes"
            aria-label="Toggle Browser sidebar"
            className={`flex h-7 w-7 items-center justify-center rounded-[3px] ${
              viewMode === 'browse'
                ? 'bg-[#2563eb] text-white'
                : 'text-slate-600 hover:bg-black/10 dark:text-slate-400 dark:hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setLogoStudioOpen(true)}
            title={t(lang, 'appLogoGenerator')}
            aria-label={t(lang, 'appLogoGenerator')}
            className="flex h-7 w-7 items-center justify-center rounded-[3px] text-amber-600 hover:bg-black/10 dark:text-amber-400 dark:hover:bg-white/10"
          >
            <Sparkles className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setBlueprintOpen(true)}
            title={t(lang, 'appBlueprint')}
            aria-label={t(lang, 'appBlueprint')}
            className="flex h-7 w-7 items-center justify-center rounded-[3px] text-slate-600 hover:bg-black/10 hover:text-amber-600 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-amber-400"
          >
            <Code2 className="h-4 w-4" />
          </button>
        </aside>

        {/* Center View: Mix Console OR Edit Timeline */}
        {viewMode === 'edit' ? (
          <ArrangeEditView
            channels={channels}
            selectedChannelId={selectedChannelId}
            elapsedSec={elapsedSec}
            bpm={bpm}
            lang={lang}
            onSelectChannel={setSelectedChannelId}
            onUpdateChannel={updateChannel}
            onOpenRename={(ch) => setRenameTarget(ch)}
          />
        ) : (
          <section
            aria-label="DR MIX Console"
            className="flex flex-1 min-w-0 overflow-hidden bg-[#d8d3c8] dark:bg-[#22252b]"
          >
            {/* Scrollable Channel Strips */}
            <div className="flex flex-1 min-w-0 overflow-x-auto overflow-y-hidden console-scroll">
              {channels.map((ch) => (
                <ChannelStrip
                  key={ch.id}
                  channel={ch}
                  allChannels={channels}
                  selected={ch.id === selectedChannelId}
                  meter={meters.channels[ch.id]}
                  globalBypass={globalBypass}
                  lang={lang}
                  onSelect={setSelectedChannelId}
                  onUpdate={updateChannel}
                  onOpenRename={(channel) => setRenameTarget(channel)}
                  onOpenAddInsert={(id) => setAddInsertTargetId(id)}
                  onOpenPluginEditor={(channelId, plugin) =>
                    setEditingPlugin({ ownerId: channelId, pluginId: plugin.id })
                  }
                  onTogglePlugin={handleTogglePlugin}
                  onRemovePlugin={handleRemovePlugin}
                  onAddSend={handleAddSend}
                  onUpdateSend={handleUpdateSend}
                  onRemoveSend={handleRemoveSend}
                />
              ))}
              {/* Empty deck area matching Studio One 7 dark console space */}
              <div className="hidden lg:flex flex-1 min-w-[40px] bg-[#dedad0] dark:bg-[#22252b]" />
            </div>

            {/* Pinned Right Master Bus (Mix FX / HP OUT / YouTube Limiter & WLM) */}
            <MasterStrip
              master={master}
              meter={meters.master}
              globalBypass={globalBypass}
              lang={lang}
              onUpdate={(patch) => setMaster((prev) => ({ ...prev, ...patch }))}
              onOpenPluginEditor={(plugin) =>
                setEditingPlugin({ ownerId: 'master', pluginId: plugin.id })
              }
              onTogglePlugin={(pluginId) => handleTogglePlugin('master', pluginId)}
              onOpenAddInsert={() => setAddInsertTargetId('master')}
            />
          </section>
        )}

        {/* Right Browse Sidebar (FX / Scenes / Drivers) */}
        <BrowserSidebar
          open={viewMode === 'browse'}
          lang={lang}
          selectedChannel={selectedChannel}
          scenes={scenes}
          activeSceneId={activeSceneId}
          audioSetup={audioSetup}
          onInsertPlugin={(typeId) => handleAddInsert(selectedChannelId || 'ch_1', typeId)}
          onSelectScene={handleSelectScene}
          onSaveScene={handleSaveScene}
          onOpenOptions={() => {
            setOptionsTab('audio');
            setOptionsOpen(true);
          }}
        />
      </main>

      <TransportBar
        lang={lang}
        isPlaying={isPlaying}
        isRecording={isRecording}
        loopEnabled={loopEnabled}
        elapsedSec={elapsedSec}
        bpm={bpm}
        viewMode={viewMode}
        driverName={selectedDriver.name}
        onPlay={handlePlay}
        onStop={handleStop}
        onToggleRecord={handleToggleRecord}
        onToggleLoop={() => setLoopEnabled((v) => !v)}
        onChangeBpm={setBpm}
        onSetViewMode={setViewMode}
        onOpenOptions={() => {
          setOptionsTab('audio');
          setOptionsOpen(true);
        }}
      />

      {/* Modals */}
      <OptionsDialog
        open={optionsOpen}
        initialTab={optionsTab}
        config={audioSetup}
        lang={lang}
        theme={theme}
        pluginLatencySamples={totalPluginLatency}
        onClose={() => setOptionsOpen(false)}
        onSave={(next) => {
          setAudioSetup(next);
          const drv = AUDIO_DRIVERS.find((d) => d.id === next.driverId);
          setMaster((prev) => ({ ...prev, outputDeviceLabel: drv?.name.split(' (')[0] ?? prev.outputDeviceLabel }));
          showToast(lang === 'id' ? 'Pengaturan audio diterapkan.' : 'Audio setup applied.');
        }}
        onSetLang={setLang}
        onSetTheme={setTheme}
        onLaunchBrowser={handleLaunchBrowser}
      />

      <ChannelEditModal
        channel={renameTarget}
        lang={lang}
        onClose={() => setRenameTarget(null)}
        onSave={updateChannel}
        onRemove={handleRemoveChannel}
      />

      <AddInsertModal
        open={addInsertTargetId !== null}
        targetName={addInsertTargetName}
        lang={lang}
        onClose={() => setAddInsertTargetId(null)}
        onAdd={(typeId) => {
          if (addInsertTargetId) handleAddInsert(addInsertTargetId, typeId);
        }}
      />

      <PluginEditorModal
        ownerName={editingPluginObj?.ownerName ?? ''}
        plugin={editingPluginObj?.plugin ?? null}
        lang={lang}
        onClose={() => setEditingPlugin(null)}
        onToggle={() => {
          if (editingPlugin) handleTogglePlugin(editingPlugin.ownerId, editingPlugin.pluginId);
        }}
        onUpdateParam={(key, val) => {
          if (editingPlugin) handleUpdatePluginParam(editingPlugin.ownerId, editingPlugin.pluginId, key, val);
        }}
        onRemove={() => {
          if (editingPlugin) handleRemovePlugin(editingPlugin.ownerId, editingPlugin.pluginId);
        }}
      />

      <LogoStudioModal
        open={logoStudioOpen}
        lang={lang}
        onClose={() => setLogoStudioOpen(false)}
      />

      <BlueprintModal
        open={blueprintOpen}
        lang={lang}
        onClose={() => setBlueprintOpen(false)}
      />

      {/* Non-blocking subtle toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-[54px] right-4 z-[70] flex items-center gap-2 rounded-[4px] border border-amber-500/60 bg-[#181a1f]/95 px-3 py-2 text-[12px] font-medium text-[#f5f2eb] shadow-2xl"
        >
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
            <X className="h-3.5 w-3.5 text-slate-400 hover:text-white" />
          </button>
        </div>
      )}
    </div>
  );
}
