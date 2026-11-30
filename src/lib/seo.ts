/** Pure SEO helpers: page meta, OG/Twitter values and JSON-LD. No astro imports. */
import { site } from '../site.config';

export interface SeoSite {
  url: string;
  title: string;
  description: string;
  lang: string;
  author: { name: string; jobTitle?: string };
  socials: Record<string, string>;
}

export type PageType = 'website' | 'article';

export interface MetaInput {
  title: string;
  description: string;
  path: string;
  image?: string;
  type: PageType;
  published?: Date;
  updated?: Date;
  tags?: readonly string[];
  canonical?: string;
}

export interface Meta {
  title: string;
  description: string;
  canonical: string;
  image: string;
  og: {
    title: string;
    description: string;
    url: string;
    image: string;
    type: PageType;
    siteName: string;
    publishedTime?: string;
    modifiedTime?: string;
    tags: string[];
  };
  twitter: { card: 'summary_large_image'; title: string; description: string; image: string };
}

export const DEFAULT_OG_IMAGE = '/og/default.png';

const isAbsolute = (u: string) => /^[a-z][a-z0-9+.-]*:/i.test(u);

/** Resolve a site-relative path against the origin. Absolute URLs pass through. */
export function absoluteUrl(path: string, origin: string): string {
  if (isAbsolute(path)) return path;
  return `${origin.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

const isHome = (path: string) => path === '/' || path === '' || path === '/index.html';

export function formatTitle(title: string, path: string, cfg: Pick<SeoSite, 'title'> = site): string {
  if (isHome(path) || title === cfg.title) return cfg.title;
  return `${title} — ${cfg.title}`;
}

export function buildMeta(input: MetaInput, cfg: SeoSite = site): Meta {
  const canonical = input.canonical ?? absoluteUrl(input.path, cfg.url);
  const image = absoluteUrl(input.image ?? DEFAULT_OG_IMAGE, cfg.url);
  const isArticle = input.type === 'article';
  return {
    title: formatTitle(input.title, input.path, cfg),
    description: input.description,
    canonical,
    image,
    og: {
      title: input.title,
      description: input.description,
      url: canonical,
      image,
      type: input.type,
      siteName: cfg.title,
      publishedTime: isArticle ? input.published?.toISOString() : undefined,
      modifiedTime: isArticle ? (input.updated ?? input.published)?.toISOString() : undefined,
      tags: [...(input.tags ?? [])],
    },
    twitter: { card: 'summary_large_image', title: input.title, description: input.description, image },
  };
}

export const sameAs = (socials: Record<string, string>) => Object.values(socials).filter((u) => u.trim() !== '');

export function personJsonLd(cfg: SeoSite = site) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: cfg.author.name,
    ...(cfg.author.jobTitle ? { jobTitle: cfg.author.jobTitle } : {}),
    url: absoluteUrl('/', cfg.url),
    sameAs: sameAs(cfg.socials),
  } as Record<string, unknown> & { '@type': 'Person'; sameAs: string[] };
}

export interface BlogPostingInput {
  title: string;
  description: string;
  url: string;
  image?: string;
  published: Date;
  updated?: Date;
  tags?: readonly string[];
}

export function blogPostingJsonLd(input: BlogPostingInput, cfg: SeoSite = site): Record<string, unknown> {
  const { '@context': _ctx, ...author } = personJsonLd(cfg);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.title,
    description: input.description,
    url: input.url,
    mainEntityOfPage: input.url,
    image: absoluteUrl(input.image ?? DEFAULT_OG_IMAGE, cfg.url),
    datePublished: input.published.toISOString(),
    dateModified: (input.updated ?? input.published).toISOString(),
    keywords: (input.tags ?? []).join(', '),
    author,
    inLanguage: cfg.lang,
  };
}
