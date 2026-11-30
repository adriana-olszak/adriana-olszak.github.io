import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { page, outPath } from './helpers';

/** All CSS a page ships: linked stylesheets plus inline <style> blocks. */
function cssOf(route: string): string {
  const d = page(route);
  const linked = [...d.querySelectorAll('link[rel="stylesheet"]')].map((l) =>
    readFileSync(outPath(l.getAttribute('href')!.replace(/^\//, '')), 'utf8'),
  );
  const inline = [...d.querySelectorAll('style')].map((s) => s.textContent ?? '');
  return [...linked, ...inline].join('\n');
}
const allCss = () =>
  readdirSync(outPath('_astro'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(outPath(`_astro/${f}`), 'utf8'))
    .join('\n');

const routes = ['/', '/about/', '/blog/', '/blog/published-post/'];

describe.each(routes)('brand styles on %s', (route) => {
  it('ships the self-hosted fonts and the token CSS', () => {
    const d = page(route);
    expect(d.querySelectorAll('link[rel="stylesheet"]').length + d.querySelectorAll('style').length).toBeGreaterThan(0);
    const css = cssOf(route);
    expect(css).toMatch(/@font-face/);
    expect(css).toMatch(/Fraunces/);
    expect(css).toMatch(/Instrument Sans/);
    expect(css).toMatch(/DM Mono/);
    expect(css).toMatch(/--ink\s*:/);
  });

  it('has no hex colour literals in style attributes (outside Shiki token spans)', () => {
    const d = page(route);
    const bad = [...d.querySelectorAll('[style]')]
      .filter((el) => !el.closest('pre.astro-code'))
      .map((el) => el.getAttribute('style') ?? '')
      .filter((s) => /#[0-9a-fA-F]{3,8}\b/.test(s));
    expect(bad).toEqual([]);
  });
});

describe('built CSS', () => {
  it('defines --ink and a dark scheme', () => {
    const css = allCss();
    expect(css).toMatch(/--ink\s*:/);
    expect(css).toMatch(/prefers-color-scheme\s*:\s*dark/);
    expect(css).toMatch(/data-theme=["']?dark/);
  });

  it('styles the pull quote with a highlight rule and Fraunces italic', () => {
    const css = allCss();
    expect(css).toMatch(/blockquote[^{}]*\{[^}]*border-left:\s*3px solid var\(--highlight\)/);
    expect(css).toMatch(/blockquote[^{}]*\{[^}]*font-style:\s*italic/);
  });

  it('never uses the event colour for eyebrows or rules', () => {
    const css = allCss();
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
    for (const [, sel, body] of rules) {
      if (/eyebrow|border-left/.test(sel + body) && /var\(--event\)/.test(body)) {
        throw new Error(`event colour on ${sel.trim()}`);
      }
    }
  });
});

describe('post page', () => {
  const d = () => page('/blog/published-post/');

  it('has a Copy page button carrying the markdown payload', () => {
    const btn = d().querySelector('button[data-copy-page]');
    expect(btn?.textContent).toMatch(/Copy page/);
    const md = btn?.getAttribute('data-markdown') ?? '';
    expect(md).toMatch(/^# Published fixture post/);
    expect(md).toContain('Intro paragraph with **bold** text.');
  });

  it('has a right-margin TOC rail and share links at the end of the post', () => {
    const rail = d().querySelector('aside.post-rail');
    expect(rail).not.toBeNull();
    expect(rail!.querySelector('details.toc')).not.toBeNull();
    expect(d().querySelector('article .share-links')).not.toBeNull();
  });

  it('shows a muted series eyebrow that does not use the event colour class', () => {
    const eb = d().querySelector('.eyebrow');
    expect(eb?.textContent).toMatch(/Fixture Series/);
    expect(eb?.className).not.toMatch(/event|clay/);
  });

  it('has author pill and read time in the header', () => {
    expect(d().querySelector('article header .author-pill')).not.toBeNull();
    expect(d().querySelector('article header')?.textContent).toMatch(/min read/);
  });

  it('keeps the Copy page button out of the search index', () => {
    expect(d().querySelector('[data-copy-page]')?.closest('[data-pagefind-ignore]')).not.toBeNull();
  });
});

describe('home page', () => {
  const d = () => page('/');
  it('has Read links on cards and an All writing link to /blog/', () => {
    expect(d().querySelectorAll('main .post-card .more').length).toBeGreaterThan(0);
    expect([...d().querySelectorAll('main .more')].every((a) => /Read/.test(a.textContent ?? ''))).toBe(true);
    const all = [...d().querySelectorAll('main a')].find((a) => /All writing/.test(a.textContent ?? ''));
    expect(all?.getAttribute('href')).toBe('/blog/');
  });
  it('shows at most 4 latest posts (2 rows of 2) and a Subscribe button', () => {
    expect(d().querySelectorAll('main .post-list > li').length).toBeLessThanOrEqual(4);
    expect(d().querySelector('main .hero a.btn, main .hero .btn')?.textContent).toMatch(/Subscribe/);
  });
});

describe('home hero and latest list', () => {
  it('does not repeat the hero post in the list below it', () => {
    const doc = page('/');
    const hero = doc.querySelector('main .hero-cover')?.getAttribute('href');
    expect(hero).toBeTruthy();
    const listed = [...doc.querySelectorAll('main .post-list h3 a')].map((a) => a.getAttribute('href'));
    expect(listed).not.toContain(hero);
  });
});
