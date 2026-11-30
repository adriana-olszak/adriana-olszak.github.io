/** Pure zoom/pan maths for the lightbox. State: content drawn at (x, y) with uniform scale. */
export const MIN_SCALE = 0.1;
export const MAX_SCALE = 8;
export const STEP = 1.25;

export interface View {
  scale: number;
  x: number;
  y: number;
}

export const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/** Largest scale at which the content fits the stage; small content is scaled up (to at most maxUp). */
export function fitScale(w: number, h: number, stageW: number, stageH: number, maxUp = 4): number {
  if (w <= 0 || h <= 0) return 1;
  return Math.min(stageW / w, stageH / h, maxUp);
}

export function centred(w: number, h: number, scale: number, stageW: number, stageH: number): View {
  return { scale, x: (stageW - w * scale) / 2, y: (stageH - h * scale) / 2 };
}

/** Zoom by `factor` keeping the stage point (px, py) over the same content point. */
export function zoomAt(v: View, factor: number, px: number, py: number): View {
  const scale = clampScale(v.scale * factor);
  if (scale === v.scale) return v;
  const k = scale / v.scale;
  return { scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
}

export const stepZoom = (scale: number, dir: 1 | -1) => (dir === 1 ? scale * STEP : scale / STEP);

/** Below this, text in a fitted diagram is too small to read; start zoomed in and let the reader pan. */
export const READABLE = 0.6;

/**
 * The view a figure opens with, for a stage of stageW × stageH with `pad` px of breathing room.
 * Normally "fit". When fitting would shrink the figure below READABLE (very wide diagrams on phones),
 * open at READABLE instead, left-aligned and vertically centred, so the reader pans across it.
 */
export function initialView(w: number, h: number, stageW: number, stageH: number, pad = 32): View {
  const f = fitScale(w, h, stageW - pad, stageH - pad);
  if (f >= READABLE) return centred(w, h, f, stageW, stageH);
  const scale = Math.min(READABLE, (stageH - pad) / h);
  return { scale, x: pad / 2, y: (stageH - h * scale) / 2 };
}
