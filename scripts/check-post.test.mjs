import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkPost, loadDenylist } from './check-post.mjs';

const post = (fm = {}, body = 'Hello.') => {
  const f = { title: 'A fine title', description: 'A short useful description.', tags: '["a", "b"]', draft: 'false', ...fm };
  const lines = Object.entries(f).filter(([, v]) => v !== null).map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n${body}\n`;
};
const has = (list, re) => list.some((m) => re.test(m));

describe('checkPost', () => {
  it('passes a clean post', () => {
    expect(checkPost(post())).toEqual({ errors: [], warnings: [] });
  });
  it('errors on missing or TODO description', () => {
    expect(has(checkPost(post({ description: null })).errors, /description/i)).toBe(true);
    expect(has(checkPost(post({ description: '"TODO"' })).errors, /description/i)).toBe(true);
  });
  it('warns on description over 160 chars', () => {
    const r = checkPost(post({ description: `"${'x'.repeat(161)}"` }));
    expect(has(r.warnings, /160/)).toBe(true);
    expect(r.errors).toEqual([]);
  });
  it('errors on 0 or 5 tags, accepts block lists', () => {
    expect(has(checkPost(post({ tags: '[]' })).errors, /tag/i)).toBe(true);
    expect(has(checkPost(post({ tags: '["a","b","c","d","e"]' })).errors, /tag/i)).toBe(true);
    const block = '---\ntitle: T\ndescription: ok\ntags:\n  - a\n  - b\n---\nx';
    expect(checkPost(block).errors).toEqual([]);
  });
  it('warns on long title', () => {
    expect(has(checkPost(post({ title: `"${'t'.repeat(70)}"` })).warnings, /title/i)).toBe(true);
  });
  it('warns that draft is true', () => {
    expect(has(checkPost(post({ draft: 'true' })).warnings, /draft/i)).toBe(true);
  });
  it('errors on images without alt', () => {
    expect(has(checkPost(post({}, '![](a.png)')).errors, /alt/i)).toBe(true);
    expect(has(checkPost(post({}, '<img src="a.png">')).errors, /alt/i)).toBe(true);
    expect(checkPost(post({}, '![ok](a.png) <img src="a" alt="x">')).errors).toEqual([]);
  });
  it('errors on relative links except /blog/', () => {
    expect(has(checkPost(post({}, '[x](/about/)')).errors, /link/i)).toBe(true);
    expect(has(checkPost(post({}, '[x](../other.md)')).errors, /link/i)).toBe(true);
    expect(checkPost(post({}, '[x](/blog/other/) [y](https://a.b) [z](#h) [m](mailto:a@b.c)')).errors).toEqual([]);
  });
  it('has no built-in denylist: the author keeps hers in a private notes folder', () => {
    expect(checkPost(post({}, 'Any phrase at all.')).errors).toEqual([]);
  });
  it('accepts a custom denylist', () => {
    const r = checkPost(post({}, 'secret sauce'), { denylist: [{ pattern: /secret sauce/i, message: 'no sauce' }] });
    expect(r.errors).toContain('no sauce');
  });
  it('also flags denylisted phrases inside code fences', () => {
    const denylist = [{ pattern: /secret sauce/i, message: 'no sauce' }];
    expect(checkPost(post({}, '```\nsecret sauce\n```'), { denylist }).errors.length).toBe(1);
  });
});

describe('loadDenylist', () => {
  it('returns an empty list when the notes folder has no denylist', async () => {
    expect(await loadDenylist(mkdtempSync(join(tmpdir(), 'notes-')))).toEqual([]);
  });
  it('loads DENYLIST from <dir>/denylist.mjs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'notes-'));
    writeFileSync(join(dir, 'denylist.mjs'), "export const DENYLIST = [{ pattern: /secret sauce/i, message: 'no sauce' }];");
    const list = await loadDenylist(dir);
    expect(checkPost(post({}, 'secret sauce'), { denylist: list }).errors).toContain('no sauce');
  });
});
