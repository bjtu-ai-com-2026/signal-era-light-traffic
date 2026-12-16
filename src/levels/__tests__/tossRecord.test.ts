import { describe, expect, it } from 'vitest';
import { binaryEntropy } from '../../engine/dsp';
import { buildTossRecord, classifyToss } from '../tossRecord';

describe('5-1 历史实验快照独立于当前滑块', () => {
  it('快照冻结当时的 p 与理论熵，后续滑块变化不影响它', () => {
    const results = Array.from({ length: 20 }, (_, i) => (i % 3 === 0 ? 1 : 0));
    const fair = buildTossRecord(0.5, results);
    const biased = buildTossRecord(0.05, results);

    expect(fair.p).toBe(0.5);
    expect(fair.h).toBeCloseTo(1, 9);
    expect(biased.p).toBe(0.05);
    expect(biased.h).toBeCloseTo(binaryEntropy(0.05), 9);
    expect(biased.h).toBeLessThan(0.3);

    const sliderNow = 0.9;
    expect(fair.h).not.toBeCloseTo(binaryEntropy(sliderNow), 3);
    expect(fair.p).toBe(0.5);
    expect(biased.p).toBe(0.05);
  });

  it('结果数组被拷贝，外部改动不污染历史记录', () => {
    const live = [1, 0, 1];
    const rec = buildTossRecord(0.5, live);
    live[0] = 0;
    expect(rec.results[0]).toBe(1);
  });

  it('分桶：0.05 归偏斜，0.3 落中间提示区', () => {
    expect(classifyToss(0.5)).toBe('fair');
    expect(classifyToss(0.35)).toBe('fair');
    expect(classifyToss(0.65)).toBe('fair');
    expect(classifyToss(0.05)).toBe('biased');
    expect(classifyToss(0.15)).toBe('biased');
    expect(classifyToss(0.85)).toBe('biased');
    expect(classifyToss(0.95)).toBe('biased');
    expect(classifyToss(0.3)).toBe('middle');
    expect(classifyToss(0.7)).toBe('middle');
  });
});