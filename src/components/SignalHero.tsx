import { useEffect, useRef } from 'react';
import { drawPhosphorPath, SCOPE_COLORS } from '../engine/scope';

/** 首页英雄区：轻盈流动的连续相位载波 + 发光采样点，尊重 prefers-reduced-motion。 */
export default function SignalHero() {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef(0.5);

  useEffect(() => {
    const shell = shellRef.current;
    const canvas = canvasRef.current;
    if (!shell || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    const applySize = (): void => {
      const rect = shell.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    applySize();
    const observer = new ResizeObserver(applySize);
    observer.observe(shell);

    const onMove = (e: PointerEvent): void => {
      const rect = shell.getBoundingClientRect();
      pointerRef.current = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    };
    shell.addEventListener('pointermove', onMove);

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const render = (t: number): void => {
      ctx.clearRect(0, 0, w, h);
      const mid = h * 0.56;
      const amp = h * 0.2;
      const steps = Math.max(140, Math.floor(w / 3));
      const focus = pointerRef.current;

      const wave: { x: number; y: number }[] = [];
      const envelope: { x: number; y: number }[] = [];
      // 处处光滑的匀速行波：两个谐波同向平移，跨比特边界绝不重置相位
      for (let i = 0; i <= steps; i += 1) {
        const u = i / steps;
        const near = Math.exp(-Math.pow((u - focus) * 4.2, 2));
        const a = amp * (0.62 + 0.38 * near);
        const v =
          Math.sin(2 * Math.PI * 2.4 * u - t * 1.15) * 0.72 +
          Math.sin(2 * Math.PI * 4.8 * u - t * 1.75) * 0.28;
        wave.push({ x: u * w, y: mid - v * a });
        envelope.push({ x: u * w, y: mid - a });
      }

      drawPhosphorPath(ctx, envelope, SCOPE_COLORS.amber, {
        width: 1.2,
        dash: [6, 6],
        alpha: 0.4,
      });
      drawPhosphorPath(ctx, wave, SCOPE_COLORS.blue, { width: 2.2, alpha: 0.95 });

      const sampleCount = 26;
      for (let i = 0; i <= sampleCount; i += 1) {
        const u = i / sampleCount;
        const idx = Math.min(wave.length - 1, Math.round(u * (wave.length - 1)));
        const p = wave[idx];
        const near = Math.exp(-Math.pow((u - focus) * 4.2, 2));
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.55 * near;
        ctx.fillStyle = SCOPE_COLORS.amber;
        ctx.shadowColor = SCOPE_COLORS.amber;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 + 1.4 * near, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    let raf = 0;
    const start = performance.now();
    if (reduced) {
      render(0);
    } else {
      const loop = (now: number): void => {
        raf = window.requestAnimationFrame(loop);
        if (document.visibilityState === 'hidden') return;
        render((now - start) / 1000);
      };
      raf = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      shell.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div ref={shellRef} className="pointer-events-auto absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />
    </div>
  );
}