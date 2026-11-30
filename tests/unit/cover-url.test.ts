import { describe, it, expect } from 'vitest';
import { coverImage } from '../../src/lib/cover-url';

const post = (data: Record<string, unknown> = {}) => ({ id: 'edl-1', data: { title: 'Outbox', tags: ['EDA', 'Kafka'], ...data } });

describe('coverImage', () => {
  it('points at the generated light and dark covers at 1200x630', () => {
    expect(coverImage(post())).toMatchObject({ src: '/og/blog/edl-1.png', darkSrc: '/og/dark/edl-1.png', width: 1200, height: 630 });
  });
  it('uses cover.src with no dark variant', () => {
    const c = coverImage(post({ cover: { src: '/img/x.png' } }));
    expect(c.src).toBe('/img/x.png');
    expect(c.darkSrc).toBeUndefined();
  });
  it('prefers cover.alt, else derives from labels, else tags, else title', () => {
    expect(coverImage(post({ cover: { alt: 'Custom' } })).alt).toBe('Custom');
    expect(coverImage(post({ cover: { labels: ['app', 'outbox'] } })).alt).toBe('Hand-drawn diagram for "Outbox": app, outbox');
    expect(coverImage(post()).alt).toBe('Hand-drawn diagram for "Outbox": EDA, Kafka');
    expect(coverImage(post({ tags: [] })).alt).toBe('Hand-drawn cover for "Outbox"');
  });
});
