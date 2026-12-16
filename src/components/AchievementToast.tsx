import { useEffect } from 'react';
import { Award, BookOpenCheck, X } from 'lucide-react';
import { CARD_BY_ID } from '../data/knowledgeCards';
import { useGame, type ToastPayload } from '../state/GameProvider';
import { CARD_ORDER, EGG_META, type CardId, type EggId } from '../types/game';

function describe(toast: ToastPayload): { title: string; note: string; badge: string } {
  if (toast.kind === 'egg') {
    const meta = EGG_META[toast.id as EggId];
    return { title: meta.nameZh, note: meta.hint, badge: '探索彩蛋' };
  }
  const card = CARD_BY_ID[toast.id as CardId];
  if (toast.kind === 'independent') {
    return { title: card.nameZh, note: '未借助启发线索独立悟出，已记入独立徽章', badge: '独立完成' };
  }
  return { title: card.nameZh, note: card.oneLiner, badge: '知识点已掌握' };
}

export default function AchievementToast() {
  const { toast, dismissToast, cardCount } = useGame();

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(dismissToast, 4200);
    return () => window.clearTimeout(t);
  }, [toast, dismissToast]);

  if (!toast) return null;
  const info = describe(toast);
  const accent = toast.kind === 'egg' ? '#f59e0b' : toast.kind === 'independent' ? '#a78bfa' : '#34d399';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[68px] z-50 flex justify-center px-4">
      <div
        className="animate-rise pointer-events-auto flex max-w-[440px] items-center gap-3 rounded-2xl border bg-surface px-3.5 py-2.5 shadow-lg"
        style={{ borderColor: `${accent}55` }}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
          style={{ background: `${accent}14`, color: accent }}
        >
          {toast.kind === 'egg' ? (
            <Award size={17} strokeWidth={1.75} />
          ) : (
            <BookOpenCheck size={17} strokeWidth={1.75} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="label-micro" style={{ color: accent }}>
            {info.badge}
          </div>
          <div className="truncate text-[13px] font-semibold text-ink-primary">{info.title}</div>
          <div className="truncate text-[11.5px] text-ink-secondary">{info.note}</div>
        </div>
        {toast.kind !== 'egg' ? (
          <span className="readout shrink-0 text-[11px]" style={{ color: accent }}>
            {cardCount}/{CARD_ORDER.length}
          </span>
        ) : null}
        <button
          type="button"
          onClick={dismissToast}
          aria-label="关闭提示"
          className="shrink-0 rounded-md p-1 text-ink-muted transition-colors hover:text-ink-primary"
        >
          <X size={14} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}