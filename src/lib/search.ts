/** Pure helpers for the header search box (Pagefind JS API, no pagefind-ui). */

export const MIN_QUERY = 2;
export const MAX_RESULTS = 8;

export type ResultKind = 'Post' | 'Glossary' | 'Series' | 'Page';

export interface PagefindData {
  url: string;
  meta: { title?: string };
  excerpt: string;
}
export interface SearchItem {
  url: string;
  title: string;
  kind: ResultKind;
  /** Safe HTML: everything escaped except <mark> highlights. */
  excerpt: string;
}

export function resultKind(url: string): ResultKind {
  if (url.startsWith('/blog/')) return 'Post';
  if (url.startsWith('/glossary/')) return 'Glossary';
  if (url.startsWith('/series/')) return 'Series';
  return 'Page';
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Escape everything, then restore Pagefind's <mark> highlights. */
const safeExcerpt = (s: string) => esc(s).replace(/&lt;(\/?)mark&gt;/g, '<$1mark>');

export function toItem(d: PagefindData): SearchItem {
  return {
    url: d.url,
    title: esc(d.meta?.title || d.url),
    kind: resultKind(d.url),
    excerpt: safeExcerpt(d.excerpt ?? ''),
  };
}

/** Index of the active option after an arrow key; -1 is the text input itself. */
export function moveActive(current: number, delta: 1 | -1, length: number): number {
  if (length === 0) return -1;
  if (current === -1 && delta === -1) return length - 1;
  const next = current + delta;
  return next >= length ? -1 : next;
}
