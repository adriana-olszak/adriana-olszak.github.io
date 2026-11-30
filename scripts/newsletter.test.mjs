import { describe, it, expect } from 'vitest';
import { pickItem, postIdOf, buildProps, issueNumber, subjectFor, parseArgs } from './newsletter.mjs';

const feed = {
  home_page_url: 'https://example.test/',
  feed_url: 'https://example.test/feed.json',
  authors: [{ name: 'Adriana Olszak', url: 'https://example.test/' }],
  items: [
    { id: 'https://example.test/blog/one/', url: 'https://example.test/blog/one/', title: 'One', summary: 'First.', tags: ['events', 'ddd'] },
    { id: 'https://x.test/c', url: 'https://x.test/c', title: 'Canon', summary: 'S', tags: [] },
  ],
};

describe('postIdOf', () => {
  it('takes the slug from /blog/<id>/', () => {
    expect(postIdOf('https://example.test/blog/one/')).toBe('one');
    expect(postIdOf('https://example.test/blog/n/')).toBe('n');
    expect(postIdOf('https://example.test/notes/n/')).toBe('');
  });
});

describe('pickItem', () => {
  it('finds by id from the url', () => {
    expect(pickItem(feed, 'one').title).toBe('One');
  });
  it('throws a clear message when missing (draft)', () => {
    expect(() => pickItem(feed, 'nope')).toThrow(/"nope".*not in the feed.*draft/i);
  });
});

describe('buildProps', () => {
  it('maps the item, first tag as kicker, and share image from the site', () => {
    const p = buildProps(feed, feed.items[0], { issue: 3, note: 'hi' }, 'one');
    expect(p).toMatchObject({
      title: 'One', summary: 'First.', url: 'https://example.test/blog/one/', kicker: 'events', issue: 3, note: 'hi',
      rssUrl: 'https://example.test/rss.xml', authorName: 'Adriana Olszak',
      imageUrl: 'https://example.test/og/blog/one.png',
    });
    expect(p.imageAlt).toBeTruthy();
  });
  it('has no kicker without tags and omits an empty note', () => {
    const p = buildProps(feed, feed.items[1], {}, 'c');
    expect(p.kicker).toBeUndefined();
    expect(p.note).toBeUndefined();
  });
});

describe('issueNumber', () => {
  it('uses the flag when valid', () => expect(issueNumber('7')).toBe(7));
  it('defaults to 1', () => expect(issueNumber(undefined)).toBe(1));
  it('rejects junk', () => expect(() => issueNumber('x')).toThrow(/issue/i));
});

describe('subjectFor', () => {
  it('is the post title', () => expect(subjectFor(feed.items[0])).toBe('One'));
});

describe('parseArgs', () => {
  it('reads id, issue, note and feed', () => {
    expect(parseArgs(['one', '--issue', '3', '--note', 'hello there', '--feed', 'f.json'])).toEqual({
      id: 'one', issue: '3', note: 'hello there', feed: 'f.json',
    });
  });
  it('id is undefined when missing', () => expect(parseArgs([]).id).toBeUndefined());
});
