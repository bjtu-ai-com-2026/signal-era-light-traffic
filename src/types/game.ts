import type { MentorId } from './mentor';

export type ChapterId = MentorId;

export type CardId =
  | 'fourier'
  | 'nyquist'
  | 'fm-limiter'
  | 'carson-threshold'
  | 'partial-response'
  | 'msk'
  | 'hamming-distance'
  | 'hamming-syndrome'
  | 'entropy-huffman'
  | 'shannon-limit';

export type EggId =
  | 'sound-tuner'
  | 'cliff-explorer'
  | 'palindrome-solver'
  | 'zero-error-defuser'
  | 'unicycle-stopper';

export interface CardRecord {
  masteredAt: number;
  /** 学完后「独立重测」一次通过（全程未用启发线索）才置真。 */
  independent: boolean;
}

export interface ChapterProgress {
  /** 综合实战通关 */
  completed: boolean;
  /** 整章独立重测通过 */
  independent: boolean;
  updatedAt: number;
}

export interface EggRecord {
  unlockedAt: number;
}

export interface MentorSettings {
  mode: 'local' | 'remote-llm';
  endpoint: string;
  apiKey: string;
  model: string;
}

export interface GameState {
  version: 2;
  cards: Partial<Record<CardId, CardRecord>>;
  chapters: Record<ChapterId, ChapterProgress>;
  eggs: Partial<Record<EggId, EggRecord>>;
  muted: boolean;
  mentor: MentorSettings;
  explorerName: string;
}

export const CHAPTER_ORDER: ChapterId[] = [
  'pierce',
  'armstrong',
  'pasupathy',
  'hamming',
  'shannon',
];

export const CARD_ORDER: CardId[] = [
  'fourier',
  'nyquist',
  'fm-limiter',
  'carson-threshold',
  'partial-response',
  'msk',
  'hamming-distance',
  'hamming-syndrome',
  'entropy-huffman',
  'shannon-limit',
];

export const EGG_ORDER: EggId[] = [
  'sound-tuner',
  'cliff-explorer',
  'palindrome-solver',
  'zero-error-defuser',
  'unicycle-stopper',
];

export interface EggMeta {
  id: EggId;
  nameZh: string;
  nameEn: string;
  hint: string;
  chapter: ChapterId;
}

export const EGG_META: Record<EggId, EggMeta> = {
  'sound-tuner': {
    id: 'sound-tuner',
    nameZh: '声学调音师',
    nameEn: 'SOUND TUNER',
    hint: '一次就把音色摸到极准',
    chapter: 'pierce',
  },
  'cliff-explorer': {
    id: 'cliff-explorer',
    nameZh: '悬崖探险家',
    nameEn: 'CLIFF EXPLORER',
    hint: '亲手跌进门限悬崖再爬回来',
    chapter: 'armstrong',
  },
  'palindrome-solver': {
    id: 'palindrome-solver',
    nameZh: '回文解谜者',
    nameEn: 'PALINDROME SOLVER',
    hint: '玩转 Light Traffic 回文机关',
    chapter: 'pasupathy',
  },
  'zero-error-defuser': {
    id: 'zero-error-defuser',
    nameZh: '零失误侦探',
    nameEn: 'ZERO-ERROR DETECTIVE',
    hint: '三帧盲测全程零点错',
    chapter: 'hamming',
  },
  'unicycle-stopper': {
    id: 'unicycle-stopper',
    nameZh: '逼停独轮车',
    nameEn: 'UNICYCLE STOPPER',
    hint: '手痒按下超频按钮被香农拦下',
    chapter: 'shannon',
  },
};

export const STORAGE_KEY = 'signal-era.light-traffic.v2';

export function emptyChapterProgress(): ChapterProgress {
  return { completed: false, independent: false, updatedAt: 0 };
}

export function createDefaultGameState(): GameState {
  return {
    version: 2,
    cards: {},
    chapters: {
      pierce: emptyChapterProgress(),
      armstrong: emptyChapterProgress(),
      pasupathy: emptyChapterProgress(),
      hamming: emptyChapterProgress(),
      shannon: emptyChapterProgress(),
    },
    eggs: {},
    muted: false,
    mentor: { mode: 'local', endpoint: '', apiKey: '', model: 'qwen-plus' },
    explorerName: '',
  };
}

/** 掌握一张知识卡。使用过启发线索不影响掌握，只影响「独立完成」徽章。 */
export function masterCard(
  state: GameState,
  card: CardId,
  usedHints: boolean,
  now: number,
): GameState {
  const prev = state.cards[card];
  return {
    ...state,
    cards: {
      ...state.cards,
      [card]: {
        masteredAt: prev?.masteredAt ?? now,
        independent: (prev?.independent ?? false) || !usedHints,
      },
    },
  };
}

export function completeChapter(
  state: GameState,
  chapter: ChapterId,
  usedHints: boolean,
  now: number,
): GameState {
  const prev = state.chapters[chapter];
  return {
    ...state,
    chapters: {
      ...state.chapters,
      [chapter]: {
        completed: true,
        independent: prev.independent || !usedHints,
        updatedAt: now,
      },
    },
  };
}

export function unlockEgg(state: GameState, egg: EggId, now: number): GameState {
  if (state.eggs[egg]) return state;
  return { ...state, eggs: { ...state.eggs, [egg]: { unlockedAt: now } } };
}

export function countCards(state: GameState): number {
  return CARD_ORDER.filter((id) => Boolean(state.cards[id])).length;
}

export function countIndependentCards(state: GameState): number {
  return CARD_ORDER.filter((id) => state.cards[id]?.independent).length;
}

export function countCompleted(state: GameState): number {
  return CHAPTER_ORDER.filter((id) => state.chapters[id].completed).length;
}

export function countEggs(state: GameState): number {
  return EGG_ORDER.filter((id) => Boolean(state.eggs[id])).length;
}

export function allCompleted(state: GameState): boolean {
  return countCompleted(state) === CHAPTER_ORDER.length;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export function parseGameState(raw: string | null): GameState {
  const base = createDefaultGameState();
  if (!raw) return base;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return base;
  }
  if (typeof data !== 'object' || data === null) return base;
  const obj = data as Record<string, unknown>;

  const cardsRaw = obj.cards;
  if (typeof cardsRaw === 'object' && cardsRaw !== null) {
    for (const id of CARD_ORDER) {
      const entry = (cardsRaw as Record<string, unknown>)[id];
      if (typeof entry !== 'object' || entry === null) continue;
      const e = entry as Record<string, unknown>;
      base.cards[id] = {
        masteredAt: typeof e.masteredAt === 'number' ? e.masteredAt : 0,
        independent: e.independent === true,
      };
    }
  }

  const chaptersRaw = obj.chapters;
  if (typeof chaptersRaw === 'object' && chaptersRaw !== null) {
    for (const id of CHAPTER_ORDER) {
      const entry = (chaptersRaw as Record<string, unknown>)[id];
      if (typeof entry !== 'object' || entry === null) continue;
      const e = entry as Record<string, unknown>;
      base.chapters[id] = {
        completed: e.completed === true,
        independent: e.independent === true,
        updatedAt: typeof e.updatedAt === 'number' ? e.updatedAt : 0,
      };
    }
  }

  const eggsRaw = obj.eggs;
  if (typeof eggsRaw === 'object' && eggsRaw !== null) {
    for (const id of EGG_ORDER) {
      const entry = (eggsRaw as Record<string, unknown>)[id];
      if (typeof entry === 'object' && entry !== null) {
        const at = (entry as Record<string, unknown>).unlockedAt;
        base.eggs[id] = { unlockedAt: typeof at === 'number' ? at : 0 };
      }
    }
  }

  base.muted = obj.muted === true;
  base.explorerName = typeof obj.explorerName === 'string' ? obj.explorerName.slice(0, 24) : '';

  const mentorRaw = obj.mentor;
  if (typeof mentorRaw === 'object' && mentorRaw !== null) {
    const m = mentorRaw as Record<string, unknown>;
    base.mentor = {
      mode: m.mode === 'remote-llm' ? 'remote-llm' : 'local',
      endpoint: typeof m.endpoint === 'string' ? m.endpoint : '',
      apiKey: typeof m.apiKey === 'string' ? m.apiKey : '',
      model: typeof m.model === 'string' && m.model ? m.model : 'qwen-plus',
    };
  }
  return base;
}

export function loadGameState(storage: StorageLike | null): GameState {
  if (!storage) return createDefaultGameState();
  try {
    return parseGameState(storage.getItem(STORAGE_KEY));
  } catch {
    return createDefaultGameState();
  }
}

export function saveGameState(storage: StorageLike | null, state: GameState): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 隐私模式或配额受限时静默降级为内存态 */
  }
}