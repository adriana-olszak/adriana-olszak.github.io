/**
 * Marks the things that may break out of the text column, on the rendered post HTML.
 * (Astro 7's default Markdown processor has no rehype hook without adding @astrojs/markdown-remark,
 * so this is a pure string transform called from Post.astro. Same rule, build-time, unit-tested.)
 *
 * Rule (top-level blocks only: nothing inside lists, quotes, details or tables is touched):
 *  - a paragraph whose only content is one <img> becomes <figure class="wide" data-enlarge>;
 *  - an existing <figure> gets class "wide" and data-enlarge;
 *  - a mermaid code block (<pre> with a mermaid language class or data-language) is wrapped in
 *    <figure class="wide diagram" data-enlarge>.
 * Each gets a hidden "Enlarge" button; client JS unhides it, so without JS nothing changes.
 * Inline images inside paragraphs of text, and linked images, are left alone.
 */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const unesc = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const strip = (s: string) => s.replace(/<[^>]*>/g, '').trim();

const button = (label: string) =>
  `<button type="button" class="enlarge" data-enlarge-btn aria-label="${esc(label)}" hidden>Enlarge</button>`;

const attr = (tag: string, name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

const addClass = (open: string, cls: string[]) => {
  const have = attr(open, 'class');
  const all = [...new Set([...(have ? have.split(/\s+/) : []), ...cls])].join(' ');
  return have ? open.replace(/\sclass="[^"]*"/, ` class="${all}"`) : open.replace(/^<figure/, `<figure class="${all}"`);
};

const TOKEN = new RegExp(
  [
    '<(?:ul|ol|blockquote|details|table)\\b[^>]*>', // 1: container open
    '</(?:ul|ol|blockquote|details|table)>', // 2: container close
    '<p>\\s*(<img\\b[^>]*>)\\s*</p>', // 3: lone image
    '(<figure\\b[^>]*>)([\\s\\S]*?)</figure>', // 4,5: figure
    '(<pre\\b[^>]*>)([\\s\\S]*?)</pre>', // 6,7: pre
  ].join('|'),
  'g',
);

export function markFigures(html: string): string {
  let depth = 0;
  return html.replace(TOKEN, (m, img, figOpen, figBody, preOpen, preBody) => {
    if (m.startsWith('</')) { depth = Math.max(0, depth - 1); return m; }
    if (img === undefined && figOpen === undefined && preOpen === undefined) { depth++; return m; }
    if (depth > 0) return m;
    if (img !== undefined) {
      const alt = unesc(attr(img, 'alt') ?? '').trim() || 'untitled';
      return `<figure class="wide" data-enlarge>${img}${button(`Enlarge image: ${alt}`)}</figure>`;
    }
    if (figOpen !== undefined) {
      if (/\sdata-enlarge\b/.test(figOpen)) return m;
      const cap = figBody.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/);
      const alt = figBody.match(/<img\b[^>]*>/)?.[0];
      const name = (cap && strip(cap[1])) || (alt && unesc(attr(alt, 'alt') ?? '').trim()) || 'untitled';
      return `${addClass(figOpen, ['wide']).replace(/>$/, ' data-enlarge>')}${figBody}${button(`Enlarge figure: ${esc(name)}`.replace(/&amp;/g, '&'))}</figure>`;
    }
    const mermaid = /language-mermaid|data-language="mermaid"/.test(preOpen + preBody.slice(0, 120));
    if (!mermaid) return m;
    return `<figure class="wide diagram" data-enlarge>${m}${button('Enlarge diagram')}</figure>`;
  });
}
