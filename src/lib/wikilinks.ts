/**
 * Obsidian-style wikilinks for the glossary, as a pure string transform on rendered HTML
 * (same approach as rehype-figures.ts: Astro 7 has no rehype hook without @astrojs/markdown-remark).
 *
 * Syntax:  [[Term]]   [[term-slug|custom text]]   [[Alias]]
 * Lookup is case-insensitive via slugifyTag, over slug, then term, then aliases.
 * Known     -> <a class="wikilink" href="/glossary/<slug>/" data-term="<slug>">text</a>
 * Unknown   -> <span class="wikilink missing">text</span> (reported in `missing`, never throws)
 * Not transformed inside <code>, <pre>, <a>, headings, <script>, <style>, or tag attributes.
 */
import { slugifyTag } from './posts';

export interface TermInput {
  slug: string;
  term: string;
  short: string;
  aliases?: readonly string[];
}
export interface TermIndex {
  byKey: Map<string, TermInput>;
}
export interface Resolved {
  entry: TermInput | null;
  label: string;
}
export interface BacklinkSource {
  kind: 'post';
  id: string;
  title: string;
  body: string;
}

export function buildIndex(terms: readonly TermInput[]): TermIndex {
  const byKey = new Map<string, TermInput>();
  const add = (k: string, t: TermInput) => {
    const key = slugifyTag(k);
    if (key && !byKey.has(key)) byKey.set(key, t);
  };
  for (const t of terms) add(t.slug, t);
  for (const t of terms) add(t.term, t);
  for (const t of terms) for (const a of t.aliases ?? []) add(a, t);
  return { byKey };
}

export function resolve(index: TermIndex, raw: string): Resolved {
  const bar = raw.indexOf('|');
  const target = (bar === -1 ? raw : raw.slice(0, bar)).trim();
  const custom = bar === -1 ? '' : raw.slice(bar + 1).trim();
  const entry = index.byKey.get(slugifyTag(target)) ?? null;
  return { entry, label: custom || (entry && bar === -1 && target.toLowerCase() === entry.term.toLowerCase() ? entry.term : target) };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&');

const WIKI = /\[\[([^\[\]\n]+?)\]\]/g;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
const SKIP = /^(?:code|pre|a|h[1-6]|script|style)$/i;

export function transformWikilinks(html: string, index: TermIndex): { html: string; used: string[]; missing: string[] } {
  const used: string[] = [];
  const missing: string[] = [];
  const text = (seg: string) =>
    seg.replace(WIKI, (_m, inner: string) => {
      const r = resolve(index, unesc(inner));
      if (!r.entry) {
        const target = unesc(inner).split('|')[0].trim();
        if (!missing.includes(target)) missing.push(target);
        return `<span class="wikilink missing">${esc(r.label)}</span>`;
      }
      if (!used.includes(r.entry.slug)) used.push(r.entry.slug);
      return `<a class="wikilink" href="/glossary/${r.entry.slug}/" data-term="${r.entry.slug}">${esc(r.label)}</a>`;
    });

  let out = '';
  let last = 0;
  let depth = 0;
  for (const m of html.matchAll(TAG)) {
    const seg = html.slice(last, m.index);
    out += depth > 0 ? seg : text(seg);
    out += m[0];
    last = m.index + m[0].length;
    if (SKIP.test(m[2]) && !m[0].endsWith('/>')) depth = m[1] ? Math.max(0, depth - 1) : depth + 1;
  }
  const tail = html.slice(last);
  out += depth > 0 ? tail : text(tail);
  return { html: out, used, missing };
}

/** Which posts reference each term. Scans markdown source, ignoring code. Caller passes published entries only. */
export function backlinks(entries: readonly BacklinkSource[], index: TermIndex): Map<string, BacklinkSource[]> {
  const map = new Map<string, BacklinkSource[]>();
  for (const e of entries) {
    const src = e.body.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '').replace(/`[^`\n]*`/g, '');
    for (const m of src.matchAll(WIKI)) {
      const slug = resolve(index, m[1]).entry?.slug;
      if (!slug) continue;
      const list = map.get(slug) ?? [];
      if (!list.includes(e)) list.push(e);
      map.set(slug, list);
    }
  }
  return map;
}

/**
 * Plain-text form for markdown that leaves the site (feeds, Copy page): [[slug|Text]] -> Text, [[Term]] -> Term.
 * Fenced code blocks (``` or ~~~, up to end of input if unclosed) and inline code spans are returned untouched.
 */
const MD_CODE_OR_WIKI = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^\1[^\n]*$|(?![\s\S]))|`[^`\n]*`|\[\[([^\[\]\n]+?)\]\]/gm;

export function stripWikilinks(markdown: string): string {
  return markdown.replace(MD_CODE_OR_WIKI, (match: string, _fence: string | undefined, inner: string | undefined) => {
    if (inner === undefined) return match;
    const bar = inner.indexOf('|');
    const target = (bar === -1 ? inner : inner.slice(0, bar)).trim();
    const custom = bar === -1 ? '' : inner.slice(bar + 1).trim();
    return custom || target;
  });
}
