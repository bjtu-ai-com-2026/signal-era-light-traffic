import { CHAPTERS } from '../data/chapters';
import { IRON_RING, PERSONAS } from '../mentors/personas';
import {
  countCards,
  countCompleted,
  countEggs,
  countIndependentCards,
  EGG_META,
  EGG_ORDER,
  type GameState,
} from '../types/game';

export const BADGE_W = 1200;
export const BADGE_H = 675;

export interface BadgeChapter {
  index: number;
  nameEn: string;
  titleZh: string;
  completed: boolean;
  independent: boolean;
  accent: string;
}

export interface BadgeEgg {
  nameZh: string;
  nameEn: string;
  unlocked: boolean;
}

export interface BadgeData {
  explorerName: string;
  dateLabel: string;
  chapters: BadgeChapter[];
  eggs: BadgeEgg[];
  oath: string;
  quote: string;
  quoteSource: string;
  completedCount: number;
  cardCount: number;
  independentCount: number;
  eggCount: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BadgeLayout {
  outer: Rect;
  inner: Rect;
  topBarY: number;
  dividerY: number;
  ring: { cx: number; cy: number; r: number; bandR: number };
  right: { x: number; w: number };
  nameLabelY: number;
  nameY: number;
  oathY: number;
  chapterRow: { y: number; h: number; cellW: number; gap: number };
  eggRow: { y: number; h: number; cellW: number; gap: number };
  cardStripY: number;
  quoteY: number;
  quoteSourceY: number;
  heritageY: number;
  footerDividerY: number;
  footerY: number;
}

export function badgeLayout(): BadgeLayout {
  return {
    outer: { x: 16, y: 16, w: BADGE_W - 32, h: BADGE_H - 32 },
    inner: { x: 26, y: 26, w: BADGE_W - 52, h: BADGE_H - 52 },
    topBarY: 62,
    dividerY: 92,
    ring: { cx: 259, cy: 350, r: 112, bandR: 152 },
    right: { x: 500, w: 652 },
    nameLabelY: 126,
    nameY: 172,
    oathY: 210,
    cardStripY: 250,
    chapterRow: { y: 282, h: 92, cellW: 124, gap: 8 },
    eggRow: { y: 390, h: 62, cellW: 124, gap: 8 },
    quoteY: 482,
    quoteSourceY: 550,
    footerDividerY: 584,
    footerY: 614,
    heritageY: 634,
  };
}

const CJK = /[\u3000-\u9fff\uff00-\uffef]/;

export function wrapLines(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
): string[] {
  const tokens: string[] = [];
  let buf = '';
  for (const ch of text) {
    if (CJK.test(ch)) {
      if (buf) tokens.push(buf);
      buf = '';
      tokens.push(ch);
    } else if (ch === ' ') {
      if (buf) tokens.push(buf);
      buf = '';
      tokens.push(' ');
    } else {
      buf += ch;
    }
  }
  if (buf) tokens.push(buf);

  const lines: string[] = [];
  let line = '';
  for (const token of tokens) {
    const candidate = line + token;
    if (measure(candidate.trimEnd()) > maxWidth && line.trim()) {
      lines.push(line.trimEnd());
      line = token === ' ' ? '' : token;
    } else {
      line = candidate;
    }
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines.length > 0 ? lines : [''];
}

export function sanitizeExplorerName(raw: string): string {
  const cleaned = raw.replace(/[^\p{L}\p{N} _-]/gu, '').trim();
  return (cleaned || 'EXPLORER').slice(0, 20);
}

export function badgeFileName(name: string): string {
  const safe = sanitizeExplorerName(name).replace(/\s+/g, '-');
  return `signal-era-iron-ring-${safe}.png`;
}

export function buildBadgeData(state: GameState, now = new Date()): BadgeData {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return {
    explorerName: sanitizeExplorerName(state.explorerName),
    dateLabel: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    chapters: CHAPTERS.map((c) => ({
      index: c.index,
      nameEn: c.id.toUpperCase(),
      titleZh: c.titleZh,
      completed: state.chapters[c.id].completed,
      independent: state.chapters[c.id].independent,
      accent: c.accent,
    })),
    eggs: EGG_ORDER.map((id) => ({
      nameZh: EGG_META[id].nameZh,
      nameEn: EGG_META[id].nameEn,
      unlocked: Boolean(state.eggs[id]),
    })),
    oath: IRON_RING.oath,
    quote: PERSONAS.pasupathy.beyond.quote,
    quoteSource: 'S. Pasupathy, Light Traffic, 1993',
    completedCount: countCompleted(state),
    cardCount: countCards(state),
    independentCount: countIndependentCards(state),
    eggCount: countEggs(state),
  };
}

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
const SANS =
  'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';

const IVORY = '#0b1120';
const HAIRLINE = 'rgba(148,163,184,0.22)';
const INK = '#f1f5f9';
const INK_SOFT = '#a6b4cc';
const INK_MUTED = '#6c7d9b';
const GOLD = '#f59e0b';
const INDIGO = '#a78bfa';
const EMERALD = '#34d399';

function font(size: number, weight = 400, mono = false, italic = false): string {
  return `${italic ? 'italic ' : ''}${weight} ${size}px ${mono ? MONO : SANS}`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawIronRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  const facets = 18;
  const inner = r * 0.62;
  const metal = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  metal.addColorStop(0, '#9ca3af');
  metal.addColorStop(0.3, '#f8fafc');
  metal.addColorStop(0.52, '#6b7280');
  metal.addColorStop(0.76, '#e5e7eb');
  metal.addColorStop(1, '#4b5563');

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= facets; i += 1) {
    const a = (i / facets) * Math.PI * 2 - Math.PI / 2;
    const rr = r * (i % 2 === 0 ? 1 : 0.965);
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  for (let i = facets; i >= 0; i -= 1) {
    const a = (i / facets) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(a) * inner;
    const y = cy + Math.sin(a) * inner;
    if (i === facets) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = metal;
  ctx.fill('evenodd');
  ctx.strokeStyle = 'rgba(203,213,225,0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15,23,42,0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < facets; i += 1) {
    const a = (i / facets) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * r * 0.985, cy + Math.sin(a) * r * 0.985);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  for (let i = 0; i < 26; i += 1) {
    const a = i * 2.399;
    const rr = inner + (((i * 37) % 100) / 100) * (r - inner);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPhaseBand(ctx: CanvasRenderingContext2D, cx: number, cy: number, bandR: number): void {
  const bits = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1];
  const draw = (color: string, offset: number, width: number, alpha: number): void => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let phase = 0;
    const steps = 720;
    for (let i = 0; i <= steps; i += 1) {
      const u = i / steps;
      const idx = Math.min(bits.length - 1, Math.floor(u * bits.length));
      const frac = u * bits.length - idx;
      const phi = phase + Math.PI * 0.5 * (2 * bits[idx] - 1) * frac;
      if (frac >= 1 - 1e-9) phase += Math.PI * 0.5 * (2 * bits[idx] - 1);
      const rr = bandR + Math.sin(phi + offset) * 16;
      const a = u * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  };
  draw(GOLD, 0, 2, 0.9);
  draw(INDIGO, Math.PI / 2, 1.6, 0.75);
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.44;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLock(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy - 2.5, 3.2, Math.PI, 0);
  ctx.stroke();
  ctx.strokeRect(cx - 4.6, cy - 0.4, 9.2, 7);
  ctx.restore();
}

/** 深午夜蓝 × 烫金双层精细边框典藏证书。 */
export function renderBadge(ctx: CanvasRenderingContext2D, data: BadgeData): void {
  const L = badgeLayout();
  const measure = (s: string): number => ctx.measureText(s).width;

  ctx.save();
  ctx.clearRect(0, 0, BADGE_W, BADGE_H);
  ctx.fillStyle = IVORY;
  ctx.fillRect(0, 0, BADGE_W, BADGE_H);

  ctx.strokeStyle = 'rgba(148,163,184,0.07)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 40; x < BADGE_W; x += 40) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, BADGE_H);
  }
  for (let y = 40; y < BADGE_H; y += 40) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(BADGE_W, y + 0.5);
  }
  ctx.stroke();

  const glow = ctx.createRadialGradient(L.ring.cx, L.ring.cy, 20, L.ring.cx, L.ring.cy, 250);
  glow.addColorStop(0, 'rgba(245,158,11,0.12)');
  glow.addColorStop(1, 'rgba(245,158,11,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 100, 480, 520);

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(L.outer.x, L.outer.y, L.outer.w, L.outer.h);
  ctx.strokeStyle = 'rgba(56,189,248,0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(L.inner.x, L.inner.y, L.inner.w, L.inner.h);

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.4;
  for (const [cx, cy] of [
    [L.outer.x, L.outer.y],
    [L.outer.x + L.outer.w, L.outer.y],
    [L.outer.x, L.outer.y + L.outer.h],
    [L.outer.x + L.outer.w, L.outer.y + L.outer.h],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy);
    ctx.lineTo(cx + 9, cy);
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx, cy + 9);
    ctx.stroke();
  }

  ctx.textBaseline = 'alphabetic';
  ctx.font = font(15, 600, true);
  ctx.fillStyle = INK_SOFT;
  ctx.textAlign = 'left';
  ctx.fillText('SIGNAL ERA · LIGHT TRAFFIC // IRON RING COMMEMORATIVE CERTIFICATE', 48, L.topBarY);
  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.fillText(`ISSUED ${data.dateLabel}`, BADGE_W - 48, L.topBarY);

  ctx.strokeStyle = HAIRLINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(48, L.dividerY);
  ctx.lineTo(BADGE_W - 48, L.dividerY);
  ctx.stroke();

  drawPhaseBand(ctx, L.ring.cx, L.ring.cy, L.ring.bandR);
  drawIronRing(ctx, L.ring.cx, L.ring.cy, L.ring.r);

  ctx.textAlign = 'center';
  ctx.font = font(13, 600, true);
  ctx.fillStyle = INK_SOFT;
  ctx.fillText('THE IRON RING · 工程师的铁戒指', L.ring.cx, L.ring.cy + L.ring.bandR + 52);
  ctx.font = font(11, 400, true);
  ctx.fillStyle = INK_MUTED;
  ctx.fillText('PASUPATHY · THE CHILDREN OF MARTHA · 1993', L.ring.cx, L.ring.cy + L.ring.bandR + 74);

  const rx = L.right.x;
  ctx.textAlign = 'left';
  ctx.font = font(12, 600, true);
  ctx.fillStyle = INK_MUTED;
  ctx.fillText('EXPLORER · 探索者署名', rx, L.nameLabelY);
  ctx.font = font(38, 700);
  ctx.fillStyle = INK;
  ctx.fillText(data.explorerName, rx, L.nameY);

  ctx.font = font(17, 400);
  ctx.fillStyle = INK_SOFT;
  const oathLines = wrapLines(data.oath, L.right.w, (s) => {
    ctx.font = font(17, 400);
    return measure(s);
  });
  oathLines.slice(0, 2).forEach((line, i) => ctx.fillText(line, rx, L.oathY + i * 26));

  ctx.textAlign = 'left';
  ctx.font = font(10.5, 600, true);
  ctx.fillStyle = INK_MUTED;
  ctx.fillText(`KNOWLEDGE CARDS  ${data.cardCount}/10`, rx, L.cardStripY - 6);
  const slotW = (L.right.w - 9 * 4) / 10;
  for (let i = 0; i < 10; i += 1) {
    const x = rx + i * (slotW + 4);
    const owned = i < data.cardCount;
    roundRectPath(ctx, x, L.cardStripY, slotW, 10, 3);
    ctx.fillStyle = owned ? 'rgba(52,211,153,0.55)' : 'rgba(148,163,184,0.14)';
    ctx.fill();
    ctx.strokeStyle = owned ? 'rgba(245,158,11,0.5)' : HAIRLINE;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  data.chapters.forEach((c, i) => {
    const x = rx + i * (L.chapterRow.cellW + L.chapterRow.gap);
    const y = L.chapterRow.y;
    roundRectPath(ctx, x, y, L.chapterRow.cellW, L.chapterRow.h, 8);
    ctx.fillStyle = c.completed ? 'rgba(52,211,153,0.1)' : '#121b2e';
    ctx.fill();
    ctx.strokeStyle = c.completed ? 'rgba(52,211,153,0.5)' : HAIRLINE;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = font(11, 600, true);
    ctx.fillStyle = c.accent;
    ctx.fillText(String(c.index).padStart(2, '0'), x + 10, y + 20);

    if (c.independent) {
      drawStar(ctx, x + L.chapterRow.cellW - 16, y + 16, 7, INDIGO);
    }

    ctx.textAlign = 'left';
    ctx.font = font(13, 600);
    ctx.fillStyle = c.completed ? INK : INK_MUTED;
    ctx.fillText(c.titleZh, x + 10, y + 48);
    ctx.font = font(9.5, 500, true);
    ctx.fillStyle = INK_MUTED;
    ctx.fillText(c.nameEn, x + 10, y + 64);

    ctx.beginPath();
    ctx.arc(x + 14, y + 78, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = c.completed ? EMERALD : 'rgba(148,163,184,0.4)';
    ctx.fill();
    ctx.font = font(9.5, 600, true);
    ctx.fillStyle = c.completed ? EMERALD : INK_MUTED;
    ctx.fillText(c.completed ? 'COMPLETE' : 'PENDING', x + 23, y + 81);
  });

  data.eggs.forEach((e, i) => {
    const x = rx + i * (L.eggRow.cellW + L.eggRow.gap);
    const y = L.eggRow.y;
    roundRectPath(ctx, x, y, L.eggRow.cellW, L.eggRow.h, 8);
    ctx.fillStyle = e.unlocked ? 'rgba(245,158,11,0.1)' : '#121b2e';
    ctx.fill();
    ctx.strokeStyle = e.unlocked ? 'rgba(245,158,11,0.5)' : HAIRLINE;
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (e.unlocked) drawStar(ctx, x + 16, y + 20, 7, GOLD);
    else drawLock(ctx, x + 16, y + 19, INK_MUTED);

    ctx.textAlign = 'left';
    ctx.font = font(11.5, 600);
    ctx.fillStyle = e.unlocked ? GOLD : INK_MUTED;
    ctx.fillText(e.nameZh, x + 28, y + 24);
    ctx.font = font(8.5, 500, true);
    ctx.fillStyle = INK_MUTED;
    ctx.fillText(e.nameEn, x + 10, y + 46);
  });

  ctx.font = font(17, 400, false, true);
  const quoteLines = wrapLines(`“${data.quote}”`, L.right.w, (s) => {
    ctx.font = font(17, 400, false, true);
    return measure(s);
  });
  ctx.fillStyle = INDIGO;
  quoteLines.slice(0, 2).forEach((line, i) => ctx.fillText(line, rx, L.quoteY + i * 25));
  ctx.font = font(12, 500, true);
  ctx.fillStyle = INK_MUTED;
  ctx.fillText(`— ${data.quoteSource}`, rx, L.quoteSourceY);

  ctx.strokeStyle = HAIRLINE;
  ctx.beginPath();
  ctx.moveTo(48, L.footerDividerY);
  ctx.lineTo(BADGE_W - 48, L.footerDividerY);
  ctx.stroke();

  ctx.font = font(12, 500, true);
  ctx.fillStyle = INK_MUTED;
  ctx.textAlign = 'left';
  ctx.fillText('STUDYHACK · COMMUNICATIONS PRINCIPLES LAB // QODER', 48, L.footerY);
  ctx.textAlign = 'right';
  ctx.fillStyle = EMERALD;
  ctx.fillText(
    `${data.cardCount}/10 CONCEPTS · ${data.independentCount} UNASSISTED · ${data.completedCount}/5 CHAPTERS`,
    BADGE_W - 48,
    L.footerY,
  );
  ctx.textAlign = 'left';
  ctx.font = font(10.5, 400, true);
  ctx.fillStyle = INK_MUTED;
  ctx.fillText(
    'R. Kipling, The Sons of Martha  →  S. Pasupathy, The Children of Martha, IEEE Comms Magazine, 1993.12',
    48,
    L.heritageY,
  );
  ctx.restore();
}

export function renderBadgeToCanvas(data: BadgeData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = BADGE_W;
  canvas.height = BADGE_H;
  const ctx = canvas.getContext('2d');
  if (ctx) renderBadge(ctx, data);
  return canvas;
}