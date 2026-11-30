#!/usr/bin/env node
// Newsletter issue generator: npm run newsletter -- <post-id> [--issue 3] [--note "..."] [--feed path]
// Pure helpers are exported and unit-tested; main() renders emails/NewPost.tsx to emails/out/.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function postIdOf(url) {
  const m = /\/blog\/([^/]+)\/?$/.exec(url);
  return m ? m[1] : '';
}

export function pickItem(feed, id) {
  const item = (feed.items ?? []).find((i) => postIdOf(i.url) === id || postIdOf(i.id) === id);
  if (!item) {
    throw new Error(`Post "${id}" is not in the feed. Is it still a draft or not deployed yet? Build the site first (npm run build) and check the id.`);
  }
  return item;
}

export function issueNumber(value) {
  if (value === undefined) return 1;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new Error(`--issue must be a positive integer, got "${value}"`);
  return n;
}

export function subjectFor(item) {
  return item.title;
}

export function buildProps(feed, item, { issue, note } = {}, id = postIdOf(item.url)) {
  const siteUrl = (feed.home_page_url ?? '').replace(/\/$/, '');
  const trimmed = typeof note === 'string' ? note.trim() : '';
  return {
    title: item.title,
    summary: item.summary ?? '',
    url: item.url,
    issue: typeof issue === 'number' ? issue : issueNumber(issue),
    kicker: item.tags?.[0],
    imageUrl: id ? `${siteUrl}/og/blog/${id}.png` : undefined,
    imageAlt: `Share image for "${item.title}"`,
    note: trimmed || undefined,
    authorName: feed.authors?.[0]?.name ?? 'Adriana Olszak',
    siteUrl,
    rssUrl: `${siteUrl}/rss.xml`,
  };
}

export function parseArgs(argv) {
  const out = { id: undefined };
  const flags = { '--issue': 'issue', '--note': 'note', '--feed': 'feed' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (flags[a]) out[flags[a]] = argv[++i];
    else if (!a.startsWith('--') && out.id === undefined) out.id = a;
  }
  return out;
}

export async function main(argv = process.argv.slice(2), root = process.cwd()) {
  const args = parseArgs(argv);
  if (!args.id) throw new Error('Usage: npm run newsletter -- <post-id> [--issue 3] [--note "..."] [--feed path]');
  const feedPath = resolve(root, args.feed ?? 'dist/feed.json');
  let feed;
  try {
    feed = JSON.parse(readFileSync(feedPath, 'utf8'));
  } catch (e) {
    throw new Error(`Cannot read feed at ${feedPath} (${e.message}). Run npm run build first or pass --feed.`);
  }
  const item = pickItem(feed, args.id);
  const props = buildProps(feed, item, { issue: issueNumber(args.issue), note: args.note }, args.id);

  const [{ render }, { createElement }, { default: NewPost }] = await Promise.all([
    import('@react-email/render'),
    import('react'),
    import(new URL('../emails/NewPost.tsx', import.meta.url).href),
  ]);
  const el = createElement(NewPost, props);
  const html = await render(el);
  const text = await render(el, { plainText: true });

  const dir = join(root, 'emails/out');
  mkdirSync(dir, { recursive: true });
  const htmlPath = join(dir, `${args.id}.html`);
  const txtPath = join(dir, `${args.id}.txt`);
  writeFileSync(htmlPath, html);
  writeFileSync(txtPath, text);
  console.log(`HTML: ${htmlPath}\nText: ${txtPath}\nSubject: ${subjectFor(item)}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(`newsletter: ${e.message}`);
    process.exit(1);
  });
}
