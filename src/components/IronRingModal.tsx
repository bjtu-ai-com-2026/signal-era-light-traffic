import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Torus, X } from 'lucide-react';
import { BADGE_H, BADGE_W, badgeFileName, buildBadgeData, renderBadge } from '../engine/badgeCanvas';
import { IRON_RING } from '../mentors/personas';
import { useGame } from '../state/GameProvider';

export interface IronRingModalProps {
  onClose: () => void;
}

export default function IronRingModal({ onClose }: IronRingModalProps) {
  const { state, setExplorerName, completedCount, cardCount, independentCardCount } = useGame();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const data = useMemo(() => buildBadgeData(state), [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = BADGE_W;
    canvas.height = BADGE_H;
    const ctx = canvas.getContext('2d');
    if (ctx) renderBadge(ctx, data);
  }, [data]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const download = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = badgeFileName(data.explorerName);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setDownloaded(true);
    }, 'image/png');
  }, [data.explorerName]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="关闭铁戒指仪式"
        className="absolute inset-0 bg-[rgba(3,7,18,0.72)] backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="animate-pop paper-card relative flex max-h-[92vh] w-[min(1040px,100%)] flex-col overflow-hidden !rounded-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-signal-indigo/8">
              <Torus size={18} strokeWidth={1.75} className="text-signal-indigo" />
            </span>
            <div>
              <div className="label-micro">IRON RING RITUAL · 终极纪念</div>
              <h2 className="text-[17px] font-bold tracking-tight text-ink-primary">
                {IRON_RING.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-md p-1.5 text-ink-muted transition-colors hover:text-ink-primary"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            <div>
              <div className="label-micro mb-2">THE CHILDREN OF MARTHA · 1993</div>
              <div className="space-y-2.5 border-l-2 border-signal-indigo/45 pl-3.5">
                {IRON_RING.paragraphs.map((p, i) => (
                  <p key={i} className="text-[12.5px] leading-[1.9] text-ink-secondary">
                    {p}
                  </p>
                ))}
              </div>
              <p className="mt-3 text-[10.5px] leading-relaxed text-ink-muted">{IRON_RING.source}</p>

              <div className="mt-4">
                <label htmlFor="explorer-name" className="label-micro mb-1.5 block">
                  你的署名 · 将刻印在纪念章上
                </label>
                <input
                  id="explorer-name"
                  value={state.explorerName}
                  maxLength={20}
                  placeholder="输入你的名字或团队名"
                  onChange={(e) => setExplorerName(e.target.value)}
                  className="w-full rounded-xl border border-hairline bg-canvas px-3 py-2 text-[13px] text-ink-primary placeholder:text-ink-muted focus:border-signal-blue focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="readout rounded-full bg-signal-emerald/8 px-2.5 py-1 text-[11px] font-semibold text-signal-emerald">
                    知识卡 {cardCount}/10
                  </span>
                  <span className="readout rounded-full bg-signal-indigo/8 px-2.5 py-1 text-[11px] font-semibold text-signal-indigo">
                    独立完成 {independentCardCount}
                  </span>
                  <span className="readout rounded-full bg-subtle px-2.5 py-1 text-[11px] text-ink-secondary">
                    通关 {completedCount}/5
                  </span>
                </div>
              </div>
            </div>

            <div className="min-w-0">
              <div className="label-micro mb-2">LIVE PREVIEW · 1200 × 675 PNG</div>
              <div className="overflow-hidden rounded-xl border border-hairline">
                <canvas
                  ref={canvasRef}
                  className="block h-auto w-full"
                  style={{ aspectRatio: `${BADGE_W} / ${BADGE_H}` }}
                  aria-label="铁戒指纪念证书预览"
                />
              </div>
              <button
                type="button"
                className="btn btn-primary mt-3 w-full !py-2.5"
                onClick={download}
              >
                <Download size={15} strokeWidth={1.75} />
                {downloaded ? '已下载 · 再存一份 PNG' : '一键下载 PNG 纪念章'}
              </button>
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline bg-subtle/60 px-5 py-3">
          <span className="text-[11.5px] text-ink-muted">{IRON_RING.oath}</span>
          <button type="button" className="btn" onClick={onClose}>
            返回章节首页
          </button>
        </footer>
      </div>
    </div>
  );
}