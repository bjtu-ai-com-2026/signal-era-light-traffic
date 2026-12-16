import { useEffect } from 'react';
import { ArrowRight, BookMarked, Compass, Sigma } from 'lucide-react';
import { KNOWLEDGE_CARDS, type KnowledgeCard } from '../data/knowledgeCards';

export interface KnowledgeCardModalProps {
  card: KnowledgeCard;
  independent: boolean;
  onClose: () => void;
  onNext?: () => void;
  nextLabel?: string;
}

/** 收藏级《核心知识点珍藏卡》：编号 + 鎏金微光边 + 大字一句话 + 发光公式槽。 */
export default function KnowledgeCardModal({
  card,
  independent,
  onClose,
  onNext,
  nextLabel = '记住了，进入下一关',
}: KnowledgeCardModalProps) {
  const index = KNOWLEDGE_CARDS.findIndex((c) => c.id === card.id) + 1;
  const serial = String(index).padStart(2, '0');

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
        aria-label="关闭知识点卡"
        className="absolute inset-0 bg-[rgba(3,7,18,0.76)] backdrop-blur-[3px]"
        onClick={onClose}
      />
      <div
        className="animate-pop relative flex max-h-[90vh] w-[min(620px,100%)] flex-col overflow-hidden rounded-2xl border"
        style={{
          borderColor: independent ? 'rgba(245,158,11,0.5)' : 'rgba(52,211,153,0.45)',
          background: 'linear-gradient(165deg, #16203a 0%, #0b1120 62%)',
          boxShadow: independent
            ? '0 0 60px -22px rgba(245,158,11,0.85)'
            : '0 0 60px -22px rgba(52,211,153,0.8)',
        }}
      >
        <span
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{
            background: independent
              ? 'linear-gradient(90deg, transparent, #f59e0b, transparent)'
              : 'linear-gradient(90deg, transparent, #34d399, transparent)',
          }}
        />
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="readout text-[11px] font-bold tracking-[0.18em] text-signal-amber">
              CARD {serial} / 10
            </span>
            <span
              className="readout rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.12em]"
              style={{
                background: independent ? 'rgba(245,158,11,0.12)' : 'rgba(52,211,153,0.12)',
                color: independent ? '#f59e0b' : '#34d399',
              }}
            >
              {independent ? '独立珍藏 · UNASSISTED' : '已收集 · COLLECTED'}
            </span>
          </div>

          <h2 className="mt-3 text-[24px] font-bold leading-tight tracking-tight text-ink-primary sm:text-[27px]">
            {card.nameZh}
          </h2>
          <p className="readout mt-1 text-[12px] text-ink-muted">{card.nameEn}</p>

          <div
            className="mt-4 rounded-xl border px-4 py-3.5"
            style={{
              borderColor: 'rgba(52,211,153,0.3)',
              background: 'linear-gradient(140deg, rgba(52,211,153,0.12), rgba(56,189,248,0.06))',
            }}
          >
            <div className="label-micro !text-signal-emerald/85">一句话记牢</div>
            <p className="mt-1 text-[19px] font-bold leading-snug text-ink-primary sm:text-[22px]">
              {card.oneLiner}
            </p>
          </div>

          <div className="mt-4">
            <div className="label-micro mb-1.5 flex items-center gap-1.5">
              <Sigma size={12} strokeWidth={1.75} />
              核心公式 / 判据
            </div>
            <p
              className="readout rounded-xl border px-4 py-3 text-[15px] leading-relaxed sm:text-[16px]"
              style={{
                borderColor: 'rgba(167,139,250,0.28)',
                background: 'rgba(7,12,23,0.85)',
                color: '#c4b5fd',
                textShadow: '0 0 18px rgba(167,139,250,0.45)',
              }}
            >
              {card.formula}
            </p>
          </div>

          <div className="mt-4">
            <div className="label-micro mb-1.5 flex items-center gap-1.5">
              <Compass size={12} strokeWidth={1.75} />
              映射刚才的操作
            </div>
            <p className="text-[13.5px] leading-relaxed text-ink-secondary">{card.mapping}</p>
          </div>

          <div className="mt-4 grid gap-2 border-t border-hairline pt-3 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <BookMarked size={13} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ink-muted" />
              <div>
                <div className="label-micro">教材对应</div>
                <p className="text-[12px] text-ink-secondary">{card.textbook}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Compass size={13} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ink-muted" />
              <div>
                <div className="label-micro">工程锚点</div>
                <p className="text-[12px] text-ink-secondary">{card.anchor}</p>
              </div>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-hairline bg-subtle/70 px-5 py-3">
          <button type="button" className="btn" onClick={onClose}>
            继续复习当前画面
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