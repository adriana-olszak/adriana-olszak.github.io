import { describe, it, expect } from 'vitest';
import {
  parseFilter,
  serializeFilter,
  matchesFilter,
  describeResult,
  relatedTags,
  tagSummaries,
  seriesOptions,
  toggleFilter,
  splitTokens,
} from '../../src/lib/filters';

const p = (id: string, date: string, tags: string[], series?: string) => ({
  id,
  data: { title: `T ${id}`, date: new Date(date), draft: false, tags, series: series ? { name: series, order: 1 } : undefined },
});
const posts = [
  p('a', '2026-03-01', ['Event-driven', 'DDD'], 'Outbox Series'),
  p('b', '2026-02-01', ['Event-driven', 'TDD']),
  p('c', '2026-01-01', ['DDD']),
  p('d', '2025-01-01', ['Solo']),
];

describe('parseFilter / serializeFilter', () => {
  it('parses tag and series', () => expect(parseFilter('?tag=ddd&series=outbox')).toEqual({ tag: 'ddd', series: 'outbox' }));
  it('ignores unknown params and empty values', () => expect(parseFilter('?x=1&tag=')).toEqual({}));
  it('accepts no leading ?', () => expect(parseFilter('tag=ddd')).toEqual({ tag: 'ddd' }));
  it('serialises to empty string when no filter', () => expect(serializeFilter({})).toBe(''));
  it('serialises both, tag first', () => expect(serializeFilter({ series: 's', tag: 't' })).toBe('?tag=t&series=s'));
  it('round-trips', () => expect(parseFilter(serializeFilter({ tag: 'a-b', series: 'c' }))).toEqual({ tag: 'a-b', series: 'c' }));
});

describe('splitTokens', () => {
  it('splits on whitespace and drops empties', () => expect(splitTokens(' a  b ')).toEqual(['a', 'b']));
  it('handles undefined', () => expect(splitTokens(undefined)).toEqual([]));
});

describe('matchesFilter', () => {
  const item = { tags: ['a', 'b'], series: 's' };
  it('matches everything with no filter', () => expect(matchesFilter(item, {})).toBe(true));
  it('matches on tag', () => expect(matchesFilter(item, { tag: 'b' })).toBe(true));
  it('rejects a missing tag', () => expect(matchesFilter(item, { tag: 'z' })).toBe(false));
  it('requires both tag and series (AND)', () => {
    expect(matchesFilter(item, { tag: 'a', series: 's' })).toBe(true);
    expect(matchesFilter(item, { tag: 'a', series: 'other' })).toBe(false);
  });
  it('rejects a series filter for a seriesless post', () => expect(matchesFilter({ tags: [] }, { series: 's' })).toBe(false));
});

describe('toggleFilter', () => {
  it('sets a tag', () => expect(toggleFilter({}, 'tag', 'x')).toEqual({ tag: 'x' }));
  it('clears the tag when it is already active', () => expect(toggleFilter({ tag: 'x' }, 'tag', 'x')).toEqual({}));
  it('empty value clears just that key', () => expect(toggleFilter({ tag: 'x', series: 's' }, 'tag', '')).toEqual({ series: 's' }));
  it('keeps the other key', () => expect(toggleFilter({ series: 's' }, 'tag', 'x')).toEqual({ tag: 'x', series: 's' }));
});

describe('describeResult', () => {
  it('plain count', () => expect(describeResult(10, {})).toBe('10 posts'));
  it('singular', () => expect(describeResult(1, {})).toBe('1 post'));
  it('tagged', () => expect(describeResult(6, { tag: 'e' }, { tag: 'Event-driven' })).toBe('6 posts tagged Event-driven'));
  it('series', () => expect(describeResult(3, { series: 's' }, { series: 'My Series' })).toBe('3 posts in the series My Series'));
  it('both', () => expect(describeResult(2, { tag: 'e', series: 's' }, { tag: 'E', series: 'S' })).toBe('2 posts tagged E in the series S'));
  it('falls back to slug when label unknown', () => expect(describeResult(0, { tag: 'e' })).toBe('0 posts tagged e'));
});

describe('relatedTags', () => {
  it('lists co-occurring tags by shared count, excluding itself', () => {
    expect(relatedTags(posts, 'event-driven')).toEqual([
      { slug: 'ddd', label: 'DDD', count: 1 },
      { slug: 'tdd', label: 'TDD', count: 1 },
    ]);
  });
  it('counts shared posts', () => {
    expect(relatedTags(posts, 'ddd')).toEqual([{ slug: 'event-driven', label: 'Event-driven', count: 1 }]);
  });
  it('is empty for a lone tag', () => expect(relatedTags(posts, 'solo')).toEqual([]));
  it('respects a limit', () => expect(relatedTags(posts, 'event-driven', 1)).toHaveLength(1));
});

describe('tagSummaries', () => {
  it('orders by count then slug and carries the latest post', () => {
    const s = tagSummaries(posts);
    expect(s.map((t) => [t.slug, t.count])).toEqual([
      ['ddd', 2],
      ['event-driven', 2],
      ['solo', 1],
      ['tdd', 1],
    ]);
    expect(s[0].latest).toEqual({ id: 'a', title: 'T a', date: new Date('2026-03-01') });
    expect(s[2].latest.id).toBe('d');
  });
});

describe('seriesOptions', () => {
  it('lists series with counts', () => expect(seriesOptions(posts)).toEqual([{ slug: 'outbox-series', name: 'Outbox Series', count: 1 }]));
});
