/**
 * Hand-drawn generated covers (also the OG/share images). Pure: spec in, SVG string out.
 * rough.js's generator API needs no DOM; the wobble is seeded from the post id.
 */
import rough from 'roughjs';
import { slugifyTag } from './posts';
import brand from '../styles/brand.json';

export type CoverMode = 'light' | 'dark';
export const COVER_W = 1200;
export const COVER_H = 630;
export const MAX_LABEL = 18;
export const MAX_BOXES = 4;
export const BYLINE = 'adriana olszak';

export interface CoverPost {
  id: string;
  title: string;
  tags?: readonly string[];
  series?: { name: string };
  /** Reading time in minutes (see readingMinutes in share.ts). */
  minutes?: number;
  cover?: { labels?: readonly string[]; marked?: number };
}
export interface CoverSpec {
  seed: number;
  kicker?: string;
  title: string;
  labels: string[];
  marked?: number;
  byline: string;
  pill?: string;
}

/** Stable non-negative integer hash (FNV-1a) of a post id. */
export function seedFrom(id: string): number {
  let h = 2166136261;
  for (const ch of id) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const clip = (s: string, max: number) => {
  const chars = [...s.trim()];
  return chars.length <= max ? chars.join('') : chars.slice(0, max - 1).join('').trimEnd() + '…';
};

export function coverSpec(post: CoverPost): CoverSpec {
  const raw = post.cover?.labels?.length ? post.cover.labels : (post.tags ?? []);
  const labels = raw.filter((l) => l.trim()).slice(0, MAX_BOXES).map((l) => clip(l, MAX_LABEL));
  const m = post.cover?.marked;
  return {
    seed: seedFrom(post.id),
    kicker: post.series?.name ?? post.tags?.[0],
    title: post.title,
    labels,
    marked: m !== undefined && m >= 0 && m < labels.length ? m : undefined,
    byline: BYLINE,
    pill: [post.tags?.[0] ? `#${slugifyTag(post.tags[0])}` : '', post.minutes ? `${post.minutes} min` : '']
      .filter(Boolean)
      .join(' · ') || undefined,
  };
}

export const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// resvg mishandles several font switches inside one <text>, and does not fall back from a family's
// latin face to its latin-ext face. So a string with latin-ext characters is split into runs, each its
// own <text> with explicit x, using a measurer for advance widths. Without a measurer it stays one element.
/** Width in px of `text` set in `family` (a face name, e.g. "Fraunces" or "Fraunces Ext") at `size`. */
export type Measure = (text: string, family: string, size: number) => number;

const LATIN_EXTRA = new Set([0x131, 0x152, 0x153, 0x2bb, 0x2bc, 0x2c6, 0x2da, 0x2dc, 0x20ac, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215, 0xfeff, 0xfffd]);
const isLatin = (cp: number) => cp < 0x100 || (cp >= 0x2000 && cp <= 0x206f) || LATIN_EXTRA.has(cp);

interface TextOpts {
  text: string;
  x: number;
  y: number;
  size: number;
  /** Base family name ("Fraunces"); latin-ext runs use "<base> Ext". */
  base: string;
  /** CSS font-family for latin runs, including fallbacks. */
  css: string;
  fill: string;
  anchor?: 'middle';
  weight?: number;
  spacing?: number;
  role?: string;
}

function textEl(o: TextOpts, measure?: Measure): string {
  const attrs = (family: string) =>
    `${o.role ? ` data-role="${o.role}"` : ''} font-family="${family}"${o.weight ? ` font-weight="${o.weight}"` : ''} font-size="${o.size}"${o.spacing ? ` letter-spacing="${o.spacing}"` : ''} fill="${o.fill}"`;
  const chars = [...o.text];
  if (!measure || chars.every((ch) => isLatin(ch.codePointAt(0)!))) {
    return `<text x="${o.x}" y="${o.y}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${attrs(o.css)}>${escapeXml(o.text)}</text>`;
  }
  // Split into runs of non-space characters sharing a face; spaces only advance x.
  const face = (ch: string) => (isLatin(ch.codePointAt(0)!) ? o.base : `${o.base} Ext`);
  const runs: { text: string; face: string; width: number; gap: number }[] = [];
  const spaceW = measure(' ', o.base, o.size) + (o.spacing ?? 0);
  let pendingGap = 0;
  for (const ch of chars) {
    if (/\s/.test(ch)) {
      pendingGap += spaceW;
      continue;
    }
    const f = face(ch);
    const last = runs[runs.length - 1];
    if (last && last.face === f && pendingGap === 0) last.text += ch;
    else runs.push({ text: ch, face: f, width: 0, gap: pendingGap });
    pendingGap = 0;
  }
  for (const r of runs) r.width = measure(r.text, r.face, o.size) + (o.spacing ?? 0) * [...r.text].length;
  const total = runs.reduce((sum, r) => sum + r.gap + r.width, 0);
  let x = o.anchor === 'middle' ? o.x - total / 2 : o.x;
  return runs
    .map((r) => {
      x += r.gap;
      const el = `<text x="${Math.round(x * 10) / 10}" y="${o.y}"${attrs(r.face === o.base ? o.css : r.face)}>${escapeXml(r.text)}</text>`;
      x += r.width;
      return el;
    })
    .join('');
}

// Boxes sit clockwise (TL, TR, BR, BL) so reading order is a loop.
const BW = 210;
const BH = 96;
const SLOTS = [
  { x: 660, y: 90 },
  { x: 930, y: 90 },
  { x: 930, y: 300 },
  { x: 660, y: 300 },
];
const TITLE_X = 72;
const TITLE_MAX_W = 540;
const TITLE_BASELINE = 470;

function titleLayout(title: string): { size: number; lines: string[] } {
  const len = [...title].length;
  const size = len <= 36 ? 60 : len <= 60 ? 50 : 42;
  const perLine = Math.max(8, Math.floor(TITLE_MAX_W / (size * 0.56)));
  const lines: string[] = [];
  let cur = '';
  for (const w of title.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if ([...next].length <= perLine || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  const maxLines = 4;
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = clip(lines[maxLines - 1] + '…', perLine);
  }
  return { size, lines: lines.map((l) => clip(l, perLine + 4)) };
}

export function renderCoverSvg(spec: CoverSpec, mode: CoverMode, measure?: Measure): string {
  const c = (name: string) => brand.colors[name as keyof typeof brand.colors][mode];
  const gen = rough.generator();
  const ink = c('ink');
  const clay = c('event');
  const round = (d: string) => d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(parseFloat(n) * 10) / 10));
  let n = 0;
  const draw = (drawable: ReturnType<typeof gen.line>, attrs = '') =>
    gen
      .toPaths(drawable)
      .map(
        (p) =>
          `<path ${attrs} d="${round(p.d)}" stroke="${p.stroke}" stroke-width="${p.strokeWidth}" fill="${p.fill ?? 'none'}" stroke-linecap="round" stroke-linejoin="round"/>`,
      )
      .join('');
  const seed = () => spec.seed + 1 + n++;

  const out: string[] = [];
  out.push(`<rect width="${COVER_W}" height="${COVER_H}" fill="${c('bg')}"/>`);
  out.push(`<rect y="${COVER_H - 40}" width="${COVER_W}" height="40" fill="${c('rule')}"/>`);

  const boxes = spec.labels.slice(0, MAX_BOXES).map((label, i) => ({ ...SLOTS[i], label, i }));
  for (const b of boxes) {
    const marked = b.i === spec.marked;
    const opts = marked
      ? { fill: c('event-bg'), fillStyle: 'hachure', hachureGap: 9, fillWeight: 1.6 }
      : { fill: c('card'), fillStyle: 'solid' };
    out.push(`<g data-box="${b.i}">${draw(gen.rectangle(b.x, b.y, BW, BH, { seed: seed(), roughness: 1.4, stroke: ink, strokeWidth: 2.2, ...opts }))}</g>`);
    const size = Math.max(20, Math.min(32, Math.floor(180 / ([...b.label].length * 0.5))));
    out.push(textEl({ text: b.label, x: b.x + BW / 2, y: Math.round((b.y + BH / 2 + size * 0.34) * 10) / 10, size, base: 'Kalam', css: "Kalam, 'Segoe Print', cursive", fill: ink, anchor: 'middle' }, measure));
  }

  // Arrows in reading order; a loop closes back to the first box when there are four.
  const centre = (b: { x: number; y: number }) => ({ x: b.x + BW / 2, y: b.y + BH / 2 });
  const edge = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const ca = centre(a);
    const cb = centre(b);
    const dx = Math.sign(cb.x - ca.x);
    const dy = Math.sign(cb.y - ca.y);
    const gap = 8;
    return {
      x1: ca.x + dx * (BW / 2 + gap),
      y1: ca.y + dy * (BH / 2 + gap),
      x2: cb.x - dx * (BW / 2 + gap),
      y2: cb.y - dy * (BH / 2 + gap),
    };
  };
  const pairs: [number, number][] = [];
  for (let i = 0; i < boxes.length - 1; i++) pairs.push([i, i + 1]);
  if (boxes.length === 4) pairs.push([3, 0]);
  for (const [a, b] of pairs) {
    const { x1, y1, x2, y2 } = edge(boxes[a], boxes[b]);
    // The marked path is the arrow that leads into the marked box (or out of it, for the first box).
    const hot = spec.marked !== undefined && (spec.marked === 0 ? b === 1 && a === 0 : b === spec.marked);
    const col = hot ? clay : ink;
    const w = hot ? 4 : 2.4;
    out.push(draw(gen.line(x1, y1, x2, y2, { seed: seed(), stroke: col, strokeWidth: w, roughness: 1.2 })));
    const ang = Math.atan2(y2 - y1, x2 - x1);
    for (const d of [0.5, -0.5])
      out.push(
        draw(
          gen.line(x2, y2, x2 - 18 * Math.cos(ang - d), y2 - 18 * Math.sin(ang - d), {
            seed: seed(),
            stroke: col,
            strokeWidth: w,
            roughness: 1,
          }),
        ),
      );
  }
  if (spec.marked !== undefined) {
    const m = centre(boxes[spec.marked]);
    out.push(`<g data-ring="1">${draw(gen.ellipse(m.x, m.y, BW + 56, BH + 60, { seed: seed(), stroke: clay, strokeWidth: 4, roughness: 2 }))}</g>`);
  }

  const t = titleLayout(spec.title);
  const lh = Math.round(t.size * 1.08);
  const y0 = TITLE_BASELINE - lh * (t.lines.length - 1);
  out.push(
    `<g data-role="title">${t.lines
      .map((l, i) =>
        textEl({ text: l, x: TITLE_X, y: y0 + i * lh, size: t.size, base: 'Fraunces', css: 'Fraunces, Georgia, serif', weight: 700, fill: ink }, measure),
      )
      .join('')}</g>`,
  );
  const mono = "'DM Mono', monospace";
  if (spec.kicker)
    out.push(
      textEl({ text: clip(spec.kicker, 32).toUpperCase(), x: TITLE_X, y: 96, size: 22, base: 'DM Mono', css: mono, fill: c('muted'), spacing: 2.4, role: 'kicker' }, measure),
    );
  out.push(textEl({ text: spec.byline, x: TITLE_X, y: COVER_H - 80, size: 22, base: 'DM Mono', css: mono, fill: c('muted'), role: 'byline' }, measure));
  if (spec.pill) {
    const size = 20;
    const w = Math.round([...spec.pill].length * size * 0.6 + 32);
    const h = 38;
    const x = COVER_W - 72 - w;
    const y = COVER_H - 40 - 24 - h;
    out.push(
      `<g data-role="pill"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c('card')}" stroke="${c('rule')}" stroke-width="1"/>${textEl({ text: spec.pill, x: x + w / 2, y: y + 26, size, base: 'DM Mono', css: mono, fill: c('muted'), anchor: 'middle' }, measure)}</g>`,
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${COVER_W}" height="${COVER_H}" viewBox="0 0 ${COVER_W} ${COVER_H}">${out.join('')}</svg>`;
}
