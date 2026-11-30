import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/styles/global.css', 'utf8');
const rule = (sel: string) => css.match(new RegExp(`^${sel.replace(/[.*+?^${}()|[\]\\>]/g, '\\$&')} \\{([^}]*)\\}`, 'm'))?.[1] ?? '';

describe('tables and figures keep their natural size', () => {
  it('tables shrink to their content, capped at the available width, centred', () => {
    const t = rule('table');
    expect(t).toMatch(/width:\s*max-content/);
    expect(t).toMatch(/max-width:\s*100%/);
    expect(rule('.e-content > table')).not.toMatch(/width:\s*100%/);
    expect(css).toMatch(/\.e-content > table,[^{]*\{[^}]*justify-self:\s*center/);
  });

  it('wide figures wrap their content instead of stretching to the wide column', () => {
    const w = rule('.wide');
    expect(w).toMatch(/width:\s*fit-content/);
    expect(w).toMatch(/max-width:\s*100%/);
    expect(w).toMatch(/justify-self:\s*center/);
  });
});

describe('listing pages use the wide column', () => {
  it('sections holding a post list are not capped at the reading measure', () => {
    expect(css).toMatch(/main > section:has\(\.post-list\)[^{]*\{[^}]*max-width:\s*none/);
  });
});

describe('mermaid diagrams', () => {
  it('keep the full wide column so percentage-width SVGs do not collapse inside a fit-content figure', () => {
    expect(css).toMatch(/\.wide\.diagram\s*\{[^}]*width:\s*100%/);
  });
});

describe('Follow along band', () => {
  it('is a full-width band in the card colour, with its content aligned to the page width', () => {
    expect(rule('.subscribe')).toMatch(/background:\s*var\(--card\)/);
    expect(rule('.subscribe')).not.toMatch(/max-width/);
    expect(rule('.subscribe-box')).toMatch(/max-width:\s*var\(--wide\)/);
    expect(rule('.subscribe-box')).not.toMatch(/border:/);
  });
});

describe('lightbox', () => {
  it('is never squeezed by the post-column rule', () => {
    expect(css).toMatch(/main:has\(> \.post\) > :not\(\.post, dialog\)/);
    expect(rule('.lightbox')).toMatch(/width:\s*100vw/);
  });
});
