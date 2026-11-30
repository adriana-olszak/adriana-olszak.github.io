import { describe, it, expect } from 'vitest';
import { page, read } from './helpers';

const d = () => page('/diagrams/');

describe('/diagrams/ gallery', () => {
  it('has an eyebrow and one h1', () => {
    expect(d().querySelector('main .eyebrow')?.textContent).toMatch(/diagrams/i);
    expect(d().querySelectorAll('h1')).toHaveLength(1);
  });
  it('lists the published fixture post image and mermaid diagram, each linking to the post', () => {
    const cards = [...d().querySelectorAll('.diagram-grid > li')];
    expect(cards).toHaveLength(2);
    expect(cards.map((c) => c.getAttribute('data-kind')).sort()).toEqual(['image', 'mermaid']);
    for (const c of cards) expect(c.querySelector('a[href="/blog/published-post/"]')).not.toBeNull();
  });
  it('images are lazy with alt text; mermaid is a language-mermaid block', () => {
    const img = d().querySelector('.diagram-grid img')!;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('alt')).toBeTruthy();
    expect(d().querySelector('.diagram-grid pre.language-mermaid')).not.toBeNull();
  });
  it('cards are enlargeable with a hidden labelled button, one lightbox on the page', () => {
    const figs = [...d().querySelectorAll('.diagram-grid figure[data-enlarge]')];
    expect(figs).toHaveLength(2);
    for (const f of figs) {
      const b = f.querySelector('button[data-enlarge-btn]')!;
      expect(b.hasAttribute('hidden')).toBe(true);
      expect(b.getAttribute('aria-label')).toMatch(/^Enlarge/);
    }
    expect(d().querySelectorAll('dialog.lightbox')).toHaveLength(1);
  });
  it('loads the mermaid script because a diagram needs it', () => {
    expect(read('diagrams/index.html')).toContain('mermaid.esm.min.mjs');
  });
  it('excludes draft and scheduled posts', () => {
    const html = read('diagrams/index.html');
    expect(html).not.toContain('/blog/draft-post/');
    expect(html).not.toContain('/blog/scheduled-post/');
  });
  it('is in the sitemap', () => {
    expect(read('sitemap-0.xml')).toContain('https://example.test/diagrams/');
  });
});
