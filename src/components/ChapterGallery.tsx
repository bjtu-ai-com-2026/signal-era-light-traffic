import { useState } from 'react';
import { ArrowRight, BookOpen, Lock, RotateCcw, Sparkles, Torus } from 'lucide-react';
import { CHAPTERS, CHAPTER_BY_ID } from '../data/chapters';
import { KNOWLEDGE_CARDS, type KnowledgeCard } from '../data/knowledgeCards';
import { Portrait } from '../data/portraits';
import { useGame } from '../state/GameProvider';
import type { Route } from '../state/useHashRoute';
import KnowledgeCardModal from './KnowledgeCardModal';
import SignalHero from './SignalHero';

export interface ChapterGalleryProps {
  onNavigate: (route: Route) => void;
}

export default function ChapterGallery({ onNavigate }: ChapterGalleryProps) {
  const { state, cardCount, completedCount, resetProgress } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);
  const [review, setReview] = useState<KnowledgeCard | null>(null);

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-5 sm:py-7">
      <header
        className="relative overflow-hidden rounded-2xl border border-hairline px-5 py-6 sm:px-8 sm:py-8"
        style={{
          background:
            'radial-gradient(900px 320px at 12% 0%, rgba(56,189,248,0.13), transparent 62%), radial-gradient(700px 300px at 88% 100%, rgba(245,158,11,0.11), transparent 66%), linear-gradient(160deg, #121b2e 0%, #0b1120 70%)',
        }}
      >
        <SignalHero />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(11,17,32,0.94) 0%, rgba(11,17,32,0.86) 42%, rgba(11,17,32,0.35) 68%, rgba(11,17,32,0) 100%)',
          }}
        />
        <div className="pointer-events-none relative max-w-[680px]">
          <div className="label-micro">STUDYHACK · COMMUNICATIONS PRINCIPLES LAB</div>
          <h1 className="mt-2 text-[30px] font-bold leading-[1.12] tracking-tight text-ink-primary sm:text-[42px]">
            信号纪元
            <span className="readout ml-2.5 align-middle text-[15px] font-semibold tracking-[0.16em] text-signal-blue sm:text-[19px]">
              LIGHT TRAFFIC
            </span>
          </h1>
          <p className="mt-2.5 text-[13.5px] leading-relaxed text-ink-secondary sm:text-[15px]">
            把《通信系统原理》的抽象公式，变成可以亲手探索的五大经典通信直觉实验。
            五位通信史大师驻关。
          </p>
          <div className="pointer-events-auto mt-3.5 flex flex-wrap items-center gap-2">
            <span className="readout rounded-full border border-signal-emerald/35 bg-signal-emerald/10 px-3 py-1 text-[11.5px] font-semibold text-signal-emerald">
              知识卡 {cardCount}/10
            </span>
            <span className="readout rounded-full border border-hairline bg-subtle px-3 py-1 text-[11.5px] text-ink-secondary">
              已通关 {completedCount}/5
            </span>
            <span className="text-[11.5px] text-ink-muted">全部章节默认开放，可随时抽测复习</span>
          </div>
        </div>
      </header>

      <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {CHAPTERS.map((c) => {
          const progress = state.chapters[c.id];
          const mastered = KNOWLEDGE_CARDS.filter(
            (k) => k.chapter === c.id && state.cards[k.id],
          ).length;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onNavigate(c.id)}
              className="group relative flex h-full flex-col items-center overflow-hidden rounded-2xl border border-hairline bg-surface px-4 pb-4 pt-5 text-center transition-all duration-200 hover:-translate-y-1 hover:border-signal-blue/45 hover:shadow-[0_0_28px_-10px_rgba(56,189,248,0.75)]"
            >
              <span
                className="absolute inset-x-0 top-0 h-[2px]"
                style={{ background: `linear-gradient(90deg, transparent, ${c.accent}, transparent)` }}
              />
              <Portrait id={c.id} size={92} />
              <div className="mt-3 text-[14.5px] font-bold leading-tight text-ink-primary">
                {c.titleZh}
              </div>
              <div className="readout mt-1 flex min-h-[28px] items-start justify-center text-[10.5px] leading-snug text-ink-muted">
                {c.mentorLabel}
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-1">
                {c.topics.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-hairline bg-subtle px-2 py-0.5 text-[10.5px] text-ink-secondary"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="mt-auto flex w-full items-center justify-between border-t border-hairline pt-2.5">
                <span className="readout text-[11px] text-ink-muted">{mastered}/2 知识点</span>
                <span
                  className="readout flex items-center gap-1 text-[11px] font-semibold"
                  style={{ color: progress.completed ? '#34d399' : '#38bdf8' }}
                >
                  {progress.completed ? '已通关' : '开始探索'}
                  <ArrowRight size={12} strokeWidth={2} />
                </span>
              </div>
            </button>
          );
        })}
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="label-micro flex items-center gap-1.5">
              <BookOpen size={12} strokeWidth={1.75} />
              KNOWLEDGE CARD ALBUM
            </div>
            <h2 className="mt-1 text-[19px] font-bold tracking-tight text-ink-primary">
              通信知识卡册
              <span className="readout ml-2 text-[13px] font-semibold text-signal-amber">
                {cardCount}/10
              </span>
            </h2>
            <p className="mt-1 text-[12.5px] text-ink-secondary">
              已收集的珍藏卡随时点开复习；未收集的槽位会告诉你去哪一章亲手把它悟出来。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {confirmReset ? (
              <>
                <span className="text-[11.5px] text-ink-secondary">
                  确认清空已收集的知识卡、通关进度与彩蛋？
                </span>
                <button
                  type="button"
                  className="btn !border-signal-crimson/45 !text-signal-crimson !text-[12px]"
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                  }}
                >
                  确认重置
                </button>
                <button
                  type="button"
                  className="btn !text-[12px]"
                  onClick={() => setConfirmReset(false)}
                >
                  取消
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-quiet !text-[12px]"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={13} strokeWidth={1.75} />
                重置进度
              </button>
            )}
            <button type="button" className="btn" onClick={() => onNavigate('ritual')}>
              <Torus size={14} strokeWidth={1.75} className="text-signal-amber" />
              铁戒指纪念章
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {KNOWLEDGE_CARDS.map((card, i) => {
            const record = state.cards[card.id];
            const chapter = CHAPTER_BY_ID[card.chapter];
            const no = `NO.${String(i + 1).padStart(2, '0')}`;
            return record ? (
              <button
                key={card.id}
                type="button"
                onClick={() => setReview(card)}
                className="relative flex flex-col items-start overflow-hidden rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-1"
                style={{
                  borderColor: record.independent ? 'rgba(245,158,11,0.45)' : 'rgba(52,211,153,0.4)',
                  background:
                    'linear-gradient(160deg, rgba(52,211,153,0.08), rgba(18,27,46,0.9) 55%)',
                  boxShadow: record.independent
                    ? '0 0 24px -12px rgba(245,158,11,0.9)'
                    : '0 0 22px -14px rgba(52,211,153,0.9)',
                }}
              >
                <span className="readout flex w-full items-center justify-between text-[9.5px] font-bold tracking-[0.12em]">
                  <span className="text-signal-amber">{no}</span>
                  <span className="text-signal-emerald">
                    {record.independent ? '独立珍藏' : '已收集'}
                  </span>
                </span>
                <span className="mt-1.5 text-[13px] font-bold leading-snug text-ink-primary">
                  {card.nameZh}
                </span>
                <span className="mt-1.5 text-[11.5px] leading-snug text-ink-secondary">
                  {card.oneLiner}
                </span>
                <span className="readout mt-2 text-[10.5px] text-signal-indigo">{card.formula}</span>
              </button>
            ) : (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.chapter)}
                className="flex flex-col items-start rounded-2xl border border-dashed border-hairline p-3.5 text-left transition-colors duration-200 hover:border-strongline"
                style={{
                  background:
                    'repeating-linear-gradient(135deg, rgba(148,163,184,0.05) 0 6px, transparent 6px 12px), rgba(18,27,46,0.55)',
                }}
              >
                <span className="readout flex w-full items-center justify-between text-[9.5px] tracking-[0.12em] text-ink-muted">
                  <span>{no}</span>
                  <Lock size={10} strokeWidth={2} />
                </span>
                <span className="mt-1.5 text-[13px] font-semibold leading-snug text-ink-secondary">
                  {card.nameZh}
                </span>
                <span className="mt-1.5 text-[11.5px] leading-snug text-ink-muted">
                  去第 {chapter.index} 章 · {chapter.titleZh} 亲手悟出它
                </span>
                <span className="readout mt-2 flex items-center gap-1 text-[10.5px] text-signal-blue">
                  {chapter.navLabel}
                  <ArrowRight size={11} strokeWidth={2} />
                </span>
              </button>
            );
          })}
        </div>

        {cardCount === KNOWLEDGE_CARDS.length ? (
          <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-signal-amber">
            <Sparkles size={14} strokeWidth={1.75} />
            十张珍藏卡全部集齐——去铁戒指纪念章上刻下你的名字。
          </p>
        ) : null}
      </section>

      {review ? (
        <KnowledgeCardModal
          card={review}
          independent={Boolean(state.cards[review.id]?.independent)}
          onClose={() => setReview(null)}
          onNext={() => {
            const target = review.chapter;
            setReview(null);
            onNavigate(target);
          }}
          nextLabel="回到这一章动手重做"
        />
      ) : null}
    </div>
  );
}