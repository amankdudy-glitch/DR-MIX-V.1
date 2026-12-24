import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateLatency,
  cloneSceneSnapshot,
  dbToFaderPos,
  dbToLinear,
  encodeStereoWav,
  evaluateYouTubeLoudness,
  faderPosToDb,
  formatBarBeatTimecode,
  formatDb,
  linearToDb,
  meterZone,
} from './audioMath';
import { AUDIO_DRIVERS, createInitialChannels, createInitialMaster } from './defaultState';

test('dB and linear conversion round-trips accurately', () => {
  assert.equal(dbToLinear(0), 1);
  assert.equal(dbToLinear(-60), 0);
  assert.ok(Math.abs(linearToDb(dbToLinear(-12)) - -12) < 0.01);
  assert.equal(formatDb(-60), '-∞');
  assert.equal(formatDb(0), '0dB');
  assert.equal(formatDb(-3.5), '-3.5dB');
});

test('fader position curve maps +10dB top, 0dB at 0.77, and -∞ bottom', () => {
  assert.equal(dbToFaderPos(-60), 0);
  assert.equal(dbToFaderPos(10), 1);
  assert.ok(Math.abs(dbToFaderPos(0) - 0.77) < 0.001);
  assert.ok(Math.abs(faderPosToDb(dbToFaderPos(-18)) - -18) < 0.15);
  assert.ok(Math.abs(faderPosToDb(dbToFaderPos(6)) - 6) < 0.05);
});

test('Maono PSS22 latency matches Studio One 7 reference at 256 samples / 48 kHz', () => {
  const maono = AUDIO_DRIVERS.find((d) => d.id === 'maono_pss22');
  assert.ok(maono, 'Maono PSS22 driver must be integrated');
  const res = calculateLatency(maono, 256, 48000);
  assert.equal(res.inputSamples, 328);
  assert.equal(res.outputSamples, 408);
  assert.equal(res.inputMs, 6.83);
  assert.equal(res.outputMs, 8.5);
});

test('YouTube WLM loudness evaluator detects compliant, tooLoud, and tooQuiet', () => {
  assert.equal(evaluateYouTubeLoudness(-14.0, -1.0).status, 'compliant');
  assert.equal(evaluateYouTubeLoudness(-11.5, -1.0).status, 'tooLoud');
  assert.equal(evaluateYouTubeLoudness(-14.0, -0.2).status, 'tooLoud');
  assert.equal(evaluateYouTubeLoudness(-19.5, -2.5).status, 'tooQuiet');
});

test('meter color zones follow green/yellow/red thresholds', () => {
  assert.equal(meterZone(0.3), 'green');
  assert.equal(meterZone(0.75), 'yellow');
  assert.equal(meterZone(0.95), 'red');
});

test('timecode formatter and scene deep-cloning work reliably', () => {
  assert.equal(formatBarBeatTimecode(0, 120), '00001.01.01.00');
  const channels = createInitialChannels();
  const master = createInitialMaster();
  const snap = cloneSceneSnapshot('s1', 'Test', channels, master, 120);
  snap.channels[0].name = 'MUTATED';
  assert.equal(channels[0].name, 'MIC');
});

test('stereo WAV encoder creates valid RIFF/WAVE header and payload length', () => {
  const l = new Float32Array([0, 0.5, -0.5, 0.25]);
  const r = new Float32Array([0, -0.5, 0.5, -0.25]);
  const wav = encodeStereoWav(l, r, 48000);
  assert.equal(wav.byteLength, 44 + 4 * 4);
  const bytes = new Uint8Array(wav);
  assert.equal(String.fromCharCode(...bytes.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...bytes.slice(8, 12)), 'WAVE');
});
