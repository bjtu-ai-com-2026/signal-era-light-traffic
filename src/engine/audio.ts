/**
 * WebAudio 安全音频引擎（单例）。
 * 手势解锁、30/40ms 无爆音包络、主增益硬上限 0.28、切关 stopAll 秒静音。
 * 无 AudioContext 环境静默降级为 no-op。
 */

const MASTER_CEILING = 0.28;
const ATTACK_S = 0.03;
const RELEASE_S = 0.04;
const SILENCE = 0.0001;
const MAX_SFX_VOICES = 14;

type AudioContextCtor = typeof AudioContext;

function resolveContextCtor(): AudioContextCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export interface ToneSpec {
  harmonics: number[];
  frequency: number;
  gain?: number;
}

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private toneOsc: OscillatorNode | null = null;
  private toneGain: GainNode | null = null;
  private noiseSrc: AudioBufferSourceNode | null = null;
  private noiseGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private voices = 0;
  private lastTick = 0;
  private unsupported = false;

  readonly sfx = {
    tick: (): void => this.tick(),
    lockIn: (): void => this.lockIn(),
    hitBoss: (): void => this.hitBoss(),
    combo: (step: number): void => this.combo(step),
    alarm: (): void => this.alarm(),
    victory: (): void => this.victory(),
  };

  get supported(): boolean {
    return !this.unsupported && resolveContextCtor() !== null;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  get isUnlocked(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  /** 只允许在用户手势回调里调用。 */
  unlock(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(master.gain.value, SILENCE), now);
    master.gain.linearRampToValueAtTime(muted ? SILENCE : MASTER_CEILING, now + RELEASE_S);
    if (muted) {
      this.stopTone();
      this.stopNoise();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.unsupported) return null;
    if (this.ctx) return this.ctx;
    const Ctor = resolveContextCtor();
    if (!Ctor) {
      this.unsupported = true;
      return null;
    }
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? SILENCE : MASTER_CEILING;
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.master = master;
      return ctx;
    } catch {
      this.unsupported = true;
      return null;
    }
  }

  private live(): { ctx: AudioContext; master: GainNode } | null {
    if (this.muted) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return null;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return { ctx, master: this.master };
  }

  /* ── 连续信号合成 ─────────────────────────────── */

  playTone(spec: ToneSpec): void {
    const live = this.live();
    if (!live) return;
    const { ctx, master } = live;
    const harmonics = spec.harmonics.length > 0 ? spec.harmonics : [1];
    const size = harmonics.length + 1;
    const real = new Float32Array(size);
    const imag = new Float32Array(size);
    for (let k = 0; k < harmonics.length; k += 1) {
      imag[k + 1] = Math.max(0, Math.min(1, harmonics[k]));
    }
    const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
    const target = Math.max(0.02, Math.min(0.85, spec.gain ?? 0.5));
    const now = ctx.currentTime;

    if (this.toneOsc && this.toneGain) {
      this.toneOsc.setPeriodicWave(wave);
      this.toneOsc.frequency.setTargetAtTime(Math.max(20, spec.frequency), now, 0.02);
      this.toneGain.gain.cancelScheduledValues(now);
      this.toneGain.gain.setValueAtTime(Math.max(this.toneGain.gain.value, SILENCE), now);
      this.toneGain.gain.linearRampToValueAtTime(target, now + ATTACK_S);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.setPeriodicWave(wave);
    osc.frequency.value = Math.max(20, spec.frequency);
    gain.gain.setValueAtTime(SILENCE, now);
    gain.gain.linearRampToValueAtTime(target, now + ATTACK_S);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    this.toneOsc = osc;
    this.toneGain = gain;
  }

  stopTone(): void {
    const ctx = this.ctx;
    const osc = this.toneOsc;
    const gain = this.toneGain;
    this.toneOsc = null;
    this.toneGain = null;
    if (!ctx || !osc || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, SILENCE), now);
    gain.gain.linearRampToValueAtTime(SILENCE, now + RELEASE_S);
    try {
      osc.stop(now + RELEASE_S + 0.01);
    } catch {
      /* 已停止的节点忽略 */
    }
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Box–Muller 高斯白噪声
    for (let i = 0; i < length; i += 2) {
      const u1 = Math.max(Math.random(), 1e-9);
      const u2 = Math.random();
      const r = Math.sqrt(-2 * Math.log(u1));
      data[i] = r * Math.cos(2 * Math.PI * u2) * 0.35;
      if (i + 1 < length) data[i + 1] = r * Math.sin(2 * Math.PI * u2) * 0.35;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  setNoise(level: number): void {
    const amount = Math.max(0, Math.min(1, level));
    if (amount <= 0.0005) {
      this.stopNoise();
      return;
    }
    const live = this.live();
    if (!live) return;
    const { ctx, master } = live;
    const now = ctx.currentTime;
    const target = amount * 0.7;

    if (this.noiseSrc && this.noiseGain) {
      this.noiseGain.gain.cancelScheduledValues(now);
      this.noiseGain.gain.setValueAtTime(Math.max(this.noiseGain.gain.value, SILENCE), now);
      this.noiseGain.gain.linearRampToValueAtTime(target, now + ATTACK_S);
      return;
    }

    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = this.buildNoiseBuffer(ctx);
    src.loop = true;
    gain.gain.setValueAtTime(SILENCE, now);
    gain.gain.linearRampToValueAtTime(target, now + ATTACK_S);
    src.connect(gain);
    gain.connect(master);
    src.start(now);
    this.noiseSrc = src;
    this.noiseGain = gain;
  }

  stopNoise(): void {
    const ctx = this.ctx;
    const src = this.noiseSrc;
    const gain = this.noiseGain;
    this.noiseSrc = null;
    this.noiseGain = null;
    if (!ctx || !src || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(gain.gain.value, SILENCE), now);
    gain.gain.linearRampToValueAtTime(SILENCE, now + RELEASE_S);
    try {
      src.stop(now + RELEASE_S + 0.01);
    } catch {
      /* 已停止的节点忽略 */
    }
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
    };
  }

  stopAll(): void {
    this.stopTone();
    this.stopNoise();
  }

  /* ── Game Juice 微音效 ────────────────────────── */

  private blip(
    freq: number,
    duration: number,
    peak: number,
    type: OscillatorType,
    delay = 0,
    endFreq?: number,
  ): void {
    const live = this.live();
    if (!live || this.voices >= MAX_SFX_VOICES) return;
    const { ctx, master } = live;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(SILENCE, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(ATTACK_S, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(SILENCE, t0 + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
    this.voices += 1;
    osc.onended = () => {
      this.voices = Math.max(0, this.voices - 1);
      osc.disconnect();
      gain.disconnect();
    };
  }

  private tick(): void {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastTick < 26) return;
    this.lastTick = now;
    this.blip(2350, 0.035, 0.075, 'square');
    this.blip(1180, 0.028, 0.04, 'triangle');
  }

  private lockIn(): void {
    this.blip(659.25, 0.26, 0.15, 'sine');
    this.blip(987.77, 0.3, 0.11, 'sine', 0.045);
    this.blip(1318.5, 0.22, 0.06, 'triangle', 0.09);
  }

  private hitBoss(): void {
    this.blip(120, 0.3, 0.3, 'sine', 0, 44);
    this.blip(1560, 0.16, 0.09, 'triangle', 0.01, 720);
    this.blip(320, 0.22, 0.12, 'sawtooth', 0.02, 180);
  }

  private combo(step: number): void {
    const ladder = [1, 1.2599, 1.4983, 2, 2.5198, 2.9966, 4];
    const idx = Math.max(0, Math.min(ladder.length - 1, Math.round(step) - 1));
    const base = 523.25 * ladder[idx];
    this.blip(base, 0.22, 0.16, 'triangle');
    this.blip(base * 2, 0.16, 0.07, 'sine', 0.03);
  }

  private alarm(): void {
    this.blip(880, 0.11, 0.11, 'square');
    this.blip(660, 0.13, 0.1, 'square', 0.13);
  }

  private victory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.blip(f, 0.5 - i * 0.05, 0.14, 'sine', i * 0.075);
      this.blip(f * 2, 0.3, 0.05, 'triangle', i * 0.075 + 0.02);
    });
    this.blip(1567.98, 0.7, 0.07, 'sine', 0.34);
  }
}

export const audioEngine = new AudioEngine();
export const sfx = audioEngine.sfx;