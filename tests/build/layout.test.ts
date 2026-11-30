import { describe, it, expect } from 'vitest';
import { loadDenylist } from '../../scripts/check-post.mjs';
import { exists, page, read } from './helpers';

const routes = ['/', '/about/', '/now/', '/uses/', '/talks/'];

describe.each(routes)('layout on %s', (route) => {
  const doc = () => page(route);

  it('has html lang="en"', () => {
    expect(doc().documentElement.getAttribute('lang')).toBe('en');
  });

  it('has an absolute canonical on https://example.test', () => {
    const href = doc().querySelector('link[rel="canonical"]')?.getAttribute('href');
    expect(href).toBe(`https://example.test${route}`);
  });

  it('has an absolute og:image', () => {
    const img = doc().querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '';
    expect(img).toMatch(/^https:\/\/example\.test\/.+\.png$/);
  });

  it('has og and twitter basics', () => {
    const d = doc();
    for (const p of ['og:title', 'og:description', 'og:url', 'og:type', 'og:site_name']) {
      expect(d.querySelector(`meta[property="${p}"]`)?.getAttribute('content'), p).toBeTruthy();
    }
    expect(d.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe('summary_large_image');
    expect(d.querySelector('meta[name="description"]')?.getAttribute('content')).toBeTruthy();
    expect(d.querySelector('meta[name="viewport"]')).not.toBeNull();
    expect(d.querySelector('meta[name="theme-color"]')).not.toBeNull();
  });

  it('links the feeds, sitemap and favicon', () => {
    const d = doc();
    const alt = (type: string) => d.querySelector(`link[rel="alternate"][type="${type}"]`)?.getAttribute('href');
    expect(alt('application/rss+xml')).toBe('/rss.xml');
    expect(alt('application/atom+xml')).toBe('/atom.xml');
    expect(alt('application/feed+json')).toBe('/feed.json');
    expect(d.querySelector('link[rel="sitemap"]')?.getAttribute('href')).toBe('/sitemap-index.xml');
    expect(d.querySelector('link[rel="icon"]')?.getAttribute('href')).toMatch(/^data:image\/svg\+xml/);
  });

  it('has valid JSON-LD', () => {
    const scripts = [...doc().querySelectorAll('script[type="application/ld+json"]')];
    expect(scripts.length).toBeGreaterThan(0);
    for (const s of scripts) expect(() => JSON.parse(s.textContent ?? '')).not.toThrow();
  });

  it('has exactly one h1', () => {
    expect(doc().querySelectorAll('h1').length).toBe(1);
  });

  it('has a skip link to #main and a main landmark', () => {
    const d = doc();
    const skip = d.querySelector('a.skip-link');
    expect(skip?.getAttribute('href')).toBe('#main');
    expect(d.querySelector('main#main')).not.toBeNull();
  });

  it('has the primary nav and footer feeds', () => {
    const d = doc();
    const nav = [...d.querySelectorAll('header nav a')].map((a) => a.getAttribute('href'));
    expect(nav).toEqual(['/start/', '/blog/', '/series/', '/playbook/', '/projects/', '/about/']);
    const foot = [...d.querySelectorAll('footer a')].map((a) => a.getAttribute('href'));
    expect(foot).toEqual(
      expect.arrayContaining(['/rss.xml', '/atom.xml', '/feed.json', '/glossary/', '/tags/', '/diagrams/', '/talks/', '/now/', '/uses/', 'https://github.com/adriana-olszak']),
    );
    expect(foot).not.toContain('');
    expect(d.querySelector('footer')?.textContent).toContain(`© ${new Date().getFullYear()}`);
  });

  it('applies the saved theme before paint with guarded localStorage', () => {
    const inline = [...doc().querySelectorAll('head script:not([type]), head script[is\\:inline]')]
      .map((s) => s.textContent ?? '')
      .join('\n');
    expect(inline).toContain('localStorage');
    expect(inline).toMatch(/try\s*\{/);
  });
});

describe('home page', () => {
  it('formats the title as the site title only', () => {
    expect(page('/').querySelector('title')?.textContent).toBe('Adriana Olszak');
  });

  it('emits Person JSON-LD with sameAs', () => {
    const ld = [...page('/').querySelectorAll('script[type="application/ld+json"]')].map((s) =>
      JSON.parse(s.textContent ?? ''),
    );
    const person = ld.find((x) => x['@type'] === 'Person');
    expect(person).toBeTruthy();
    expect(person.sameAs).toContain('https://github.com/adriana-olszak');
  });

  it('lists the latest published posts and links to the RSS feed', () => {
    const d = page('/');
    const links = [...d.querySelectorAll('main a')].map((a) => a.getAttribute('href'));
    expect(links).toContain('/blog/published-post/');
    expect(links).not.toContain('/blog/draft-post/');
    expect(links).not.toContain('/blog/scheduled-post/');
    expect(links).toContain('/rss.xml');
    expect(d.querySelectorAll('main .post-list li').length).toBeLessThanOrEqual(5);
  });
});

describe('about page', async () => {
  const denylist = await loadDenylist();
  const html = () => page('/about/').documentElement.outerHTML;

  it('formats the page title', () => {
    expect(page('/about/').querySelector('title')?.textContent).toBe('About — Adriana Olszak');
  });

  it('is marked as a draft and respects the content guardrails', () => {
    const h = html();
    expect(h).toContain('DRAFT — review before publishing');
    expect(h).not.toMatch(/\+48|\b\d{3}[ -]?\d{3}[ -]?\d{3}\b|@gmail\.com|mailto:/); // no phone number or private email
    for (const { pattern, message } of denylist) expect(h, message).not.toMatch(pattern); // private list, when present
  });
});

describe('placeholder pages and 404', () => {
  it.each(['/now/', '/uses/', '/talks/'])('%s shows a last updated date', (route) => {
    expect(page(route).querySelector('main time[datetime]')).not.toBeNull();
    expect(page(route).querySelector('main')?.textContent).toMatch(/last updated/i);
  });

  it('builds a 404 page with the layout', () => {
    expect(exists('404.html')).toBe(true);
    const d = page('/404.html');
    expect(d.querySelectorAll('h1').length).toBe(1);
    expect(d.querySelector('main#main')).not.toBeNull();
  });
});

describe('llms.txt lists the hub pages', () => {
  it('includes Start here, Playbook, Projects and Diagrams', () => {
    const txt = read('llms.txt');
    for (const p of ['/start/', '/playbook/', '/projects/', '/diagrams/']) expect(txt).toContain(`https://example.test${p}`);
  });
});
