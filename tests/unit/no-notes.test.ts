import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('notes section is dropped', () => {
  it('content.config has no notes collection', () => {
    const src = readFileSync('src/content.config.ts', 'utf8');
    expect(src).toMatch(/export const collections = \{[^}]*\bblog\b[^}]*\}/);
    expect(src).not.toMatch(/export const collections = \{[^}]*\bnotes\b/);
    expect(src).not.toMatch(/notes/);
  });
  it('has no notes content dirs or pages', () => {
    for (const p of ['src/content/notes', 'src/pages/notes', 'demo-content/notes', 'tests/fixtures/content/notes']) {
      expect(existsSync(p), p).toBe(false);
    }
  });
  it('lib code has no notes API', () => {
    expect(readFileSync('src/lib/content.ts', 'utf8')).not.toMatch(/getNotes|noteUrl/);
    expect(readFileSync('src/lib/seo.ts', 'utf8')).not.toMatch(/noteDescription/);
  });
});
