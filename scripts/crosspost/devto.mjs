import { postJson, descriptionOf } from './http.mjs';

/** dev.to: max 4 tags, lowercase a-z0-9 only. */
export function normalizeDevtoTags(tags) {
  const out = [];
  for (const t of tags ?? []) {
    const n = String(t).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (n && !out.includes(n)) out.push(n);
    if (out.length === 4) break;
  }
  return out;
}

const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');

/** Best-effort HTML -> Markdown for the common elements a blog post uses. */
export function htmlToMarkdown(html) {
  const blocks = [];
  let s = String(html);
  // Protect code blocks first.
  s = s.replace(/<pre[^>]*>\s*<code([^>]*)>([\s\S]*?)<\/code>\s*<\/pre>/gi, (_, attrs, code) => {
    const lang = /language-([\w+-]+)/.exec(attrs)?.[1] ?? '';
    const plain = code.replace(/<[^>]+>/g, '');
    blocks.push('```' + lang + '\n' + decode(plain).replace(/\n$/, '') + '\n```');
    return `\n\n@@BLOCK${blocks.length - 1}@@\n\n`;
  });
  s = s.replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, (_, code) => {
    blocks.push('```\n' + decode(code.replace(/<[^>]+>/g, '')).replace(/\n$/, '') + '\n```');
    return `\n\n@@BLOCK${blocks.length - 1}@@\n\n`;
  });
  s = s
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, n, t) => `\n\n${'#'.repeat(Number(n))} ${t.trim()}\n\n`)
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, '**$2**')
    .replace(/<(em|i)>([\s\S]*?)<\/\1>/gi, '_$2_')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<a\s[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<img\s[^>]*?src="([^"]*)"[^>]*?(?:alt="([^"]*)")?[^>]*>/gi, (_, src, alt = '') => `![${alt}](${src})`)
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<\/?(ul|ol)[^>]*>/gi, '\n\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, q) => `\n\n> ${q.replace(/<[^>]+>/g, '').trim()}\n\n`)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?p[^>]*>/gi, '\n\n')
    .replace(/<[^>]+>/g, '');
  s = decode(s)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return s.replace(/@@BLOCK(\d+)@@/g, (_, i) => blocks[Number(i)]);
}

/** Pure: request body for POST /api/articles. Always a draft. */
export function buildDevtoArticle(item) {
  const note = `*Originally published at <${item.url}>*`;
  let body;
  if (item._markdown) body = item._markdown;
  else if (item.content_html) body = htmlToMarkdown(item.content_html);
  else body = [descriptionOf(item), `[Read the full post](${item.url})`].filter(Boolean).join('\n\n');
  return {
    article: {
      title: item.title,
      published: false,
      canonical_url: item.url,
      description: descriptionOf(item),
      tags: normalizeDevtoTags(item.tags),
      body_markdown: `${note}\n\n${body}\n`,
      ...(item.image ? { main_image: item.image } : {}),
    },
  };
}

export async function createDevtoDraft(item, { apiKey, fetchImpl = globalThis.fetch }) {
  const data = await postJson(fetchImpl, 'https://api.dev.to/api/articles', buildDevtoArticle(item), {
    'api-key': apiKey,
    Accept: 'application/vnd.forem.api-v1+json',
  });
  return { id: data.id, url: data.url };
}
