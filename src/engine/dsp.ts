/**
 * 纯函数通信数学库 —— 全部公式源自 docs/03-dsp-math-spec.md。
 * 无 DOM / React 依赖，所有奇点显式保护，绝不向调用方输出 NaN / Infinity。
 */

export const EPS = 1e-8;

export function clamp(x: number, lo: number, hi: number): number {
  if (!Number.isFinite(x)) return lo;
  return Math.min(hi, Math.max(lo, x));
}

export function safeLog10(x: number): number {
  return Math.log10(Math.max(x, 1e-12));
}

export function powerDb(power: number, floorDb = -60): number {
  return Math.max(floorDb, 10 * safeLog10(power));
}

/* ── CH1 · 谐波合成与奈奎斯特采样 ───────────────────────── */

export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let na = 0;
  let nb = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na <= EPS || nb <= EPS) return 0;
  return clamp(dot / (Math.sqrt(na) * Math.sqrt(nb)), 0, 1);
}

export function harmonicSample(amps: number[], t: number, f0 = 440): number {
  let sum = 0;
  for (let k = 0; k < amps.length; k += 1) {
    sum += amps[k] * Math.sin(2 * Math.PI * (k + 1) * f0 * t);
  }
  return sum;
}

export function aliasFrequency(f: number, fs: number): number {
  if (fs <= EPS) return 0;
  return Math.abs(f - Math.round(f / fs) * fs);
}

export function isAliasing(fs: number, fMax: number): boolean {
  return fs < 2 * fMax;
}

/** Whittaker–Shannon sinc 插值重建：x(t) = Σ x[n]·sinc(t·fs − n)。 */
export function sincReconstruct(values: number[], fs: number, t: number, span = 12): number {
  if (fs <= EPS || values.length === 0) return 0;
  const center = t * fs;
  const start = Math.max(0, Math.floor(center) - span);
  const end = Math.min(values.length - 1, Math.ceil(center) + span);
  let sum = 0;
  for (let n = start; n <= end; n += 1) sum += values[n] * sinc(center - n);
  return sum;
}

/** Butterworth 低通幅度响应 |H(f)| = 1/√(1+(f/fc)^{2n})，用于先滤后采链路的真实同步衰减。 */
export function butterworthGain(f: number, fc: number, order = 4): number {
  if (fc <= EPS) return 0;
  if (f <= 0) return 1;
  return 1 / Math.sqrt(1 + Math.pow(f / fc, 2 * order));
}

/** 把任意频率集合摆到 base 的整数次谐波上，用单个 PeriodicWave 同时发声。 */
export function partialsAt(freqs: number[], amps: number[], base: number): number[] {
  const indices = freqs.map((f) => Math.round(f / base));
  const size = Math.max(1, ...indices);
  const arr = new Array<number>(size).fill(0);
  indices.forEach((idx, i) => {
    if (idx >= 1 && idx <= size) {
      // 折返到同一槽位的分量累加夹紧，绝不静默覆盖前一个分量
      arr[idx - 1] = Math.min(1, arr[idx - 1] + Math.max(0, amps[i] ?? 0));
    }
  });
  return arr;
}

/* ── CH2 · AM / FM 抗噪与门限效应 ───────────────────────── */

export interface FmLink {
  bandwidthKhz: number;
  snrInDb: number;
  idealOutDb: number;
  snrOutDb: number;
  penaltyDb: number;
  isBelowThreshold: boolean;
}

export function amBandwidthKhz(fmKhz: number): number {
  return 2 * fmKhz;
}

export function amOutputSnrDb(gammaDb: number): number {
  return gammaDb - 10 * safeLog10(3);
}

export function carsonBandwidthKhz(beta: number, fmKhz: number): number {
  return 2 * (beta + 1) * fmKhz;
}

/**
 * FM 链路信噪比。门限以上的增益式为教科书闭式解；
 * 跌破门限后的 penalty 项是「教学经验门限模型」，用于呈现断崖趋势，并非精确闭式公式。
 */
export function fmLink(beta: number, fmKhz: number, gammaDb: number): FmLink {
  const b = clamp(beta, 0.1, 20);
  const bandwidthKhz = carsonBandwidthKhz(b, fmKhz);
  const snrInDb = gammaDb - 10 * safeLog10(2 * (b + 1));
  const idealOutDb = gammaDb + 10 * safeLog10(1.5 * b * b);
  const isBelowThreshold = snrInDb < 10;
  const penaltyDb = isBelowThreshold ? 4.5 * Math.pow(10 - snrInDb, 1.35) : 0;
  const snrOutDb = isBelowThreshold ? Math.max(-10, idealOutDb - penaltyDb) : idealOutDb;
  return { bandwidthKhz, snrInDb, idealOutDb, snrOutDb, penaltyDb, isBelowThreshold };
}

/* ── CH3 · 部分响应脉冲与连续相位 PSD ───────────────────── */

export function sinc(x: number): number {
  if (Math.abs(x) < EPS) return 1;
  const px = Math.PI * x;
  return Math.sin(px) / px;
}

export function raisedCosine(tOverT: number, alpha: number): number {
  const a = clamp(alpha, 0, 1);
  const denom = 1 - Math.pow(2 * a * tOverT, 2);
  // t/T = ±1/(2α) 是可去奇点，极限为 (π/4)·sinc(1/(2α))
  if (Math.abs(denom) < 1e-6) {
    return a <= EPS ? 1 : (Math.PI / 4) * sinc(1 / (2 * a));
  }
  return sinc(tOverT) * (Math.cos(Math.PI * a * tOverT) / denom);
}

export function partialResponsePulse(tOverT: number): number {
  return sinc(tOverT) + sinc(tOverT - 1);
}

export function raisedCosineBandwidth(alpha: number): number {
  return (1 + clamp(alpha, 0, 1)) / 2;
}

/** 5 级 LFSR 伪随机双极性序列（周期 31），确定性可复现，供眼图折叠叠加。 */
export function prbsBipolar(length: number, seed = 0x15): number[] {
  let reg = (seed & 0x1f) || 1;
  const out: number[] = [];
  for (let i = 0; i < length; i += 1) {
    out.push(reg & 1 ? 1 : -1);
    const feedback = ((reg >> 4) ^ (reg >> 2)) & 1;
    reg = ((reg << 1) | feedback) & 0x1f;
  }
  return out;
}

/**
 * 眼图垂直张开度：把判决时刻的样值按最近理想电平分组，
 * 取相邻电平组之间的最小间隙，再用电平间距归一化到 [0,1]。
 */
export function eyeHeight(values: number[], levels: number[]): number {
  if (values.length === 0 || levels.length < 2) return 0;
  const rails = [...levels].sort((a, b) => a - b);
  const spacing = rails[1] - rails[0];
  if (spacing <= EPS) return 0;
  const groups: number[][] = rails.map(() => []);
  for (const v of values) {
    if (!Number.isFinite(v)) return 0;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < rails.length; i += 1) {
      const d = Math.abs(v - rails[i]);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    groups[best].push(v);
  }
  let minGap = Infinity;
  for (let i = 0; i < groups.length - 1; i += 1) {
    const lower = groups[i];
    const upper = groups[i + 1];
    if (lower.length === 0 || upper.length === 0) continue;
    const gap = Math.min(...upper) - Math.max(...lower);
    if (gap < minGap) minGap = gap;
  }
  if (!Number.isFinite(minGap)) return 0;
  return clamp(minGap / spacing, 0, 1);
}

export function qpskPsd(u: number): number {
  const s = sinc(2 * u);
  return 2 * s * s;
}

export function mskPsd(u: number): number {
  const denom = 1 - 16 * u * u;
  // u = ±0.25 处 0/0 可去奇点，精确极限为 1.0
  if (Math.abs(denom) < 1e-6) return 1;
  const ratio = Math.cos(2 * Math.PI * u) / denom;
  return (16 / (Math.PI * Math.PI)) * ratio * ratio;
}

export type ModulationKind = 'qpsk' | 'msk';

export function psdOf(kind: ModulationKind, u: number): number {
  return kind === 'qpsk' ? qpskPsd(u) : mskPsd(u);
}

export function psdRelativeDb(kind: ModulationKind, u: number, floorDb = -60): number {
  const peak = kind === 'qpsk' ? 2 : 16 / (Math.PI * Math.PI);
  return Math.max(floorDb, 10 * safeLog10(psdOf(kind, u) / peak));
}

/* 实系数 radix-2 FFT（原地迭代），供 CPFSK 数值谱估计使用 */
function fftInPlace(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let curR = 1;
      let curI = 0;
      for (let k = 0; k < len / 2; k += 1) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + len / 2] * curR - im[i + k + len / 2] * curI;
        const vi = re[i + k + len / 2] * curI + im[i + k + len / 2] * curR;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const nextR = curR * wr - curI * wi;
        curI = curR * wi + curI * wr;
        curR = nextR;
      }
    }
  }
}

const CPFSK_OVERSAMPLE = 8;
const CPFSK_SEGMENTS = 24;
const CPFSK_FFT_SIZE = 2048;
const cpfskCache = new Map<number, Float64Array>();

function computeCpfskSpectrum(h: number): Float64Array {
  const size = CPFSK_FFT_SIZE;
  const acc = new Float64Array(size / 2 + 1);
  const bitsPerSegment = size / CPFSK_OVERSAMPLE;
  let seed = 0x2f6e2b1;
  const nextBit = (): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed >>> 16) & 1 ? 1 : -1;
  };
  let phase = 0;
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let seg = 0; seg < CPFSK_SEGMENTS; seg += 1) {
    let idx = 0;
    for (let b = 0; b < bitsPerSegment; b += 1) {
      const a = nextBit();
      for (let s = 0; s < CPFSK_OVERSAMPLE; s += 1) {
        const phi = phase + Math.PI * h * a * (s / CPFSK_OVERSAMPLE);
        const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * idx) / (size - 1));
        re[idx] = Math.cos(phi) * win;
        im[idx] = Math.sin(phi) * win;
        idx += 1;
      }
      phase += Math.PI * h * a;
      if (phase > Math.PI) phase -= 2 * Math.PI;
      if (phase < -Math.PI) phase += 2 * Math.PI;
    }
    fftInPlace(re, im);
    for (let k = 0; k <= size / 2; k += 1) {
      acc[k] += re[k] * re[k] + im[k] * im[k];
    }
  }
  let peak = 0;
  for (let k = 0; k < acc.length; k += 1) {
    acc[k] /= CPFSK_SEGMENTS;
    if (acc[k] > peak) peak = acc[k];
  }
  if (peak <= 0) return acc.fill(1);
  const scale = 16 / (Math.PI * Math.PI);
  for (let k = 0; k < acc.length; k += 1) acc[k] = (acc[k] / peak) * scale;
  return acc;
}

function cpfskSpectrum(h: number): Float64Array {
  const key = Math.round(h * 100);
  const cached = cpfskCache.get(key);
  if (cached) return cached;
  const spec = computeCpfskSpectrum(key / 100);
  if (cpfskCache.size > 48) {
    const oldest = cpfskCache.keys().next().value;
    if (oldest !== undefined) cpfskCache.delete(oldest);
  }
  cpfskCache.set(key, spec);
  return spec;
}

/** 可调指数 CPFSK 功率谱：h = 0.5 走解析 MSK，其余走加窗周期图数值估计。 */
export function cpfskPsd(u: number, h: number): number {
  if (Math.abs(h - 0.5) < 1e-6) return mskPsd(u);
  const spec = cpfskSpectrum(h);
  const binFloat = Math.abs(u) * (CPFSK_FFT_SIZE / CPFSK_OVERSAMPLE);
  const maxBin = spec.length - 1;
  if (binFloat >= maxBin) return spec[maxBin];
  const lo = Math.floor(binFloat);
  const frac = binFloat - lo;
  return spec[lo] * (1 - frac) + spec[lo + 1] * frac;
}

/** 全局峰值常量：computeCpfskSpectrum 已把谱缩放到该峰值，不能用 u=0 处做基准。 */
export const CPFSK_GLOBAL_PEAK = 16 / (Math.PI * Math.PI);

export function cpfskRelativeDb(u: number, h: number, floorDb = -60): number {
  return Math.max(floorDb, 10 * safeLog10(cpfskPsd(u, h) / CPFSK_GLOBAL_PEAK));
}

/** 相干 CPFSK 两频率分量的相关系数 rho(h) = sinc(2h)。 */
export function cpfskCorrelation(h: number): number {
  return sinc(2 * h);
}

/** 正交只发生在 rho 的零点 h = 0.5, 1.0, 1.5…；h = 0.7 并不正交。 */
export function isOrthogonal(h: number): boolean {
  return h >= 0.45 && Math.abs(cpfskCorrelation(h)) < 0.08;
}

/** 邻道红区 u ∈ [uStart, uEnd] 内的最大相对泄漏（dB）。 */
export function maxAdjacentLeakDb(
  kind: ModulationKind,
  h = 0.5,
  uStart = 1.35,
  uEnd = 3,
  step = 0.005,
): number {
  let worst = -Infinity;
  for (let u = uStart; u <= uEnd + 1e-9; u += step) {
    const db = kind === 'qpsk' ? psdRelativeDb('qpsk', u) : cpfskRelativeDb(u, h);
    if (db > worst) worst = db;
  }
  return Number.isFinite(worst) ? worst : -60;
}

/** 主瓣半宽：谱首次跌破 -35 dB 的归一化频率，用于「最小」频移的带宽预算判据。 */
export function mainlobeHalfWidth(h: number): number {
  // 主瓣半宽 = 第一个真实零点：局部极小，且此后不再回到主瓣电平
  // （h→1 时主瓣会分裂成双峰，中间的凹口不是主瓣边缘）
  const step = 0.01;
  const peak = cpfskRelativeDb(0, h);
  const gate = peak - 12;
  const staysDown = (u: number): boolean => {
    for (let d = step; d <= 0.6 + 1e-9; d += step) {
      if (cpfskRelativeDb(u + d, h) > gate) return false;
    }
    return true;
  };
  let prev = cpfskRelativeDb(0.02, h);
  let cur = cpfskRelativeDb(0.02 + step, h);
  for (let u = 0.02 + step; u <= 2.5; u += step) {
    const next = cpfskRelativeDb(u + step, h);
    if (cur <= prev && cur < next && cur < gate && staysDown(u)) return u;
    prev = cur;
    cur = next;
  }
  return 2.5;
}

export interface SequencePsd {
  /** 相对全局峰值的 dB 谱（归一化频率 u = f·Tb） */
  relativeDb: (u: number) => number;
  /** 邻道红区 u ≥ uStart 内的最大泄漏 dB */
  maxAdjacentDb: number;
  /** 最大泄漏所在的真实归一化频率 */
  peakU: number;
  /** 相位反转（≈180°）次数 */
  reversals: number;
}

const SEQ_R = 8;
const SEQ_N = 2048;
const seqCache = new Map<string, SequencePsd>();

/**
 * 对玩家当前拨动的比特序列做周期延拓调制，再用真实加窗 FFT 求功率谱。
 * 频谱随比特实时变化：无跳变 → 极窄；180° 反转 → 旁瓣猛喷。
 */
export function sequenceModulationPsd(
  bits: number[],
  kind: 'qpsk' | 'msk',
  uStart = 1.35,
  uEnd = 3,
): SequencePsd {
  const seq = bits.length > 0 ? bits : [0];
  const cacheKey = `${kind}:${seq.join('')}`;
  const cached = seqCache.get(cacheKey);
  if (cached) return cached;

  const bitsPerWindow = SEQ_N / SEQ_R;
  const re = new Float64Array(SEQ_N);
  const im = new Float64Array(SEQ_N);
  let phase = 0;
  let reversals = 0;

  if (kind === 'qpsk') {
    const symbols = Math.max(1, Math.floor(seq.length / 2));
    let prev = QPSK_DIBIT_PHASE[seq[0] * 2 + (seq[1] ?? 0)];
    for (let n = 0; n < SEQ_N; n += 1) {
      const bitPos = (n / SEQ_R) % seq.length;
      const sym = Math.floor(bitPos / 2) % symbols;
      const dibit = seq[sym * 2] * 2 + (seq[sym * 2 + 1] ?? 0);
      const phi = QPSK_DIBIT_PHASE[dibit];
      const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (SEQ_N - 1));
      re[n] = Math.cos(phi) * win;
      im[n] = Math.sin(phi) * win;
    }
    for (let k = 1; k < symbols; k += 1) {
      const a = QPSK_DIBIT_PHASE[seq[(k - 1) * 2] * 2 + (seq[(k - 1) * 2 + 1] ?? 0)];
      const b = QPSK_DIBIT_PHASE[seq[k * 2] * 2 + (seq[k * 2 + 1] ?? 0)];
      if (Math.abs(wrapPhase(b - a)) > 2.5) reversals += 1;
    }
    void prev;
  } else {
    for (let n = 0; n < SEQ_N; n += 1) {
      const bitPos = (n / SEQ_R) % seq.length;
      const k = Math.floor(bitPos);
      const frac = bitPos - k;
      const a = 2 * seq[k] - 1;
      const phi = phase + Math.PI * 0.5 * a * frac;
      const win = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (SEQ_N - 1));
      re[n] = Math.cos(phi) * win;
      im[n] = Math.sin(phi) * win;
      if (frac >= 1 - 1 / SEQ_R) phase += Math.PI * 0.5 * a;
    }
    void bitsPerWindow;
  }

  fftInPlace(re, im);
  // 复基带信号必须保留完整双边谱：k ≤ N/2 为正频，k > N/2 对应负频 k − N
  const db = new Float64Array(SEQ_N);
  let peak = 0;
  for (let k = 0; k < SEQ_N; k += 1) {
    const p = re[k] * re[k] + im[k] * im[k];
    db[k] = p;
    if (p > peak) peak = p;
  }
  if (peak <= 0) peak = 1;
  for (let k = 0; k < SEQ_N; k += 1) {
    db[k] = Math.max(-60, 10 * safeLog10(db[k] / peak));
  }
  const binsPerU = SEQ_N / SEQ_R;
  const relativeDb = (u: number): number => {
    let b = u * binsPerU;
    b = ((b % SEQ_N) + SEQ_N) % SEQ_N;
    const lo = Math.floor(b);
    const f = b - lo;
    const hi = (lo + 1) % SEQ_N;
    return db[lo] * (1 - f) + db[hi] * f;
  };

  // 正负两侧对称红区同时统计最大邻道泄漏
  let maxAdjacentDb = -Infinity;
  let peakU = uStart;
  for (const sign of [1, -1]) {
    for (let u = uStart; u <= uEnd + 1e-9; u += 0.005) {
      const v = relativeDb(sign * u);
      if (v > maxAdjacentDb) {
        maxAdjacentDb = v;
        peakU = sign * u;
      }
    }
  }
  const result: SequencePsd = {
    relativeDb,
    maxAdjacentDb: Number.isFinite(maxAdjacentDb) ? maxAdjacentDb : -60,
    peakU,
    reversals,
  };
  if (seqCache.size > 64) {
    const oldest = seqCache.keys().next().value;
    if (oldest !== undefined) seqCache.delete(oldest);
  }
  seqCache.set(cacheKey, result);
  return result;
}

export interface LeakPeak {
  u: number;
  db: number;
}

/** 邻道红区内真实最大泄漏点（频率与 dB），供亮点精确落在曲线上。 */
export function adjacentLeakPeak(
  kind: ModulationKind,
  h = 0.5,
  uStart = 1.35,
  uEnd = 3,
  step = 0.005,
): LeakPeak {
  let best: LeakPeak = { u: uStart, db: -Infinity };
  for (let u = uStart; u <= uEnd + 1e-9; u += step) {
    const db = kind === 'qpsk' ? psdRelativeDb('qpsk', u) : cpfskRelativeDb(u, h);
    if (db > best.db) best = { u, db };
  }
  return Number.isFinite(best.db) ? best : { u: uStart, db: -60 };
}

export function mskPhaseAt(bits: number[], tOverTb: number, h = 0.5): number {
  const n = bits.length;
  if (n === 0) return 0;
  const clamped = clamp(tOverTb, 0, n);
  const k = Math.min(Math.floor(clamped), n - 1);
  let phase = 0;
  for (let i = 0; i < k; i += 1) phase += Math.PI * h * (2 * bits[i] - 1);
  const frac = clamped - k;
  return phase + Math.PI * h * (2 * bits[k] - 1) * frac;
}

const QPSK_DIBIT_PHASE = [Math.PI / 4, (3 * Math.PI) / 4, -Math.PI / 4, (-3 * Math.PI) / 4];

export function qpskPhaseAt(bits: number[], tOverTb: number): number {
  const symbols = Math.floor(bits.length / 2);
  if (symbols === 0) return 0;
  const clamped = clamp(tOverTb, 0, symbols * 2);
  const k = Math.min(Math.floor(clamped / 2), symbols - 1);
  const dibit = bits[2 * k] * 2 + bits[2 * k + 1];
  return QPSK_DIBIT_PHASE[dibit];
}

export function wrapPhase(phi: number): number {
  let p = phi;
  while (p > Math.PI) p -= 2 * Math.PI;
  while (p < -Math.PI) p += 2 * Math.PI;
  return p;
}

/* ── CH4 · 汉明距离与汉明(7,4) ──────────────────────────── */

export type Bit = 0 | 1;

export function hammingDistance(a: number[], b: number[]): number {
  const n = Math.min(a.length, b.length);
  let d = 0;
  for (let i = 0; i < n; i += 1) if (a[i] !== b[i]) d += 1;
  return d + Math.abs(a.length - b.length);
}

export function errorCorrectionCapability(dMin: number): number {
  return Math.floor((dMin - 1) / 2);
}

export function encodeHamming74(data: number[]): Bit[] {
  const d1 = data[0] ? 1 : 0;
  const d2 = data[1] ? 1 : 0;
  const d3 = data[2] ? 1 : 0;
  const d4 = data[3] ? 1 : 0;
  const p1 = (d1 ^ d2 ^ d4) as Bit;
  const p2 = (d1 ^ d3 ^ d4) as Bit;
  const p4 = (d2 ^ d3 ^ d4) as Bit;
  return [p1, p2, d1 as Bit, p4, d2 as Bit, d3 as Bit, d4 as Bit];
}

export interface HammingDecodeResult {
  syndrome: [number, number, number];
  syndromeValue: number;
  errorPos1Based: number;
  corrected: Bit[];
  data: Bit[];
  hadError: boolean;
}

export function decodeHamming74(received: number[]): HammingDecodeResult {
  const r: Bit[] = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 7; i += 1) r[i] = received[i] ? 1 : 0;
  const s1 = r[0] ^ r[2] ^ r[4] ^ r[6];
  const s2 = r[1] ^ r[2] ^ r[5] ^ r[6];
  const s4 = r[3] ^ r[4] ^ r[5] ^ r[6];
  const errorPos1Based = s4 * 4 + s2 * 2 + s1;
  const corrected = [...r];
  if (errorPos1Based >= 1 && errorPos1Based <= 7) {
    corrected[errorPos1Based - 1] = (corrected[errorPos1Based - 1] ^ 1) as Bit;
  }
  return {
    syndrome: [s4, s2, s1],
    syndromeValue: errorPos1Based,
    errorPos1Based,
    corrected,
    data: [corrected[2], corrected[4], corrected[5], corrected[6]],
    hadError: errorPos1Based !== 0,
  };
}

export const PARITY_CIRCLES: number[][] = [
  [1, 3, 5, 7],
  [2, 3, 6, 7],
  [4, 5, 6, 7],
];

/** 3-bit 立方体演示码集：d=1 全 8 点、d=2 偶校验 4 点、d=3 重复码 {000,111}。 */
export function cubeCodewords(dMin: 1 | 2 | 3): number[][] {
  const all: number[][] = [];
  for (let n = 0; n < 8; n += 1) all.push([(n >> 2) & 1, (n >> 1) & 1, n & 1]);
  if (dMin === 1) return all;
  if (dMin === 2) return all.filter((w) => (w[0] ^ w[1] ^ w[2]) === 0);
  return [
    [0, 0, 0],
    [1, 1, 1],
  ];
}

export interface NearestResult {
  words: number[][];
  distance: number;
  unique: boolean;
}

export function nearestCodewords(received: number[], set: number[][]): NearestResult {
  let best = Infinity;
  let words: number[][] = [];
  for (const w of set) {
    const d = hammingDistance(received, w);
    if (d < best) {
      best = d;
      words = [w];
    } else if (d === best) {
      words.push(w);
    }
  }
  return { words, distance: best === Infinity ? 0 : best, unique: words.length === 1 };
}

export function minPairwiseDistance(set: number[][]): number {
  let min = Infinity;
  for (let i = 0; i < set.length; i += 1) {
    for (let j = i + 1; j < set.length; j += 1) {
      const d = hammingDistance(set[i], set[j]);
      if (d < min) min = d;
    }
  }
  return Number.isFinite(min) ? min : 0;
}

/* ── CH5 · 信息熵、哈夫曼与香农极限 ─────────────────────── */

export function binaryEntropy(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}

export function sourceEntropy(probs: number[]): number {
  let h = 0;
  for (const p of probs) {
    if (p > 0 && p < 1) h -= p * Math.log2(p);
  }
  return h;
}

export interface HuffmanResult {
  codes: string[];
  lengths: number[];
  avgLength: number;
}

export function huffmanAvgLength(probs: number[]): HuffmanResult {
  const n = probs.length;
  const codes: string[] = new Array(n).fill('');
  if (n === 0) return { codes, lengths: [], avgLength: 0 };
  if (n === 1) return { codes: ['0'], lengths: [1], avgLength: 1 };

  interface Node {
    weight: number;
    members: number[];
  }
  const nodes: Node[] = probs.map((p, i) => ({ weight: Math.max(p, 0), members: [i] }));
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.weight - b.weight);
    const left = nodes.shift() as Node;
    const right = nodes.shift() as Node;
    for (const i of left.members) codes[i] = `0${codes[i]}`;
    for (const i of right.members) codes[i] = `1${codes[i]}`;
    nodes.push({ weight: left.weight + right.weight, members: [...left.members, ...right.members] });
  }
  const lengths = codes.map((c) => c.length);
  let avg = 0;
  for (let i = 0; i < n; i += 1) avg += probs[i] * lengths[i];
  return { codes, lengths, avgLength: avg };
}

export function shannonCapacity(bandwidth: number, snrLinear: number): number {
  if (bandwidth <= 0) return 0;
  return bandwidth * Math.log2(1 + Math.max(snrLinear, 0));
}

export function shannonCapacityFromPower(bandwidth: number, power: number, n0: number): number {
  if (bandwidth <= 0 || n0 <= 0) return 0;
  return shannonCapacity(bandwidth, power / (n0 * bandwidth));
}

export function capacityAsymptote(power: number, n0: number): number {
  if (n0 <= 0) return 0;
  return power / (n0 * Math.LN2);
}

export const SHANNON_EBN0_LIMIT_DB = 10 * Math.log10(Math.LN2);