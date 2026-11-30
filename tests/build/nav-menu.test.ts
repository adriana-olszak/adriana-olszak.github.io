import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { page, outPath } from './helpers';

const css = () =>
  readdirSync(outPath('_astro'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(join(outPath('_astro'), f), 'utf8'))
    .join('\n');

describe('mobile navigation', () => {
  it('wraps the nav links in a no-JS <details> "Menu" disclosure', () => {
    const d = page('/');
    const menu = d.querySelector('header nav details.nav-menu');
    expect(menu).toBeTruthy();
    expect(menu!.querySelector('summary')?.textContent?.trim()).toBe('Menu');
    expect(menu!.querySelectorAll('a').length).toBeGreaterThanOrEqual(4);
    expect(menu!.querySelector('[data-theme-toggle]')).toBeTruthy();
  });
  it('is only collapsed under 600px and has 44px tap targets', () => {
    const c = css();
    expect(c).toMatch(/@media\s*\((max-width:\s*|width\s*<=\s*)(37\.5rem|600px)\)/);
    expect(c).toMatch(/\.nav-menu\s*>\s*summary[^{]*\{[^}]*min-height:\s*44px/);
  });
  it('opens the menu on wide screens for browsers without ::details-content', () => {
    const html = page('/').documentElement.outerHTML;
    expect(html).toMatch(/matchMedia\(\s*['"]\(min-width:\s*600px\)['"]\s*\)/);
  });
});

describe('mobile tap targets', () => {
  it.each(['.tags a', '.tag-list a', '.site-footer a', '.btn-secondary', '.toc summary'])('%s is at least 44px tall on phones', (sel) => {
    const c = css();
    const m = [...c.matchAll(/@media\s*\(width\s*<=\s*37\.5rem\)\s*\{([\s\S]*?\})\s*\}/g)].map((x) => x[1]).join('\n');
    const escaped = sel.replace(/[.]/g, '\\.');
    expect(m, sel).toMatch(new RegExp(`${escaped}[^{]*\\{[^}]*min-height:\\s*44px`));
  });
});

describe('font preloading', () => {
  it('preloads the two above-the-fold fonts as woff2 with crossorigin', () => {
    const links = [...page('/').querySelectorAll('link[rel="preload"][as="font"]')];
    const hrefs = links.map((l) => l.getAttribute('href') ?? '');
    expect(hrefs.some((h) => /instrument-sans-latin-400-normal.*\.woff2$/.test(h))).toBe(true);
    expect(hrefs.some((h) => /fraunces-latin-700-normal.*\.woff2$/.test(h))).toBe(true);
    for (const l of links) {
      expect(l.getAttribute('type')).toBe('font/woff2');
      expect(l.hasAttribute('crossorigin')).toBe(true);
    }
  });
});

describe('theme toggle accessible name', () => {
  it('has no aria-label that contradicts its visible text (WCAG 2.5.3) and no stale aria-pressed', () => {
    const btn = page('/').querySelector('[data-theme-toggle]')!;
    expect(btn.hasAttribute('aria-label')).toBe(false);
    expect(btn.hasAttribute('aria-pressed')).toBe(false);
    expect(btn.textContent?.trim().length).toBeGreaterThan(0);
  });
  it('is a discreet icon button: sun and moon icons, the label is visually hidden', () => {
    const btn = page('/').querySelector('[data-theme-toggle]')!;
    expect(btn.querySelectorAll('svg[aria-hidden="true"]').length).toBe(2);
    const label = btn.querySelector('.visually-hidden');
    expect(label?.textContent?.trim()).toMatch(/theme|mode/i);
  });
});
