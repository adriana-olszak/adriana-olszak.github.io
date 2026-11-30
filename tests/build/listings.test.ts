import { describe, it, expect } from 'vitest';
import { page, exists } from './helpers';

const h1s = (route: string) => page(route).querySelectorAll('h1').length;
const titles = (route: string) => [...page(route).querySelectorAll('main .post-list h2, main .post-list h3, main .post-list a')].map((a) => a.textContent?.trim());

describe('/blog/', () => {
  const d = () => page('/blog/');
  it('has one h1', () => expect(h1s('/blog/')).toBe(1));
  it('lists published posts under a 2026 heading only', () => {
    expect([...d().querySelectorAll('h2')].map((h) => h.textContent?.trim())).toContain('2026');
    const t = titles('/blog/').join('|');
    expect(t).toContain('Published fixture post');
    expect(t).toContain('Second fixture post');
    expect(t).not.toContain('Draft fixture');
    expect(t).not.toContain('Scheduled fixture');
    expect(d().querySelectorAll('main .post-list > li').length).toBe(2);
  });
  it('links to rss and tags', () => {
    expect(d().querySelector('main a[href="/rss.xml"]')).not.toBeNull();
    expect(d().querySelector('main a[href="/tags/"]')).not.toBeNull();
  });
  it('cards have time[datetime]', () => {
    expect(d().querySelector('.post-list time[datetime]')).not.toBeNull();
  });
});

describe('/tags/', () => {
  it('shows Agentic SDLC with count 2', () => {
    expect(h1s('/tags/')).toBe(1);
    const a = page('/tags/').querySelector('main a[href="/tags/agentic-sdlc/"]');
    expect(a?.parentElement?.textContent).toMatch(/Agentic SDLC\s*\(?2\)?/);
  });
});

describe('/tags/agentic-sdlc/', () => {
  const d = () => page('/tags/agentic-sdlc/');
  it('lists 2 posts and has the feed link', () => {
    expect(h1s('/tags/agentic-sdlc/')).toBe(1);
    expect(d().querySelectorAll('main .post-list > li').length).toBe(2);
    expect(d().querySelector('main a[href="/tags/agentic-sdlc/rss.xml"]')).not.toBeNull();
    expect(d().querySelector('head link[rel="alternate"][type="application/rss+xml"][href="/tags/agentic-sdlc/rss.xml"]')).not.toBeNull();
  });
});

describe('/series/fixture-series/', () => {
  it('lists 2 parts in order', () => {
    expect(h1s('/series/fixture-series/')).toBe(1);
    const items = [...page('/series/fixture-series/').querySelectorAll('main ol > li')];
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Published fixture post');
    expect(items[1].textContent).toContain('Second fixture post');
  });
  it('has a SERIES eyebrow, a count line and a numbered timeline linking each part', () => {
    const doc = page('/series/fixture-series/');
    expect(doc.querySelector('main .eyebrow')?.textContent?.trim()).toBe('Series');
    expect(doc.querySelector('main .series-count')?.textContent).toMatch(/2 parts/);
    const items = [...doc.querySelectorAll('main ol.series-timeline > li')];
    expect(items[0].querySelector('.series-badge')?.textContent?.trim()).toBe('1');
    expect(items[1].querySelector('.series-badge')?.textContent?.trim()).toBe('2');
    expect(items[0].querySelector('a[href="/blog/published-post/"]')).not.toBeNull();
    expect(items[0].querySelector('time')).not.toBeNull();
    expect(items[0].textContent).toMatch(/min read/);
  });
});

describe('notes are gone', () => {
  it('/notes/ and note pages are not built', () => {
    expect(exists('notes/index.html')).toBe(false);
    expect(exists('notes/fixture-note/index.html')).toBe(false);
    expect(exists('notes/rss.xml')).toBe(false);
  });
});
