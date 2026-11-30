import { describe, it, expect } from 'vitest';
import { page, exists, read } from './helpers';

describe('glossary index', () => {
  it('is centred in the glossary column and is not marked for Pagefind', () => {
    const d = page('/glossary/');
    expect(d.querySelector('main > .glossary-column')).not.toBeNull();
    expect(d.querySelector('[data-pagefind-body]')).toBeNull();
  });
  it('lists published fixture terms A-Z with letter anchors, not drafts', () => {
    const d = page('/glossary/');
    expect(d.querySelector('h1')?.textContent).toMatch(/Glossary/);
    const links = [...d.querySelectorAll('.glossary-list a.term')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/glossary/outbox-pattern/', '/glossary/tdd/']);
    expect(d.querySelector('a[href="#letter-o"]')).toBeTruthy();
    expect(d.querySelector('#letter-t')).toBeTruthy();
    expect(d.body.textContent).toContain('Write a failing test first');
    expect(d.body.textContent).not.toContain('Hidden term');
    expect(exists('glossary/draft-term/index.html')).toBe(false);
  });
});

describe('glossary term page', () => {
  const d = page('/glossary/tdd/');
  it('marks the article for Pagefind and centres the content in the glossary column', () => {
    const article = d.querySelector('article');
    expect(article?.hasAttribute('data-pagefind-body')).toBe(true);
    expect(d.querySelector('main > .glossary-column')).not.toBeNull();
    expect(d.querySelector('main > .glossary-column > article[data-pagefind-body]')).not.toBeNull();
  });
  it('has h1, short standfirst, related chips and DefinedTerm JSON-LD', () => {
    expect(d.querySelector('h1')?.textContent).toBe('TDD');
    expect(d.querySelector('.standfirst')?.textContent).toContain('Write a failing test first');
    expect(d.querySelector('.term-related a[href="/glossary/outbox-pattern/"]')).toBeTruthy();
    const ld = [...d.querySelectorAll('script[type="application/ld+json"]')]
      .map((s) => JSON.parse(s.textContent ?? '{}'))
      .flat()
      .find((j) => j['@type'] === 'DefinedTerm');
    expect(ld.name).toBe('TDD');
    expect(ld.inDefinedTermSet['@type']).toBe('DefinedTermSet');
  });
  it('lists the posts that mention it', () => {
    const links = [...d.querySelectorAll('.term-mentions a')].map((a) => a.getAttribute('href'));
    expect(links).toContain('/blog/published-post/');
    expect(links).not.toContain('/blog/draft-post/');
  });
  it('is in the sitemap', () => {
    const all = exists('sitemap-0.xml') ? read('sitemap-0.xml') : '';
    expect(all).toContain('https://example.test/glossary/tdd/');
  });
});

describe('wikilinks in a post', () => {
  const d = page('/blog/published-post/');
  it('renders known terms as links with data-term', () => {
    const a = d.querySelector('a.wikilink[data-term="tdd"]');
    expect(a?.getAttribute('href')).toBe('/glossary/tdd/');
    const b = d.querySelector('a.wikilink[data-term="outbox-pattern"]');
    expect(b?.textContent).toBe('the outbox');
  });
  it('renders unknown terms as a missing span and leaves code literal', () => {
    expect(d.querySelector('span.wikilink.missing')?.textContent).toBe('Not A Term');
    expect(d.querySelector('code')?.textContent).not.toBeNull();
    expect(read('blog/published-post/index.html')).toContain('[[TDD]]');
  });
  it('includes term data JSON and the TermCard script', () => {
    const json = JSON.parse(d.querySelector('script#term-data')?.textContent ?? '{}');
    expect(json.tdd.term).toBe('TDD');
    expect(json.tdd.short).toContain('failing test');
    expect(json['outbox-pattern']).toBeTruthy();
    expect(d.querySelector('script[data-termcard]')).toBeTruthy();
  });
  it('has no wikilink syntax in the RSS feed or Copy page payload, except literal code', () => {
    // The fixture keeps one `[[TDD]]` inside inline code, which must stay literal; every other wikilink is plain text.
    const prose = 'Glossary: TDD, the outbox and Not A Term.';
    const rss = read('rss.xml');
    expect(rss).toContain(prose);
    expect(rss.split('[[').length - 1).toBe(1);
    const payload = d.querySelector('[data-copy-page]')?.getAttribute('data-markdown') ?? '';
    expect(payload).toContain(prose);
    expect(payload.split('[[').length - 1).toBe(1);
  });
  it('pages without wikilinks have no TermCard', () => {
    const o = page('/blog/second-in-series/');
    expect(o.querySelector('script[data-termcard]')).toBeNull();
    expect(o.querySelector('script#term-data')).toBeNull();
  });
});
