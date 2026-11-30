import { describe, it, expect } from 'vitest';
import { visiblePages, isVisible, OPTIONAL_PAGES } from '../../src/lib/pages-visibility';
import { site } from '../../src/site.config';

describe('optional pages (published one by one after review)', () => {
  it('lists the pages that hold the owner’s own words', () => {
    expect(OPTIONAL_PAGES).toEqual(['about', 'now', 'uses', 'talks', 'start']);
  });
  it('builds only published pages in production, every page in dev/preview', () => {
    const cfg = { about: true, now: false, uses: false, talks: false, start: false, intro: false };
    expect(visiblePages(cfg, false)).toEqual(['about']);
    expect(visiblePages(cfg, true)).toEqual(OPTIONAL_PAGES);
    expect(isVisible('intro', cfg, false)).toBe(false);
    expect(isVisible('intro', cfg, true)).toBe(true);
  });
  it('launch state: nothing unreviewed is published yet', () => {
    expect(Object.values(site.pages).every((v) => v === false)).toBe(true);
  });
});
