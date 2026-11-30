import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

describe('custom domain', () => {
  it('GitHub Pages serves adrianaolszak.dev (public/CNAME)', () => {
    expect(readFileSync('public/CNAME', 'utf8').trim()).toBe('adrianaolszak.dev');
  });
  it('canonical URLs default to https://adrianaolszak.dev', () => {
    expect(readFileSync('src/site.config.ts', 'utf8')).toMatch(/SITE_URL \?\? 'https:\/\/adrianaolszak\.dev'/);
  });
});
