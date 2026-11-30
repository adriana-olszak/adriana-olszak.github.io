import { describe, it, expect } from 'vitest';
import { page, read, exists } from './helpers';

describe('pagefind indexing', () => {
  it('/blog/published-post/ marks the article body for indexing', () => {
    const body = page('/blog/published-post/').querySelector('[data-pagefind-body]');
    expect(body).not.toBeNull();
    expect(body!.querySelector('h1')?.textContent).toContain('Published fixture post');
    expect(body!.textContent).toContain('Intro paragraph');
  });

  it('home page is not marked, so listing pages are not indexed as results', () => {
    expect(page('/').querySelector('[data-pagefind-body]')).toBeNull();
  });

  it('pagefind index covers the 2 posts, 2 glossary terms and the playbook page', () => {
    const entry = JSON.parse(read('pagefind/pagefind-entry.json')) as {
      languages: Record<string, { page_count: number }>;
    };
    const total = Object.values(entry.languages).reduce((sum, l) => sum + l.page_count, 0);
    // Exactly: 2 published fixture posts (published-post, second-in-series)
    // + 2 published glossary terms (tdd, outbox-pattern; draft-term excluded) + the fixture playbook page = 5. Listing pages must not be indexed, and the term pages are indexed via data-pagefind-body.
    expect(total).toBe(5);
  });
});

describe('header search (no separate page)', () => {
  for (const route of ['/', '/blog/published-post/', '/glossary/', '/about/']) {
    it(`${route} has a search box in the header`, () => {
      const form = page(route).querySelector('header form[role="search"]');
      expect(form).not.toBeNull();
      const input = form!.querySelector('input[type="search"][name="q"]');
      expect(input).not.toBeNull();
      expect(input!.getAttribute('role')).toBe('combobox');
      expect(input!.getAttribute('aria-controls')).toBeTruthy();
      expect(form!.querySelector('label')?.textContent?.trim()).toMatch(/search/i);
    });
  }

  it('works without JavaScript by falling back to a site-restricted web search', () => {
    const form = page('/').querySelector('header form[role="search"]')!;
    expect(form.getAttribute('action')).toBe('https://duckduckgo.com/');
    expect(form.querySelector('input[type="hidden"][name="sites"]')?.getAttribute('value')).toBe('example.test');
  });

  it('there is no /search/ page and nothing links to it', () => {
    expect(exists('search/index.html')).toBe(false);
    for (const file of ['index.html', '404.html', 'blog/index.html']) {
      expect(read(file)).not.toContain('href="/search/"');
    }
  });

  it('loads the Pagefind JS API lazily, not the pagefind-ui bundle', () => {
    const html = read('index.html');
    expect(html).not.toContain('pagefind-ui');
  });
});
