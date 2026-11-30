import { postsInSeries, slugifyTag, type PostLike } from './posts';

export interface YearGroup<T> {
  year: number;
  items: T[];
}

/** Group posts by UTC year, newest year first; order within a year is preserved. */
export function groupByYear<T extends PostLike>(posts: readonly T[]): YearGroup<T>[] {
  const map = new Map<number, T[]>();
  for (const p of posts) {
    const y = p.data.date.getUTCFullYear();
    map.set(y, [...(map.get(y) ?? []), p]);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, items }));
}

export function seriesNames(posts: readonly PostLike[]): string[] {
  return [...new Set(posts.flatMap((p) => (p.data.series ? [p.data.series.name] : [])))];
}

export interface SeriesSummary {
  name: string;
  slug: string;
  count: number;
  latestDate: Date;
  firstPost: { id: string; title: string };
}

/** One entry per series (posts without a series are ignored), newest latest-date first. */
export function seriesSummaries(posts: readonly PostLike[]): SeriesSummary[] {
  return seriesNames(posts)
    .map((name) => {
      const parts = postsInSeries(posts, name);
      const latestDate = new Date(Math.max(...parts.map((p) => p.data.date.getTime())));
      return {
        name,
        slug: slugifyTag(name),
        count: parts.length,
        latestDate,
        firstPost: { id: parts[0].id, title: parts[0].data.title },
      };
    })
    .sort((a, b) => b.latestDate.getTime() - a.latestDate.getTime());
}

export const MORE_PREVIEW_LIMIT = 4;

const monthYear = (d: Date) => d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "Jan 2026" when both dates share a month, else "Jan 2026–Mar 2026". */
export function formatSeriesRange(first: Date, last: Date): string {
  const a = monthYear(first);
  const b = monthYear(last);
  return a === b ? a : `${a}–${b}`;
}

export interface SeriesCard extends SeriesSummary {
  firstDate: Date;
  lastDate: Date;
  /** First MORE_PREVIEW_LIMIT parts, in reading order. */
  preview: { id: string; title: string; order: number }[];
  /** Parts not shown in `preview`. */
  more: number;
}

/** Like seriesSummaries, plus first/last date and a part preview for the /series/ cards. */
export function seriesCards(posts: readonly PostLike[]): SeriesCard[] {
  return seriesSummaries(posts).map((s) => {
    const parts = postsInSeries(posts, s.name);
    const times = parts.map((p) => p.data.date.getTime());
    return {
      ...s,
      firstDate: new Date(Math.min(...times)),
      lastDate: new Date(Math.max(...times)),
      preview: parts.slice(0, MORE_PREVIEW_LIMIT).map((p) => ({ id: p.id, title: p.data.title, order: p.data.series!.order })),
      more: Math.max(0, parts.length - MORE_PREVIEW_LIMIT),
    };
  });
}
