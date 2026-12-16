import { describe, expect, it } from 'vitest';
import {
  BADGE_H,
  BADGE_W,
  badgeFileName,
  badgeLayout,
  buildBadgeData,
  sanitizeExplorerName,
  wrapLines,
} from '../badgeCanvas';
import { completeChapter, createDefaultGameState, masterCard, unlockEgg } from '../../types/game';

const approxMeasure = (s: string): number => {
  let w = 0;
  for (const ch of s) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 17 : 8.6;
  return w;
};

describe('铁戒指勋章构图安全', () => {
  it('画布严格 1200×675，双层边框与四角十字都在画布内', () => {
    expect(BADGE_W).toBe(1200);
    expect(BADGE_H).toBe(675);
    const L = badgeLayout();
    for (const r of [L.outer, L.inner]) {
      expect(r.x).toBeGreaterThanOrEqual(9);
      expect(r.y).toBeGreaterThanOrEqual(9);
      expect(r.x + r.w).toBeLessThanOrEqual(BADGE_W - 9);
      expect(r.y + r.h).toBeLessThanOrEqual(BADGE_H - 9);
    }
    expect(L.inner.x).toBeGreaterThan(L.outer.x);
    expect(L.inner.w).toBeLessThan(L.outer.w);
  });

  it('5 关徽章与 5 彩蛋横排恰好铺满右栏且不越界', () => {
    const L = badgeLayout();
    for (const row of [L.chapterRow, L.eggRow]) {
      const total = 5 * row.cellW + 4 * row.gap;
      expect(total).toBeLessThanOrEqual(L.right.w);
      expect(L.right.x + total).toBeLessThanOrEqual(L.inner.x + L.inner.w);
    }
  });

  it('各行纵向不重叠，页脚留白充足', () => {
    const L = badgeLayout();
    expect(L.nameY).toBeLessThan(L.oathY);
    expect(L.oathY + 26).toBeLessThan(L.cardStripY);
    expect(L.cardStripY + 10).toBeLessThan(L.chapterRow.y);
    expect(L.heritageY).toBeLessThan(L.inner.y + L.inner.h);
    expect(L.heritageY).toBeGreaterThan(L.footerY);
    expect(L.chapterRow.y + L.chapterRow.h).toBeLessThan(L.eggRow.y);
    expect(L.eggRow.y + L.eggRow.h).toBeLessThan(L.quoteY);
    expect(L.quoteSourceY).toBeLessThan(L.footerDividerY);
    expect(L.footerY).toBeLessThan(L.inner.y + L.inner.h);
  });

  it('铁戒指与波形光带完整落在左主视觉区内', () => {
    const L = badgeLayout();
    expect(L.ring.cx - L.ring.bandR - 16).toBeGreaterThan(L.inner.x);
    expect(L.ring.cx + L.ring.bandR + 16).toBeLessThan(L.right.x);
    expect(L.ring.cy - L.ring.bandR - 16).toBeGreaterThan(L.dividerY);
    expect(L.ring.cy + L.ring.bandR + 80).toBeLessThan(L.footerDividerY);
  });
});

describe('勋章文案与署名', () => {
  it('中英混排换行不超宽', () => {
    const oath = '既为自己成为工程师而自豪，又始终保持谦逊与责任。';
    const lines = wrapLines(oath, 652, approxMeasure);
    expect(lines.length).toBeGreaterThanOrEqual(1);
    for (const l of lines) expect(approxMeasure(l)).toBeLessThanOrEqual(652);
    expect(lines.join('')).toBe(oath);

    const quote =
      '“To find humour in the subject most dear to you is an expression of your love for it.”';
    const qLines = wrapLines(quote, 652, approxMeasure);
    expect(qLines.length).toBeGreaterThan(1);
    for (const l of qLines) expect(approxMeasure(l)).toBeLessThanOrEqual(652);
    expect(wrapLines('', 100, approxMeasure)).toEqual(['']);
  });

  it('署名清洗非法字符并限长，空名有体面回落', () => {
    expect(sanitizeExplorerName('  张三  ')).toBe('张三');
    expect(sanitizeExplorerName('../../etc/passwd')).toBe('etcpasswd');
    expect(sanitizeExplorerName('<script>x</script>')).toBe('scriptxscript');
    expect(sanitizeExplorerName('')).toBe('EXPLORER');
    expect(sanitizeExplorerName('x'.repeat(50)).length).toBe(20);
    expect(badgeFileName('张 三')).toBe('signal-era-iron-ring-张-三.png');
    expect(badgeFileName('')).toBe('signal-era-iron-ring-EXPLORER.png');
  });

  it('从游戏状态构建 5 关 + 5 彩蛋与计数', () => {
    let state = createDefaultGameState();
    state = completeChapter(state, 'pierce', false, 1);
    state = completeChapter(state, 'shannon', true, 2);
    state = masterCard(state, 'fourier', false, 3);
    state = masterCard(state, 'nyquist', true, 4);
    state = unlockEgg(state, 'unicycle-stopper', 5);
    state = { ...state, explorerName: '李四' };
    const data = buildBadgeData(state, new Date(2026, 10, 29));
    expect(data.chapters.length).toBe(5);
    expect(data.eggs.length).toBe(5);
    expect(data.completedCount).toBe(2);
    expect(data.cardCount).toBe(2);
    expect(data.independentCount).toBe(1);
    expect(data.eggCount).toBe(1);
    expect(data.explorerName).toBe('李四');
    expect(data.dateLabel).toBe('2026-11-29');
    expect(data.chapters[0].independent).toBe(true);
    expect(data.chapters[4].independent).toBe(false);
    expect(data.chapters[1].completed).toBe(false);
    expect(data.eggs[4].unlocked).toBe(true);
    expect(data.quote).toContain('To find humour');
    expect(data.oath.length).toBeGreaterThan(10);
  });
});