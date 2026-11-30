import { describe, it, expect } from 'vitest';
import { buildMastodonStatus, postToMastodon } from './mastodon.mjs';
import { item, jsonResponse, mockFetch } from './fixtures.mjs';

describe('buildMastodonStatus', () => {
  it('contains title, url and hashtags from tags', () => {
    const s = buildMastodonStatus(item());
    expect(s).toContain('Hello world');
    expect(s).toContain('https://example.test/blog/hello/');
    expect(s).toContain('#DDD');
    expect(s).toContain('#EventDrivenArchitecture');
  });
});

describe('postToMastodon', () => {
  it('POSTs /api/v1/statuses with bearer token and Idempotency-Key = item id', async () => {
    const f = mockFetch(() => jsonResponse({ id: '1', url: 'https://m.test/@me/1' }));
    const res = await postToMastodon(item(), { instance: 'https://m.test/', token: 'TOK', fetchImpl: f });
    expect(f.calls[0].url).toBe('https://m.test/api/v1/statuses');
    expect(f.calls[0].init.method).toBe('POST');
    expect(f.calls[0].init.headers.Authorization).toBe('Bearer TOK');
    expect(f.calls[0].init.headers['Idempotency-Key']).toBe(item().id);
    expect(f.calls[0].body.status).toContain(item().url);
    expect(f.calls[0].body.visibility).toBe('public');
    expect(res.url).toBe('https://m.test/@me/1');
  });

  it('accepts a bare host name for the instance', async () => {
    const f = mockFetch(() => jsonResponse({ id: '1', url: 'u' }));
    await postToMastodon(item(), { instance: 'mastodon.social', token: 'T', fetchImpl: f });
    expect(f.calls[0].url).toBe('https://mastodon.social/api/v1/statuses');
  });

  it('throws on a non-2xx response', async () => {
    const f = mockFetch(() => jsonResponse({ error: 'bad' }, 422));
    await expect(postToMastodon(item(), { instance: 'm.test', token: 'T', fetchImpl: f })).rejects.toThrow(/422/);
  });
});
