import { describe, it, expect } from 'vitest';
import { brandTheme } from '../../src/lib/shiki-theme';

describe('brand shiki theme', () => {
  const json = JSON.stringify(brandTheme);
  const colours = [
    ...Object.values(brandTheme.colors ?? {}),
    ...(brandTheme.tokenColors ?? []).map((t: any) => t.settings?.foreground),
  ].filter(Boolean) as string[];

  it('maps every colour to a var(--shiki-*) reference', () => {
    expect(colours.length).toBeGreaterThan(10);
    for (const c of colours) expect(c).toMatch(/^var\(--shiki-[a-z-]+\)$/);
  });
  it('has no hex colours', () => {
    expect(json).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});
