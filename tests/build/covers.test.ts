import { describe, it, expect } from 'vitest';
import { page, exists } from './helpers';

describe('visible covers', () => {
  it('post page does not repeat the cover in the article (it stays the share image)', () => {
    const d = page('/blog/published-post/');
    expect(d.querySelector('main img.cover-light, main .post-cover')).toBeNull();
    expect(d.querySelector('meta[property="og:image"]')?.getAttribute('content')).toMatch(/\/og\/blog\/published-post\.png$/);
  });
  it('post cards carry a lazy decorative thumbnail inside a non-focusable link', () => {
    const d = page('/blog/');
    const cards = [...d.querySelectorAll('.post-card')];
    expect(cards.length).toBeGreaterThan(0);
    for (const c of cards) {
      const img = c.querySelector('img.cover-light');
      expect(img?.getAttribute('loading')).toBe('lazy');
      expect(img?.getAttribute('alt')).toBe('');
      expect(img?.getAttribute('width')).toBe('1200');
      const a = img?.closest('a');
      expect(a?.getAttribute('tabindex')).toBe('-1');
      expect(a?.getAttribute('aria-hidden')).toBe('true');
    }
  });
  it('home hero shows the latest cover large and eager', () => {
    const img = page('/').querySelector('.hero img.cover-light');
    expect(img?.getAttribute('src')).toMatch(/^\/og\/blog\/.+\.png$/);
    expect(img?.getAttribute('loading')).toBe('eager');
  });
  it('dark variants are built and referenced', () => {
    const img = page('/blog/').querySelector('.post-card img.cover-dark[src="/og/dark/published-post.png"]');
    expect(img?.getAttribute('src')).toBe('/og/dark/published-post.png');
    expect(exists('og/dark/published-post.png')).toBe(true);
    expect(exists('og/dark/draft-post.png')).toBe(false);
  });
});
