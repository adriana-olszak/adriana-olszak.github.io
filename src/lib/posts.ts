/** Pure helpers over post-like objects. No astro:content imports here so they stay unit-testable. */

export interface PostLike {
  id: string;
  data: {
    title: string;
    date: Date;
    draft: boolean;
    tags: string[];
    series?: { name: string; order: number };
    [key: string]: unknown;
  };
}

export interface PublishOptions {
  now?: Date;
  showDrafts?: boolean;
}

export function isPublished(p: PostLike, { now = new Date(), showDrafts = false }: PublishOptions = {}): boolean {
  if (showDrafts) return true;
  return !p.data.draft && p.data.date.getTime() <= now.getTime();
}

export function sortByDateDesc<T extends PostLike>(posts: readonly T[]): T[] {
  return [...posts].sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function slugifyTag(tag: string): string {
  return tag
    .normalize('NFKD')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface TagInfo {
  slug: string;
  label: string;
  count: number;
}

export function collectTags(posts: readonly PostLike[]): TagInfo[] {
  const map = new Map<string, TagInfo>();
  for (const p of posts) {
    for (const label of p.data.tags) {
      const slug = slugifyTag(label);
      const existing = map.get(slug);
      if (existing) existing.count++;
      else map.set(slug, { slug, label, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export function postsInSeries<T extends PostLike>(posts: readonly T[], name: string): T[] {
  return posts
    .filter((p) => p.data.series?.name === name)
    .sort((a, b) => a.data.series!.order - b.data.series!.order);
}

export function seriesNeighbors<T extends PostLike>(posts: readonly T[], current: T) {
  const name = current.data.series?.name;
  if (!name) return null;
  const list = postsInSeries(posts, name);
  const i = list.findIndex((p) => p.id === current.id);
  return {
    name,
    slug: slugifyTag(name),
    index: i + 1,
    total: list.length,
    prev: i > 0 ? list[i - 1] : undefined,
    next: i < list.length - 1 ? list[i + 1] : undefined,
    posts: list,
  };
}
