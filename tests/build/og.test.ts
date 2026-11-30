import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { exists, outPath } from './helpers';

function pngSize(file: string) {
  const buf = readFileSync(outPath(file));
  expect([...buf.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe('OpenGraph images', () => {
  it('generates the default OG image as a 1200x630 PNG', () => {
    expect(exists('og/default.png')).toBe(true);
    expect(pngSize('og/default.png')).toEqual({ width: 1200, height: 630 });
  });

  it('generates an OG image per published post', () => {
    for (const id of ['published-post', 'second-in-series']) {
      expect(exists(`og/blog/${id}.png`)).toBe(true);
      expect(pngSize(`og/blog/${id}.png`)).toEqual({ width: 1200, height: 630 });
    }
  });

  it('does not generate OG images for drafts or scheduled posts', () => {
    expect(exists('og/blog/draft-post.png')).toBe(false);
    expect(exists('og/blog/scheduled-post.png')).toBe(false);
  });
});
