import { useCallback, useEffect, useState } from 'react';
import { CARD_BY_ID } from '../data/knowledgeCards';
import { useGame } from '../state/GameProvider';
import type { CardId, ChapterId } from '../types/game';

export type ActId = 'prep1' | 'prep2' | 'boss';
export type LessonPhase = 'explore' | 'insight' | 'card';

export interface Lesson {
  act: ActId;
  goTo: (act: ActId) => void;
  hintLevel: number;
  revealHint: () => void;
  usedHints: boolean;
  phase: LessonPhase;
  markReady: () => void;
  passInsight: () => void;
  closeCard: () => void;
  resetAct: () => void;
  cardId: CardId | null;
  summaryOpen: boolean;
  openSummary: () => void;
  closeSummary: () => void;
  finishChapter: (independent: boolean) => void;
}

/** 四步真教学闭环：探索 → 顿悟验证 → 知识卡 → 下一关。 */
export function useLesson(chapter: ChapterId, cardOf: Record<'prep1' | 'prep2', CardId>): Lesson {
  const { masterCard, finishChapter: finish } = useGame();
  const [act, setAct] = useState<ActId>('prep1');
  const [hintLevel, setHintLevel] = useState(0);
  const [usedHints, setUsedHints] = useState(false);
  const [phase, setPhase] = useState<LessonPhase>('explore');
  const [cardId, setCardId] = useState<CardId | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);

  useEffect(() => {
    setHintLevel(0);
    setUsedHints(false);
    setPhase('explore');
    setCardId(null);
  }, [act]);

  const goTo = useCallback((next: ActId) => setAct(next), []);

  const revealHint = useCallback(() => {
    setUsedHints(true);
    setHintLevel((n) => Math.min(2, n + 1));
  }, []);

  const markReady = useCallback(() => {
    setPhase((p) => (p === 'explore' ? 'insight' : p));
  }, []);

  const passInsight = useCallback(() => {
    if (act === 'boss') return;
    const id = cardOf[act];
    masterCard(id, usedHints);
    setCardId(id);
    setPhase('card');
  }, [act, cardOf, masterCard, usedHints]);

  const closeCard = useCallback(() => {
    setPhase('explore');
    setCardId(null);
  }, []);

  const resetAct = useCallback(() => {
    setPhase('explore');
    setHintLevel(0);
    setUsedHints(false);
    setCardId(null);
  }, []);

  const finishChapter = useCallback(
    (independent: boolean) => {
      finish(chapter, !independent);
      setSummaryOpen(true);
    },
    [chapter, finish],
  );

  return {
    act,
    goTo,
    hintLevel,
    revealHint,
    usedHints,
    phase,
    markReady,
    passInsight,
    closeCard,
    resetAct,
    cardId,
    summaryOpen,
    openSummary: () => setSummaryOpen(true),
    closeSummary: () => setSummaryOpen(false),
    finishChapter,
  };
}

export function cardFor(id: CardId | null) {
  return id ? CARD_BY_ID[id] : null;
}