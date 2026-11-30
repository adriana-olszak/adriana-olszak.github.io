/**
 * OG/share image rendering: hand-drawn cover SVG (src/lib/cover.ts) -> PNG via resvg.
 * resvg cannot read woff, so the fontsource woff files are unwrapped to sfnt once per process.
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { inflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { site } from '../site.config';
import { renderCoverSvg, type CoverMode, type CoverSpec, type Measure } from './cover';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/** Minimal 'name' table (family, subfamily, full name) so a font can be given its own family name. */
function nameTable(family: string): Buffer {
  const strings = [
    [1, family],
    [2, 'Regular'],
    [4, family],
    [6, family.replace(/\s+/g, '') + '-Regular'],
  ] as const;
  const enc = strings.map(([, v]) => Buffer.from(v, 'utf16le').swap16());
  const head = Buffer.alloc(6 + 12 * strings.length);
  head.writeUInt16BE(0, 0);
  head.writeUInt16BE(strings.length, 2);
  head.writeUInt16BE(head.length, 4);
  let off = 0;
  strings.forEach(([id], i) => {
    const o = 6 + i * 12;
    head.writeUInt16BE(3, o); // Windows
    head.writeUInt16BE(1, o + 2); // Unicode BMP
    head.writeUInt16BE(0x409, o + 4);
    head.writeUInt16BE(id, o + 6);
    head.writeUInt16BE(enc[i].length, o + 8);
    head.writeUInt16BE(off, o + 10);
    off += enc[i].length;
  });
  return Buffer.concat([head, ...enc]);
}

/** Unwrap a WOFF 1.0 container into a plain sfnt (TTF/OTF) buffer. */
export function woffToSfnt(woff: Buffer, family?: string): Buffer {
  if (woff.length < 44 || woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error('Not a WOFF file');
  const flavor = woff.subarray(4, 8);
  const numTables = woff.readUInt16BE(12);
  const headerLen = 12 + 16 * numTables;
  const entries = Array.from({ length: numTables }, (_, i) => {
    const o = 44 + i * 20;
    return {
      tag: woff.subarray(o, o + 4),
      offset: woff.readUInt32BE(o + 4),
      compLength: woff.readUInt32BE(o + 8),
      origLength: woff.readUInt32BE(o + 12),
      checksum: woff.readUInt32BE(o + 16),
    };
  });
  const tables = entries.map((e) => {
    const raw = woff.subarray(e.offset, e.offset + e.compLength);
    const data = e.compLength < e.origLength ? inflateSync(raw) : raw;
    if (family && e.tag.toString('latin1') === 'name') {
      e.checksum = 0;
      return nameTable(family);
    }
    return data;
  });
  entries.forEach((e, i) => (e.origLength = tables[i].length));
  const pad = (n: number) => (4 - (n % 4)) % 4;
  const out = Buffer.alloc(headerLen + tables.reduce((s, t) => s + t.length + pad(t.length), 0));
  flavor.copy(out, 0);
  out.writeUInt16BE(numTables, 4);
  const entrySelector = Math.floor(Math.log2(numTables));
  const searchRange = 2 ** entrySelector * 16;
  out.writeUInt16BE(searchRange, 6);
  out.writeUInt16BE(entrySelector, 8);
  out.writeUInt16BE(numTables * 16 - searchRange, 10);
  let pos = headerLen;
  entries.forEach((e, i) => {
    const o = 12 + i * 16;
    e.tag.copy(out, o);
    out.writeUInt32BE(e.checksum, o + 4);
    out.writeUInt32BE(pos, o + 8);
    out.writeUInt32BE(e.origLength, o + 12);
    tables[i].copy(out, pos);
    pos += tables[i].length + pad(tables[i].length);
  });
  return out;
}

const FAMILY: Record<string, string> = {
  fraunces: 'Fraunces',
  'instrument-sans': 'Instrument Sans',
  'dm-mono': 'DM Mono',
  kalam: 'Kalam',
};

const FONTS: [pkg: string, weights: number[]][] = [
  ['fraunces', [700]],
  ['instrument-sans', [400]],
  ['dm-mono', [400]],
  ['kalam', [400]],
];

let fontFiles: string[] | undefined;
/** Paths of sfnt font files (latin + latin-ext) for resvg. Written once to a temp dir. */
export function ogFontFiles(): string[] {
  if (fontFiles) return fontFiles;
  const dir = mkdtempSync(join(tmpdir(), 'og-fonts-'));
  fontFiles = FONTS.flatMap(([pkg, weights]) =>
    weights.flatMap((w) =>
      ['latin', 'latin-ext'].map((subset) => {
        const name = `${pkg}-${subset}-${w}-normal`;
        const src = resolve(process.cwd(), `node_modules/@fontsource/${pkg}/files/${name}.woff`);
        const dest = join(dir, `${name}.ttf`);
        // latin-ext gets its own family ("X Ext"); resvg only falls back across families, not across faces.
        writeFileSync(dest, woffToSfnt(readFileSync(src), subset === 'latin' ? FAMILY[pkg] : `${FAMILY[pkg]} Ext`));
        return dest;
      }),
    ),
  );
  return fontFiles;
}

interface Metrics {
  upem: number;
  advance: (gid: number) => number;
  glyph: (cp: number) => number;
}

function parseMetrics(font: Buffer): Metrics {
  const n = font.readUInt16BE(4);
  const tab: Record<string, number> = {};
  for (let i = 0; i < n; i++) tab[font.toString('latin1', 12 + i * 16, 16 + i * 16)] = font.readUInt32BE(20 + i * 16);
  const upem = font.readUInt16BE(tab.head + 18);
  const nHM = font.readUInt16BE(tab.hhea + 34);
  const advance = (gid: number) => font.readUInt16BE(tab.hmtx + 4 * Math.min(gid, nHM - 1));
  // cmap: prefer a format 12 subtable, else format 4.
  const c = tab.cmap;
  const subs = Array.from({ length: font.readUInt16BE(c + 2) }, (_, i) => c + font.readUInt32BE(c + 8 + i * 8));
  const fmt = (o: number) => font.readUInt16BE(o);
  const sub12 = subs.find((o) => fmt(o) === 12);
  const sub4 = subs.find((o) => fmt(o) === 4);
  const glyph = (cp: number): number => {
    if (sub12 !== undefined) {
      const groups = font.readUInt32BE(sub12 + 12);
      for (let g = 0; g < groups; g++) {
        const o = sub12 + 16 + g * 12;
        const start = font.readUInt32BE(o);
        if (cp >= start && cp <= font.readUInt32BE(o + 4)) return font.readUInt32BE(o + 8) + cp - start;
      }
      return 0;
    }
    if (sub4 === undefined || cp > 0xffff) return 0;
    const segX2 = font.readUInt16BE(sub4 + 6);
    const endO = sub4 + 14;
    const startO = endO + segX2 + 2;
    const deltaO = startO + segX2;
    const rangeO = deltaO + segX2;
    for (let i = 0; i < segX2; i += 2) {
      if (cp > font.readUInt16BE(endO + i)) continue;
      if (cp < font.readUInt16BE(startO + i)) return 0;
      const ro = font.readUInt16BE(rangeO + i);
      const delta = font.readUInt16BE(deltaO + i);
      if (ro === 0) return (cp + delta) & 0xffff;
      const g = font.readUInt16BE(rangeO + i + ro + 2 * (cp - font.readUInt16BE(startO + i)));
      return g === 0 ? 0 : (g + delta) & 0xffff;
    }
    return 0;
  };
  return { upem, advance, glyph };
}

let metrics: Map<string, Metrics> | undefined;
/** Advance width in px of `text` in a face ("Fraunces", "Fraunces Ext", ...), without kerning. */
export const measureText: Measure = (text, family, size) => {
  if (!metrics) {
    metrics = new Map();
    for (const f of ogFontFiles()) {
      const base = f.split('/').pop()!;
      const pkg = Object.keys(FAMILY).find((k) => base.startsWith(k + '-'))!;
      metrics.set(base.includes('-latin-ext-') ? `${FAMILY[pkg]} Ext` : FAMILY[pkg], parseMetrics(readFileSync(f)));
    }
  }
  const m = metrics.get(family) ?? metrics.get('Instrument Sans')!;
  let w = 0;
  for (const ch of text) w += m.advance(m.glyph(ch.codePointAt(0)!));
  return (w / m.upem) * size;
};

const rasterize = (svg: string, files = ogFontFiles()) =>
  new Resvg(svg, {
    fitTo: { mode: 'width', value: OG_WIDTH },
    font: { fontFiles: files, loadSystemFonts: false, defaultFontFamily: 'Instrument Sans' },
  }).render();

export async function renderSvgPng(svg: string): Promise<Buffer> {
  return rasterize(svg).asPng();
}

/** Raw RGBA pixels (used to test rendering). */
export async function renderSvgRaster(svg: string, files?: string[]): Promise<{ width: number; height: number; pixels: Uint8Array }> {
  const img = rasterize(svg, files);
  return { width: img.width, height: img.height, pixels: new Uint8Array(img.pixels) };
}

export const coverPng = (spec: CoverSpec, mode: CoverMode = 'light') => renderSvgPng(renderCoverSvg(spec, mode, measureText));

/** Site-wide fallback cover: site title + tagline and a simple two-box drawing. */
export function defaultCoverSpec(): CoverSpec {
  return {
    seed: 7,
    kicker: 'essays and practice',
    title: site.tagline,
    labels: ['idea', 'post'],
    byline: 'adriana olszak',
  };
}
