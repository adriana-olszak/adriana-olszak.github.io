import { describe, it, expect } from 'vitest';
import { parseHTML } from 'linkedom';
import { classifyClick, classifySubmit } from '../../src/lib/track';

const doc = parseHTML(`<body>
<a id="li" href="https://www.linkedin.com/in/x">li</a>
<a id="gh" href="https://github.com/x"><span id="ghin">gh</span></a>
<a id="dev" href="https://dev.to/x">d</a>
<a id="bsky" href="https://bsky.app/profile/x">b</a>
<a id="other" href="https://example.org/p?q=1">o</a>
<a id="internal" href="/blog/x/">i</a>
<a id="self" href="https://example.test/blog/x/">s</a>
<a id="rss" href="/rss.xml">r</a><a id="atom" href="/atom.xml">a</a><a id="json" href="/feed.json">j</a>
<section class="share-links"><a id="share" href="https://www.linkedin.com/sharing/share-offsite/?url=x">LinkedIn</a>
<button id="cl" data-copy="u">Copy link</button></section>
<button id="cp" data-copy-page>Copy page</button>
<button id="en" data-enlarge><svg id="enin"></svg></button>
<nav class="series-nav"><a id="prev" rel="prev" href="/blog/a/">p</a><a id="next" rel="next" href="/blog/b/">n</a><a id="idx" href="/series/s/">s</a></nav>
<form id="sub" class="subscribe-box"></form><form id="other-form"></form>
</body>`).document;
const el = (id: string) => doc.getElementById(id) as unknown as Element;
const origin = 'https://example.test';

describe('classifyClick', () => {
  it('labels outbound links', () => {
    expect(classifyClick(el('li'), origin)).toEqual({ event: 'outbound_click', props: { domain: 'www.linkedin.com', href: 'https://www.linkedin.com/in/x', label: 'linkedin' } });
    expect(classifyClick(el('ghin'), origin)?.props.label).toBe('github');
    expect(classifyClick(el('dev'), origin)?.props.label).toBe('devto');
    expect(classifyClick(el('bsky'), origin)?.props.label).toBe('bluesky');
    expect(classifyClick(el('other'), origin)?.props).toEqual({ domain: 'example.org', href: 'https://example.org/p?q=1', label: 'other' });
  });
  it('ignores internal links', () => {
    expect(classifyClick(el('internal'), origin)).toBeNull();
    expect(classifyClick(el('self'), origin)).toBeNull();
  });
  it('classifies share links by network, not outbound', () => {
    expect(classifyClick(el('share'), origin)).toEqual({ event: 'share_click', props: { network: 'linkedin' } });
  });
  it('classifies copy buttons', () => {
    expect(classifyClick(el('cl'), origin)?.event).toBe('copy_link');
    expect(classifyClick(el('cp'), origin)?.event).toBe('copy_page');
  });
  it('classifies rss links', () => {
    for (const id of ['rss', 'atom', 'json']) expect(classifyClick(el(id), origin)?.event).toBe('rss_click');
    expect(classifyClick(el('rss'), origin)?.props.feed).toBe('/rss.xml');
  });
  it('classifies enlarge, including clicks on children', () => {
    expect(classifyClick(el('enin'), origin)?.event).toBe('enlarge_figure');
  });
  it('classifies series prev/next only', () => {
    expect(classifyClick(el('prev'), origin)).toEqual({ event: 'series_nav', props: { direction: 'prev', href: '/blog/a/' } });
    expect(classifyClick(el('next'), origin)?.props.direction).toBe('next');
    expect(classifyClick(el('idx'), origin)).toBeNull();
  });
  it('returns null for unrelated targets', () => {
    expect(classifyClick(doc.body as unknown as Element, origin)).toBeNull();
    expect(classifyClick(null, origin)).toBeNull();
  });
});

describe('classifySubmit', () => {
  it('detects the subscribe form', () => {
    expect(classifySubmit(el('sub'))).toEqual({ event: 'subscribe_submit', props: {} });
    expect(classifySubmit(el('other-form'))).toBeNull();
  });
});
