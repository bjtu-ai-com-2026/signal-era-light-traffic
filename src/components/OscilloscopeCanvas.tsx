import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { drawGraticule, type GraticuleOptions } from '../engine/scope';

export type ScopeDraw = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
) => void;

export interface OscilloscopeCanvasProps {
  draw: ScopeDraw;
  graticule?: GraticuleOptions;
  className?: string;
  children?: ReactNode;
  ariaLabel?: string;
}

/** 明亮制图纸画布：高分屏锐利、无任何伪科幻装饰，任何屏幕都不被压扁。 */
export default function OscilloscopeCanvas({
  draw,
  graticule,
  className = '',
  children,
  ariaLabel = '交互制图画布',
}: OscilloscopeCanvasProps) {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef<ScopeDraw>(draw);
  const gridRef = useRef<GraticuleOptions | undefined>(graticule);
  const sizeRef = useRef({ w: 0, h: 0 });

  useLayoutEffect(() => {
    drawRef.current = draw;
    gridRef.current = graticule;
  });

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const applySize = (): void => {
      const rect = shell.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 立刻同步补绘一帧，消除切幕/缩放时的首帧空白
      ctx.clearRect(0, 0, w, h);
      drawGraticule(ctx, w, h, gridRef.current);
      drawRef.current(ctx, w, h, 0);
    };

    applySize();
    const observer = new ResizeObserver(applySize);
    observer.observe(shell);

    let raf = 0;
    const start = performance.now();
    const loop = (now: number): void => {
      raf = window.requestAnimationFrame(loop);
      if (document.visibilityState === 'hidden') return;
      const { w, h } = sizeRef.current;
      if (w < 2 || h < 2) return;
      ctx.clearRect(0, 0, w, h);
      drawGraticule(ctx, w, h, gridRef.current);
      drawRef.current(ctx, w, h, (now - start) / 1000);
    };
    raf = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={shellRef}
      className={`relative min-h-[240px] overflow-hidden rounded-xl border border-hairline bg-canvas ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" role="img" aria-label={ariaLabel} />
      {children}
    </div>
  );
}