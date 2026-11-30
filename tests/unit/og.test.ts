import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { measureText, ogFontFiles, woffToSfnt, renderSvgPng, renderSvgRaster, coverPng, defaultCoverSpec, OG_WIDTH, OG_HEIGHT } from '../../src/lib/og';
import { coverSpec, renderCoverSvg } from '../../src/lib/cover';

const woff = (pkg: string, file: string) => readFileSync(resolve(process.cwd(), `node_modules/@fontsource/${pkg}/files/${file}`));

describe('woffToSfnt', () => {
  it('turns a fontsource woff into a TrueType/OpenType sfnt resvg can load', () => {
    const sfnt = woffToSfnt(woff('kalam', 'kalam-latin-400-normal.woff'));
    expect(['\x00\x01\x00\x00', 'OTTO', 'true']).toContain(sfnt.subarray(0, 4).toString('latin1'));
    expect(sfnt.length).toBeGreaterThan(1000);
  });
  it('rejects non-woff input', () => {
    expect(() => woffToSfnt(Buffer.from('nope nope nope nope'))).toThrow();
  });
});

describe('measureText', () => {
  it('measures advance widths per face and scales with size', () => {
    const w = measureText('Zażółć', 'Fraunces', 100);
    expect(w).toBeGreaterThan(0);
    expect(measureText('Zażółć', 'Fraunces', 50)).toBeCloseTo(w / 2, 1);
    expect(measureText('ż', 'Fraunces Ext', 100)).toBeGreaterThan(30);
    expect(measureText('iiii', 'DM Mono', 100)).toBeCloseTo(measureText('mmmm', 'DM Mono', 100), 1);
  });
});

describe('ogFontFiles', () => {
  it('provides latin and latin-ext files for fraunces, instrument-sans, dm-mono and kalam', () => {
    const files = ogFontFiles();
    for (const f of ['fraunces-latin-700', 'fraunces-latin-ext-700', 'dm-mono-latin-400', 'kalam-latin-400', 'kalam-latin-ext-400', 'instrument-sans-latin-400'])
      expect(files.some((p) => p.includes(f))).toBe(true);
  });
});

describe('cover PNGs', () => {
  const png = (b: Buffer) => ({ sig: [...b.subarray(0, 8)], w: b.readUInt32BE(16), h: b.readUInt32BE(20) });
  it('renders a post cover as a 1200x630 PNG', async () => {
    const b = await coverPng(coverSpec({ id: 'x', title: 'Rendering test', tags: ['TDD', 'a'], minutes: 3 }), 'light');
    expect(png(b)).toEqual({ sig: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], w: OG_WIDTH, h: OG_HEIGHT });
  }, 20_000);
  it('renders the default cover with a two-box drawing', async () => {
    const spec = defaultCoverSpec();
    expect(spec.labels).toHaveLength(2);
    expect(png(await coverPng(spec, 'light'))).toMatchObject({ w: 1200, h: 630 });
  }, 20_000);
  it('draws something (not a blank ground)', async () => {
    const r = await renderSvgRaster(renderCoverSvg(coverSpec({ id: 'y', title: 'Hello', tags: ['a', 'b'] }), 'light', measureText));
    const first = r.pixels.subarray(0, 4);
    let diff = 0;
    for (let i = 0; i < r.pixels.length; i += 4) if (r.pixels[i] !== first[0] || r.pixels[i + 1] !== first[1]) diff++;
    expect(diff).toBeGreaterThan(5000);
  }, 20_000);
});

describe('Polish glyph coverage', () => {
  // An unassigned code point (U+0378) renders as the missing-glyph box: a real glyph must differ from it.
  const rasterOf = async (ch: string) =>
    Buffer.from(
      (await renderSvgRaster(renderCoverSvg(coverSpec({ id: 'p', title: ch, tags: [] }), 'light', measureText))).pixels,
    );
  it.each([...'ąęłńśźżĄĘŁŃŚŹŻ'])('draws %s with a real glyph in the title', async (ch) => {
    const missing = await rasterOf('');
    expect((await rasterOf(ch)).equals(missing)).toBe(false);
  }, 20_000);
  it('needs the latin-ext files: without them the glyph is missing', async () => {
    const svg = renderCoverSvg(coverSpec({ id: 'p', title: 'ąęłńśźż', tags: [] }), 'light', measureText);
    const latinOnly = ogFontFiles().filter((f) => !f.includes('-ext-'));
    const a = Buffer.from((await renderSvgRaster(svg)).pixels);
    const b = Buffer.from((await renderSvgRaster(svg, latinOnly)).pixels);
    expect(a.equals(b)).toBe(false);
  }, 20_000);
  it('draws Polish glyphs in Kalam box labels', async () => {
    const r = async (l: string) =>
      Buffer.from((await renderSvgRaster(renderCoverSvg(coverSpec({ id: 'p', title: 't', cover: { labels: [l] } }), 'light', measureText))).pixels);
    expect((await r('łódź')).equals(await r(''))).toBe(false);
  }, 20_000);
});
