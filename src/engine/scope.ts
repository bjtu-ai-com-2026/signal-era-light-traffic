export interface ScopePoint {
  x: number;
  y: number;
}

export interface PhosphorOptions {
  width?: number;
  glowWidth?: number;
  glowAlpha?: number;
  alpha?: number;
  dash?: number[];
  glow?: boolean;
}

/** 黑曜科学剧场色板：全屏仅天穹蓝 + 琥珀暖金两个标志主色。 */
export const SCOPE_COLORS = {
  cyan: '#38bdf8',
  blue: '#38bdf8',
  emerald: '#34d399',
  amber: '#f59e0b',
  crimson: '#fb7185',
  violet: '#a78bfa',
  indigo: '#a78bfa',
  azure: '#38bdf8',
  ink: '#f1f5f9',
  gridMinor: 'rgba(148, 163, 184, 0.08)',
  gridMajor: 'rgba(148, 163, 184, 0.18)',
  axisText: '#6c7d9b',
} as const;

/** 画布内文字与刻度必须留出的上下安全边距，避免贴边裁切。 */
export const SAFE_TOP = 30;
export const SAFE_BOTTOM = 26;

export interface PlotBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  w: number;
  h: number;
}

export function plotBox(w: number, h: number, padL = 34, padR = 14): PlotBox {
  const x0 = padL;
  const x1 = Math.max(padL + 2, w - padR);
  const y0 = SAFE_TOP;
  const y1 = Math.max(SAFE_TOP + 2, h - SAFE_BOTTOM);
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

export const readoutTopY = SAFE_TOP + 6;
export const readoutBottomY = (h: number): number => h - SAFE_BOTTOM - 6;

export interface GraticuleOptions {
  cols?: number;
  rows?: number;
  ticks?: boolean;
  centerCross?: boolean;
}

/** 黑曜舞台精密网格：极细冷灰，绝不喧宾夺主。 */
export function drawGraticule(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  options: GraticuleOptions = {},
): void {
  const cols = options.cols ?? 10;
  const rows = options.rows ?? 6;
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = SCOPE_COLORS.gridMinor;
  ctx.beginPath();
  for (let i = 1; i < cols; i += 1) {
    const x = Math.round((w * i) / cols) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let j = 1; j < rows; j += 1) {
    const y = Math.round((h * j) / rows) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  if (options.centerCross !== false) {
    const cy = Math.round(h / 2) + 0.5;
    ctx.strokeStyle = SCOPE_COLORS.gridMajor;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(w, cy);
    ctx.stroke();
  }
  ctx.restore();
}

/** 3Blue1Brown 级发光线：2.2px 锐利实描 + 柔和微光。 */
export function drawPhosphorPath(
  ctx: CanvasRenderingContext2D,
  points: ScopePoint[],
  color: string,
  options: PhosphorOptions = {},
): void {
  if (points.length < 2) return;
  const width = options.width ?? 2.2;
  const alpha = options.alpha ?? 1;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  if (options.dash) ctx.setLineDash(options.dash);

  if (options.glow === true) {
    ctx.save();
    ctx.globalAlpha = (options.glowAlpha ?? 0.12) * alpha;
    ctx.lineWidth = options.glowWidth ?? width * 3;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
    ctx.restore();
  }

  ctx.lineWidth = options.dash ? Math.min(width, 1.6) : width;
  if (!options.dash) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y);
  ctx.stroke();
  ctx.restore();
}

export function drawDashedPath(
  ctx: CanvasRenderingContext2D,
  points: ScopePoint[],
  color: string = SCOPE_COLORS.amber,
  width = 1.8,
): void {
  drawPhosphorPath(ctx, points, color, { width, dash: [7, 5], alpha: 0.95 });
}

export function drawGlowDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha * 0.16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawScopeText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string = SCOPE_COLORS.axisText,
  size = 11,
  align: CanvasTextAlign = 'left',
): void {
  ctx.save();
  ctx.font = `${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** 画布内读数：石板衬片 + 金属细边，压在发光曲线上也清晰。 */
export function drawReadout(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  align: 'left' | 'right' = 'left',
  size = 11,
): void {
  ctx.save();
  ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textBaseline = 'middle';
  const width = ctx.measureText(text).width;
  const padX = 6;
  const left = align === 'right' ? x - width - padX : x - padX;
  const boxY = y - size * 0.85;
  const boxH = size * 1.7;
  ctx.fillStyle = 'rgba(18,27,46,0.92)';
  ctx.strokeStyle = 'rgba(148,163,184,0.28)';
  ctx.lineWidth = 1;
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(left, boxY, width + padX * 2, boxH, 5);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillRect(left, boxY, width + padX * 2, boxH);
    ctx.strokeRect(left, boxY, width + padX * 2, boxH);
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function fillUnderCurve(
  ctx: CanvasRenderingContext2D,
  points: ScopePoint[],
  baseline: number,
  color: string,
  alpha = 0.1,
): void {
  if (points.length < 2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0].x, baseline);
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.lineTo(points[points.length - 1].x, baseline);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}