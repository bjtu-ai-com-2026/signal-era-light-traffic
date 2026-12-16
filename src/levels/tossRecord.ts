import { binaryEntropy } from '../engine/dsp';

/** 历史实验快照：p / 结果 / 理论熵一起冻结，绝不随当前滑块改写。 */
export interface TossRecord {
  p: number;
  results: number[];
  h: number;
}

export function buildTossRecord(p: number, results: number[]): TossRecord {
  return { p, results: [...results], h: binaryEntropy(p) };
}

export type TossSlot = 'fair' | 'biased' | 'middle';

export function classifyToss(p: number): TossSlot {
  if (p >= 0.35 && p <= 0.65) return 'fair';
  if (p <= 0.15 || p >= 0.85) return 'biased';
  return 'middle';
}
