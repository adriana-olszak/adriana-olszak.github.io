import { describe, it, expect } from 'vitest';
import { XMLParser } from 'fast-xml-parser';
import { exists, read } from './helpers';

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@' });
const parseXml = (file: string) => parser.parse(read(file));
const rssItems = (file: string) => [parseXml(file).rss.channel.item ?? []].flat();

describe('rss.xml', () => {
  const xml = () => read('rss.xml');

  it('parses as RSS 2.0 with language and atom:link self', () => {
    const doc = parseXml('rss.xml');
    expect(doc.rss['@version']).toBe('2.0');
    expect(doc.rss.channel.language).toBe('en');
    const atomLink = [doc.rss.channel['atom:link']].flat()[0];
    expect(atomLink['@href']).toBe('https://example.test/rss.xml');
    expect(atomLink['@rel']).toBe('self');
  });

  it('contains the published fixture posts with absolute links', () => {
    const items = rssItems('rss.xml');
    const links = items.map((i: { link: string }) => i.link);
    expect(links).toContain('https://example.test/blog/published-post/');
    expect(links).toContain('https://example.test/blog/second-in-series/');
    expect(items).toHaveLength(2);
  });

  it('excludes draft and scheduled fixtures', () => {
    expect(xml()).not.toContain('draft-post');
    expect(xml()).not.toContain('Draft fixture post');
    expect(xml()).not.toContain('scheduled-post');
    expect(xml()).not.toContain('Scheduled fixture post');
  });

  it('includes the rendered full content', () => {
    const item = rssItems('rss.xml').find((i: { link: string }) => i.link.endsWith('/published-post/'));
    expect(item['content:encoded']).toContain('<h2>A heading</h2>');
  });
});

describe('atom.xml', () => {
  it('parses and has 2 entries', () => {
    const doc = parseXml('atom.xml');
    expect(doc.feed['@xmlns']).toBe('http://www.w3.org/2005/Atom');
    const entries = [doc.feed.entry].flat();
    expect(entries).toHaveLength(2);
    expect(entries.map((e: { id: string }) => e.id)).toContain('https://example.test/blog/published-post/');
    const self = [doc.feed.link].flat().find((l: { '@rel': string }) => l['@rel'] === 'self');
    expect(self['@href']).toBe('https://example.test/atom.xml');
  });
});

describe('feed.json', () => {
  it('is a valid JSON Feed 1.1', () => {
    const feed = JSON.parse(read('feed.json'));
    expect(feed.version).toBe('https://jsonfeed.org/version/1.1');
    expect(feed.title).toBe('Adriana Olszak');
    expect(feed.home_page_url).toBe('https://example.test/');
    expect(feed.feed_url).toBe('https://example.test/feed.json');
    expect(feed.authors[0].name).toBe('Adriana Olszak');
    expect(feed.items).toHaveLength(2);
    const p = feed.items.find((i: { id: string }) => i.id === 'https://example.test/blog/published-post/');
    expect(p.url).toBe('https://example.test/blog/published-post/');
    expect(p.title).toBe('Published fixture post');
    expect(p.content_html).toContain('<h2>A heading</h2>');
    expect(p.date_published).toBe('2026-01-10T00:00:00.000Z');
    expect(p.tags).toEqual(['Agentic SDLC', 'TDD']);
  });
});

describe('tag feeds', () => {
  it('agentic-sdlc has 2 items', () => {
    expect(exists('tags/agentic-sdlc/rss.xml')).toBe(true);
    expect(rssItems('tags/agentic-sdlc/rss.xml')).toHaveLength(2);
  });

  it('tdd has 1 item', () => {
    expect(exists('tags/tdd/rss.xml')).toBe(true);
    const items = rssItems('tags/tdd/rss.xml');
    expect(items).toHaveLength(1);
    expect(items[0].link).toBe('https://example.test/blog/published-post/');
  });
});

describe('notes are gone', () => {
  it('has no notes feed or notes pages', () => {
    expect(exists('notes/rss.xml')).toBe(false);
    expect(exists('notes/index.html')).toBe(false);
    expect(exists('notes/fixture-note/index.html')).toBe(false);
  });
});

describe('robots.txt', () => {
  it('allows all and points to the sitemap', () => {
    const txt = read('robots.txt');
    expect(txt).toContain('User-agent: *');
    expect(txt).toContain('Allow: /');
    expect(txt).toContain('Sitemap: https://example.test/sitemap-index.xml');
  });
});

describe('llms.txt', () => {
  it('lists the site, posts and pages', () => {
    const txt = read('llms.txt');
    expect(txt.startsWith('# Adriana Olszak\n')).toBe(true);
    expect(txt).toMatch(/^> .+/m);
    expect(txt).toContain('## Posts');
    expect(txt).toContain(
      '- [Published fixture post](https://example.test/blog/published-post/): A published post used by build tests, with enough text to be a real description.',
    );
    expect(txt).toContain('- [Second fixture post](https://example.test/blog/second-in-series/)');
    expect(txt).not.toContain('Draft fixture post');
    expect(txt).toContain('## Glossary');
    expect(txt).toContain('- [TDD](https://example.test/glossary/tdd/): Write a failing test first');
    expect(txt).not.toContain('Hidden term');
    expect(txt).toContain('## Series');
    expect(txt).toContain('(https://example.test/series/fixture-series/)');
    expect(txt).not.toContain('## Notes');
    expect(txt).not.toContain('/notes/');
    expect(txt).toContain('## Pages');
    for (const p of ['about', 'now', 'uses', 'talks']) {
      expect(txt).toContain(`(https://example.test/${p}/)`);
    }
  });
});
