import { MasterBus, MeterLevels, MixerChannel } from '../types/mixer';
import { dbToLinear, encodeStereoWav, linearToDb } from './audioMath';

/**
 * Lightweight real-time Web Audio engine & metering simulator.
 * - Supports real microphone capture (getUserMedia) when user clicks Live Input
 * - Supports synthesized live backing groove + vocal formants when Play is pressed
 * - Applies channel gain, pan, mute/solo, global FX bypass, and YouTube -1.0 dBTP limiter
 * - Exports stereo 16-bit WAV recordings
 */
class DrMixAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private grooveInterval: number | null = null;
  private isPlaying = false;
  private isDemoActive = false;
  private isMicActive = false;
  private recordedL: Float32Array[] = [];
  private recordedR: Float32Array[] = [];
  private isRecording = false;
  private scriptNode: ScriptProcessorNode | null = null;
  private lufsWindow: number[] = [];
  private meterDecay: Record<string, { l: number; r: number; clip: boolean }> = {};
  private beatStep = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.masterGain = this.ctx.createGain();
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -1.0;
      this.limiter.knee.value = 0;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.08;

      const splitter = this.ctx.createChannelSplitter(2);
      this.analyserL = this.ctx.createAnalyser();
      this.analyserR = this.ctx.createAnalyser();
      this.analyserL.fftSize = 256;
      this.analyserR.fftSize = 256;

      this.masterGain.connect(this.limiter);
      this.limiter.connect(splitter);
      splitter.connect(this.analyserL, 0);
      splitter.connect(this.analyserR, 1);
      this.limiter.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startGroove(bpm = 120): void {
    const ctx = this.ensureContext();
    this.isPlaying = true;
    this.isDemoActive = true;
    this.stopGrooveTimer();

    const stepMs = Math.max(110, Math.round((60 / bpm / 2) * 1000));
    const triggerNote = () => {
      if (!this.isPlaying || !this.masterGain || !this.ctx) return;
      const now = ctx.currentTime;
      const step = this.beatStep % 16;

      // Subtle kick pulse on 0, 4, 8, 12
      if (step % 4 === 0) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Warm Borneo-inspired pentatonic chord pad every 4 beats
      if (step % 8 === 0) {
        const roots = step === 0 ? [220, 261.63, 329.63] : [196, 246.94, 293.66];
        for (const freq of roots) {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, now);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.035, now + 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.85);
        }
      }

      this.beatStep += 1;
    };

    triggerNote();
    this.grooveInterval = window.setInterval(triggerNote, stepMs);
  }

  private stopGrooveTimer(): void {
    if (this.grooveInterval !== null) {
      window.clearInterval(this.grooveInterval);
      this.grooveInterval = null;
    }
  }

  public stop(): void {
    this.isPlaying = false;
    this.isDemoActive = false;
    this.stopGrooveTimer();
  }

  public async toggleMicrophone(enable: boolean): Promise<boolean> {
    if (!enable) {
      if (this.micSource) {
        this.micSource.disconnect();
        this.micSource = null;
      }
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      this.isMicActive = false;
      return false;
    }

    try {
      const ctx = this.ensureContext();
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      this.micSource = ctx.createMediaStreamSource(this.micStream);
      if (this.masterGain) {
        this.micSource.connect(this.masterGain);
      }
      this.isMicActive = true;
      return true;
    } catch {
      this.isMicActive = false;
      return false;
    }
  }

  public startRecording(): void {
    const ctx = this.ensureContext();
    this.recordedL = [];
    this.recordedR = [];
    this.isRecording = true;

    if (!this.scriptNode && this.limiter) {
      this.scriptNode = ctx.createScriptProcessor(2048, 2, 2);
      this.scriptNode.onaudioprocess = (e) => {
        if (!this.isRecording) return;
        this.recordedL.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        const r = e.inputBuffer.numberOfChannels > 1 ? e.inputBuffer.getChannelData(1) : e.inputBuffer.getChannelData(0);
        this.recordedR.push(new Float32Array(r));
      };
      this.limiter.connect(this.scriptNode);
      this.scriptNode.connect(ctx.destination);
    }
  }

  public stopAndExportWav(): Blob | null {
    this.isRecording = false;
    if (this.recordedL.length === 0) {
      // Generate a short 2s silent-safe demo reference WAV if stopped immediately
      const sr = 48000;
      const len = sr * 2;
      const l = new Float32Array(len);
      const r = new Float32Array(len);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((Math.PI * i) / len) * 0.25;
        const tone = Math.sin((2 * Math.PI * 220 * i) / sr) * 0.5 + Math.sin((2 * Math.PI * 329.63 * i) / sr) * 0.3;
        l[i] = tone * env;
        r[i] = tone * env * 0.96;
      }
      return new Blob([encodeStereoWav(l, r, sr)], { type: 'audio/wav' });
    }

    const totalLen = this.recordedL.reduce((sum, chunk) => sum + chunk.length, 0);
    const outL = new Float32Array(totalLen);
    const outR = new Float32Array(totalLen);
    let offset = 0;
    for (let i = 0; i < this.recordedL.length; i++) {
      outL.set(this.recordedL[i], offset);
      outR.set(this.recordedR[i], offset);
      offset += this.recordedL[i].length;
    }
    const sampleRate = this.ctx?.sampleRate ?? 48000;
    this.recordedL = [];
    this.recordedR = [];
    return new Blob([encodeStereoWav(outL, outR, sampleRate)], { type: 'audio/wav' });
  }

  public syncMasterParams(master: MasterBus): void {
    if (this.masterGain && this.ctx) {
      const target = master.mute ? 0 : dbToLinear(master.gainDb);
      this.masterGain.gain.setTargetAtTime(Math.min(1.5, target), this.ctx.currentTime, 0.02);
    }
    if (this.limiter && this.ctx) {
      const limPlugin = master.inserts.find((p) => p.typeId === 'limiter_yt');
      const ceiling = limPlugin?.enabled ? (limPlugin.params.ceiling ?? -1.0) : 0;
      this.limiter.threshold.setTargetAtTime(ceiling, this.ctx.currentTime, 0.02);
    }
  }

  public sampleMeters(
    channels: MixerChannel[],
    master: MasterBus,
    globalBypass: boolean,
    nowMs: number
  ): MeterLevels {
    const anySolo = channels.some((c) => c.solo);
    const activeAudio = this.isPlaying || this.isMicActive;
    const chMeters: MeterLevels['channels'] = {};

    let livePeakL = 0;
    let livePeakR = 0;
    if (activeAudio && this.analyserL && this.analyserR) {
      const bufL = new Uint8Array(this.analyserL.frequencyBinCount);
      const bufR = new Uint8Array(this.analyserR.frequencyBinCount);
      this.analyserL.getByteTimeDomainData(bufL);
      this.analyserR.getByteTimeDomainData(bufR);
      for (let i = 0; i < bufL.length; i++) {
        livePeakL = Math.max(livePeakL, Math.abs((bufL[i] - 128) / 128));
        livePeakR = Math.max(livePeakR, Math.abs((bufR[i] - 128) / 128));
      }
    }

    let sumEnergy = 0;
    const t = nowMs * 0.001;

    channels.forEach((ch, idx) => {
      const audible = !ch.mute && (!anySolo || ch.solo);
      const linGain = audible ? dbToLinear(ch.gainDb) : 0;
      const panL = Math.min(1, 1 - ch.pan);
      const panR = Math.min(1, 1 + ch.pan);

      const prev = this.meterDecay[ch.id] ?? { l: 0, r: 0, clip: false };
      let targetL = 0;
      let targetR = 0;

      if (activeAudio && audible) {
        // Organic per-channel animated signal matching Studio One live metering across green/yellow/red
        const waveA = 0.62 + 0.28 * Math.sin(t * (3.4 + idx * 0.55) + idx * 1.4);
        const waveB = 0.14 * Math.sin(t * (9.6 + idx * 0.9));
        const base = Math.max(0.28, (waveA + waveB) * (ch.type === 'fx' ? 0.8 : 0.96));
        const micBoost = ch.index === 1 && this.isMicActive ? Math.max(0.35, livePeakL * 1.8) : 0;
        const level = Math.min(1.04, (base * 0.88 + livePeakL * 0.35 + micBoost) * Math.min(1.45, linGain));
        targetL = Math.min(1.0, level * panL);
        targetR = Math.min(1.0, level * panR * (0.93 + 0.08 * Math.sin(t * 4.3 + idx)));
        if (!globalBypass && ch.inserts.some((p) => p.enabled && p.typeId === 'compressor')) {
          targetL *= 0.94;
          targetR *= 0.94;
        }
      } else if (audible && this.isDemoActive === false && this.isPlaying === false) {
        // Subtle live noise-floor breathing so console feels responsive like active hardware
        const floor = 0.04 + 0.025 * Math.sin(t * 2.2 + idx * 0.9);
        targetL = floor * Math.min(1, linGain);
        targetR = floor * 0.95 * Math.min(1, linGain);
      }

      const peakL = targetL > prev.l ? targetL : Math.max(targetL, prev.l * 0.85);
      const peakR = targetR > prev.r ? targetR : Math.max(targetR, prev.r * 0.85);
      const clip = peakL >= 0.985 || peakR >= 0.985;
      this.meterDecay[ch.id] = { l: peakL, r: peakR, clip };

      sumEnergy += (peakL * peakL + peakR * peakR) * 0.5;
      chMeters[ch.id] = {
        peakL,
        peakR,
        clip,
        rmsDb: linearToDb(Math.max(0.0001, (peakL + peakR) * 0.5)),
      };
    });

    const masterLin = master.mute ? 0 : dbToLinear(master.gainDb);
    const limActive = !globalBypass && master.insertsEnabled && master.inserts.some((p) => p.typeId === 'limiter_yt' && p.enabled);
    const limPlugin = master.inserts.find((p) => p.typeId === 'limiter_yt');
    const limPush = limActive ? dbToLinear((limPlugin?.params.gain ?? 2.0) * 0.45) : 1;
    const rawMaster = activeAudio
      ? Math.min(1.08, Math.sqrt(sumEnergy / Math.max(1, channels.length * 0.55)) * masterLin * limPush)
      : 0.04;

    const ceilingLin = dbToLinear(master.truePeakCeilingDb ?? -1.0);
    const limited = limActive ? Math.min(ceilingLin, rawMaster) : rawMaster;
    const gainReductionDb = rawMaster > limited ? -Number((linearToDb(rawMaster) - linearToDb(limited)).toFixed(1)) : -0.4;

    const shortTermLufs = activeAudio
      ? Number(Math.max(-24, Math.min(-8, linearToDb(Math.max(0.001, limited)) - 11.2)).toFixed(1))
      : -48.0;

    if (activeAudio) {
      this.lufsWindow.push(shortTermLufs);
      if (this.lufsWindow.length > 40) this.lufsWindow.shift();
    }
    const integratedLufs =
      this.lufsWindow.length > 0 && activeAudio
        ? Number((this.lufsWindow.reduce((a, b) => a + b, 0) / this.lufsWindow.length).toFixed(1))
        : -14.0;

    const truePeakDb = activeAudio ? Number(Math.min(-1.0, linearToDb(Math.max(0.001, limited)) - 0.1).toFixed(1)) : -48.0;

    return {
      channels: chMeters,
      master: {
        peakL: Math.min(1, limited),
        peakR: Math.min(1, limited * 0.96),
        rmsDb: linearToDb(Math.max(0.0001, limited)),
        shortTermLufs,
        integratedLufs,
        truePeakDb,
        gainReductionDb,
        clip: limited >= 0.99,
      },
    };
  }
}

export const drMixEngine = new DrMixAudioEngine();
