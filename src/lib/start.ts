/** Pure helpers for /start/ and /playbook/. No astro:content imports so they stay unit-testable. */
import { isPublished, slugifyTag, sortByDateDesc, type PostLike, type PublishOptions } from './posts';

export const FALLBACK_COUNT = 3;

export type FeaturedPost = PostLike & { data: PostLike['data'] & { featured?: { pillar: string; order: number } } };

export interface Pillar<T> {
  pillar: string;
  slug: string;
  posts: T[];
}

export interface StartSections<T> {
  pillars: Pillar<T>[];
  /** True when no post is featured and the newest posts are shown instead. */
  fallback: boolean;
}

/**
 * Group featured, published posts by pillar. Pillars are ordered by their lowest `order`
 * (then name); posts inside a pillar by `order`. With nothing featured, show the newest
 * FALLBACK_COUNT published posts so the page is never empty.
 */
export function startSections<T extends FeaturedPost>(posts: readonly T[], opts: PublishOptions = {}): StartSections<T> {
  const live = posts.filter((p) => isPublished(p, { ...opts, showDrafts: false }));
  const groups = new Map<string, T[]>();
  for (const p of live) {
    const f = p.data.featured;
    if (f) groups.set(f.pillar, [...(groups.get(f.pillar) ?? []), p]);
  }
  if (groups.size === 0) {
    const newest = sortByDateDesc(live).slice(0, FALLBACK_COUNT);
    return {
      fallback: true,
      pillars: newest.length ? [{ pillar: 'Latest writing', slug: 'latest', posts: newest }] : [],
    };
  }
  const pillars = [...groups.entries()].map(([pillar, items]) => {
    const sorted = [...items].sort((a, b) => a.data.featured!.order - b.data.featured!.order);
    return { pillar, slug: slugifyTag(pillar), posts: sorted };
  });
  pillars.sort(
    (a, b) => a.posts[0].data.featured!.order - b.posts[0].data.featured!.order || a.pillar.localeCompare(b.pillar),
  );
  return { fallback: false, pillars };
}

/** A page entry is visible when published, or when drafts are shown (dev). Mirrors posts. */
export function visiblePage<T extends { data: { draft: boolean } }>(
  entry: T | undefined,
  { showDrafts = false }: { showDrafts?: boolean } = {},
): T | undefined {
  if (!entry) return undefined;
  return showDrafts || !entry.data.draft ? entry : undefined;
}
