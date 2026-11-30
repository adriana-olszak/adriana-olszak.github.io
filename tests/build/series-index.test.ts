import { describe, it, expect } from 'vitest';
import { page } from './helpers';

const h1s = (route: string) => page(route).querySelectorAll('h1').length;

describe('/series/', () => {
  const d = () => page('/series/');

  it('has exactly one h1 "Series"', () => {
    expect(h1s('/series/')).toBe(1);
    expect(d().querySelector('h1')?.textContent?.trim()).toBe('Series');
  });

  it('lists Fixture Series with a link to its page and "2 parts"', () => {
    const link = d().querySelector('main a[href="/series/fixture-series/"]');
    expect(link).not.toBeNull();
    const card = link!.closest('li');
    expect(card?.textContent).toContain('Fixture Series');
    expect(card?.textContent).toContain('2 parts');
    expect(card?.textContent).toMatch(/Jan 2026/);
  });

  it('card shows numbered part titles', () => {
    const card = d().querySelector('main a[href="/series/fixture-series/"]')!.closest('li')!;
    const items = [...card.querySelectorAll('ol > li')];
    expect(items.map((i) => i.textContent)).toEqual([
      expect.stringContaining('Published fixture post'),
      expect.stringContaining('Second fixture post'),
    ]);
  });

  it('links to the first part and the series page', () => {
    const card = d().querySelector('main a[href="/series/fixture-series/"]')!.closest('li');
    expect(card?.querySelector('a.start[href="/blog/published-post/"]')?.textContent).toContain('Start at part 1');
    expect(card?.querySelector('a.series-all')?.getAttribute('href')).toBe('/series/fixture-series/');
  });
});

describe('navigation to series', () => {
  it('the header nav has a "Series" link on the home page', () => {
    const nav = [...page('/').querySelectorAll('header nav a')];
    const series = nav.find((a) => a.textContent?.trim() === 'Series');
    expect(series?.getAttribute('href')).toBe('/series/');
  });

  it('/blog/ links to /series/', () => {
    expect(page('/blog/').querySelector('main a[href="/series/"]')).not.toBeNull();
  });
});
