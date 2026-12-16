import { useEffect } from 'react';
import { ArrowRight, BookOpen, Quote } from 'lucide-react';
import { CHAPTER_BY_ID } from '../data/chapters';
import { cardsOfChapter } from '../data/knowledgeCards';
import { Portrait } from '../data/portraits';
import { PERSONAS } from '../mentors/personas';
import { useGame } from '../state/GameProvider';
import type { ChapterId } from '../types/game';

export interface ChapterSummaryModalProps {
  chapterId: ChapterId;
  onClose: () => void;
  onNext?: () => void;
  nextLabel?: string;
}

/** 整章通关：左回顾知识点，右呈现大师真肖像与《通信之外》。 */
export default function ChapterSummaryModal({
  chapterId,
  onClose,
  onNext,
  nextLabel = '前往下一章',
}: ChapterSummaryModalProps) {
  const { state } = useGame();
  const chapter = CHAPTER_BY_ID[chapterId];
  const persona = PERSONAS[chapterId];
  const cards = cardsOfChapter(chapterId);
  const progress = state.chapters[chapterId];

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭本章总结"
        className="absolute inset-0 bg-[rgba(3,7,18,0.72)] backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="animate-pop paper-card relative flex max-h-[90vh] w-[min(880px,100%)] flex-col overflow-hidden !rounded-2xl">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-3.5">
          <div>
            <div className="label-micro">CHAPTER {String(chapter.index).padStart(2, '0')} COMPLETE</div>
            <h2 className="text-[17px] font-bold tracking-tight text-ink-primary">
              {chapter.titleZh} · 本章总结
            </h2>
          </div>
          {progress.independent ? (
            <span className="readout rounded-full bg-signal-indigo/10 px-2.5 py-1 text-[10.5px] font-bold tracking-[0.1em] text-signal-indigo">
              独立完成徽章 · UNASSISTED
            </span>
          ) : (
            <span className="readout rounded-full bg-subtle px-2.5 py-1 text-[10.5px] text-ink-muted">
              已通关 · 可再独立重测赢徽章
            </span>
          )}
        </header>

        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto px-5 py-5 md:grid-cols-2">
          <section>
            <div className="label-micro mb-2.5">本章知识点回顾</div>
            <div className="space-y-3">
              {cards.map((card) => (
                <div key={card.id} className="rounded-xl border border-hairline bg-canvas p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[14px] font-bold leading-snug text-ink-primary">
                      {card.nameZh}
                    </h3>
                    {state.cards[card.id] ? (
                      <span className="readout shrink-0 text-[10px] text-signal-emerald">已掌握</span>
                    ) : (
                      <span className="readout shrink-0 text-[10px] text-ink-muted">待掌握</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13px] font-medium leading-snug text-signal-emerald">
                    {card.oneLiner}
                  </p>
                  <p className="readout mt-1.5 text-[12px] text-signal-indigo">{card.formula}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="md:border-l md:border-hairline md:pl-5">
            <div className="label-micro mb-2.5">通信之外 · BEYOND COMMUNICATIONS</div>
            <div className="flex items-center gap-3">
              <Portrait id={chapterId} size={72} />
              <div className="min-w-0">
                <div className="text-[14.5px] font-bold text-ink-primary">{persona.nameZh}</div>
                <div className="readout text-[11px] text-ink-muted">
                  {persona.nameEn} · {persona.years}
                </div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-ink-secondary">
                  {persona.title}
                </div>
              </div>
            </div>

            <p className="mt-3 text-[12.5px] leading-[1.85] text-ink-secondary">
              {persona.beyond.life}
            </p>

            <ul className="mt-3 space-y-1.5">
              {persona.beyond.works.map((w) => (
                <li key={w} className="flex items-start gap-2 text-[12px] text-ink-secondary">
                  <BookOpen size={12} strokeWidth={1.75} className="mt-0.5 shrink-0 text-signal-indigo" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>

            <blockquote className="mt-3 rounded-r-lg border-l-2 border-signal-indigo bg-signal-indigo/5 py-2.5 pl-3 pr-3">
              <Quote size={13} strokeWidth={1.75} className="mb-1 text-signal-indigo/70" />
              <p className="text-[13px] italic leading-[1.8] text-ink-primary">
                {persona.beyond.quote}
              </p>
              <footer className="mt-1.5 text-[10.5px] leading-snug text-ink-muted">
                — {persona.beyond.quoteSource}
                {persona.beyond.quoteKind === 'editorial' ? '（教学提炼，非本人原话）' : ''}
              </footer>
            </blockquote>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline bg-subtle/60 px-5 py-3">
          <button type="button" className="btn" onClick={onClose}>
            留在本章继续探索
          </button>
          {onNext ? (
            <button type="button" className="btn btn-primary" onClick={onNext}>
              {nextLabel}
              <ArrowRight size={14} strokeWidth={1.75} />
            </button>
          ) : null}
        </footer>
      </div>
    </div>
  );
}