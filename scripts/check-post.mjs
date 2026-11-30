#!/usr/bin/env node
// Usage: node scripts/check-post.mjs <post.md>   (exit 1 on errors)
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Notes folder that holds the private denylist (default: ../site-notes next to this repo). */
export const NOTES_DIR = process.env.SITE_NOTES_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'site-notes');

/** Loads DENYLIST from <dir>/denylist.mjs; an empty list when the file is absent (CI, other machines). */
export async function loadDenylist(dir = NOTES_DIR) {
  const file = join(dir, 'denylist.mjs');
  if (!existsSync(file)) return [];
  const mod = await import(pathToFileURL(file).href);
  return mod.DENYLIST ?? [];
}

function splitFrontmatter(md) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(md);
  return m ? { raw: m[1], body: m[2] } : { raw: '', body: md };
}

const unquote = (v) => {
  v = v.trim();
  if (/^".*"$/.test(v)) { try { return JSON.parse(v); } catch { /* fall through */ } }
  if (/^'.*'$/.test(v)) return v.slice(1, -1);
  return v;
};

/** Minimal parser for the flat frontmatter this site uses (no YAML dependency). */
export function parseFrontmatter(raw) {
  const out = {};
  const lines = raw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = /^([A-Za-z_]\w*):\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    const [, key, rest] = m;
    if (rest === '') {
      const items = [];
      while (i + 1 < lines.length && /^\s+-\s+/.test(lines[i + 1])) items.push(unquote(lines[++i].replace(/^\s+-\s+/, '')));
      out[key] = items;
    } else if (rest.startsWith('[')) {
      try { out[key] = JSON.parse(rest); }
      catch { out[key] = rest.slice(1, rest.lastIndexOf(']')).split(',').map(unquote).filter(Boolean); }
    } else out[key] = unquote(rest);
  }
  return out;
}

export function checkPost(markdown, { denylist = [] } = {}) {
  const errors = [];
  const warnings = [];
  const { raw, body } = splitFrontmatter(markdown);
  const fm = parseFrontmatter(raw);

  const desc = typeof fm.description === 'string' ? fm.description.trim() : '';
  if (!desc || /^todo\b/i.test(desc)) errors.push('Description is missing or still TODO');
  else if (desc.length > 160) warnings.push(`Description is ${desc.length} characters; keep it at most 160 for share previews`);

  const tags = Array.isArray(fm.tags) ? fm.tags : [];
  if (tags.length < 1 || tags.length > 4) errors.push(`Needs 1 to 4 tags (dev.to limit), found ${tags.length}`);

  if (typeof fm.title === 'string' && fm.title.length >= 70) warnings.push(`Title is ${fm.title.length} characters; keep it under 70`);
  if (fm.draft === 'true' || fm.draft === true) warnings.push('draft: true, so this post will not be published');

  for (const m of body.matchAll(/!\[([^\]]*)\]\([^)]*\)/g)) {
    if (!m[1].trim()) errors.push(`Image without alt text: ${m[0]}`);
  }
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=\s*["'][^"']+["']/i.test(m[0])) errors.push(`Image without alt text: ${m[0]}`);
  }

  for (const m of body.matchAll(/(?<!!)\[[^\]]*\]\(\s*([^)\s]+)[^)]*\)/g)) {
    const url = m[1];
    if (/^([a-z][a-z0-9+.-]*:|#|\/blog\/)/i.test(url) || url.startsWith('//')) continue;
    errors.push(`Relative link will break on syndication: ${url} (use an absolute URL or /blog/...)`);
  }

  for (const { pattern, message } of denylist) if (pattern.test(markdown)) errors.push(message);

  return { errors, warnings };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node scripts/check-post.mjs <post.md>'); process.exit(2); }
  const denylist = await loadDenylist();
  if (denylist.length === 0) console.log(`warning: no private denylist at ${NOTES_DIR}/denylist.mjs, phrase checks skipped`);
  const { errors, warnings } = checkPost(readFileSync(file, 'utf8'), { denylist });
  for (const w of warnings) console.log(`warning: ${w}`);
  for (const e of errors) console.log(`error: ${e}`);
  console.log(`${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(errors.length ? 1 : 0);
}
