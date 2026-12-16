import { describe, expect, it } from 'vitest';
import { plotBox, readoutBottomY, readoutTopY, SAFE_BOTTOM, SAFE_TOP } from '../scope';

/** 四角 HUD 占据的纵向条带（OscilloscopeCanvas 中 top-2 / bottom-2 + 10px 字号）。 */
const HUD_TOP = { from: 8, to: 20 };
const hudBottom = (h: number): { from: number; to: number } => ({ from: h - 20, to: h - 8 });

describe('Canvas 安全留白契约', () => {
  const heights = [110, 140, 169, 178, 200, 260, 346, 400];

  it('绘图区上下边界均避开四角 HUD', () => {
    for (const h of heights) {
      const box = plotBox(900, h);
      expect(box.y0).toBeGreaterThanOrEqual(SAFE_TOP);
      expect(box.y1).toBeLessThanOrEqual(h - SAFE_BOTTOM);
      expect(box.y0).toBeGreaterThan(HUD_TOP.to);
      expect(box.y1).toBeLessThan(hudBottom(h).from);
      expect(box.h).toBeGreaterThan(0);
    }
  });

  it('屏内读数文字（含 10px 字高）完全落在安全区内', () => {
    for (const h of heights) {
      const half = 10 * 0.82;
      const top = readoutTopY;
      const bottom = readoutBottomY(h);
      expect(top - half).toBeGreaterThan(HUD_TOP.to);
      expect(bottom + half).toBeLessThan(hudBottom(h).from);
      expect(top).toBeGreaterThanOrEqual(SAFE_TOP);
      expect(bottom).toBeLessThanOrEqual(h - SAFE_BOTTOM);
    }
  });

  it('极窄画布也不会产生负高度或 NaN', () => {
    for (const h of [40, 56, 60]) {
      const box = plotBox(200, h);
      expect(Number.isFinite(box.h)).toBe(true);
      expect(box.h).toBeGreaterThan(0);
      expect(box.y1).toBeGreaterThan(box.y0);
    }
    const narrow = plotBox(20, 120, 34, 14);
    expect(narrow.w).toBeGreaterThan(0);
  });
});