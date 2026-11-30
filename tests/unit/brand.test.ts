import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { relativeLuminance, contrastRatio, checkPairs, toCss } from '../../src/lib/brand';

const brand = JSON.parse(readFileSync('src/styles/brand.json', 'utf8'));
const names = Object.keys(brand.colors);

describe('contrastRatio', () => {
  it('black on white is 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });
  it('#777 on white is about 4.48', () => {
    expect(contrastRatio('#777777', '#FFFFFF')).toBeCloseTo(4.48, 2);
  });
  it('is symmetric and luminance spans 0..1', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
  });
});

describe('brand contrast pairs', () => {
  for (const mode of ['light', 'dark'] as const) {
    it(`all pairs pass in ${mode}`, () => {
      expect(checkPairs(brand, mode)).toEqual([]);
    });
  }
  it('covers every required pair', () => {
    const key = (p: any[]) => `${p[0]}/${p[1]}`;
    const have = brand.contrastPairs.map(key);
    for (const fg of ['ink', 'muted', 'link', 'event'])
      for (const bg of ['bg', 'card']) expect(have).toContain(`${fg}/${bg}`);
    for (const k of ['on-link/link', 'on-ack/ack', 'on-highlight/highlight', 'rule/bg']) expect(have).toContain(k);
  });
  it('checkPairs reports a failure', () => {
    const bad = structuredClone(brand);
    bad.colors.muted.light = '#E6E3DE';
    expect(checkPairs(bad, 'light').length).toBeGreaterThan(0);
  });
});

function block(css: string, start: string): string {
  const i = css.indexOf(start);
  expect(i).toBeGreaterThanOrEqual(0);
  const open = css.indexOf('{', i);
  let depth = 0;
  for (let j = open; j < css.length; j++) {
    if (css[j] === '{') depth++;
    if (css[j] === '}' && --depth === 0) return css.slice(open + 1, j);
  }
  throw new Error('unbalanced');
}

describe('toCss', () => {
  const css = toCss(brand);
  const light = block(css, ':root {');
  const media = block(css, '@media (prefers-color-scheme: dark)');
  const attr = block(css, ':root[data-theme="dark"]');

  it('emits every token in light, media dark and attribute dark', () => {
    for (const n of names) {
      expect(light).toContain(`--${n}: ${brand.colors[n].light}`);
      expect(media).toContain(`--${n}: ${brand.colors[n].dark}`);
      expect(attr).toContain(`--${n}: ${brand.colors[n].dark}`);
    }
  });
  it('uses the right selectors and color-scheme', () => {
    expect(css).toContain(':root:not([data-theme="light"])');
    expect(media).toContain('color-scheme: dark');
    expect(attr).toContain('color-scheme: dark');
  });
  it('dark blocks only redefine tokens that exist in light', () => {
    const decl = (s: string) => [...s.matchAll(/--([\w-]+):/g)].map((m) => m[1]);
    const lightNames = new Set(decl(light));
    for (const n of [...decl(media), ...decl(attr)]) expect(lightNames.has(n)).toBe(true);
    // dark only declares colour tokens (+ color-scheme)
    expect(new Set(decl(media))).toEqual(new Set(names));
  });
  it('emits fonts and scale tokens', () => {
    for (const f of ['title', 'body', 'mono', 'hand']) expect(light).toContain(`--font-${f}:`);
    for (const t of ['--radius: 4px', '--measure: 42rem', '--title-size: clamp(1.9rem, 4vw, 2.7rem)', '--body-size: 1.125rem', '--body-leading: 1.72', '--title-leading: 1.04'])
      expect(light).toContain(t);
  });
  it('every font has a fallback stack', () => {
    for (const f of Object.values<any>(brand.fonts)) {
      expect(f.fallback.length).toBeGreaterThan(1);
      expect(f.package).toMatch(/^@fontsource/);
    }
  });
});

describe('tokens.css', () => {
  it('equals toCss(brand.json) and is marked generated', () => {
    const file = readFileSync('src/styles/tokens.css', 'utf8');
    expect(file).toBe(toCss(brand));
    expect(file.startsWith('/* generated')).toBe(true);
    expect(file.toLowerCase()).toContain('do not edit');
  });
});

describe('reading column width', () => {
  it('uses the --measure token everywhere instead of hard-coded 64ch', async () => {
    const { readFileSync } = await import('node:fs');
    const css = readFileSync('src/styles/global.css', 'utf8');
    expect(css).not.toMatch(/\b64ch\b/);
  });
});
