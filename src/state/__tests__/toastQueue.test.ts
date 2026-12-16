import { describe, expect, it } from 'vitest';
import { createToastQueue } from '../toastQueue';
import type { EggId } from '../../types/game';

describe('彩蛋 Toast 队列回归', () => {
  it('解锁 1 个彩蛋只弹 1 次，关闭后不再重复', () => {
    const q = createToastQueue<EggId>();
    expect(q.push('sound-tuner')).toBe('sound-tuner');
    expect(q.current).toBe('sound-tuner');
    expect(q.pending).toBe(0);

    expect(q.dismiss()).toBeNull();
    expect(q.current).toBeNull();
    expect(q.dismiss()).toBeNull();
  });

  it('连续解锁 2 个按顺序各弹 1 次', () => {
    const q = createToastQueue<EggId>();
    expect(q.push('sound-tuner')).toBe('sound-tuner');
    expect(q.push('cliff-explorer')).toBeNull();
    expect(q.current).toBe('sound-tuner');
    expect(q.pending).toBe(1);

    expect(q.dismiss()).toBe('cliff-explorer');
    expect(q.pending).toBe(0);
    expect(q.dismiss()).toBeNull();
    expect(q.current).toBeNull();
  });

  it('五连解锁严格 FIFO，每个恰好展示一次', () => {
    const q = createToastQueue<EggId>();
    const order: EggId[] = [
      'sound-tuner',
      'cliff-explorer',
      'palindrome-solver',
      'zero-error-defuser',
      'unicycle-stopper',
    ];
    const shown: EggId[] = [];
    for (const egg of order) {
      const immediate = q.push(egg);
      if (immediate) shown.push(immediate);
    }
    let next = q.dismiss();
    while (next) {
      shown.push(next);
      next = q.dismiss();
    }
    expect(shown).toEqual(order);
    expect(q.pending).toBe(0);
  });

  it('clear 后队列归零', () => {
    const q = createToastQueue<EggId>();
    q.push('sound-tuner');
    q.push('cliff-explorer');
    q.clear();
    expect(q.current).toBeNull();
    expect(q.pending).toBe(0);
    expect(q.push('palindrome-solver')).toBe('palindrome-solver');
  });
});