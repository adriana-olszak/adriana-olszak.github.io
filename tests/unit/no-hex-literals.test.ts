import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

// No allowlist: Mermaid.astro is excluded from this check only if it has diagram-tool values copied from brand.json.
const files = [
  join(root, 'src/styles/global.css'),
  ...walk(join(root, 'src/components')).filter((f) => f.endsWith('.astro') && !f.endsWith('Mermaid.astro')),
];

describe('no hex colour literals', () => {
  it.each(files.map((f) => [f.slice(root.length + 1), f]))('%s', (_n, f) => {
    const hits = readFileSync(f, 'utf8').match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
    expect(hits).toEqual([]);
  });
});
