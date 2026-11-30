import { describe, it, expect } from 'vitest';
import { buildBlueskyRecord, postToBluesky } from './bluesky.mjs';
import { item, jsonResponse, mockFetch } from './fixtures.mjs';

const NOW = new Date('2026-06-01T12:00:00.000Z');
const bytes = (s) => Buffer.byteLength(s, 'utf8');

describe('buildBlueskyRecord', () => {
  it('builds an app.bsky.feed.post with title, newline and url', () => {
    const r = buildBlueskyRecord(item(), NOW);
    expect(r.$type).toBe('app.bsky.feed.post');
    expect(r.text).toBe('Hello world\nhttps://example.test/blog/hello/');
    expect(r.createdAt).toBe('2026-06-01T12:00:00.000Z');
  });

  it('adds an external embed link card', () => {
    const r = buildBlueskyRecord(item(), NOW);
    expect(r.embed).toEqual({
      $type: 'app.bsky.embed.external',
      external: { uri: 'https://example.test/blog/hello/', title: 'Hello world', description: 'A first post.' },
    });
  });

  it('adds a link facet with byte offsets for ASCII text', () => {
    const r = buildBlueskyRecord(item(), NOW);
    expect(r.facets).toEqual([
      {
        index: { byteStart: 12, byteEnd: 12 + bytes('https://example.test/blog/hello/') },
        features: [{ $type: 'app.bsky.richtext.facet#link', uri: 'https://example.test/blog/hello/' }],
      },
    ]);
  });

  it('uses UTF-8 byte offsets, not UTF-16 indices, for non-ASCII titles', () => {
    const title = 'Zażółć gęślą jaźń';
    const r = buildBlueskyRecord(item({ title }), NOW);
    const start = bytes(title) + 1; // + newline
    expect(start).toBeGreaterThan(title.length + 1);
    const { byteStart, byteEnd } = r.facets[0].index;
    expect(byteStart).toBe(start);
    expect(byteEnd).toBe(start + bytes(item().url));
    const buf = Buffer.from(r.text, 'utf8');
    expect(buf.subarray(byteStart, byteEnd).toString('utf8')).toBe(item().url);
  });

  it('handles emoji (4-byte) characters', () => {
    const r = buildBlueskyRecord(item({ title: 'Ship it 🚀' }), NOW);
    const buf = Buffer.from(r.text, 'utf8');
    const { byteStart, byteEnd } = r.facets[0].index;
    expect(buf.subarray(byteStart, byteEnd).toString('utf8')).toBe(item().url);
  });

  it('truncates long titles so text stays within 300 graphemes', () => {
    const r = buildBlueskyRecord(item({ title: 'x'.repeat(400) }), NOW);
    expect([...r.text].length).toBeLessThanOrEqual(300);
    expect(r.text.endsWith('\n' + item().url)).toBe(true);
    const buf = Buffer.from(r.text, 'utf8');
    const { byteStart, byteEnd } = r.facets[0].index;
    expect(buf.subarray(byteStart, byteEnd).toString('utf8')).toBe(item().url);
  });

  it('falls back to content_text for the description when summary is missing', () => {
    const r = buildBlueskyRecord(item({ summary: undefined, content_text: 'Body text' }), NOW);
    expect(r.embed.external.description).toBe('Body text');
  });
});

describe('postToBluesky', () => {
  it('creates a session then a record with the access token', async () => {
    const f = mockFetch((url) =>
      url.endsWith('createSession')
        ? jsonResponse({ accessJwt: 'JWT', did: 'did:plc:abc' })
        : jsonResponse({ uri: 'at://did:plc:abc/app.bsky.feed.post/3k', cid: 'cid1' }),
    );
    const res = await postToBluesky(item(), { handle: 'me.bsky.social', appPassword: 'pw', fetchImpl: f });

    expect(f.calls[0].url).toBe('https://bsky.social/xrpc/com.atproto.server.createSession');
    expect(f.calls[0].init.method).toBe('POST');
    expect(f.calls[0].body).toEqual({ identifier: 'me.bsky.social', password: 'pw' });

    expect(f.calls[1].url).toBe('https://bsky.social/xrpc/com.atproto.repo.createRecord');
    expect(f.calls[1].init.headers.Authorization).toBe('Bearer JWT');
    expect(f.calls[1].body.repo).toBe('did:plc:abc');
    expect(f.calls[1].body.collection).toBe('app.bsky.feed.post');
    expect(f.calls[1].body.record.text).toContain(item().url);

    expect(res.uri).toBe('at://did:plc:abc/app.bsky.feed.post/3k');
    expect(res.url).toBe('https://bsky.app/profile/me.bsky.social/post/3k');
  });

  it('throws with the status when the session fails', async () => {
    const f = mockFetch(() => jsonResponse({ error: 'AuthFactorTokenRequired' }, 401));
    await expect(postToBluesky(item(), { handle: 'h', appPassword: 'p', fetchImpl: f })).rejects.toThrow(/401/);
    expect(f.calls).toHaveLength(1);
  });

  it('throws when createRecord fails', async () => {
    const f = mockFetch((url) =>
      url.endsWith('createSession') ? jsonResponse({ accessJwt: 'J', did: 'd' }) : jsonResponse({}, 500),
    );
    await expect(postToBluesky(item(), { handle: 'h', appPassword: 'p', fetchImpl: f })).rejects.toThrow(/500/);
  });
});
