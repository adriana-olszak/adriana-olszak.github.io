#!/usr/bin/env node
// Usage: npm run new-post -- "Title" [--tags a,b] [--series "Name:2"]
import { existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NOTES_DIR } from './check-post.mjs';

const PL = { ł: 'l', Ł: 'L', đ: 'd', ø: 'o' };

export function slugify(text) {
  return String(text)
    .replace(/[łŁđø]/g, (c) => PL[c])
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseArgs(argv) {
  let title;
  let tags = [];
  let series;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const m = /^--(tags|series)(?:=(.*))?$/.exec(a);
    if (m) {
      const value = m[2] ?? argv[++i] ?? '';
      if (m[1] === 'tags') tags = value.split(',').map((t) => t.trim()).filter(Boolean);
      else {
        const idx = value.lastIndexOf(':');
        const order = idx > -1 ? Number.parseInt(value.slice(idx + 1), 10) : NaN;
        series = Number.isInteger(order) && order > 0
          ? { name: value.slice(0, idx).trim(), order }
          : { name: value.trim(), order: 1 };
      }
    } else if (title === undefined) title = a;
  }
  if (!title || !title.trim()) throw new Error('A title is required: npm run new-post -- "My title"');
  return series ? { title, tags, series } : { title, tags };
}

export function buildFrontmatter({ title, tags = [], series, date }) {
  const lines = [
    '---',
    `title: ${JSON.stringify(title)}`,
    'description: "TODO"',
    `date: ${date}`,
    `tags: [${tags.map((t) => JSON.stringify(t)).join(', ')}]`,
  ];
  if (series) lines.push('series:', `  name: ${JSON.stringify(series.name)}`, `  order: ${series.order}`);
  lines.push('draft: true', 'syndication: []', '---', '');
  return lines.join('\n');
}

export function createPost(args, { dir, today = new Date().toISOString().slice(0, 10) }) {
  const slug = slugify(args.title);
  if (!slug) throw new Error('Title produces an empty slug');
  const path = join(dir, `${slug}.md`);
  if (existsSync(path)) throw new Error(`${path} already exists; refusing to overwrite`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path, `${buildFrontmatter({ ...args, date: today })}\nTODO(adriana): write the post.\n`);
  return path;
}

/** New drafts go to the private notes repo; move a post into src/content/blog when it is ready to publish. */
export const draftsDir = () => process.env.DRAFTS_DIR ? join(process.env.DRAFTS_DIR, 'blog') : join(NOTES_DIR, 'drafts', 'blog');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const path = createPost(parseArgs(process.argv.slice(2)), { dir: draftsDir() });
    console.log(`Created ${path}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
