import { describe, it, expect } from 'vitest';
import { groupByYear, seriesNames, seriesSummaries } from '../../src/lib/listing';

const p = (id: string, date: string, series?: string) => ({
  id,
  data: { title: id, date: new Date(date), draft: false, tags: [], series: series ? { name: series, order: 1 } : undefined },
});

describe('groupByYear', () => {
  it('groups newest year first, keeping input order within a year', () => {
    const g = groupByYear([p('a', '2026-03-01T00:00:00Z'), p('b', '2026-01-01T00:00:00Z'), p('c', '2025-06-01T00:00:00Z')]);
    expect(g.map((x) => x.year)).toEqual([2026, 2025]);
    expect(g[0].items.map((x) => x.id)).toEqual(['a', 'b']);
  });
  it('returns [] for no posts', () => expect(groupByYear([])).toEqual([]));
});

describe('seriesNames', () => {
  it('returns distinct names', () => {
    expect(seriesNames([p('a', '2026-01-01', 'S'), p('b', '2026-01-02', 'S'), p('c', '2026-01-03')])).toEqual(['S']);
  });
});

describe('seriesSummaries', () => {
  const s = (id: string, date: string, series: string | undefined, order = 1) => ({
    id,
    data: {
      title: `Title ${id}`,
      date: new Date(date),
      draft: false,
      tags: [],
      series: series ? { name: series, order } : undefined,
    },
  });

  it('returns one entry per series with count, latest date and first part', () => {
    const out = seriesSummaries([
      s('b2', '2026-02-10T00:00:00Z', 'Fixture Series', 2),
      s('b1', '2026-01-10T00:00:00Z', 'Fixture Series', 1),
    ]);
    expect(out).toEqual([
      {
        name: 'Fixture Series',
        slug: 'fixture-series',
        count: 2,
        latestDate: new Date('2026-02-10T00:00:00Z'),
        firstPost: { id: 'b1', title: 'Title b1' },
      },
    ]);
  });

  it('sorts series by latest date, newest first', () => {
    const out = seriesSummaries([
      s('a1', '2026-01-01T00:00:00Z', 'Older'),
      s('c1', '2026-03-01T00:00:00Z', 'Newer'),
      s('b1', '2026-02-01T00:00:00Z', 'Middle'),
    ]);
    expect(out.map((x) => x.name)).toEqual(['Newer', 'Middle', 'Older']);
  });

  it('ignores posts without a series and returns [] when none have one', () => {
    expect(seriesSummaries([s('a', '2026-01-01T00:00:00Z', undefined)])).toEqual([]);
    expect(seriesSummaries([])).toEqual([]);
    const out = seriesSummaries([s('a', '2026-01-01T00:00:00Z', undefined), s('b', '2026-01-02T00:00:00Z', 'S')]);
    expect(out.map((x) => x.count)).toEqual([1]);
  });
});

import { formatSeriesRange, seriesCards, MORE_PREVIEW_LIMIT } from '../../src/lib/listing';

describe('formatSeriesRange', () => {
  it('shows one month when first and last share it', () => {
    expect(formatSeriesRange(new Date('2026-01-03T00:00:00Z'), new Date('2026-01-28T00:00:00Z'))).toBe('Jan 2026');
  });
  it('shows a range across months, UTC based', () => {
    expect(formatSeriesRange(new Date('2026-01-10T00:00:00Z'), new Date('2026-03-01T00:00:00Z'))).toBe('Jan 2026–Mar 2026');
  });
});

describe('seriesCards', () => {
  const s = (id: string, date: string, series: string | undefined, order: number) => ({
    id,
    data: { title: `T ${id}`, date: new Date(date), draft: false, tags: [], series: series ? { name: series, order } : undefined },
  });
  const many = [1, 2, 3, 4, 5, 6].map((n) => s(`p${n}`, `2026-0${n}-10T00:00:00Z`, 'Big', n));

  it('lists parts in order with first/last dates and a capped preview', () => {
    const [c] = seriesCards([...many].reverse());
    expect(c.name).toBe('Big');
    expect(c.slug).toBe('big');
    expect(c.count).toBe(6);
    expect(c.firstDate).toEqual(new Date('2026-01-10T00:00:00Z'));
    expect(c.lastDate).toEqual(new Date('2026-06-10T00:00:00Z'));
    expect(c.preview.map((p) => p.order)).toEqual([1, 2, 3, 4].slice(0, MORE_PREVIEW_LIMIT));
    expect(c.preview[0]).toEqual({ id: 'p1', title: 'T p1', order: 1 });
    expect(c.more).toBe(6 - MORE_PREVIEW_LIMIT);
    expect(c.firstPost).toEqual({ id: 'p1', title: 'T p1' });
  });
  it('has no "more" for short series and ignores posts without series', () => {
    const out = seriesCards([s('a', '2026-01-01T00:00:00Z', 'S', 1), s('b', '2026-01-02T00:00:00Z', undefined, 1)]);
    expect(out).toHaveLength(1);
    expect(out[0].more).toBe(0);
    expect(out[0].preview).toHaveLength(1);
  });
});
