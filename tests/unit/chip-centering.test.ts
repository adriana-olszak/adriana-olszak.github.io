import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// Regression: the base `.tags a` rule comes after the phone media query in the cascade,
// so it must itself centre the label, or 44px-tall phone chips show text at the top.
describe('tag chips', () => {
  it('centre their label vertically in the base rule', () => {
    const css = readFileSync('src/styles/global.css', 'utf8');
    const base = css.match(/^\.tags a \{([^}]*)\}/m)?.[1] ?? '';
    expect(base).toMatch(/display:\s*inline-flex/);
    expect(base).toMatch(/align-items:\s*center/);
  });
});
