import { describe, it, expect } from 'vitest';
import { shareLinks, readingMinutes } from '../../src/lib/share';

const url = 'https://example.test/blog/a/';
const title = 'Q&A: why? Łódź & zażółć';
const enc = encodeURIComponent;

describe('shareLinks', () => {
  const links = shareLinks({ url, title });
  const get = (id: string) => links.find((l) => l.id === id)!.href;

  it('returns all targets', () => {
    expect(links.map((l) => l.id)).toEqual(['linkedin', 'x', 'bluesky', 'mastodon', 'hn', 'reddit', 'email']);
  });
  it('encodes url and title', () => {
    expect(get('linkedin')).toBe(`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`);
    expect(get('hn')).toBe(`https://news.ycombinator.com/submitlink?u=${enc(url)}&t=${enc(title)}`);
    expect(get('x')).toContain(`text=${enc(title)}`);
    expect(get('x')).toContain(`url=${enc(url)}`);
    expect(get('bluesky')).toBe(`https://bsky.app/intent/compose?text=${enc(`${title} ${url}`)}`);
    expect(get('mastodon')).toBe(`https://mastodonshare.com/?text=${enc(title)}&url=${enc(url)}`);
    expect(get('reddit')).toContain(`url=${enc(url)}`);
    expect(get('email')).toBe(`mailto:?subject=${enc(title)}&body=${enc(url)}`);
  });
  it('never leaves raw & or ? from the title inside a value', () => {
    expect(get('hn')).not.toContain('Q&A');
    expect(get('hn')).toContain('Q%26A%3A');
    expect(get('hn')).toContain('%C5%81%C3%B3d%C5%BA');
  });
});

describe('readingMinutes', () => {
  it('is at least 1', () => expect(readingMinutes('')).toBe(1));
  it('rounds up by ~200wpm', () => expect(readingMinutes('word '.repeat(1000))).toBe(5));
});
