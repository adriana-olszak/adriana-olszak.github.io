import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { NOTES_DIR, loadDenylist } from '../../scripts/check-post.mjs';

// Demo content lives in the private notes repo; these checks run only where it is checked out.
const DEMO = join(NOTES_DIR, 'demo-content');
const hasDemo = existsSync(DEMO);

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );

describe('demo content (review-only specimen set)', () => {
  it('has a dev:demo script that points CONTENT_DIR at the private demo content', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(pkg.scripts['dev:demo']).toMatch(/CONTENT_DIR=\$\{DEMO_DIR:-\.\.\/site-notes\/demo-content\}/);
    expect(pkg.scripts['build:demo']).toMatch(/CONTENT_DIR=\$\{DEMO_DIR:-\.\.\/site-notes\/demo-content\}/);
    expect(pkg.scripts['build:demo']).toMatch(/OUT_DIR=\.out\//);
    expect(pkg.scripts['build:demo']).toMatch(/SHOW_PAGES=1/);
  });

  it('never ships: the deploy workflow does not touch CONTENT_DIR or demo-content', () => {
    const wf = readFileSync('.github/workflows/deploy.yml', 'utf8');
    expect(wf).not.toMatch(/CONTENT_DIR|demo-content/);
  });

  it('is not in the public repo', () => {
    expect(existsSync('demo-content')).toBe(false);
  });

  it.skipIf(!hasDemo)('has enough content to exercise listings, series and glossary', () => {
    const md = (sub: string) => walk(join(DEMO, sub)).filter((f) => /\.mdx?$/.test(f));
    expect(md('blog').length).toBeGreaterThanOrEqual(8);
    expect(existsSync(join(DEMO, 'notes'))).toBe(false);
    expect(md('glossary').length).toBeGreaterThanOrEqual(12);
  });

  it.skipIf(!hasDemo)('marks every post and page as SPECIMEN and avoids guarded claims', async () => {
    const denylist = await loadDenylist();
    const files = walk(DEMO).filter((f) => /(blog|projects|pages)\/.*\.mdx?$/.test(f));
    for (const f of files) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toMatch(/SPECIMEN/);
      for (const { pattern, message } of denylist) expect(src, `${f}: ${message}`).not.toMatch(pattern);
      expect(src, f).not.toMatch(/in production/i);
    }
  });
});

describe('diagrams follow the brand theme', () => {
  it('no mermaid block overrides the theme or hard-codes colours', () => {
    const files = [...(hasDemo ? walk(DEMO) : []), ...walk('src/content')].filter((f) => /\.mdx?$/.test(f));
    for (const f of files) {
      const blocks = readFileSync(f, 'utf8').match(/```mermaid[\s\S]*?```/g) ?? [];
      for (const b of blocks) {
        expect(b, f).not.toMatch(/^\s*theme:/m);
        expect(b, f).not.toMatch(/#[0-9a-f]{3,6}\b/i);
      }
    }
  });
});
