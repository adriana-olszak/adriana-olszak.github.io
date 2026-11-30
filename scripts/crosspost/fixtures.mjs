// Shared test fixtures (no production logic).
export const item = (over = {}) => ({
  id: 'https://example.test/blog/hello/',
  url: 'https://example.test/blog/hello/',
  title: 'Hello world',
  summary: 'A first post.',
  content_html: '<h2>Intro</h2><p>Some <strong>bold</strong> and <a href="https://x.test">link</a>.</p>',
  tags: ['DDD', 'Event-Driven Architecture'],
  date_published: '2026-06-01T00:00:00.000Z',
  ...over,
});

export const feed = (items) => ({
  version: 'https://jsonfeed.org/version/1.1',
  title: 'Test',
  home_page_url: 'https://example.test/',
  items,
});

export const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const mockFetch = (handler) => {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), init, body: init.body ? JSON.parse(init.body) : undefined });
    return handler(String(url), init, calls.length - 1);
  };
  fn.calls = calls;
  return fn;
};
