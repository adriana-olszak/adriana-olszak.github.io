import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkLinks, extractRefs } from './check-links.mjs';

let dir;
const w = (p, html) => {
  const f = join(dir, p);
  mkdirSync(join(f, '..'), { recursive: true });
  writeFileSync(f, html);
};
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'links-'));
  w('index.html', '<a href="/a/">a</a><a href="/a/#sec">s</a><a href="#top" >t</a><h1 id="top">x</h1><img src="/img.png"><a href="https://ext.test/x">e</a><a href="mailto:a@b.c">m</a>');
  w('a/index.html', '<h2 id="sec">s</h2><a href="/missing/">bad</a><a href="/a/#nope">bad anchor</a><a href="../index.html">ok</a><a href="/img.png?x=1">q</a>');
  w('img.png', 'x');
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('extractRefs', () => {
  it('finds href/src/srcset and ids', () => {
    const r = extractRefs('<a href="/x">x</a><img src="/i.png" srcset="/i1.png 1x, /i2.png 2x" id="a"><div id="b">');
    expect(r.refs).toEqual(expect.arrayContaining(['/x', '/i.png', '/i1.png', '/i2.png']));
    expect(r.ids).toEqual(['a', 'b']);
  });
});

describe('checkLinks', () => {
  it('reports broken files and anchors only', () => {
    const { broken, pages } = checkLinks(dir);
    expect(pages).toBe(2);
    const msg = broken.map((b) => `${b.from} -> ${b.ref}`).sort();
    expect(msg).toEqual(['a/index.html -> /a/#nope', 'a/index.html -> /missing/']);
  });
});
