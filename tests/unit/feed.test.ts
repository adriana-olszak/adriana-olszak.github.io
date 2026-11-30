import { describe, it, expect } from 'vitest';
import { XMLParser } from 'fast-xml-parser';
import {
  renderBodyHtml,
  toFeedItems,
  buildAtom,
  buildJsonFeed,
  rssOptions,
  buildLlmsTxt,
  buildRobotsTxt,
  type FeedMeta,
  type FeedSourcePost,
} from '../../src/lib/feed';

const SITE = 'https://example.test';

const post = (over: Partial<FeedSourcePost['data']> = {}, id = 'hello', body = '## Hi\n\nText.'): FeedSourcePost => ({
  id,
  body,
  data: {
    title: 'Hello & <world>',
    description: 'Desc "quoted"',
    date: new Date('2026-01-10T00:00:00Z'),
    tags: ['Agentic SDLC', 'TDD'],
    ...over,
  },
});

const meta: FeedMeta = {
  title: 'Site & Co',
  description: 'About <things>',
  siteUrl: SITE,
  feedUrl: `${SITE}/atom.xml`,
  author: 'Adriana Olszak',
  lang: 'en',
  updated: new Date('2026-02-01T00:00:00Z'),
};

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@' });

describe('renderBodyHtml', () => {
  it('renders markdown headings and emphasis', () => {
    const html = renderBodyHtml('## A heading\n\nSome **bold**.', SITE);
    expect(html).toContain('<h2>A heading</h2>');
    expect(html).toContain('<strong>bold</strong>');
  });

  it('keeps images and code class attributes', () => {
    const html = renderBodyHtml('![alt text](/img/a.png)\n\n```ts\nconst a = 1;\n```', SITE);
    expect(html).toMatch(/<img[^>]+src="https:\/\/example\.test\/img\/a\.png"/);
    expect(html).toContain('alt="alt text"');
    expect(html).toContain('class="language-ts"');
  });

  it('makes relative links absolute and leaves absolute ones alone', () => {
    const html = renderBodyHtml('[rel](/blog/x/) [abs](https://other.example/y) [frag](#top)', SITE);
    expect(html).toContain('href="https://example.test/blog/x/"');
    expect(html).toContain('href="https://other.example/y"');
    expect(html).toContain('href="#top"');
  });

  it('strips scripts and event handlers', () => {
    const html = renderBodyHtml('<script>alert(1)</script>\n\n<p onclick="x()">hi</p>', SITE);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onclick');
  });
});

describe('renderBodyHtml and wikilinks', () => {
  it('renders [[x]] and [[slug|Text]] as plain text, with no [[ left', () => {
    const html = renderBodyHtml('See [[TDD]] and [[outbox-pattern|the outbox]] here.', SITE);
    expect(html).toContain('See TDD and the outbox here.');
    expect(html).not.toContain('[[');
  });
  it('keeps wikilink syntax inside code', () => {
    const html = renderBodyHtml('Literal `[[TDD]]`.', SITE);
    expect(html).toContain('<code>[[TDD]]</code>');
  });
});

describe('toFeedItems', () => {
  it('feed item content has no wikilink syntax outside code', () => {
    const [item] = toFeedItems([post({}, 'x', 'Use [[TDD]] daily.')], SITE);
    expect(item.content).toContain('Use TDD daily.');
    expect(item.content).not.toContain('[[');
  });
  it('maps a post to a feed item with site link and guid', () => {
    const [item] = toFeedItems([post()], SITE);
    expect(item.link).toBe('https://example.test/blog/hello/');
    expect(item.id).toBe(item.link);
    expect(item.title).toBe('Hello & <world>');
    expect(item.description).toBe('Desc "quoted"');
    expect(item.date.toISOString()).toBe('2026-01-10T00:00:00.000Z');
    expect(item.updated).toBeUndefined();
    expect(item.categories).toEqual(['Agentic SDLC', 'TDD']);
    expect(item.content).toContain('<h2>Hi</h2>');
  });

  it('uses canonical when set and keeps updated', () => {
    const [item] = toFeedItems(
      [post({ canonical: 'https://elsewhere.example/p', updated: new Date('2026-03-01T00:00:00Z') })],
      SITE,
    );
    expect(item.link).toBe('https://elsewhere.example/p');
    expect(item.id).toBe('https://elsewhere.example/p');
    expect(item.updated?.toISOString()).toBe('2026-03-01T00:00:00.000Z');
  });

  it('supports a custom path prefix and a missing description', () => {
    const [item] = toFeedItems([post({ description: undefined }, 'til', 'x')], SITE, { basePath: '/til/' });
    expect(item.link).toBe('https://example.test/til/til/');
    expect(item.description).toBe('');
  });

  it('tolerates a trailing slash on siteUrl', () => {
    const [item] = toFeedItems([post()], `${SITE}/`);
    expect(item.link).toBe('https://example.test/blog/hello/');
  });
});

describe('buildAtom', () => {
  const items = toFeedItems([post({ updated: new Date('2026-01-20T00:00:00Z') }), post({}, 'two')], SITE);
  const xml = buildAtom(meta, items);
  const doc = parser.parse(xml);

  it('is parseable Atom 1.0 with escaped feed metadata', () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
    expect(doc.feed['@xmlns']).toBe('http://www.w3.org/2005/Atom');
    expect(xml).toContain('<title>Site &amp; Co</title>');
    expect(xml).toContain('<subtitle>About &lt;things&gt;</subtitle>');
    expect(doc.feed.id).toBe('https://example.test/');
    expect(doc.feed.updated).toBe('2026-02-01T00:00:00.000Z');
    expect(doc.feed.author.name).toBe('Adriana Olszak');
  });

  it('has rel=self and alternate links', () => {
    const links = [doc.feed.link].flat();
    expect(links).toContainEqual(expect.objectContaining({ '@rel': 'self', '@href': 'https://example.test/atom.xml' }));
    expect(links).toContainEqual(expect.objectContaining({ '@rel': 'alternate', '@href': 'https://example.test/' }));
  });

  it('renders entries with all fields', () => {
    const entries = [doc.feed.entry].flat();
    expect(entries).toHaveLength(2);
    const e = entries[0];
    expect(e.id).toBe('https://example.test/blog/hello/');
    expect(e.title).toBe('Hello & <world>');
    expect(e.link['@href']).toBe('https://example.test/blog/hello/');
    expect(e.published).toBe('2026-01-10T00:00:00.000Z');
    expect(e.updated).toBe('2026-01-20T00:00:00.000Z');
    expect(e.summary).toBe('Desc "quoted"');
    expect(e.content['@type']).toBe('html');
    expect(e.content['#text']).toContain('<h2>Hi</h2>');
    expect([e.category].flat().map((c: { '@term': string }) => c['@term'])).toEqual(['Agentic SDLC', 'TDD']);
    expect(entries[1].updated).toBe('2026-01-10T00:00:00.000Z');
  });

  it('defaults feed updated to the newest item date', () => {
    const d = parser.parse(buildAtom({ ...meta, updated: undefined }, items));
    expect(d.feed.updated).toBe('2026-01-20T00:00:00.000Z');
  });
});

describe('buildJsonFeed', () => {
  const items = toFeedItems([post({ updated: new Date('2026-01-20T00:00:00Z') })], SITE);
  const feed = buildJsonFeed({ ...meta, feedUrl: `${SITE}/feed.json` }, items);

  it('has JSON Feed 1.1 top-level fields', () => {
    expect(feed.version).toBe('https://jsonfeed.org/version/1.1');
    expect(feed.title).toBe('Site & Co');
    expect(feed.home_page_url).toBe('https://example.test/');
    expect(feed.feed_url).toBe('https://example.test/feed.json');
    expect(feed.description).toBe('About <things>');
    expect(feed.language).toBe('en');
    expect(feed.authors).toEqual([{ name: 'Adriana Olszak', url: 'https://example.test/' }]);
  });

  it('maps items', () => {
    expect(feed.items).toHaveLength(1);
    const it0 = feed.items[0];
    expect(it0.id).toBe('https://example.test/blog/hello/');
    expect(it0.url).toBe('https://example.test/blog/hello/');
    expect(it0.title).toBe('Hello & <world>');
    expect(it0.summary).toBe('Desc "quoted"');
    expect(it0.content_html).toContain('<h2>Hi</h2>');
    expect(it0.date_published).toBe('2026-01-10T00:00:00.000Z');
    expect(it0.date_modified).toBe('2026-01-20T00:00:00.000Z');
    expect(it0.tags).toEqual(['Agentic SDLC', 'TDD']);
  });

  it('round-trips through JSON', () => {
    expect(JSON.parse(JSON.stringify(feed))).toEqual(feed);
  });
});

describe('rssOptions', () => {
  const items = toFeedItems([post()], SITE);
  const opts = rssOptions({ ...meta, feedUrl: `${SITE}/rss.xml` }, items);

  it('declares atom namespace, language and atom:link self', () => {
    expect(opts.xmlns).toEqual({ atom: 'http://www.w3.org/2005/Atom' });
    expect(opts.customData).toContain('<language>en</language>');
    expect(opts.customData).toContain(
      '<atom:link href="https://example.test/rss.xml" rel="self" type="application/rss+xml"/>',
    );
    expect(opts.site).toBe(SITE);
    expect(opts.title).toBe('Site & Co');
  });

  it('maps items with content and categories', () => {
    const [i] = opts.items as Array<Record<string, unknown>>;
    expect(i.link).toBe('https://example.test/blog/hello/');
    expect(i.title).toBe('Hello & <world>');
    expect(i.pubDate).toEqual(new Date('2026-01-10T00:00:00Z'));
    expect(i.description).toBe('Desc "quoted"');
    expect(i.content).toContain('<h2>Hi</h2>');
    expect(i.categories).toEqual(['Agentic SDLC', 'TDD']);
  });
});

describe('buildLlmsTxt', () => {
  const txt = buildLlmsTxt({
    title: 'Adriana Olszak',
    description: 'Writing about things.',
    siteUrl: SITE,
    posts: [{ title: 'Post A', url: `${SITE}/blog/a/`, description: 'About A' }],
    pages: [{ title: 'About', url: `${SITE}/about/`, description: 'Who I am' }],
  });

  it('follows the llms.txt structure', () => {
    const lines = txt.split('\n');
    expect(lines[0]).toBe('# Adriana Olszak');
    expect(txt).toContain('\n> Writing about things.\n');
    expect(txt).toContain('## Posts\n\n- [Post A](https://example.test/blog/a/): About A');
    expect(txt).toContain('## Pages\n\n- [About](https://example.test/about/): Who I am');
    expect(txt.indexOf('## Posts')).toBeLessThan(txt.indexOf('## Pages'));
    expect(txt.endsWith('\n')).toBe(true);
  });
});

describe('buildRobotsTxt', () => {
  it('allows all and points to the sitemap index', () => {
    const txt = buildRobotsTxt(`${SITE}/`);
    expect(txt).toContain('User-agent: *\nAllow: /');
    expect(txt).toContain('Sitemap: https://example.test/sitemap-index.xml');
  });
});
