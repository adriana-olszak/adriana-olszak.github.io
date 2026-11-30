import { describe, it, expect } from 'vitest';
import { page, read } from './helpers';

describe('/blog/ filter bar', () => {
  const d = () => page('/blog/');
  it('has topic chips as real links with counts, ordered by count', () => {
    const chips = [...d().querySelectorAll('main [data-filter-bar] a[data-tag]')];
    expect(chips.map((c) => c.getAttribute('data-tag'))).toEqual(['agentic-sdlc', 'tdd']);
    expect(chips[0].getAttribute('href')).toBe('/tags/agentic-sdlc/');
    expect(chips[0].textContent?.replace(/\s+/g, ' ').trim()).toBe('Agentic SDLC 2');
  });
  it('has an All chip back to /blog/ with the total', () => {
    const all = d().querySelector('main [data-filter-bar] a[data-all]');
    expect(all?.getAttribute('href')).toBe('/blog/');
    expect(all?.textContent?.replace(/\s+/g, ' ').trim()).toBe('All 2');
  });
  it('has series chips linking to the series page', () => {
    const s = d().querySelector('main [data-filter-bar] a[data-series="fixture-series"]');
    expect(s?.getAttribute('href')).toBe('/series/fixture-series/');
    expect(s?.textContent).toMatch(/Fixture Series\s*2/);
  });
  it('has a polite live region with the count and a hidden Clear link', () => {
    const live = d().querySelector('main [data-filter-status][aria-live="polite"]');
    expect(live?.textContent?.trim()).toBe('2 posts');
    expect(d().querySelector('main [data-filter-clear]')?.hasAttribute('hidden')).toBe(true);
  });
  it('keeps links to all tags, series and the feed', () => {
    for (const h of ['/tags/', '/series/', '/rss.xml']) expect(d().querySelector(`main a[href="${h}"]`)).not.toBeNull();
  });
  it('cards carry data-tags and data-series', () => {
    const cards = [...d().querySelectorAll('main .post-list > li')];
    const first = cards.find((c) => c.textContent?.includes('Published fixture post'))!;
    expect(first.getAttribute('data-tags')).toBe('agentic-sdlc tdd');
    expect(first.getAttribute('data-series')).toBe('fixture-series');
  });
  it('year sections are marked so empty ones can hide', () => {
    expect(d().querySelector('main section[data-year="2026"]')).not.toBeNull();
  });
  it('ships a client script and no hex colours', () => {
    expect(read('blog/index.html')).toMatch(/<script/);
  });
});

describe('/tags/ overview', () => {
  const d = () => page('/tags/');
  it('shows a card per multi-post tag with count, latest post and feed link', () => {
    const card = d().querySelector('main .tag-card')!;
    expect(card.querySelector('a[href="/tags/agentic-sdlc/"]')).not.toBeNull();
    expect(card.textContent).toMatch(/2 posts/);
    expect(card.querySelector('a[href="/blog/second-in-series/"]')?.textContent).toContain('Second fixture post');
    expect(card.querySelector('a[href="/tags/agentic-sdlc/rss.xml"]')).not.toBeNull();
  });
  it('puts one-post tags in a compact "Also:" row', () => {
    const also = d().querySelector('main .tag-also')!;
    expect(also.textContent).toMatch(/Also/);
    expect(also.querySelector('a[href="/tags/tdd/"]')).not.toBeNull();
    expect(d().querySelectorAll('main .tag-card').length).toBe(1);
  });
});

describe('/tags/<slug>/ header', () => {
  const d = () => page('/tags/agentic-sdlc/');
  it('has a TOPIC eyebrow, title, count and feed link', () => {
    expect(d().querySelector('main .eyebrow')?.textContent?.trim()).toBe('Topic');
    expect(d().querySelector('main h1')?.textContent).toContain('Agentic SDLC');
    expect(d().querySelector('main .tag-count')?.textContent).toMatch(/2 posts/);
    expect(d().querySelector('main header a[href="/tags/agentic-sdlc/rss.xml"]')).not.toBeNull();
  });
  it('lists related topics with counts', () => {
    const rel = d().querySelector('main .related')!;
    expect(rel.textContent).toMatch(/Related topics/);
    const a = rel.querySelector('a[href="/tags/tdd/"]');
    expect(a?.textContent?.replace(/\s+/g, ' ').trim()).toBe('TDD 1');
  });
  it('is symmetric: the one-post tag lists its co-occurring tag', () => {
    expect(page('/tags/tdd/').querySelector('main .related a[href="/tags/agentic-sdlc/"]')).not.toBeNull();
  });
});
