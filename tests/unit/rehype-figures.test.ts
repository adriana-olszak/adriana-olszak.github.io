import { describe, it, expect } from 'vitest';
import { markFigures } from '../../src/lib/rehype-figures';

const BTN = /<button type="button" class="enlarge" data-enlarge-btn aria-label="([^"]*)" hidden>Enlarge<\/button>/;

describe('markFigures', () => {
  it('turns a paragraph holding only an image into a wide enlargeable figure', () => {
    const out = markFigures('<p>Hi</p>\n<p>\n<img src="/a.png" alt="A flow">\n</p>');
    expect(out).toContain('<figure class="wide" data-enlarge><img src="/a.png" alt="A flow">');
    expect(out.match(BTN)![1]).toBe('Enlarge image: A flow');
    expect(out).toContain('<p>Hi</p>');
  });
  it('leaves inline images inside paragraphs of text alone', () => {
    const html = '<p>See <img src="/i.png" alt="icon"> here</p>';
    expect(markFigures(html)).toBe(html);
  });
  it('leaves linked images alone', () => {
    const html = '<p><a href="/x"><img src="/i.png" alt="i"></a></p>';
    expect(markFigures(html)).toBe(html);
  });
  it('leaves images nested in lists, quotes and tables alone', () => {
    for (const html of [
      '<ul><li><p><img src="/i.png" alt="i"></p></li></ul>',
      '<blockquote><p><img src="/i.png" alt="i"></p></blockquote>',
    ]) expect(markFigures(html)).toBe(html);
  });
  it('resumes marking after a container closes', () => {
    const out = markFigures('<ul><li>x</li></ul><p><img src="/i.png" alt="i"></p>');
    expect(out).toContain('data-enlarge');
  });
  it('marks an existing figure, labelled by its caption', () => {
    const out = markFigures('<figure><img src="/a.png" alt="alt"><figcaption>The <em>caption</em></figcaption></figure>');
    expect(out).toMatch(/^<figure class="wide" data-enlarge>/);
    expect(out.match(BTN)![1]).toBe('Enlarge figure: The caption');
  });
  it('is idempotent', () => {
    const once = markFigures('<figure><img src="/a.png" alt="a"></figure><p><img src="/b.png" alt="b"></p>');
    expect(markFigures(once)).toBe(once);
  });
  it('wraps a mermaid code block in a wide diagram figure', () => {
    const pre = '<pre class="language-mermaid"><code class="language-mermaid">graph TD</code></pre>';
    const out = markFigures(pre);
    expect(out).toMatch(/^<figure class="wide diagram" data-enlarge><pre/);
    expect(out).toContain(pre);
    expect(out.match(BTN)![1]).toBe('Enlarge diagram');
  });
  it('leaves ordinary code blocks alone', () => {
    const pre = '<pre class="astro-code"><code>const x = 1;</code></pre>';
    expect(markFigures(pre)).toBe(pre);
  });
});
