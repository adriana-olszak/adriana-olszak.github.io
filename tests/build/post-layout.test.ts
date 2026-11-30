import { describe, it, expect } from 'vitest';
import { page } from './helpers';

const d = () => page('/blog/published-post/');
const follows = (a: Element, b: Element) => {
  const all = [...a.ownerDocument.querySelectorAll('*')];
  return all.indexOf(b) > all.indexOf(a); // b follows a in document order
};

describe('post layout: centred breakout grid', () => {
  it('the article carries the breakout grid class', () => {
    expect(d().querySelector('article.post.post-grid')).not.toBeNull();
  });
  it('marks the mermaid diagram wide and enlargeable', () => {
    const fig = d().querySelector('figure.wide[data-enlarge]')!;
    expect(fig).not.toBeNull();
    expect(fig.querySelector('pre')).not.toBeNull();
  });
  it('marks a standalone image wide and enlargeable, keeping alt text', () => {
    const img = d().querySelector('.e-content figure.wide[data-enlarge] img')!;
    expect(img).not.toBeNull();
    expect(img.getAttribute('alt')).toBeTruthy();
  });
  it('enlarge buttons are hidden by default (no-JS) and labelled', () => {
    const btns = [...d().querySelectorAll('.e-content button[data-enlarge-btn], .e-content figure[data-enlarge] > button')];
    expect(btns.length).toBeGreaterThanOrEqual(2);
    for (const b of btns) {
      expect(b.hasAttribute('hidden')).toBe(true);
      expect(b.getAttribute('aria-label')).toMatch(/^Enlarge/);
    }
  });
});

describe('post layout: lightbox', () => {
  it('exists once on post pages', () => {
    expect(d().querySelectorAll('dialog.lightbox')).toHaveLength(1);
    expect(d().querySelector('dialog.lightbox button[data-lightbox-close]')).not.toBeNull();
    const tools = [...d().querySelectorAll('dialog.lightbox [data-zoom]')].map((b) => b.getAttribute('data-zoom'));
    expect(tools).toEqual(['out', 'fit', 'in']);
    for (const b of d().querySelectorAll('dialog.lightbox [data-zoom]')) expect(b.getAttribute('aria-label')).toBeTruthy();
    expect(d().querySelector('dialog.lightbox [data-lightbox-stage]')).not.toBeNull();
  });
  it('is absent from the home page', () => {
    expect(page('/').querySelector('dialog')).toBeNull();
  });
});

describe('post layout: TOC and share', () => {
  it('the TOC is a <details> that is open without JS', () => {
    const t = d().querySelector('.toc')!;
    expect(t).not.toBeNull();
    expect(t.tagName).toBe('DETAILS');
    expect(t.hasAttribute('open')).toBe(true);
    expect(t.querySelector('summary')?.textContent).toMatch(/On this page/);
  });
  it('share links come after the article body, before syndication and series nav', () => {
    const doc = d();
    const body = doc.querySelector('.e-content')!;
    const share = doc.querySelector('.share-links')!;
    expect(follows(body, share)).toBe(true);
    expect(doc.querySelector('aside .share-links')).toBeNull();
    expect(follows(share, doc.querySelector('.syndicated')!)).toBe(true);
  });
  it('keeps Copy page in the header meta row', () => {
    expect(d().querySelector('.post-meta [data-copy-page]')).not.toBeNull();
  });
});
