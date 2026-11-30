import { describe, it, expect } from 'vitest';
import { fitScale, clampScale, zoomAt, centred, MIN_SCALE, MAX_SCALE, stepZoom, initialView, READABLE } from '../../src/lib/zoom';

describe('lightbox zoom maths', () => {
  it('fits content to the stage, scaling small figures UP to fill the screen', () => {
    expect(fitScale(600, 300, 1200, 800)).toBeCloseTo(2); // width-bound upscale
    expect(fitScale(2400, 600, 1200, 800)).toBeCloseTo(0.5); // downscale
    expect(fitScale(100, 100, 1200, 800, 4)).toBe(4); // capped upscale
  });
  it('clamps scale to sane limits', () => {
    expect(clampScale(100)).toBe(MAX_SCALE);
    expect(clampScale(0.0001)).toBe(MIN_SCALE);
  });
  it('centres content in the stage', () => {
    expect(centred(600, 300, 2, 1400, 800)).toEqual({ scale: 2, x: 100, y: 100 });
  });
  it('zooms around a point, keeping that point fixed on screen', () => {
    const s0 = { scale: 1, x: 0, y: 0 };
    const s1 = zoomAt(s0, 2, 100, 50);
    expect(s1.scale).toBe(2);
    // content point under the cursor before: ((100-0)/1, (50-0)/1) = (100, 50); after: x + 100*2 = 100
    expect(s1.x + 100 * s1.scale).toBeCloseTo(100);
    expect(s1.y + 50 * s1.scale).toBeCloseTo(50);
  });
  it('does not move when the zoom is already at its limit', () => {
    const s = { scale: MAX_SCALE, x: 10, y: 20 };
    expect(zoomAt(s, 2, 300, 300)).toEqual(s);
  });
  it('steps zoom in and out by a fixed factor', () => {
    expect(stepZoom(1, 1)).toBeCloseTo(1.25);
    expect(stepZoom(1, -1)).toBeCloseTo(0.8);
  });
});

describe('initial view', () => {
  it('uses the fit view when it is readable', () => {
    const v = initialView(1200, 640, 1440, 838);
    expect(v.scale).toBeCloseTo(fitScale(1200, 640, 1408, 806));
  });
  it('opens very wide content at a readable scale, left-aligned and vertically centred, instead of a tiny fit', () => {
    const v = initialView(2300, 200, 390, 782);
    expect(v.scale).toBe(READABLE);
    expect(v.x).toBe(16);
    expect(v.y).toBeCloseTo((782 - 200 * READABLE) / 2);
  });
});
