import { describe, it, expect } from 'vitest';
import {
  isPublished,
  sortByDateDesc,
  slugifyTag,
  collectTags,
  seriesNeighbors,
  postsInSeries,
  type PostLike,
} from '../../src/lib/posts';

const post = (id: string, data: Partial<PostLike['data']> = {}): PostLike => ({
  id,
  data: {
    title: id,
    date: new Date('2026-01-01'),
    draft: false,
    tags: [],
    ...data,
  },
});

const now = new Date('2026-06-01T12:00:00Z');

describe('isPublished', () => {
  it('accepts a past, non-draft post', () => {
    expect(isPublished(post('a'), { now })).toBe(true);
  });
  it('rejects drafts by default', () => {
    expect(isPublished(post('a', { draft: true }), { now })).toBe(false);
  });
  it('accepts drafts when showDrafts is on', () => {
    expect(isPublished(post('a', { draft: true }), { now, showDrafts: true })).toBe(true);
  });
  it('rejects future-dated (scheduled) posts', () => {
    expect(isPublished(post('a', { date: new Date('2026-07-01') }), { now })).toBe(false);
  });
  it('accepts scheduled posts when showDrafts is on', () => {
    expect(
      isPublished(post('a', { date: new Date('2026-07-01') }), { now, showDrafts: true }),
    ).toBe(true);
  });
});

describe('sortByDateDesc', () => {
  it('orders newest first without mutating input', () => {
    const input = [
      post('old', { date: new Date('2025-01-01') }),
      post('new', { date: new Date('2026-03-01') }),
      post('mid', { date: new Date('2025-06-01') }),
    ];
    const sorted = sortByDateDesc(input);
    expect(sorted.map((p) => p.id)).toEqual(['new', 'mid', 'old']);
    expect(input[0].id).toBe('old');
  });
});

describe('slugifyTag', () => {
  it.each([
    ['Agentic SDLC', 'agentic-sdlc'],
    ['  DDD  ', 'ddd'],
    ['C4 / Diagrams', 'c4-diagrams'],
    ['Event-Driven', 'event-driven'],
    ['Zażółć', 'zazolc'],
  ])('%s -> %s', (input, expected) => {
    expect(slugifyTag(input)).toBe(expected);
  });
});

describe('collectTags', () => {
  it('counts tags by slug, keeps first label, sorts by count then name', () => {
    const tags = collectTags([
      post('a', { tags: ['Agentic SDLC', 'TDD'] }),
      post('b', { tags: ['agentic sdlc'] }),
      post('c', { tags: ['BDD'] }),
    ]);
    expect(tags).toEqual([
      { slug: 'agentic-sdlc', label: 'Agentic SDLC', count: 2 },
      { slug: 'bdd', label: 'BDD', count: 1 },
      { slug: 'tdd', label: 'TDD', count: 1 },
    ]);
  });
});

describe('series', () => {
  const posts = [
    post('p2', { series: { name: 'Agentic SDLC', order: 2 } }),
    post('other'),
    post('p1', { series: { name: 'Agentic SDLC', order: 1 } }),
    post('p3', { series: { name: 'Agentic SDLC', order: 3 } }),
  ];
  it('lists posts of a series in order', () => {
    expect(postsInSeries(posts, 'Agentic SDLC').map((p) => p.id)).toEqual(['p1', 'p2', 'p3']);
  });
  it('finds prev/next neighbours', () => {
    const n = seriesNeighbors(posts, posts[0]);
    expect(n?.prev?.id).toBe('p1');
    expect(n?.next?.id).toBe('p3');
    expect(n?.index).toBe(2);
    expect(n?.total).toBe(3);
  });
  it('returns null for a post outside any series', () => {
    expect(seriesNeighbors(posts, posts[1])).toBeNull();
  });
});
