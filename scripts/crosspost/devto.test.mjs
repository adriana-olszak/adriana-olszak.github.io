import { describe, it, expect } from 'vitest';
import { normalizeDevtoTags, buildDevtoArticle, htmlToMarkdown, createDevtoDraft } from './devto.mjs';
import { item, jsonResponse, mockFetch } from './fixtures.mjs';

describe('normalizeDevtoTags', () => {
  it('lowercases and strips non-alphanumerics', () => {
    expect(normalizeDevtoTags(['DDD', 'Event-Driven Architecture', 'C#'])).toEqual(['ddd', 'eventdrivenarchitecture', 'c']);
  });
  it('keeps at most 4 tags', () => {
    expect(normalizeDevtoTags(['a', 'b', 'c', 'd', 'e'])).toEqual(['a', 'b', 'c', 'd']);
  });
  it('drops empty results and duplicates before limiting', () => {
    expect(normalizeDevtoTags(['!!', 'Go', 'go', 'GO-', 'rust', 'ts', 'js'])).toEqual(['go', 'rust', 'ts', 'js']);
  });
  it('removes non-ASCII letters (dev.to allows only a-z0-9)', () => {
    expect(normalizeDevtoTags(['Zażółć'])).toEqual(['za']);
  });
  it('handles undefined', () => {
    expect(normalizeDevtoTags(undefined)).toEqual([]);
  });
});

describe('htmlToMarkdown', () => {
  it('converts common elements best-effort', () => {
    const md = htmlToMarkdown(
      '<h2>Intro</h2><p>Some <strong>bold</strong>, <em>it</em>, <code>x</code> and <a href="https://x.test">link</a>.</p><ul><li>one</li><li>two</li></ul><pre><code class="language-js">a &lt; b</code></pre>',
    );
    expect(md).toContain('## Intro');
    expect(md).toContain('Some **bold**, _it_, `x` and [link](https://x.test).');
    expect(md).toContain('- one\n- two');
    expect(md).toContain('```js\na < b\n```');
    expect(md).not.toMatch(/<[a-z]/i);
  });
});

describe('buildDevtoArticle', () => {
  it('builds a draft with canonical_url, title, tags and an origin note', () => {
    const { article } = buildDevtoArticle(item());
    expect(article.published).toBe(false);
    expect(article.canonical_url).toBe(item().url);
    expect(article.title).toBe('Hello world');
    expect(article.tags).toEqual(['ddd', 'eventdrivenarchitecture']);
    expect(article.body_markdown.startsWith(`*Originally published at <${item().url}>*`)).toBe(true);
    expect(article.body_markdown).toContain('## Intro');
    expect(article.description).toBe('A first post.');
  });

  it('prefers an explicit markdown field when present', () => {
    const { article } = buildDevtoArticle(item({ _markdown: '# Raw md' }));
    expect(article.body_markdown).toContain('# Raw md');
    expect(article.body_markdown).not.toContain('## Intro');
  });

  it('falls back to summary plus a link when no content is available', () => {
    const { article } = buildDevtoArticle(item({ content_html: undefined, content_text: undefined }));
    expect(article.body_markdown).toContain('A first post.');
    expect(article.body_markdown).toContain(`[Read the full post](${item().url})`);
  });
});

describe('createDevtoDraft', () => {
  it('POSTs to the dev.to articles API with the api-key header', async () => {
    const f = mockFetch(() => jsonResponse({ id: 9, url: 'https://dev.to/me/hello-draft' }, 201));
    const res = await createDevtoDraft(item(), { apiKey: 'KEY', fetchImpl: f });
    expect(f.calls[0].url).toBe('https://api.dev.to/api/articles');
    expect(f.calls[0].init.method).toBe('POST');
    expect(f.calls[0].init.headers['api-key']).toBe('KEY');
    expect(f.calls[0].body.article.published).toBe(false);
    expect(f.calls[0].body.article.canonical_url).toBe(item().url);
    expect(res.url).toBe('https://dev.to/me/hello-draft');
  });

  it('throws on failure', async () => {
    const f = mockFetch(() => jsonResponse({ error: 'unauthorized' }, 401));
    await expect(createDevtoDraft(item(), { apiKey: 'K', fetchImpl: f })).rejects.toThrow(/401/);
  });
});
