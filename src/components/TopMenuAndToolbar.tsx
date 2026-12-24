import React, { useState, useRef, useEffect } from 'react';
import {
  Download,
  Globe,
  Mic,
  Moon,
  Plus,
  Power,
  Settings,
  Sun,
  Code2,
  Sparkles,
  ExternalLink,
  Check,
  ChevronRight,
} from 'lucide-react';
import { AudioSetupConfig, Language, SceneSnapshot, ThemeMode } from '../types/mixer';
import { t } from '../utils/i18n';
import { DayakRibbon, DrMixEmblem } from './DayakRibbon';

interface TopMenuAndToolbarProps {
  lang: Language;
  theme: ThemeMode;
  audioSetup: AudioSetupConfig;
  scenes: SceneSnapshot[];
  activeSceneId: string;
  globalBypass: boolean;
  micActive: boolean;
  onSetLang: (lang: Language) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onOpenOptions: (tab?: 'general' | 'locations' | 'audio' | 'external' | 'advanced') => void;
  onOpenLogoStudio: () => void;
  onOpenBlueprint: () => void;
  onLaunchBrowser: () => void;
  onAddChannel: () => void;
  onSelectScene: (sceneId: string) => void;
  onToggleGlobalBypass: () => void;
  onToggleMic: () => void;
  onExportWav: () => void;
}

export function TopMenuAndToolbar({
  lang,
  theme,
  audioSetup,
  scenes,
  activeSceneId,
  globalBypass,
  micActive,
  onSetLang,
  onSetTheme,
  onOpenOptions,
  onOpenLogoStudio,
  onOpenBlueprint,
  onLaunchBrowser,
  onAddChannel,
  onSelectScene,
  onToggleGlobalBypass,
  onToggleMic,
  onExportWav,
}: TopMenuAndToolbarProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'app' | 'file' | 'audio' | 'view'>('none');
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  const menuItems = [
    { key: 'file', label: t(lang, 'menuFile') },
    { key: 'audio', label: t(lang, 'menuAudio') },
    { key: 'view', label: t(lang, 'menuView') },
    { key: 'app', label: t(lang, 'menuApp') },
  ] as const;

  return (
    <header ref={menuRef} className="shrink-0 select-none">
      {/* Studio One 7 Native-Style Window Menu Bar */}
      <div className="relative z-40 flex h-[30px] items-center justify-between border-b border-[#c5bfb3] bg-[#f4f2ec] px-2.5 text-[12px] text-slate-900 dark:border-[#181a1e] dark:bg-[#22252b] dark:text-[#d8dbe2]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 pr-2 shrink-0">
            <DrMixEmblem size={18} variant={theme === 'dark' ? 'dark' : 'light'} />
            <span className="font-bold tracking-tight text-slate-900 dark:text-[#f5f2eb] whitespace-nowrap">
              DR MIX
            </span>
          </div>

          <nav className="flex items-center gap-0.5">
            {menuItems.map((m) => (
              <div key={m.key} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu(openMenu === m.key ? 'none' : m.key)}
                  className={`rounded-[2px] px-2 py-0.5 text-[12px] whitespace-nowrap shrink-0 transition-colors ${
                    openMenu === m.key
                      ? 'bg-[#2563eb]/20 font-semibold text-sky-900 dark:bg-[#3b82f6]/30 dark:text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {m.label}
                </button>

                {/* DR MIX dropdown matching Screenshot 2 */}
                {openMenu === 'app' && m.key === 'app' && (
                  <div className="absolute left-0 top-full z-50 mt-0.5 w-[240px] rounded-[3px] border border-[#b8b2a5] bg-[#f8f6f2] py-1 text-[12px] text-slate-900 shadow-2xl dark:border-[#434852] dark:bg-[#262a31] dark:text-[#e2e8f0]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenOptions('audio');
                      }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      <span>{t(lang, 'appAudioSetup')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenLogoStudio();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5 opacity-80" />
                      <span>{t(lang, 'appLogoGenerator')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenBlueprint();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      <Code2 className="h-3.5 w-3.5 opacity-80" />
                      <span>{t(lang, 'appBlueprint')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onLaunchBrowser();
                      }}
                      className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                      <span>{t(lang, 'appBrowserBridge')}</span>
                    </button>
                    <div className="my-1 h-px bg-[#d6d0c4] dark:bg-[#3a3f47]" />
                    <div className="group/lang relative flex w-full items-center justify-between px-3 py-1.5 hover:bg-[#2563eb] hover:text-white">
                      <span>{t(lang, 'appLanguage')}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                      <div className="hidden group-hover/lang:block absolute left-full top-0 ml-0.5 w-[150px] rounded-[3px] border border-[#b8b2a5] bg-[#f8f6f2] py-1 text-slate-900 shadow-xl dark:border-[#434852] dark:bg-[#262a31] dark:text-[#e2e8f0]">
                        <button
                          type="button"
                          onClick={() => {
                            onSetLang('en');
                            setOpenMenu('none');
                          }}
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                        >
                          <span>English</span>
                          {lang === 'en' && <Check className="h-3.5 w-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSetLang('id');
                            setOpenMenu('none');
                          }}
                          className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                        >
                          <span>Bahasa Indonesia</span>
                          {lang === 'id' && <Check className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenOptions('audio');
                      }}
                      className="flex w-full items-center justify-between bg-[#2563eb]/15 px-3 py-1.5 text-left font-medium hover:bg-[#2563eb] hover:text-white dark:bg-[#2563eb]/30"
                    >
                      <span>{t(lang, 'appOptions')}</span>
                      <span className="font-mono-tabular text-[11px] opacity-75">Ctrl+,</span>
                    </button>
                  </div>
                )}

                {openMenu === 'file' && m.key === 'file' && (
                  <div className="absolute left-0 top-full z-50 mt-0.5 w-[200px] rounded-[3px] border border-[#b8b2a5] bg-[#f8f6f2] py-1 text-[12px] shadow-2xl dark:border-[#434852] dark:bg-[#262a31]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onAddChannel();
                      }}
                      className="block w-full px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      {t(lang, 'addChannel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onExportWav();
                      }}
                      className="block w-full px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      {t(lang, 'exportWav')}
                    </button>
                    <div className="my-1 h-px bg-[#d6d0c4] dark:bg-[#3a3f47]" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenBlueprint();
                      }}
                      className="block w-full px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      {t(lang, 'appBlueprint')}
                    </button>
                  </div>
                )}

                {openMenu === 'audio' && m.key === 'audio' && (
                  <div className="absolute left-0 top-full z-50 mt-0.5 w-[220px] rounded-[3px] border border-[#b8b2a5] bg-[#f8f6f2] py-1 text-[12px] shadow-2xl dark:border-[#434852] dark:bg-[#262a31]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenOptions('audio');
                      }}
                      className="block w-full px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      {t(lang, 'appAudioSetup')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onOpenOptions('locations');
                      }}
                      className="block w-full px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      {t(lang, 'tabLocations')} (VST3)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onToggleGlobalBypass();
                      }}
                      className="block w-full px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      {t(lang, 'appGlobalBypass')}: {globalBypass ? 'ON' : 'OFF'}
                    </button>
                  </div>
                )}

                {openMenu === 'view' && m.key === 'view' && (
                  <div className="absolute left-0 top-full z-50 mt-0.5 w-[200px] rounded-[3px] border border-[#b8b2a5] bg-[#f8f6f2] py-1 text-[12px] shadow-2xl dark:border-[#434852] dark:bg-[#262a31]">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onSetTheme('dark');
                      }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      <span>{t(lang, 'appThemeDark')}</span>
                      {theme === 'dark' && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu('none');
                        onSetTheme('light');
                      }}
                      className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-[#2563eb] hover:text-white"
                    >
                      <span>{t(lang, 'appThemeLight')}</span>
                      {theme === 'light' && <Check className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>

        {/* Right Compact Utility Switchers: EN/ID + Dark/Light */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSetLang(lang === 'id' ? 'en' : 'id')}
            aria-label="Switch interface language"
            className="flex h-[22px] items-center gap-1 rounded-[2px] border border-[#c0b9ac] bg-[#e8e3d9] px-2 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-[#40454f] dark:bg-[#2d3139] dark:text-[#e2e8f0] whitespace-nowrap"
          >
            <Globe className="h-3 w-3 text-amber-600 dark:text-amber-400" />
            <span>{lang === 'id' ? 'ID' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSetTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle dark and light theme"
            className="flex h-[22px] items-center gap-1 rounded-[2px] border border-[#c0b9ac] bg-[#e8e3d9] px-2 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-[#40454f] dark:bg-[#2d3139] dark:text-[#e2e8f0] whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <Sun className="h-3 w-3 text-amber-400" />
            ) : (
              <Moon className="h-3 w-3 text-slate-700" />
            )}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Dark' : 'Light'}</span>
          </button>
        </div>
      </div>

      {/* Subtle Dayak Geometric Woven Ornament Hairline */}
      <DayakRibbon />

      {/* Studio One 7 Secondary Console Toolbar */}
      <div className="flex h-[40px] items-center justify-between gap-2 overflow-x-auto console-scroll border-b border-[#c0b9ac] bg-[#e4dfd5] px-2.5 dark:border-[#1a1c20] dark:bg-[#2c3037]">
        {/* Left: Scene Switcher + Track Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 rounded-[3px] border border-[#beb8ac] bg-[#f2efe9] p-0.5 dark:border-[#414650] dark:bg-[#202328]">
            {scenes.slice(0, 4).map((sc) => {
              const active = sc.id === activeSceneId;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => onSelectScene(sc.id)}
                  className={`h-[24px] rounded-[2px] px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#b91c1c] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-black/5 dark:text-[#cbd2dc] dark:hover:bg-white/10'
                  }`}
                >
                  {sc.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onAddChannel}
            className="flex h-[26px] items-center gap-1 rounded-[2px] border border-[#b5afa2] bg-[#f0ece4] px-2 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-[#434852] dark:bg-[#3a3f47] dark:text-[#e2e8f0] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t(lang, 'addChannel')}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGlobalBypass}
            aria-pressed={globalBypass}
            className={`flex h-[26px] items-center gap-1 rounded-[2px] border px-2 text-[11px] font-semibold whitespace-nowrap transition-colors ${
              globalBypass
                ? 'border-amber-600 bg-amber-500 text-slate-950'
                : 'border-[#b5afa2] bg-[#f0ece4] text-slate-700 hover:border-amber-500 dark:border-[#434852] dark:bg-[#3a3f47] dark:text-[#d8dbe2]'
            }`}
          >
            <Power className="h-3 w-3" />
            <span>{t(lang, 'globalBypass')}</span>
          </button>
        </div>

        {/* Right: Audio Input, Browser Bridge, Logo Studio, Options */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleMic}
            aria-pressed={micActive}
            className={`flex h-[26px] items-center gap-1 rounded-[2px] border px-2 text-[11px] font-semibold whitespace-nowrap ${
              micActive
                ? 'border-emerald-700 bg-emerald-600 text-white'
                : 'border-[#b5afa2] bg-[#f0ece4] text-slate-800 hover:border-emerald-600 dark:border-[#434852] dark:bg-[#3a3f47] dark:text-[#e2e8f0]'
            }`}
          >
            <Mic className="h-3 w-3" />
            <span>{t(lang, 'audioEngineStart')}</span>
          </button>

          <button
            type="button"
            onClick={onLaunchBrowser}
            title={`Launch ${audioSetup.preferredBrowser === 'brave' ? 'Brave' : 'Chrome'} (Zero-Crackle Bridge)`}
            className="flex h-[26px] items-center gap-1 rounded-[2px] border border-[#b5afa2] bg-[#f0ece4] px-2 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-[#434852] dark:bg-[#3a3f47] dark:text-[#e2e8f0] whitespace-nowrap"
          >
            <ExternalLink className="h-3 w-3 text-amber-600 dark:text-amber-400" />
            <span>{audioSetup.preferredBrowser === 'brave' ? 'Brave' : 'Chrome'}</span>
          </button>

          <button
            type="button"
            onClick={onExportWav}
            className="flex h-[26px] items-center gap-1 rounded-[2px] border border-[#b5afa2] bg-[#f0ece4] px-2 text-[11px] font-semibold text-slate-800 hover:border-amber-500 dark:border-[#434852] dark:bg-[#3a3f47] dark:text-[#e2e8f0] whitespace-nowrap"
          >
            <Download className="h-3 w-3" />
            <span>WAV</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenOptions('audio')}
            className="flex h-[26px] items-center gap-1 rounded-[2px] border border-[#1d4ed8] bg-[#2563eb] px-2.5 text-[11px] font-semibold text-white hover:bg-[#1d4ed8] whitespace-nowrap"
          >
            <Settings className="h-3 w-3" />
            <span>{t(lang, 'optionsBtn')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
