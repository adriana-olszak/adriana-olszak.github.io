import { describe, it, expect } from 'vitest';
import { buildMeta, personJsonLd, blogPostingJsonLd, absoluteUrl, type SeoSite } from '../../src/lib/seo';

const cfg: SeoSite = {
  url: 'https://example.test',
  title: 'Adriana Olszak',
  description: 'Site description',
  lang: 'en',
  author: { name: 'Adriana Olszak', jobTitle: 'Staff Software Engineer' },
  socials: { github: 'https://github.com/x', linkedin: '', devto: 'https://dev.to/x' },
};

describe('absoluteUrl', () => {
  it('joins origin and path without double slashes', () => {
    expect(absoluteUrl('/about/', 'https://example.test/')).toBe('https://example.test/about/');
    expect(absoluteUrl('about/', 'https://example.test')).toBe('https://example.test/about/');
  });
  it('leaves absolute URLs alone', () => {
    expect(absoluteUrl('https://cdn.test/a.png', 'https://example.test')).toBe('https://cdn.test/a.png');
  });
});

describe('buildMeta', () => {
  it('formats page titles with an em dash and the site title', () => {
    const m = buildMeta({ title: 'About', description: 'd', path: '/about/', type: 'website' }, cfg);
    expect(m.title).toBe('About — Adriana Olszak');
  });

  it('uses only the site title on the home page', () => {
    const m = buildMeta({ title: 'Home', description: 'd', path: '/', type: 'website' }, cfg);
    expect(m.title).toBe('Adriana Olszak');
    expect(m.canonical).toBe('https://example.test/');
  });

  it('builds an absolute canonical from site url and path', () => {
    const m = buildMeta({ title: 'About', description: 'd', path: '/about/', type: 'website' }, cfg);
    expect(m.canonical).toBe('https://example.test/about/');
  });

  it('prefers an explicit canonical', () => {
    const m = buildMeta(
      { title: 'P', description: 'd', path: '/blog/p/', type: 'article', canonical: 'https://elsewhere.test/p' },
      cfg,
    );
    expect(m.canonical).toBe('https://elsewhere.test/p');
    expect(m.og.url).toBe('https://elsewhere.test/p');
  });

  it('defaults the image to an absolute /og/default.png', () => {
    const m = buildMeta({ title: 'A', description: 'd', path: '/a/', type: 'website' }, cfg);
    expect(m.image).toBe('https://example.test/og/default.png');
    expect(m.og.image).toBe(m.image);
    expect(m.twitter.image).toBe(m.image);
  });

  it('makes a relative image absolute', () => {
    const m = buildMeta({ title: 'A', description: 'd', path: '/a/', type: 'article', image: '/og/blog/a.png' }, cfg);
    expect(m.image).toBe('https://example.test/og/blog/a.png');
  });

  it('fills OG and Twitter values', () => {
    const m = buildMeta(
      {
        title: 'Post',
        description: 'Desc',
        path: '/blog/post/',
        type: 'article',
        published: new Date('2026-01-10T00:00:00Z'),
        updated: new Date('2026-02-01T00:00:00Z'),
        tags: ['DDD', 'TDD'],
      },
      cfg,
    );
    expect(m.og).toMatchObject({
      title: 'Post',
      description: 'Desc',
      url: 'https://example.test/blog/post/',
      type: 'article',
      siteName: 'Adriana Olszak',
    });
    expect(m.og.publishedTime).toBe('2026-01-10T00:00:00.000Z');
    expect(m.og.modifiedTime).toBe('2026-02-01T00:00:00.000Z');
    expect(m.og.tags).toEqual(['DDD', 'TDD']);
    expect(m.twitter).toMatchObject({ card: 'summary_large_image', title: 'Post', description: 'Desc' });
  });

  it('omits article times for websites', () => {
    const m = buildMeta({ title: 'A', description: 'd', path: '/a/', type: 'website' }, cfg);
    expect(m.og.publishedTime).toBeUndefined();
    expect(m.og.tags).toEqual([]);
  });
});

describe('personJsonLd', () => {
  it('describes a schema.org Person with sameAs from non-empty socials', () => {
    const p = personJsonLd(cfg);
    expect(p['@context']).toBe('https://schema.org');
    expect(p['@type']).toBe('Person');
    expect(p.name).toBe('Adriana Olszak');
    expect(p.jobTitle).toBe('Staff Software Engineer');
    expect(p.url).toBe('https://example.test/');
    expect(p.sameAs).toEqual(['https://github.com/x', 'https://dev.to/x']);
  });
});

describe('blogPostingJsonLd', () => {
  it('describes a BlogPosting with absolute urls and ISO dates', () => {
    const b = blogPostingJsonLd(
      {
        title: 'Post',
        description: 'Desc',
        url: 'https://example.test/blog/post/',
        image: '/og/blog/post.png',
        published: new Date('2026-01-10T00:00:00Z'),
        tags: ['DDD'],
      },
      cfg,
    );
    expect(b['@type']).toBe('BlogPosting');
    expect(b.headline).toBe('Post');
    expect(b.mainEntityOfPage).toBe('https://example.test/blog/post/');
    expect(b.image).toBe('https://example.test/og/blog/post.png');
    expect(b.datePublished).toBe('2026-01-10T00:00:00.000Z');
    expect(b.dateModified).toBe('2026-01-10T00:00:00.000Z');
    expect(b.keywords).toBe('DDD');
    expect((b.author as { '@type': string })['@type']).toBe('Person');
  });
});
