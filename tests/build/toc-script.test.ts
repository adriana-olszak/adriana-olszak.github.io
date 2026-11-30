import { describe, it, expect } from 'vitest';
import { page } from './helpers';

describe('TOC active-section script', () => {
  it('looks up headings only after the document is parsed (headings come after the TOC in the DOM)', () => {
    const d = page('/blog/published-post/');
    const src = [...d.querySelectorAll('script')].map((s) => s.textContent ?? '').find((t) => t.includes('IntersectionObserver'));
    expect(src, 'toc script present').toBeTruthy();
    expect(src).toMatch(/DOMContentLoaded|readyState/);
  });
});
