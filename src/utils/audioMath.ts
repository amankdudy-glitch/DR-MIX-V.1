import { AudioDriverProfile, MixerChannel, SceneSnapshot } from '../types/mixer';

export const MIN_DB = -60;
export const MAX_DB = 10;

export function dbToLinear(db: number): number {
  if (db <= MIN_DB) return 0;
  return Math.pow(10, db / 20);
}

export function linearToDb(linear: number): number {
  if (linear <= 0.00001) return MIN_DB;
  return Math.max(MIN_DB, Math.min(MAX_DB, 20 * Math.log10(linear)));
}

export function formatDb(db: number): string {
  if (db <= -59.5) return '-∞';
  const rounded = Math.abs(db) < 0.05 ? 0 : Math.round(db * 10) / 10;
  if (Number.isInteger(rounded)) return `${rounded}dB`;
  return `${rounded.toFixed(1)}dB`;
}

/**
 * Converts a dB value (-60..+10) to a normalized vertical fader position (0..1)
 * matching Studio One 7's logarithmic console scale (+10 top, 0dB at ~0.77, -∞ bottom).
 */
export function dbToFaderPos(db: number): number {
  const clamped = Math.max(MIN_DB, Math.min(MAX_DB, db));
  if (clamped <= MIN_DB) return 0;
  if (clamped >= 0) {
    return 0.77 + (clamped / MAX_DB) * 0.23;
  }
  const norm = (clamped - MIN_DB) / (0 - MIN_DB); // 0..1
  return Math.pow(norm, 1.85) * 0.77;
}

/**
 * Inverse of dbToFaderPos: converts normalized fader position (0..1) to dB (-60..+10).
 */
export function faderPosToDb(pos: number): number {
  const clamped = Math.max(0, Math.min(1, pos));
  if (clamped <= 0.001) return MIN_DB;
  if (clamped >= 0.77) {
    return ((clamped - 0.77) / 0.23) * MAX_DB;
  }
  const norm = Math.pow(clamped / 0.77, 1 / 1.85);
  return MIN_DB + norm * (0 - MIN_DB);
}

export interface LatencyResult {
  inputSamples: number;
  outputSamples: number;
  inputMs: number;
  outputMs: number;
  roundTripMs: number;
}

/**
 * Calculates input/output audio latency in ms & samples.
 * Tuned so Maono PSS22 @ 256 samples / 48 kHz gives exact 6.83 ms / 328 samples IN
 * and 8.50 ms / 408 samples OUT matching Studio One 7 screenshot reference.
 */
export function calculateLatency(
  driver: AudioDriverProfile,
  blockSize: number,
  sampleRate: number,
  extraPluginLatencySamples = 0
): LatencyResult {
  const inputSamples = Math.round(blockSize + driver.inputExtraSamples);
  const outputSamples = Math.round(blockSize + driver.outputExtraSamples + extraPluginLatencySamples);
  const inputMs = Number(((inputSamples / sampleRate) * 1000).toFixed(2));
  const outputMs = Number(((outputSamples / sampleRate) * 1000).toFixed(2));
  const roundTripMs = Number((inputMs + outputMs).toFixed(2));
  return { inputSamples, outputSamples, inputMs, outputMs, roundTripMs };
}

export type LoudnessStatus = 'compliant' | 'tooLoud' | 'tooQuiet';

/**
 * Evaluates WLM loudness compliance against YouTube standard (-14.0 LUFS, -1.0 dBTP ceiling).
 */
export function evaluateYouTubeLoudness(
  integratedLufs: number,
  truePeakDb: number,
  targetLufs = -14.0,
  ceilingDb = -1.0
): { status: LoudnessStatus; deltaLufs: number; isTruePeakSafe: boolean } {
  const deltaLufs = Number((integratedLufs - targetLufs).toFixed(1));
  const isTruePeakSafe = truePeakDb <= ceilingDb + 0.05;
  if (integratedLufs > targetLufs + 1.0 || !isTruePeakSafe) {
    return { status: 'tooLoud', deltaLufs, isTruePeakSafe };
  }
  if (integratedLufs < targetLufs - 2.5) {
    return { status: 'tooQuiet', deltaLufs, isTruePeakSafe };
  }
  return { status: 'compliant', deltaLufs, isTruePeakSafe };
}

export function meterZone(normalizedLevel: number): 'green' | 'yellow' | 'red' {
  if (normalizedLevel >= 0.88) return 'red';
  if (normalizedLevel >= 0.68) return 'yellow';
  return 'green';
}

export function formatBarBeatTimecode(elapsedSec: number, bpm: number): string {
  const safeBpm = Math.max(40, Math.min(260, bpm || 120));
  const beatsPerSec = safeBpm / 60;
  const totalBeats = Math.max(0, elapsedSec * beatsPerSec);
  const bar = Math.floor(totalBeats / 4) + 1;
  const beat = Math.floor(totalBeats % 4) + 1;
  const sixteenth = Math.floor((totalBeats * 4) % 4) + 1;
  const centi = Math.floor((totalBeats * 400) % 100);
  return `${String(bar).padStart(5, '0')}.${String(beat).padStart(2, '0')}.${String(sixteenth).padStart(2, '0')}.${String(centi).padStart(2, '0')}`;
}

export function cloneSceneSnapshot(
  id: string,
  name: string,
  channels: MixerChannel[],
  master: SceneSnapshot['master'],
  bpm: number,
  accentColor = '#d97706',
  descriptionEn = 'Saved user snapshot',
  descriptionId = 'Snapshot tersimpan pengguna'
): SceneSnapshot {
  return {
    id,
    name,
    descriptionEn,
    descriptionId,
    accentColor,
    bpm,
    channels: JSON.parse(JSON.stringify(channels)),
    master: JSON.parse(JSON.stringify(master)),
  };
}

/**
 * Encodes stereo PCM Float32 arrays into a standard 16-bit WAV ArrayBuffer.
 */
export function encodeStereoWav(
  left: Float32Array,
  right: Float32Array,
  sampleRate = 48000
): ArrayBuffer {
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const length = Math.min(left.length, right.length);
  const dataSize = length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < length; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }
  return buffer;
}
