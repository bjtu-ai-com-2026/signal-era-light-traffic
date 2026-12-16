import { describe, expect, it } from 'vitest';
import {
  adjacentLeakPeak,
  aliasFrequency,
  amOutputSnrDb,
  binaryEntropy,
  butterworthGain,
  capacityAsymptote,
  carsonBandwidthKhz,
  cosineSimilarity,
  cpfskCorrelation,
  cpfskPsd,
  cpfskRelativeDb,
  cubeCodewords,
  decodeHamming74,
  encodeHamming74,
  errorCorrectionCapability,
  eyeHeight,
  fmLink,
  hammingDistance,
  huffmanAvgLength,
  isAliasing,
  isOrthogonal,
  mainlobeHalfWidth,
  maxAdjacentLeakDb,
  mskPsd,
  mskPhaseAt,
  minPairwiseDistance,
  nearestCodewords,
  partialResponsePulse,
  partialsAt,
  prbsBipolar,
  psdRelativeDb,
  qpskPhaseAt,
  qpskPsd,
  raisedCosine,
  raisedCosineBandwidth,
  shannonCapacity,
  shannonCapacityFromPower,
  sinc,
  sequenceModulationPsd,
  sincReconstruct,
  sourceEntropy,
  wrapPhase,
} from '../dsp';

const close = (a: number, b: number, tol = 1e-6): void => {
  expect(Math.abs(a - b)).toBeLessThan(tol);
};

describe('T1 · 谐波余弦相似度', () => {
  it('自身相似度为 1，正交谐波为 0', () => {
    close(cosineSimilarity([1, 0.5, 0, 0, 0], [1, 0.5, 0, 0, 0]), 1);
    close(cosineSimilarity([1, 0.5, 0, 0, 0], [0, 0, 1, 0, 0]), 0);
  });

  it('全零向量不产生 NaN', () => {
    expect(cosineSimilarity([0, 0, 0, 0, 0], [0, 0, 0, 0, 0])).toBe(0);
    expect(cosineSimilarity([0, 0, 0, 0, 0], [1, 0, 0, 0, 0])).toBe(0);
  });
});

describe('T2 · 奈奎斯特混叠', () => {
  it('fs=1000 时 800 Hz 折叠为 200 Hz', () => {
    close(aliasFrequency(800, 1000), 200);
    expect(isAliasing(1000, 800)).toBe(true);
  });

  it('fs=1800 时 800 Hz 保持原频', () => {
    close(aliasFrequency(800, 1800), 800);
    expect(isAliasing(1800, 800)).toBe(false);
  });

  it('极端采样率不爆炸', () => {
    expect(Number.isFinite(aliasFrequency(800, 400))).toBe(true);
    expect(aliasFrequency(800, 0)).toBe(0);
  });

  it('sinc 重建在过采样时贴合原信号，欠采样时偏离', () => {
    const f = 800;
    const lead = 16;
    const signal = (t: number): number => Math.sin(2 * Math.PI * f * t);
    const build = (fs: number): number[] => {
      const n = Math.ceil(0.01 * fs) + 2 * lead;
      return Array.from({ length: n + 1 }, (_, k) => signal((k - lead) / fs));
    };
    const errAt = (fs: number): number => {
      const values = build(fs);
      let err = 0;
      for (let i = 1; i < 60; i += 1) {
        const t = i / 12000;
        err = Math.max(err, Math.abs(sincReconstruct(values, fs, t + lead / fs) - signal(t)));
      }
      return err;
    };

    expect(errAt(3200)).toBeLessThan(0.01);
    expect(errAt(1000)).toBeGreaterThan(0.3);
    expect(Number.isFinite(sincReconstruct([], 1000, 0.1))).toBe(true);
  });
});

describe('V2.2 · 比特序列实时 FFT 频谱与 180° 旁瓣喷溅', () => {
  it('全 0 序列无跳变，邻道泄漏极低', () => {
    const clean = sequenceModulationPsd([0, 0, 0, 0, 0, 0, 0, 0], 'qpsk');
    expect(clean.reversals).toBe(0);
    expect(clean.maxAdjacentDb).toBeLessThan(-30);
  });

  it('含 180° 反转的 QPSK 序列，邻道泄漏明显高于无跳变序列与 MSK', () => {
    const crash = sequenceModulationPsd([0, 0, 1, 1, 0, 0, 1, 1], 'qpsk');
    const clean = sequenceModulationPsd([0, 0, 0, 0, 0, 0, 0, 0], 'qpsk');
    const msk = sequenceModulationPsd([0, 0, 1, 1, 0, 0, 1, 1], 'msk');
    expect(crash.reversals).toBeGreaterThan(0);
    expect(crash.maxAdjacentDb).toBeGreaterThan(clean.maxAdjacentDb + 6);
    expect(crash.maxAdjacentDb).toBeGreaterThan(msk.maxAdjacentDb + 6);
  });

  it('同一比特切到连续相位后旁瓣塌陷，红区告警熄灭', () => {
    const bits = [0, 0, 1, 1, 0, 0, 1, 1];
    const a = sequenceModulationPsd(bits, 'qpsk');
    const b = sequenceModulationPsd(bits, 'msk');
    expect(a.maxAdjacentDb).toBeGreaterThan(-25);
    expect(b.maxAdjacentDb).toBeLessThan(-25);
    expect(b.reversals).toBe(0);
  });

  it('全 0 与全 1 的 MSK 谱严格互为镜像，两侧邻道泄漏一致', () => {
    const zeros = sequenceModulationPsd([0, 0, 0, 0, 0, 0, 0, 0], 'msk');
    const ones = sequenceModulationPsd([1, 1, 1, 1, 1, 1, 1, 1], 'msk');
    for (let u = 0.05; u <= 3; u += 0.05) {
      expect(Math.abs(zeros.relativeDb(-u) - ones.relativeDb(u))).toBeLessThan(1e-6);
      expect(Math.abs(zeros.relativeDb(u) - ones.relativeDb(-u))).toBeLessThan(1e-6);
    }
    close(zeros.maxAdjacentDb, ones.maxAdjacentDb, 1e-6);
    // 负频侧必须真实存在能量，而不是被 abs(u) 镜像伪造
    expect(zeros.relativeDb(-0.25)).toBeGreaterThan(zeros.relativeDb(0.25) + 10);
    expect(ones.relativeDb(0.25)).toBeGreaterThan(ones.relativeDb(-0.25) + 10);
  });

  it('谱值有限、峰值归零、亮点落在红区内', () => {
    const spec = sequenceModulationPsd([1, 0, 1, 1, 0, 1, 0, 0], 'msk');
    expect(spec.relativeDb(0)).toBeLessThanOrEqual(0.01);
    for (let u = 0; u <= 3; u += 0.05) {
      expect(Number.isFinite(spec.relativeDb(u))).toBe(true);
      expect(spec.relativeDb(u)).toBeLessThanOrEqual(0.01);
    }
    expect(Math.abs(spec.peakU)).toBeGreaterThanOrEqual(1.35);
  });
});

describe('V2.2 · partialsAt 折返碰撞必须累加不覆盖', () => {
  it('两个分量折返到同一槽位时累加夹紧', () => {
    const arr = partialsAt([200, 200], [0.4, 0.5], 200);
    close(arr[0], 0.9);
    const clamped = partialsAt([200, 200], [0.8, 0.7], 200);
    close(clamped[0], 1);
  });
});

describe('V2.2 · 恰好 2 倍采样的零点陷阱（严格大于）', () => {
  const F = 800;
  const WIN = 8 / F;
  const LEAD = 14;
  const build = (fs: number): { values: number[]; peak: number } => {
    const src = (t: number): number => Math.sin(2 * Math.PI * F * t);
    const count = Math.ceil(WIN * fs) + LEAD * 2;
    const values = Array.from({ length: count + 1 }, (_, k) => src((k - LEAD) / fs));
    let peak = 0;
    for (const v of values) peak = Math.max(peak, Math.abs(v));
    return { values, peak };
  };
  const rmse = (fs: number): number => {
    const { values } = build(fs);
    const src = (t: number): number => Math.sin(2 * Math.PI * F * t);
    let se = 0;
    const n = 240;
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n) * WIN;
      const d = sincReconstruct(values, fs, t + LEAD / fs) - src(t);
      se += d * d;
    }
    return Math.sqrt(se / (n + 1));
  };

  it('fs = 1600 时所有采样点都落在零点上，重建误差极大', () => {
    const { peak } = build(1600);
    expect(peak).toBeLessThan(1e-9);
    expect(rmse(1600)).toBeGreaterThan(0.6);
    expect(isAliasing(1600, F)).toBe(false);
  });

  it('必须严格大于 2 倍且 rmse 足够小才算重建成功', () => {
    const pass = (fs: number): boolean => fs > 2 * F && rmse(fs) < 0.12;
    expect(pass(1600)).toBe(false);
    expect(pass(1580)).toBe(false);
    // 贴近临界时截断 sinc 收敛很慢，必须留出真实工程余量
    expect(pass(1620)).toBe(false);
    expect(pass(1700)).toBe(true);
    expect(pass(2400)).toBe(true);
  });
});

describe('V2 · 先滤后采链路的真实低通衰减', () => {
  it('截止点为 -3dB，通带近 1，阻带单调衰减', () => {
    close(butterworthGain(1000, 1000), Math.SQRT1_2, 1e-9);
    expect(butterworthGain(100, 1000)).toBeGreaterThan(0.999);
    expect(butterworthGain(4000, 1000)).toBeLessThan(0.01);
    let prev = 1;
    for (let f = 100; f <= 6000; f += 100) {
      const g = butterworthGain(f, 1400);
      expect(g).toBeLessThanOrEqual(prev + 1e-9);
      prev = g;
    }
    expect(butterworthGain(1000, 0)).toBe(0);
    expect(butterworthGain(0, 1000)).toBe(1);
  });

  it('存在干净的滤波窗口：保住 1200 Hz 又压掉 2200 Hz 尖啸', () => {
    const clean = [];
    for (let fc = 800; fc <= 2200; fc += 10) {
      if (butterworthGain(1200, fc) >= 0.8 && butterworthGain(2200, fc) <= 0.25) clean.push(fc);
    }
    expect(clean.length).toBeGreaterThan(10);
    expect(Math.min(...clean)).toBeGreaterThan(1200);
    expect(Math.max(...clean)).toBeLessThan(2200);
  });

  it('partialsAt 把频率精确摆到整数次谐波槽位', () => {
    const arr = partialsAt([400, 1200, 2200], [0.9, 0.7, 0.2], 200);
    expect(arr.length).toBe(11);
    close(arr[1], 0.9);
    close(arr[5], 0.7);
    close(arr[10], 0.2);
    close(arr[0], 0);
    expect(partialsAt([0], [1], 200).every((v) => v === 0)).toBe(true);
  });
});

describe('T3 · 卡森带宽与 FM 增益', () => {
  const link = fmLink(5, 15, 22);

  it('B_FM = 180 kHz', () => {
    close(carsonBandwidthKhz(5, 15), 180);
    close(link.bandwidthKhz, 180);
  });

  it('输入 SNR ≈ 11.21 dB 且高于门限', () => {
    close(link.snrInDb, 11.208, 0.01);
    expect(link.isBelowThreshold).toBe(false);
  });

  it('输出 SNR ≈ 37.74 dB，比 AM 高约 20.5 dB', () => {
    close(link.snrOutDb, 37.74, 0.01);
    close(amOutputSnrDb(22), 17.229, 0.01);
    close(link.snrOutDb - amOutputSnrDb(22), 20.51, 0.02);
  });
});

describe('T4 · FM 门限悬崖', () => {
  const link = fmLink(8, 15, 22);

  it('β=8 时输入 SNR ≈ 9.45 dB 跌破门限', () => {
    close(link.snrInDb, 9.447, 0.01);
    expect(link.isBelowThreshold).toBe(true);
  });

  it('崩溃模型使输出显著低于理想公式值', () => {
    expect(link.penaltyDb).toBeGreaterThan(1);
    expect(link.snrOutDb).toBeLessThan(link.idealOutDb - 1);
    expect(link.snrOutDb).toBeGreaterThanOrEqual(-10);
  });

  it('输出永不为 NaN / Infinity', () => {
    for (let beta = 0.5; beta <= 8; beta += 0.25) {
      const l = fmLink(beta, 15, 5);
      expect(Number.isFinite(l.snrOutDb)).toBe(true);
    }
  });
});

describe('T5 · 部分响应 1+D 抽样点', () => {
  it('h(0)=h(1)=1，其余整数倍为 0', () => {
    close(partialResponsePulse(0), 1);
    close(partialResponsePulse(1), 1);
    close(partialResponsePulse(2), 0);
    close(partialResponsePulse(-1), 0);
    close(partialResponsePulse(5), 0);
  });

  it('sinc 与升余弦奇点受保护', () => {
    expect(sinc(0)).toBe(1);
    expect(Number.isFinite(raisedCosine(0.5, 1))).toBe(true);
    close(raisedCosine(0.5, 1), (Math.PI / 4) * sinc(0.5), 1e-5);
    expect(Number.isFinite(raisedCosine(0, 0))).toBe(true);
  });
});

describe('T5b · 眼图脉冲与张开度', () => {
  it('PRBS 双极性序列确定、含两种极性', () => {
    const a = prbsBipolar(32);
    const b = prbsBipolar(32);
    expect(a).toEqual(b);
    expect(a.length).toBe(32);
    expect(a.every((v) => v === 1 || v === -1)).toBe(true);
    expect(a.filter((v) => v === 1).length).toBeGreaterThan(8);
    expect(a.filter((v) => v === -1).length).toBeGreaterThan(8);
  });

  it('双二进制卷积在整数抽样点严格给出 3 电平 a_k + a_{k-1}', () => {
    const bits = prbsBipolar(24);
    for (let k = 1; k < 20; k += 1) {
      let sum = 0;
      for (let j = 0; j < bits.length; j += 1) sum += bits[j] * partialResponsePulse(k - j);
      expect(Math.abs(sum - (bits[k] + bits[k - 1]))).toBeLessThan(1e-6);
      expect([-2, 0, 2]).toContain(Math.round(sum));
    }
  });

  it('升余弦带宽 (1+α)/2T，部分响应死锁 1/2T', () => {
    close(raisedCosineBandwidth(0), 0.5);
    close(raisedCosineBandwidth(0.5), 0.75);
    close(raisedCosineBandwidth(1), 1);
  });

  it('理想电平样值张开度为 1，被 ISI 挤压后变小', () => {
    close(eyeHeight([-1, -1, 1, 1], [-1, 1]), 1);
    close(eyeHeight([-0.4, 0.4], [-1, 1]), 0.4);
    close(eyeHeight([-2, 0, 2], [-2, 0, 2]), 1);
    expect(eyeHeight([], [-1, 1])).toBe(0);
    expect(eyeHeight([1], [-1, 1])).toBe(0);
    expect(eyeHeight([NaN, 1], [-1, 1])).toBe(0);
    expect(eyeHeight([1, 1], [1, 1])).toBe(0);
  });

  it('理想低通拖尾按 1/t 衰减，部分响应按 1/t² 更快收敛', () => {
    const idealTail = Math.abs(sinc(10.5));
    const prTail = Math.abs(partialResponsePulse(10.5));
    expect(prTail).toBeLessThan(idealTail / 5);
  });
});

describe('T6 · MSK 奇点防护', () => {
  it('P(0) ≈ 1.6211', () => {
    close(mskPsd(0), 16 / (Math.PI * Math.PI), 1e-9);
    close(mskPsd(0), 1.6211, 1e-4);
  });

  it('u = ±0.25 精确返回 1.0', () => {
    expect(mskPsd(0.25)).toBe(1);
    expect(mskPsd(-0.25)).toBe(1);
  });

  it('QPSK 峰值为 2.0', () => {
    close(qpskPsd(0), 2);
  });
});

describe('T7 · MSK vs QPSK 邻道压制', () => {
  const mskLeak = maxAdjacentLeakDb('msk', 0.5);
  const qpskLeak = maxAdjacentLeakDb('qpsk');

  it('MSK 在 u ≥ 1.35 的最大泄漏 ≤ -25 dB', () => {
    expect(mskLeak).toBeLessThanOrEqual(-25);
    expect(mskLeak).toBeGreaterThan(-35);
  });

  it('QPSK 旁瓣显著高于 MSK', () => {
    expect(qpskLeak).toBeGreaterThan(mskLeak + 6);
    expect(qpskLeak).toBeGreaterThan(-25);
  });

  it('u = 1.5 处 MSK 约 -30.9 dB', () => {
    close(psdRelativeDb('msk', 1.5), -30.88, 0.1);
  });

  it('h = 0.5 走解析式，h ≠ 0.5 数值谱有限且非负', () => {
    expect(cpfskPsd(0.25, 0.5)).toBe(1);
    for (const h of [0.25, 0.35, 0.7, 1]) {
      const v = cpfskPsd(1.5, h);
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
    }
    expect(isOrthogonal(0.5)).toBe(true);
    expect(isOrthogonal(0.35)).toBe(false);
  });
});

describe('V2 · 相干 CPFSK 正交性与相对 dB 归一化', () => {
  it('rho(h) = sinc(2h)', () => {
    close(cpfskCorrelation(0.5), 0, 1e-9);
    close(cpfskCorrelation(0.25), sinc(0.5), 1e-9);
    close(cpfskCorrelation(0.7), sinc(1.4), 1e-9);
  });

  it('只有 h = 0.5 / 1.0 是正交零点，h = 0.7 不正交', () => {
    expect(isOrthogonal(0.5)).toBe(true);
    expect(isOrthogonal(0.7)).toBe(false);
    expect(isOrthogonal(1.0)).toBe(true);
    expect(isOrthogonal(0.35)).toBe(false);
    expect(isOrthogonal(0.6)).toBe(false);
  });

  it('h = 0.9 零频凹谷不再飙出正 dB', () => {
    for (let u = 0; u <= 3; u += 0.01) {
      expect(cpfskRelativeDb(u, 0.9)).toBeLessThanOrEqual(0.01);
    }
    for (const h of [0.8, 0.85, 0.95, 1.0]) {
      for (let u = 0; u <= 3; u += 0.05) {
        expect(cpfskRelativeDb(u, h)).toBeLessThanOrEqual(0.01);
      }
    }
  });
});

describe('V2 · 邻道泄漏亮点必须落在真实峰值上', () => {
  it('MSK 与 QPSK 的 uPeak 与 maxAdjacentLeakDb 完全自洽', () => {
    for (const kind of ['qpsk', 'msk'] as const) {
      const peak = adjacentLeakPeak(kind, 0.5);
      const worst = maxAdjacentLeakDb(kind, 0.5);
      expect(peak.u).toBeGreaterThanOrEqual(1.35);
      expect(Math.abs(peak.db - worst)).toBeLessThan(1e-6);
      expect(Number.isFinite(peak.u)).toBe(true);
    }
    const msk = adjacentLeakPeak('msk', 0.5);
    expect(msk.u).toBeGreaterThan(1.35);
    expect(msk.db).toBeLessThanOrEqual(-25);
  });
});

describe('V2 · 「最小」频移由正交 + 主瓣预算共同夹逼', () => {
  it('h=1.0 虽正交但主瓣明显更宽，超出预算', () => {
    const half05 = mainlobeHalfWidth(0.5);
    const half10 = mainlobeHalfWidth(1.0);
    expect(half05).toBeLessThan(1.0);
    expect(half10).toBeGreaterThan(1.0);
    expect(half10).toBeGreaterThan(half05 * 1.3);
    expect(isOrthogonal(0.5)).toBe(true);
    expect(isOrthogonal(1.0)).toBe(true);
  });

  it('只有 h≈0.5 同时满足正交、主瓣预算与邻道抑制', () => {
    const ok: number[] = [];
    for (let h = 0.25; h <= 1.0001; h += 0.01) {
      const hr = Math.round(h * 100) / 100;
      if (
        isOrthogonal(hr) &&
        mainlobeHalfWidth(hr) <= 0.9 &&
        adjacentLeakPeak('msk', hr).db <= -25
      ) {
        ok.push(hr);
      }
    }
    expect(ok.length).toBeGreaterThan(0);
    expect(Math.max(...ok)).toBeLessThan(0.6);
    expect(Math.min(...ok)).toBeGreaterThanOrEqual(0.45);
  });
});

describe('T8 · 汉明(7,4) 全 7 位单错纠错', () => {
  const data = [1, 0, 1, 1];
  const codeword = encodeHamming74(data);

  it('编码结果为 [0,1,1,0,0,1,1]', () => {
    expect(codeword).toEqual([0, 1, 1, 0, 0, 1, 1]);
  });

  it('位 1..7 任意单错均精确定位并无损还原', () => {
    for (let pos = 1; pos <= 7; pos += 1) {
      const received = [...codeword];
      received[pos - 1] ^= 1;
      const result = decodeHamming74(received);
      expect(result.errorPos1Based).toBe(pos);
      expect(result.corrected).toEqual(codeword);
      expect(result.data).toEqual(data);
    }
  });

  it('无错时伴随式为 0', () => {
    const result = decodeHamming74(codeword);
    expect(result.errorPos1Based).toBe(0);
    expect(result.hadError).toBe(false);
  });

  it('汉明距离与纠错能力', () => {
    expect(hammingDistance([1, 0, 1, 1], [1, 1, 1, 0])).toBe(2);
    expect(errorCorrectionCapability(3)).toBe(1);
    expect(errorCorrectionCapability(5)).toBe(2);
  });
});

describe('MSK 连续相位不得折返（阶段三回归）', () => {
  it('连续 4 个 1 的 MSK 相位单调增长至 2π，绝不卷绕', () => {
    const bits = [1, 1, 1, 1];
    let prev = -Infinity;
    for (let i = 0; i <= 400; i += 1) {
      const phi = mskPhaseAt(bits, (i / 400) * bits.length, 0.5);
      expect(phi).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = phi;
    }
    close(mskPhaseAt(bits, 4, 0.5), 2 * Math.PI, 1e-9);
    expect(mskPhaseAt(bits, 3, 0.5)).toBeGreaterThan(Math.PI);
    expect(mskPhaseAt(bits, 4, 0.5)).toBeGreaterThan(Math.PI * 1.9);
  });

  it('交替比特时相位在 0 与 π/2 之间连续往返，仍无跳变', () => {
    const bits = [1, 0, 1, 0, 1, 0, 1, 0];
    let prev = mskPhaseAt(bits, 0, 0.5);
    for (let i = 1; i <= 800; i += 1) {
      const phi = mskPhaseAt(bits, (i / 800) * bits.length, 0.5);
      expect(Math.abs(phi - prev)).toBeLessThan(0.02);
      prev = phi;
    }
  });

  it('QPSK 才存在 180° 跳变', () => {
    const bits = [0, 0, 1, 1];
    const before = qpskPhaseAt(bits, 1.999);
    const after = qpskPhaseAt(bits, 2.001);
    expect(Math.abs(wrapPhase(after) - wrapPhase(before))).toBeGreaterThan(1.2);
  });
});

describe('T8b · 立方体码集与最近邻判决', () => {
  it('三档码集的最小码距严格等于 1 / 2 / 3', () => {
    expect(minPairwiseDistance(cubeCodewords(1))).toBe(1);
    expect(minPairwiseDistance(cubeCodewords(2))).toBe(2);
    expect(minPairwiseDistance(cubeCodewords(3))).toBe(3);
    expect(cubeCodewords(1).length).toBe(8);
    expect(cubeCodewords(2).length).toBe(4);
    expect(cubeCodewords(3).length).toBe(2);
  });

  it('纠错能力 t = ⌊(d-1)/2⌋', () => {
    expect(errorCorrectionCapability(1)).toBe(0);
    expect(errorCorrectionCapability(2)).toBe(0);
    expect(errorCorrectionCapability(3)).toBe(1);
  });

  it('d=3 时任意单比特错唯一可纠，d=2 时判决歧义', () => {
    const set3 = cubeCodewords(3);
    for (const legal of set3) {
      for (let b = 0; b < 3; b += 1) {
        const bad = [...legal];
        bad[b] ^= 1;
        const r = nearestCodewords(bad, set3);
        expect(r.unique).toBe(true);
        expect(r.distance).toBe(1);
        expect(r.words[0]).toEqual(legal);
      }
    }
    const ambiguous = nearestCodewords([1, 0, 0], cubeCodewords(2));
    expect(ambiguous.unique).toBe(false);
    expect(ambiguous.words.length).toBe(3);
    const detected = nearestCodewords([1, 0, 0], cubeCodewords(1));
    expect(detected.distance).toBe(0);
  });
});

describe('T9 · 香农熵边界', () => {
  it('p = 0 / 0.5 / 1 分别为 0 / 1 / 0', () => {
    expect(binaryEntropy(0)).toBe(0);
    close(binaryEntropy(0.5), 1);
    expect(binaryEntropy(1)).toBe(0);
  });

  it('哈夫曼平均码长满足 H ≤ L < H + 1', () => {
    for (const probs of [
      [0.5, 0.25, 0.125, 0.125],
      [0.7, 0.1, 0.1, 0.1],
      [0.25, 0.25, 0.25, 0.25],
      [0.97, 0.01, 0.01, 0.01],
    ]) {
      const h = sourceEntropy(probs);
      const { avgLength } = huffmanAvgLength(probs);
      expect(avgLength).toBeGreaterThanOrEqual(h - 1e-9);
      expect(avgLength).toBeLessThan(h + 1);
    }
  });
});

describe('T10 · 香农容量与极限', () => {
  it('B=10, SNR=15 → C = 40', () => {
    close(shannonCapacity(10, 15), 40);
  });

  it('B→∞ 时容量趋于 1/ln2 ≈ 1.4427', () => {
    close(shannonCapacityFromPower(1e6, 1, 1), 1 / Math.LN2, 1e-4);
    close(capacityAsymptote(1, 1), 1.4427, 1e-4);
  });

  it('BOSS 典型可达点 P=28, B=20 → C ≈ 25.26 kbps', () => {
    close(shannonCapacityFromPower(20, 28, 1), 25.26, 0.02);
    expect(shannonCapacityFromPower(20, 28, 1)).toBeGreaterThanOrEqual(24);
  });

  it('零带宽 / 零噪声不产生 NaN', () => {
    expect(shannonCapacity(0, 15)).toBe(0);
    expect(shannonCapacityFromPower(10, 5, 0)).toBe(0);
    expect(Number.isFinite(shannonCapacity(10, 0))).toBe(true);
  });
});

describe('相位连续性与数值防爆', () => {
  it('MSK 相位在比特边界连续', () => {
    const bits = [1, 0, 1, 1, 0, 0, 1, 0];
    for (let k = 1; k < bits.length; k += 1) {
      const before = mskPhaseAt(bits, k - 1e-6);
      const after = mskPhaseAt(bits, k + 1e-6);
      expect(Math.abs(after - before)).toBeLessThan(1e-3);
    }
  });

  it('极端参数扫描全程有限', () => {
    for (let u = -3; u <= 3; u += 0.01) {
      expect(Number.isFinite(mskPsd(u))).toBe(true);
      expect(Number.isFinite(qpskPsd(u))).toBe(true);
      expect(Number.isFinite(psdRelativeDb('msk', u))).toBe(true);
    }
    for (let p = 0; p <= 1; p += 0.01) {
      expect(Number.isFinite(binaryEntropy(p))).toBe(true);
    }
  });
});