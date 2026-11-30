import { describe, it, expect } from 'vitest';
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseHTML } from 'linkedom';
import { outDir } from './helpers';

const walk = (d: string): string[] =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? (n === 'pagefind' || n === '_astro' ? [] : walk(p)) : [p];
  });

const ORIGIN = process.env.SEO_ORIGIN ?? 'https://example.test';
const pages = () =>
  walk(outDir())
    .filter((f) => f.endsWith('.html'))
    .map((f) => {
      const rel = relative(outDir(), f);
      const url = rel === '404.html' ? '/404.html' : '/' + rel.replace(/index\.html$/, '');
      const document = parseHTML(readFileSync(f, 'utf8')).document;
      return { rel, url, document };
    });
const meta = (d: Document, sel: string) => d.querySelector(sel)?.getAttribute('content') ?? '';

describe('SEO audit across every built page', () => {
  const all = pages();
  it('finds a meaningful number of pages', () => expect(all.length).toBeGreaterThan(15));

  it('has unique titles', () => {
    const seen = new Map<string, string>();
    for (const p of all) {
      const t = p.document.title.trim();
      expect(t, p.rel).not.toBe('');
      expect(seen.get(t), `duplicate title "${t}" on ${p.rel} and ${seen.get(t)}`).toBeUndefined();
      seen.set(t, p.rel);
    }
  });

  it.each(all.map((p) => [p.url, p] as const))('per-page rules: %s', (_u, p) => {
    const d = p.document;
    expect(d.documentElement.getAttribute('lang'), 'lang').toBeTruthy();
    expect(d.querySelectorAll('h1').length, 'exactly one h1').toBe(1);
    const desc = meta(d, 'meta[name="description"]');
    expect(desc.length, `description length (${desc.length})`).toBeGreaterThanOrEqual(50);
    expect(desc.length, `description length (${desc.length})`).toBeLessThanOrEqual(160);
    const canonical = d.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
    expect(canonical).toBe(ORIGIN + p.url);
    expect(meta(d, 'meta[property="og:url"]')).toBe(canonical);
    expect(meta(d, 'meta[property="og:title"]')).toBeTruthy();
    expect(meta(d, 'meta[property="og:description"]')).toBeTruthy();
    expect(meta(d, 'meta[property="og:type"]')).toMatch(/^(website|article)$/);
    const img = meta(d, 'meta[property="og:image"]');
    expect(img.startsWith(ORIGIN + '/')).toBe(true);
    expect(meta(d, 'meta[name="twitter:card"]')).toBeTruthy();
    // og:image must exist in the build
    const file = join(outDir(), img.slice(ORIGIN.length));
    expect(() => statSync(file), `og:image missing: ${img}`).not.toThrow();
  });

  it('JSON-LD parses on every page and has valid types', () => {
    for (const p of all) {
      const blocks = [...p.document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent ?? ''));
      expect(blocks.length, p.rel).toBeGreaterThan(0);
      expect(blocks.some((b) => b['@type'] === 'Person'), `Person on ${p.rel}`).toBe(true);
      for (const b of blocks) expect(b['@context'], p.rel).toMatch(/schema\.org/);
      if (p.url.startsWith('/blog/') && p.url !== '/blog/') {
        const post = blocks.find((b) => b['@type'] === 'BlogPosting');
        expect(post, `BlogPosting on ${p.rel}`).toBeTruthy();
        expect(post.author).toBeTruthy();
        expect(post.datePublished).toBeTruthy();
        expect(post.image).toBeTruthy();
      }
      if (/^\/glossary\/[^/]+\/$/.test(p.url)) {
        expect(blocks.some((b) => b['@type'] === 'DefinedTerm'), `DefinedTerm on ${p.rel}`).toBe(true);
      }
    }
  });

  it('post og:images are 1200x630 PNGs', () => {
    const png = (f: string) => {
      const b = readFileSync(f);
      return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), sig: b.subarray(1, 4).toString() };
    };
    for (const p of all.filter((x) => /^\/blog\/[^/]+\/$/.test(x.url))) {
      const img = meta(p.document, 'meta[property="og:image"]');
      expect(img).toContain('/og/blog/');
      expect(png(join(outDir(), img.slice(ORIGIN.length)))).toEqual({ w: 1200, h: 630, sig: 'PNG' });
    }
    expect(png(join(outDir(), 'og/default.png'))).toEqual({ w: 1200, h: 630, sig: 'PNG' });
  });
});

describe('sitemap and robots', () => {
  const locs = () => {
    const idx = readFileSync(join(outDir(), 'sitemap-index.xml'), 'utf8');
    const files = [...idx.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(ORIGIN + '/', ''));
    return files.flatMap((f) => [...readFileSync(join(outDir(), f), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  };
  it('lists every indexable page and no noindex or draft page', () => {
    const urls = new Set(locs());
    for (const p of pages()) {
      const noindex = /noindex/.test(p.document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? '');
      if (noindex) expect(urls.has(ORIGIN + p.url), `${p.url} is noindex`).toBe(false);
      else expect(urls.has(ORIGIN + p.url), `${p.url} missing from sitemap`).toBe(true);
    }
    for (const u of urls) expect(u).not.toMatch(/draft|scheduled/);
  });
  it('robots.txt points at the sitemap index', () => {
    expect(readFileSync(join(outDir(), 'robots.txt'), 'utf8')).toContain(`Sitemap: ${ORIGIN}/sitemap-index.xml`);
  });
});

import { checkLinks } from '../../scripts/check-links.mjs';
describe('internal links', () => {
  it('every internal href/src and #anchor in the build resolves', () => {
    const { broken } = checkLinks(outDir(), { origin: ORIGIN });
    expect(broken.map((b: { from: string; ref: string; reason: string }) => `${b.from}: ${b.ref} (${b.reason})`)).toEqual([]);
  });
});
