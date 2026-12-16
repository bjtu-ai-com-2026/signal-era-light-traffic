import { describe, expect, it } from 'vitest';
import {
  allCompleted,
  completeChapter,
  countCards,
  countCompleted,
  countEggs,
  countIndependentCards,
  createDefaultGameState,
  loadGameState,
  masterCard,
  parseGameState,
  saveGameState,
  STORAGE_KEY,
  unlockEgg,
  type GameState,
} from '../game';

function memoryStorage(): Storage & { dump: Record<string, string> } {
  const dump: Record<string, string> = {};
  return {
    dump,
    get length() {
      return Object.keys(dump).length;
    },
    clear: () => {
      for (const k of Object.keys(dump)) delete dump[k];
    },
    getItem: (k: string) => (k in dump ? dump[k] : null),
    key: (i: number) => Object.keys(dump)[i] ?? null,
    removeItem: (k: string) => {
      delete dump[k];
    },
    setItem: (k: string, v: string) => {
      dump[k] = v;
    },
  };
}

describe('V2 · 知识卡掌握与独立徽章（无提示降级惩罚）', () => {
  it('用过启发线索照样掌握知识卡，只是不记独立', () => {
    let state = createDefaultGameState();
    state = masterCard(state, 'hamming-distance', true, 100);
    expect(state.cards['hamming-distance']?.masteredAt).toBe(100);
    expect(state.cards['hamming-distance']?.independent).toBe(false);
    expect(countCards(state)).toBe(1);
    expect(countIndependentCards(state)).toBe(0);
  });

  it('学完后独立重测可补回独立徽章，且不覆盖首次掌握时间', () => {
    let state = createDefaultGameState();
    state = masterCard(state, 'hamming-syndrome', true, 100);
    state = masterCard(state, 'hamming-syndrome', false, 900);
    expect(state.cards['hamming-syndrome']?.masteredAt).toBe(100);
    expect(state.cards['hamming-syndrome']?.independent).toBe(true);
    expect(countCards(state)).toBe(1);
    expect(countIndependentCards(state)).toBe(1);
  });

  it('章节通关与独立徽章分别记录', () => {
    let state = createDefaultGameState();
    state = completeChapter(state, 'hamming', true, 10);
    expect(state.chapters.hamming.completed).toBe(true);
    expect(state.chapters.hamming.independent).toBe(false);
    state = completeChapter(state, 'hamming', false, 20);
    expect(state.chapters.hamming.independent).toBe(true);
    expect(countCompleted(state)).toBe(1);
    expect(allCompleted(state)).toBe(false);
  });

  it('彩蛋解锁幂等', () => {
    let state = createDefaultGameState();
    state = unlockEgg(state, 'zero-error-defuser', 10);
    const again = unlockEgg(state, 'zero-error-defuser', 99);
    expect(again).toBe(state);
    expect(countEggs(state)).toBe(1);
    expect(state.eggs['zero-error-defuser']?.unlockedAt).toBe(10);
  });
});

describe('V2 · 持久化', () => {
  it('localStorage 往返保真', () => {
    const storage = memoryStorage();
    let state = createDefaultGameState();
    state = masterCard(state, 'msk', false, 42);
    state = completeChapter(state, 'pasupathy', false, 43);
    state = unlockEgg(state, 'palindrome-solver', 44);
    state = { ...state, muted: true, explorerName: '张三' };
    saveGameState(storage, state);
    expect(storage.dump[STORAGE_KEY]).toBeTruthy();

    const restored = loadGameState(storage);
    expect(restored.cards.msk?.independent).toBe(true);
    expect(restored.chapters.pasupathy.completed).toBe(true);
    expect(restored.eggs['palindrome-solver']?.unlockedAt).toBe(44);
    expect(restored.muted).toBe(true);
    expect(restored.explorerName).toBe('张三');
  });

  it('损坏 / 恶意数据一律安全降级', () => {
    expect(parseGameState('{not json').cards.fourier).toBeUndefined();
    const hostile = parseGameState(
      JSON.stringify({
        cards: { fourier: { masteredAt: 'x', independent: 'yes' } },
        chapters: { hamming: { completed: 'yes', independent: 1 } },
        eggs: { 'sound-tuner': { unlockedAt: 'x' } },
        mentor: { mode: 'hacker', endpoint: 42 },
        explorerName: 'x'.repeat(200),
      }),
    );
    expect(hostile.cards.fourier?.masteredAt).toBe(0);
    expect(hostile.cards.fourier?.independent).toBe(false);
    expect(hostile.chapters.hamming.completed).toBe(false);
    expect(hostile.chapters.hamming.independent).toBe(false);
    expect(hostile.eggs['sound-tuner']?.unlockedAt).toBe(0);
    expect(hostile.mentor.mode).toBe('local');
    expect(hostile.explorerName.length).toBe(24);
  });

  it('无 storage 环境不抛异常', () => {
    const state: GameState = loadGameState(null);
    expect(countCards(state)).toBe(0);
    expect(() => saveGameState(null, state)).not.toThrow();
  });
});