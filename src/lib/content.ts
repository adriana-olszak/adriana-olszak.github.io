/** Thin astro:content wrappers. Logic lives in ./posts.ts (unit-tested). */
import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished, sortByDateDesc } from './posts';

export type BlogPost = CollectionEntry<'blog'>;

// MODE, not DEV: NODE_ENV leaking from test runners must not expose drafts.
const showDrafts = import.meta.env.MODE === 'development' || process.env.SHOW_DRAFTS === '1';
const now = process.env.BUILD_NOW ? new Date(process.env.BUILD_NOW) : new Date();

export async function getPosts(): Promise<BlogPost[]> {
  const all = await getCollection('blog');
  return sortByDateDesc(all.filter((p) => isPublished(p, { now, showDrafts })));
}

export const postUrl = (p: BlogPost) => `/blog/${p.id}/`;
