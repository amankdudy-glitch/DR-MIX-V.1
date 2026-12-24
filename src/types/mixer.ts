export type Language = 'en' | 'id';
export type ThemeMode = 'dark' | 'light';
export type ViewMode = 'edit' | 'mix' | 'browse';
export type ChannelType = 'audio' | 'music' | 'fx' | 'bus' | 'rec';
export type AutoMode = 'Off' | 'Read' | 'Touch' | 'Write';

export type PluginCategory = 'dynamics' | 'eq' | 'time' | 'vocal' | 'color' | 'master' | 'vst3';

export type PluginTypeId =
  | 'gate'
  | 'compressor'
  | 'deesser'
  | 'eq6'
  | 'reverb_hall'
  | 'reverb_room'
  | 'reverb_plate'
  | 'reverb_shimmer'
  | 'delay_stereo'
  | 'delay_pingpong'
  | 'delay_tape'
  | 'autotune'
  | 'harmony'
  | 'doubler'
  | 'saturation'
  | 'ducking'
  | 'vocal_rider'
  | 'sub_align'
  | 'xtrem'
  | 'xrack_tone'
  | 'fresh_air'
  | 'xvox_sfx'
  | 'limiter_yt'
  | 'wlm_yt';

export interface PluginParamDef {
  key: string;
  labelEn: string;
  labelId: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  defaultValue: number;
  options?: string[];
}

export interface PluginCatalogItem {
  typeId: PluginTypeId;
  name: string;
  shortName: string;
  category: PluginCategory;
  vendor: string;
  latencySamples: number;
  descriptionEn: string;
  descriptionId: string;
  params: PluginParamDef[];
}

export interface PluginInstance {
  id: string;
  typeId: PluginTypeId;
  name: string;
  enabled: boolean;
  params: Record<string, number>;
  presetName?: string;
}

export interface SendSlot {
  id: string;
  targetChannelId: string;
  levelDb: number; // -60 to +6
  enabled: boolean;
  preFader: boolean;
}

export interface MixerChannel {
  id: string;
  index: number;
  name: string;
  type: ChannelType;
  color: string;
  faderCap: 'light' | 'blue' | 'gold' | 'red';
  gainDb: number; // -60 to +10
  inputTrimDb: number; // -12 to +24
  pan: number; // -1 (L) to +1 (R)
  mute: boolean;
  solo: boolean;
  recArm: boolean;
  monitor: boolean;
  pfl: boolean;
  afl: boolean;
  stereo: boolean;
  autoMode: AutoMode;
  insertsEnabled: boolean;
  inserts: PluginInstance[];
  sends: SendSlot[];
  inputRouting: string;
  outputRouting: string;
}

export interface MasterBus {
  name: string;
  gainDb: number;
  mute: boolean;
  solo: boolean;
  mono: boolean;
  listen: boolean;
  insertsEnabled: boolean;
  inserts: PluginInstance[];
  targetLufs: number; // -14 for YouTube
  truePeakCeilingDb: number; // -1.0 dBTP for YouTube
  outputDeviceLabel: string;
}

export interface SceneSnapshot {
  id: string;
  name: string;
  descriptionEn: string;
  descriptionId: string;
  accentColor: string;
  channels: MixerChannel[];
  master: MasterBus;
  bpm: number;
}

export type AudioDriverId =
  | 'maono_pss22'
  | 'asio4all_v2'
  | 'wasapi_exclusive'
  | 'wasapi_shared'
  | 'directsound'
  | 'android_aaudio'
  | 'web_audio_internal';

export interface AudioDriverProfile {
  id: AudioDriverId;
  name: string;
  platform: 'windows' | 'android' | 'universal';
  protocol: string;
  integrated: boolean;
  minBuffer: number;
  maxBuffer: number;
  supportedRates: number[];
  inputExtraSamples: number;
  outputExtraSamples: number;
  controlPanelAvailable: boolean;
  descriptionEn: string;
  descriptionId: string;
}

export interface AudioSetupConfig {
  driverId: AudioDriverId;
  blockSize: number; // 32..2048
  sampleRate: number; // 44100 | 48000 | 96000
  releaseInBackground: boolean;
  dropoutProtection: 'minimum' | 'low' | 'medium' | 'high';
  delayCompensation: boolean;
  exclusiveBrowserBridge: boolean;
  preferredBrowser: 'brave' | 'chrome';
  autoLaunchBrowser: boolean;
  browserAudioBufferMs: number;
  vst3Paths: string[];
  vst3Blacklist: string[];
  androidBridgeEnabled: boolean;
  androidBridgeHost: string;
  androidBridgePort: number;
}

export interface MeterLevels {
  channels: Record<string, { peakL: number; peakR: number; clip: boolean; rmsDb: number }>;
  master: {
    peakL: number;
    peakR: number;
    rmsDb: number;
    shortTermLufs: number;
    integratedLufs: number;
    truePeakDb: number;
    gainReductionDb: number;
    clip: boolean;
  };
}

export type OptionsTab = 'general' | 'locations' | 'audio' | 'external' | 'advanced';
