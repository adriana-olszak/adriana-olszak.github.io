import { describe, it, expect } from 'vitest';
import { exists, page } from './helpers';

const url = 'https://example.test/blog/published-post/';

describe('/blog/published-post/', () => {
  const d = () => page('/blog/published-post/');

  it('has og image and article type', () => {
    expect(d().querySelector('meta[property="og:image"]')?.getAttribute('content')).toBe(
      'https://example.test/og/blog/published-post.png',
    );
    expect(d().querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe('article');
  });
  it('has BlogPosting JSON-LD', () => {
    const types = [...d().querySelectorAll('script[type="application/ld+json"]')].map(
      (s) => JSON.parse(s.textContent!)['@type'],
    );
    expect(types).toContain('BlogPosting');
  });
  it('has h1, time and tag links, reading time', () => {
    expect(d().querySelector('h1')?.textContent).toContain('Published fixture post');
    expect(d().querySelector('time[datetime]')?.getAttribute('datetime')).toMatch(/^2026-01-10/);
    const hrefs = [...d().querySelectorAll('a[href^="/tags/"]')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/tags/agentic-sdlc/');
    expect(hrefs).toContain('/tags/tdd/');
    expect(d().body.textContent).toMatch(/\d+ min read/);
  });
  it('has h-entry microformats', () => {
    for (const c of ['h-entry', 'p-name', 'dt-published', 'e-content', 'u-url'])
      expect(d().querySelector(`.${c}`), c).not.toBeNull();
  });
  it('has series nav', () => {
    const nav = d().querySelector('nav.series-nav')!;
    expect(nav.textContent).toMatch(/1 of 2/);
    expect(nav.querySelector('a[href="/series/fixture-series/"]')).not.toBeNull();
    expect(nav.querySelector('a[href="/blog/second-in-series/"]')).not.toBeNull();
  });
  it('series box: eyebrow link to series page and ordered list of all parts with current marked', () => {
    const nav = d().querySelector('nav.series-nav')!;
    const eb = nav.querySelector('a.series-eyebrow[href="/series/fixture-series/"]');
    expect(eb?.textContent).toMatch(/Part 1 of 2/i);
    const items = [...nav.querySelectorAll('ol > li')];
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('[aria-current="step"]')).not.toBeNull();
    expect(items[1].querySelector('[aria-current]')).toBeNull();
    expect(items[1].querySelector('a[href="/blog/second-in-series/"]')).not.toBeNull();
  });
  it('pager at the end has next card with rel=next and no prev', () => {
    const pager = d().querySelector('article nav.series-pager')!;
    expect(pager.querySelector('a[rel="next"][href="/blog/second-in-series/"]')?.textContent).toMatch(/Next/);
    expect(pager.querySelector('a[rel="prev"]')).toBeNull();
    expect(d().querySelectorAll('nav.series-pager')).toHaveLength(1);
  });
  it('has share links with encoded canonical url', () => {
    const hrefs = [...d().querySelectorAll('.share-links a')].map((a) => a.getAttribute('href')!);
    expect(hrefs.length).toBeGreaterThanOrEqual(7);
    for (const h of hrefs) expect(h).toContain(encodeURIComponent(url));
    expect(d().querySelector('.share-links button')).not.toBeNull();
  });
  it('shows syndication with rel=syndication', () => {
    expect(d().body.textContent).toContain('Also published on');
    const a = d().querySelector('a[rel~="syndication"]');
    expect(a?.getAttribute('href')).toBe('https://dev.to/example/published-fixture-post');
  });
  it('includes mermaid script and highlighted ts', () => {
    const scripts = [...d().querySelectorAll('script[type="module"]')].map((s) => s.textContent + (s.getAttribute('src') ?? ''));
    expect(scripts.some((s) => s.includes('mermaid@11.4.1'))).toBe(true);
    expect(d().querySelector('pre.astro-code')).not.toBeNull();
    expect(d().querySelector('pre.astro-code span[style]')).not.toBeNull();
  });
});

describe('/blog/second-in-series/', () => {
  const d = () => page('/blog/second-in-series/');
  it('has no mermaid, has prev link', () => {
    expect(d().documentElement.outerHTML).not.toContain('mermaid@');
    expect(d().querySelector('nav.series-nav a[href="/blog/published-post/"]')).not.toBeNull();
    expect(d().querySelector('nav.series-pager a[rel="prev"][href="/blog/published-post/"]')?.textContent).toMatch(/Previous/);
    expect(d().querySelector('nav.series-pager a[rel="next"]')).toBeNull();
  });
});

describe('unpublished', () => {
  it('does not build draft or scheduled', () => {
    expect(exists('blog/draft-post/index.html')).toBe(false);
    expect(exists('blog/scheduled-post/index.html')).toBe(false);
  });
});
