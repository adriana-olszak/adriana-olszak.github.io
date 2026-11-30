import { describe, it, expect } from 'vitest';
import { findNewItems, loadLiveFeed } from './diff.mjs';
import { item, feed, jsonResponse, mockFetch } from './fixtures.mjs';

const a = item({ id: 'https://example.test/blog/a/' });
const b = item({ id: 'https://example.test/blog/b/' });

describe('findNewItems', () => {
  it('returns items whose id is not in the previous feed', () => {
    expect(findNewItems(feed([a]), feed([b, a]))).toEqual([b]);
  });
  it('returns [] when nothing changed', () => {
    expect(findNewItems(feed([a, b]), feed([a, b]))).toEqual([]);
  });
  it('returns [] on first run (previous null) to avoid a flood', () => {
    expect(findNewItems(null, feed([a, b]))).toEqual([]);
  });
  it("returns all items on first run with { firstRun: 'all' }", () => {
    expect(findNewItems(null, feed([a, b]), { firstRun: 'all' })).toEqual([a, b]);
  });
  it('tolerates feeds without items', () => {
    expect(findNewItems({}, feed([a]))).toEqual([a]);
    expect(findNewItems(feed([a]), {})).toEqual([]);
  });
});

describe('loadLiveFeed', () => {
  it('returns parsed JSON on 200', async () => {
    const f = mockFetch(() => jsonResponse(feed([a])));
    expect(await loadLiveFeed('https://example.test/feed.json', f)).toEqual(feed([a]));
    expect(f.calls[0].url).toBe('https://example.test/feed.json');
  });
  it('returns null on 404', async () => {
    const f = mockFetch(() => new Response('nope', { status: 404 }));
    expect(await loadLiveFeed('https://example.test/feed.json', f)).toBeNull();
  });
  it('returns null on a network error', async () => {
    const f = async () => { throw new TypeError('fetch failed'); };
    expect(await loadLiveFeed('https://example.test/feed.json', f)).toBeNull();
  });
  it('returns null on invalid JSON', async () => {
    const f = mockFetch(() => new Response('<html>', { status: 200 }));
    expect(await loadLiveFeed('https://example.test/feed.json', f)).toBeNull();
  });
});
