#!/usr/bin/env node
/** Crawl built HTML and verify internal href/src resolve to files and #anchors exist. */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, posix } from 'node:path';

const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export function extractRefs(html) {
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const refs = [];
  for (const m of body.matchAll(/\s(?:href|src)=("([^"]*)"|'([^']*)')/gi)) refs.push(decode(m[2] ?? m[3]));
  for (const m of body.matchAll(/\ssrcset=("([^"]*)"|'([^']*)')/gi))
    for (const part of decode(m[2] ?? m[3]).split(',')) refs.push(part.trim().split(/\s+/)[0]);
  const ids = [...body.matchAll(/\s(?:id|name)=("([^"]*)"|'([^']*)')/gi)].map((m) => m[2] ?? m[3]);
  return { refs: refs.filter(Boolean), ids };
}

export function checkLinks(dir, { origin } = {}) {
  const files = walk(dir);
  const htmlFiles = files.filter((f) => f.endsWith('.html'));
  const idCache = new Map();
  const idsOf = (abs) => {
    if (!idCache.has(abs)) idCache.set(abs, new Set(extractRefs(readFileSync(abs, 'utf8')).ids));
    return idCache.get(abs);
  };
  const resolveFile = (urlPath) => {
    const rel = decodeURIComponent(urlPath).replace(/^\/+/, '');
    const abs = join(dir, rel);
    if (existsSync(abs) && statSync(abs).isFile()) return abs;
    const idx = join(abs, 'index.html');
    if (existsSync(idx)) return idx;
    return null;
  };
  const broken = [];
  for (const f of htmlFiles) {
    const from = relative(dir, f);
    const pageUrl = '/' + from.replace(/index\.html$/, '');
    for (const ref of extractRefs(readFileSync(f, 'utf8')).refs) {
      let r = ref;
      if (origin && r.startsWith(origin)) r = r.slice(origin.length) || '/';
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(r)) continue;
      const [noHash, hash] = r.split('#');
      const pathPart = noHash.split('?')[0];
      const target = pathPart ? posix.resolve(posix.dirname(pageUrl.endsWith('/') ? pageUrl + 'x' : pageUrl), pathPart) + (pathPart.endsWith('/') && !pathPart.startsWith('/') ? '/' : '') : pageUrl;
      const abs = pathPart ? resolveFile(pathPart.startsWith('/') ? pathPart : target) : f;
      if (!abs) {
        broken.push({ from, ref, reason: 'file not found' });
        continue;
      }
      if (hash && abs.endsWith('.html') && !idsOf(abs).has(decodeURIComponent(hash))) broken.push({ from, ref, reason: 'anchor not found' });
    }
  }
  return { broken, pages: htmlFiles.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2] ?? process.env.OUT_DIR ?? 'dist';
  const origin = process.argv[3] ?? process.env.SITE_URL;
  const { broken, pages } = checkLinks(dir, { origin });
  for (const b of broken) console.log(`${b.from}: ${b.ref} (${b.reason})`);
  console.log(`${pages} pages checked, ${broken.length} broken`);
  process.exit(broken.length ? 1 : 0);
}
