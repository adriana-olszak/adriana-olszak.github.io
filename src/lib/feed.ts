/**
 * Pure feed builders (RSS options, Atom, JSON Feed, llms.txt, robots.txt).
 * Takes plain data, never astro:content, so everything here is unit-testable.
 */
import MarkdownIt from 'markdown-it';
import sanitizeHtml from 'sanitize-html';
import type { RSSOptions } from '@astrojs/rss';
import { stripWikilinks } from './wikilinks';

export interface FeedSourcePost {
  id: string;
  body?: string;
  data: {
    title: string;
    description?: string;
    date: Date;
    updated?: Date;
    tags?: string[];
    canonical?: string;
    [key: string]: unknown;
  };
}

export interface FeedItem {
  id: string;
  link: string;
  title: string;
  description: string;
  date: Date;
  updated?: Date;
  categories: string[];
  content: string;
}

export interface FeedMeta {
  title: string;
  description: string;
  siteUrl: string;
  /** Absolute URL of this feed (rel=self). */
  feedUrl: string;
  author: string;
  lang: string;
  /** Feed-level updated; defaults to the newest item date. */
  updated?: Date;
}

const md = new MarkdownIt({ html: true, linkify: true });

const trimSlash = (url: string) => url.replace(/\/+$/, '');

/** Resolve a relative URL against the site; leave absolute, fragment and data URLs alone. */
function absolutize(url: string | undefined, siteUrl: string): string | undefined {
  if (!url || url.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(url)) return url;
  try {
    return new URL(url, `${trimSlash(siteUrl)}/`).toString();
  } catch {
    return url;
  }
}

export function renderBodyHtml(markdown: string, siteUrl: string): string {
  const raw = md.render(stripWikilinks(markdown ?? ''));
  return sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ['src', 'alt', 'title', 'width', 'height'],
      code: ['class'],
      pre: ['class'],
    },
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: attribs.href ? { ...attribs, href: absolutize(attribs.href, siteUrl)! } : attribs,
      }),
      img: (tagName, attribs) => ({
        tagName,
        attribs: attribs.src ? { ...attribs, src: absolutize(attribs.src, siteUrl)! } : attribs,
      }),
    },
  });
}

export function toFeedItems(
  posts: readonly FeedSourcePost[],
  siteUrl: string,
  { basePath = '/blog/' }: { basePath?: string } = {},
): FeedItem[] {
  const base = trimSlash(siteUrl);
  return posts.map((p) => {
    const link = p.data.canonical ?? `${base}${basePath}${p.id}/`;
    return {
      id: link,
      link,
      title: p.data.title,
      description: p.data.description ?? '',
      date: p.data.date,
      updated: p.data.updated,
      categories: [...(p.data.tags ?? [])],
      content: renderBodyHtml(p.body ?? '', siteUrl),
    };
  });
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function newest(items: readonly FeedItem[]): Date {
  const times = items.map((i) => (i.updated ?? i.date).getTime());
  return times.length ? new Date(Math.max(...times)) : new Date(0);
}

export function buildAtom(meta: FeedMeta, items: readonly FeedItem[]): string {
  const e = escapeXml;
  const home = `${trimSlash(meta.siteUrl)}/`;
  const updated = (meta.updated ?? newest(items)).toISOString();
  const entries = items
    .map((i) =>
      [
        '  <entry>',
        `    <id>${e(i.id)}</id>`,
        `    <title>${e(i.title)}</title>`,
        `    <link rel="alternate" type="text/html" href="${e(i.link)}"/>`,
        `    <published>${i.date.toISOString()}</published>`,
        `    <updated>${(i.updated ?? i.date).toISOString()}</updated>`,
        `    <summary>${e(i.description)}</summary>`,
        `    <content type="html">${e(i.content)}</content>`,
        ...i.categories.map((c) => `    <category term="${e(c)}"/>`),
        '  </entry>',
      ].join('\n'),
    )
    .join('\n');
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${e(meta.lang)}">`,
    `  <id>${e(home)}</id>`,
    `  <title>${e(meta.title)}</title>`,
    `  <subtitle>${e(meta.description)}</subtitle>`,
    `  <link rel="self" type="application/atom+xml" href="${e(meta.feedUrl)}"/>`,
    `  <link rel="alternate" type="text/html" href="${e(home)}"/>`,
    `  <updated>${updated}</updated>`,
    `  <author><name>${e(meta.author)}</name></author>`,
    entries,
    '</feed>',
  ]
    .filter((l) => l !== '') // no entries → no blank line
    .join('\n')
    .concat('\n');
}

export interface JsonFeed {
  version: 'https://jsonfeed.org/version/1.1';
  title: string;
  home_page_url: string;
  feed_url: string;
  description: string;
  language: string;
  authors: { name: string; url: string }[];
  items: {
    id: string;
    url: string;
    title: string;
    summary: string;
    content_html: string;
    date_published: string;
    date_modified?: string;
    tags: string[];
  }[];
}

export function buildJsonFeed(meta: FeedMeta, items: readonly FeedItem[]): JsonFeed {
  const home = `${trimSlash(meta.siteUrl)}/`;
  return {
    version: 'https://jsonfeed.org/version/1.1',
    title: meta.title,
    home_page_url: home,
    feed_url: meta.feedUrl,
    description: meta.description,
    language: meta.lang,
    authors: [{ name: meta.author, url: home }],
    items: items.map((i) => ({
      id: i.id,
      url: i.link,
      title: i.title,
      summary: i.description,
      content_html: i.content,
      date_published: i.date.toISOString(),
      ...(i.updated ? { date_modified: i.updated.toISOString() } : {}),
      tags: i.categories,
    })),
  };
}

/** Options for @astrojs/rss: full content, <language> and atom:link rel=self. */
export function rssOptions(meta: FeedMeta, items: readonly FeedItem[]): RSSOptions {
  return {
    title: meta.title,
    description: meta.description,
    site: meta.siteUrl,
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: [
      `<language>${escapeXml(meta.lang)}</language>`,
      `<atom:link href="${escapeXml(meta.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ].join(''),
    items: items.map((i) => ({
      link: i.link,
      title: i.title,
      pubDate: i.date,
      description: i.description,
      content: i.content,
      categories: i.categories,
    })),
  };
}

export interface LinkEntry {
  title: string;
  url: string;
  description?: string;
}

const linkLine = (l: LinkEntry) => `- [${l.title}](${l.url})${l.description ? `: ${l.description}` : ''}`;

export function buildLlmsTxt(input: {
  title: string;
  description: string;
  siteUrl: string;
  posts: readonly LinkEntry[];
  pages: readonly LinkEntry[];
}): string {
  return [
    `# ${input.title}`,
    '',
    `> ${input.description}`,
    '',
    '## Posts',
    '',
    ...input.posts.map(linkLine),
    '',
    '## Pages',
    '',
    ...input.pages.map(linkLine),
    '',
  ].join('\n');
}

export function buildRobotsTxt(siteUrl: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${trimSlash(siteUrl)}/sitemap-index.xml\n`;
}
