import { describe, it, expect } from 'vitest';
import { resultKind, toItem, moveActive, MIN_QUERY } from '../../src/lib/search';

describe('header search helpers', () => {
  it('labels results by section', () => {
    expect(resultKind('/blog/edl-1-outbox/')).toBe('Post');
    expect(resultKind('/glossary/saga/')).toBe('Glossary');
    expect(resultKind('/series/agentic-sdlc/')).toBe('Series');
    expect(resultKind('/about/')).toBe('Page');
  });

  it('maps a pagefind result to a display item, keeping only <mark> from the excerpt', () => {
    const item = toItem({
      url: '/blog/x/',
      meta: { title: 'Outbox <b>done</b> right' },
      excerpt: 'the <mark>outbox</mark> table <script>x</script>',
    });
    expect(item).toEqual({
      url: '/blog/x/',
      title: 'Outbox &lt;b&gt;done&lt;/b&gt; right',
      kind: 'Post',
      excerpt: 'the <mark>outbox</mark> table &lt;script&gt;x&lt;/script&gt;',
    });
  });

  it('falls back to the url when a result has no title', () => {
    expect(toItem({ url: '/glossary/cqrs/', meta: {}, excerpt: '' }).title).toBe('/glossary/cqrs/');
  });

  it('wraps keyboard movement through results; -1 means the input', () => {
    expect(moveActive(-1, 1, 3)).toBe(0);
    expect(moveActive(2, 1, 3)).toBe(-1);
    expect(moveActive(-1, -1, 3)).toBe(2);
    expect(moveActive(0, -1, 3)).toBe(-1);
    expect(moveActive(-1, 1, 0)).toBe(-1);
  });

  it('needs at least 2 characters before searching', () => {
    expect(MIN_QUERY).toBe(2);
  });
});
