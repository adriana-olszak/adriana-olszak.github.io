/** Pure helpers for the /blog/ filter bar, tag overview and tag pages. No astro imports: also bundled into the client script. */
import { collectTags, slugifyTag, type PostLike, type TagInfo } from './posts';

export interface Filter {
  tag?: string;
  series?: string;
}

export function parseFilter(search: string): Filter {
  const q = new URLSearchParams(search);
  const out: Filter = {};
  const tag = q.get('tag');
  const series = q.get('series');
  if (tag) out.tag = tag;
  if (series) out.series = series;
  return out;
}

export function serializeFilter(f: Filter): string {
  const q = new URLSearchParams();
  if (f.tag) q.set('tag', f.tag);
  if (f.series) q.set('series', f.series);
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const splitTokens = (s: string | null | undefined): string[] => (s ?? '').split(/\s+/).filter(Boolean);

export function matchesFilter(item: { tags: string[]; series?: string }, f: Filter): boolean {
  if (f.tag && !item.tags.includes(f.tag)) return false;
  if (f.series && item.series !== f.series) return false;
  return true;
}

/** Activate `value` for `key`; activating the already-active value, or an empty value, clears that key. */
export function toggleFilter(f: Filter, key: keyof Filter, value: string): Filter {
  const next: Filter = { ...f };
  if (!value || f[key] === value) delete next[key];
  else next[key] = value;
  return next;
}

export function describeResult(count: number, f: Filter, labels: { tag?: string; series?: string } = {}): string {
  let s = `${count} ${count === 1 ? 'post' : 'posts'}`;
  if (f.tag) s += ` tagged ${labels.tag ?? f.tag}`;
  if (f.series) s += ` in the series ${labels.series ?? f.series}`;
  return s;
}

/** Tags that share posts with `slug`, with the number of shared posts; most shared first. */
export function relatedTags(posts: readonly PostLike[], slug: string, limit = Infinity): TagInfo[] {
  const map = new Map<string, TagInfo>();
  for (const p of posts) {
    const labels = p.data.tags;
    if (!labels.some((l) => slugifyTag(l) === slug)) continue;
    for (const label of labels) {
      const s = slugifyTag(label);
      if (s === slug) continue;
      const e = map.get(s);
      if (e) e.count++;
      else map.set(s, { slug: s, label, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug)).slice(0, limit);
}

export interface TagSummary extends TagInfo {
  latest: { id: string; title: string; date: Date };
}

/** collectTags plus each tag's newest post. */
export function tagSummaries(posts: readonly PostLike[]): TagSummary[] {
  return collectTags(posts).map((t) => {
    const newest = posts
      .filter((p) => p.data.tags.some((l) => slugifyTag(l) === t.slug))
      .reduce((a, b) => (b.data.date.getTime() > a.data.date.getTime() ? b : a));
    return { ...t, latest: { id: newest.id, title: newest.data.title, date: newest.data.date } };
  });
}

export interface SeriesOption {
  slug: string;
  name: string;
  count: number;
}

export function seriesOptions(posts: readonly PostLike[]): SeriesOption[] {
  const map = new Map<string, SeriesOption>();
  for (const p of posts) {
    const name = p.data.series?.name;
    if (!name) continue;
    const slug = slugifyTag(name);
    const e = map.get(slug);
    if (e) e.count++;
    else map.set(slug, { slug, name, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}
