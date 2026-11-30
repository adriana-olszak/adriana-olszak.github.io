import { describe, it, expect } from 'vitest';
import { page, read } from './helpers';

describe('/start/', () => {
  const doc = () => page('/start/');

  it('has a heading and the TODO(adriana) intro placeholder', () => {
    expect(doc().querySelector('h1')?.textContent).toMatch(/start here/i);
    expect(read('start/index.html')).toContain('TODO(adriana)');
  });

  it('groups featured posts under their pillar as compact cards', () => {
    const sec = doc().querySelector('section[data-pillar="fixture-pillar"]');
    expect(sec).not.toBeNull();
    expect(sec!.querySelector('h2')?.textContent).toBe('Fixture pillar');
    const links = [...sec!.querySelectorAll('a[href^="/blog/"]')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/blog/published-post/']);
    expect(sec!.textContent).toMatch(/\d+ min/);
  });

  it('never lists the featured draft post', () => {
    expect(read('start/index.html')).not.toContain('/blog/draft-post/');
  });

  it('lists series in reading order with part counts', () => {
    const a = doc().querySelector('a[href="/series/fixture-series/"]');
    expect(a).not.toBeNull();
    expect(doc().querySelector('[data-series-list]')!.textContent).toMatch(/2 parts/);
  });

  it('ends with a subscribe / RSS line', () => {
    expect(doc().querySelector('a[href="/rss.xml"]')).not.toBeNull();
  });
});

describe('/playbook/', () => {
  const doc = () => page('/playbook/');

  it('shows the versioned eyebrow, title and description', () => {
    expect(doc().querySelector('.eyebrow')?.textContent).toMatch(/PLAYBOOK · v0\.2 · updated 20 May 2026/);
    expect(doc().querySelector('h1')?.textContent).toBe('Fixture playbook');
  });

  it('has a how-to-use box, a TOC and a rendered body with glossary links', () => {
    expect(doc().querySelector('[data-how-to-use]')).not.toBeNull();
    expect(doc().querySelector('details.toc')).not.toBeNull();
    expect(doc().querySelector('.e-content a[href="/glossary/tdd/"]')).not.toBeNull();
    expect(doc().querySelector('.e-content h2#first-stage')).not.toBeNull();
  });

  it('links the related series and lists the changelog newest first', () => {
    expect(doc().querySelector('[data-related-series] a[href="/series/fixture-series/"]')).not.toBeNull();
    const items = [...doc().querySelectorAll('[data-changelog] li')].map((li) => li.textContent);
    expect(items).toHaveLength(2);
    expect(items[0]).toContain('0.2');
    expect(items[1]).toContain('0.1');
  });
});
