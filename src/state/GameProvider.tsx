import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { audioEngine, sfx } from '../engine/audio';
import { createMentorProvider } from '../mentors';
import {
  completeChapter,
  countCards,
  countCompleted,
  countEggs,
  countIndependentCards,
  loadGameState,
  masterCard,
  saveGameState,
  unlockEgg,
  type CardId,
  type ChapterId,
  type EggId,
  type GameState,
  type MentorSettings,
} from '../types/game';
import type { MentorProvider } from '../types/mentor';
import { createToastQueue } from './toastQueue';

export interface ToastPayload {
  kind: 'card' | 'independent' | 'egg';
  id: string;
}

interface GameContextValue {
  state: GameState;
  provider: MentorProvider;
  toast: ToastPayload | null;
  dismissToast: () => void;
  toggleMute: () => void;
  masterCard: (card: CardId, usedHints: boolean) => void;
  finishChapter: (chapter: ChapterId, usedHints: boolean) => void;
  awardEgg: (egg: EggId) => void;
  updateMentorSettings: (settings: Partial<MentorSettings>) => void;
  setExplorerName: (name: string) => void;
  resetProgress: () => void;
  cardCount: number;
  independentCardCount: number;
  completedCount: number;
  eggCount: number;
}

const GameContext = createContext<GameContextValue | null>(null);

function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const storage = useRef<Storage | null>(browserStorage());
  const [state, setState] = useState<GameState>(() => loadGameState(storage.current));
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const queue = useRef(createToastQueue<ToastPayload>());
  const stateRef = useRef(state);
  stateRef.current = state;
  const awardedEggs = useRef<Set<EggId>>(new Set(Object.keys(state.eggs) as EggId[]));

  useEffect(() => {
    saveGameState(storage.current, state);
  }, [state]);

  useEffect(() => {
    audioEngine.setMuted(state.muted);
  }, [state.muted]);

  const provider = useMemo(() => createMentorProvider(state.mentor), [state.mentor]);

  const push = useCallback((payload: ToastPayload) => {
    const immediate = queue.current.push(payload);
    if (immediate) setToast(immediate);
  }, []);

  const dismissToast = useCallback(() => {
    setToast(queue.current.dismiss());
  }, []);

  const masterCardFn = useCallback(
    (card: CardId, usedHints: boolean) => {
      // 知识卡由居中弹窗庆祝，顶部 Toast 只留给趣味彩蛋，避免重影遮挡弹窗
      setState((prev) => masterCard(prev, card, usedHints, Date.now()));
      sfx.lockIn();
    },
    [],
  );

  const finishChapter = useCallback(
    (chapter: ChapterId, usedHints: boolean) => {
      setState((prev) => completeChapter(prev, chapter, usedHints, Date.now()));
      sfx.victory();
    },
    [],
  );

  const awardEgg = useCallback(
    (egg: EggId) => {
      if (awardedEggs.current.has(egg)) return;
      awardedEggs.current.add(egg);
      setState((prev) => unlockEgg(prev, egg, Date.now()));
      sfx.lockIn();
      push({ kind: 'egg', id: egg });
    },
    [push],
  );

  const toggleMute = useCallback(() => {
    const muted = !stateRef.current.muted;
    audioEngine.setMuted(muted);
    if (!muted) {
      audioEngine.unlock();
      sfx.tick();
    }
    setState((prev) => ({ ...prev, muted }));
  }, []);

  const updateMentorSettings = useCallback((settings: Partial<MentorSettings>) => {
    setState((prev) => ({ ...prev, mentor: { ...prev.mentor, ...settings } }));
  }, []);

  const setExplorerName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, explorerName: name.slice(0, 24) }));
  }, []);

  const resetProgress = useCallback(() => {
    awardedEggs.current.clear();
    queue.current.clear();
    setToast(null);
    setState((prev) => ({
      ...prev,
      cards: {},
      chapters: {
        pierce: { completed: false, independent: false, updatedAt: 0 },
        armstrong: { completed: false, independent: false, updatedAt: 0 },
        pasupathy: { completed: false, independent: false, updatedAt: 0 },
        hamming: { completed: false, independent: false, updatedAt: 0 },
        shannon: { completed: false, independent: false, updatedAt: 0 },
      },
      eggs: {},
    }));
  }, []);

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      provider,
      toast,
      dismissToast,
      toggleMute,
      masterCard: masterCardFn,
      finishChapter,
      awardEgg,
      updateMentorSettings,
      setExplorerName,
      resetProgress,
      cardCount: countCards(state),
      independentCardCount: countIndependentCards(state),
      completedCount: countCompleted(state),
      eggCount: countEggs(state),
    }),
    [
      state,
      provider,
      toast,
      dismissToast,
      toggleMute,
      masterCardFn,
      finishChapter,
      awardEgg,
      updateMentorSettings,
      setExplorerName,
      resetProgress,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame 必须在 GameProvider 内使用');
  return ctx;
}