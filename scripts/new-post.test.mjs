import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { slugify, buildFrontmatter, parseArgs, createPost } from './new-post.mjs';

describe('slugify', () => {
  it('transliterates Polish characters', () => {
    expect(slugify('Zażółć gęślą jaźń')).toBe('zazolc-gesla-jazn');
    expect(slugify('Łódź')).toBe('lodz');
  });
  it('lowercases, strips punctuation and collapses dashes', () => {
    expect(slugify('  Agentic SDLC: Deterministic -- by design!  ')).toBe('agentic-sdlc-deterministic-by-design');
  });
});

describe('parseArgs', () => {
  it('reads title, tags and series', () => {
    expect(parseArgs(['My Title', '--tags', 'a, b', '--series', 'Agentic SDLC:2'])).toEqual({
      title: 'My Title', tags: ['a', 'b'], series: { name: 'Agentic SDLC', order: 2 },
    });
  });
  it('defaults series order to 1 and supports --flag=value', () => {
    expect(parseArgs(['T', '--series=Foo', '--tags=x'])).toEqual({
      title: 'T', tags: ['x'], series: { name: 'Foo', order: 1 },
    });
  });
  it('throws without a title', () => {
    expect(() => parseArgs([])).toThrow(/title/i);
  });
});

describe('buildFrontmatter', () => {
  it('emits draft frontmatter with TODO description', () => {
    const fm = buildFrontmatter({ title: 'Hi "there"', tags: ['a', 'b'], date: '2026-11-29' });
    expect(fm).toBe(
      ['---', 'title: "Hi \\"there\\""', 'description: "TODO"', 'date: 2026-11-29',
        'tags: ["a", "b"]', 'draft: true', 'syndication: []', '---', ''].join('\n'),
    );
  });
  it('includes series when given', () => {
    const fm = buildFrontmatter({ title: 'T', tags: [], date: '2026-11-29', series: { name: 'S', order: 3 } });
    expect(fm).toContain('series:\n  name: "S"\n  order: 3\n');
  });
});

describe('createPost', () => {
  it('writes the file and refuses to overwrite', () => {
    const dir = mkdtempSync(join(tmpdir(), 'np-'));
    const path = createPost({ title: 'Hello Łódź', tags: [] }, { dir, today: '2026-11-29' });
    expect(path).toBe(join(dir, 'hello-lodz.md'));
    expect(readFileSync(path, 'utf8')).toContain('draft: true');
    expect(() => createPost({ title: 'Hello Łódź', tags: [] }, { dir, today: '2026-11-29' })).toThrow(/exists/i);
    expect(existsSync(path)).toBe(true);
  });
});

describe('draftsDir', () => {
  it('puts new drafts in the private notes repo, not the public src/content', async () => {
    const { draftsDir } = await import('./new-post.mjs');
    const { NOTES_DIR } = await import('./check-post.mjs');
    expect(draftsDir()).toBe(join(NOTES_DIR, 'drafts', 'blog'));
  });
});

describe('dev:drafts script', () => {
  it('previews the private drafts with every page switched on', async () => {
    const { readFileSync } = await import('node:fs');
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(pkg.scripts['dev:drafts']).toMatch(/CONTENT_DIR=\$\{DRAFTS_DIR:-\.\.\/site-notes\/drafts\}/);
  });
});
