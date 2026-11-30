import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { page, outPath } from './helpers';

const allCss = () =>
  readdirSync(outPath('_astro'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => readFileSync(outPath(`_astro/${f}`), 'utf8'))
    .join('\n');

describe('code block theme', () => {
  const spans = () => [...page('/blog/published-post/').querySelectorAll('pre.astro-code span[style]')];

  it('colours tokens through var(--shiki-*), never hex', () => {
    const styles = spans().map((s) => s.getAttribute('style') ?? '');
    expect(styles.length).toBeGreaterThan(0);
    expect(styles.some((s) => /color:\s*var\(--shiki-/.test(s))).toBe(true);
    for (const s of styles) expect(s).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('maps keywords to the plum link token', () => {
    expect(allCss()).toMatch(/--shiki-token-keyword\s*:\s*var\(--link\)/);
  });

  it('never maps syntax to the clay event token', () => {
    const lines = allCss().split(/[;}]/).filter((l) => /--shiki-/.test(l));
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) expect(l).not.toMatch(/var\(--event\)/);
  });
});
