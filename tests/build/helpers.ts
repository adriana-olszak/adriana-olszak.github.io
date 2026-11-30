import { inject } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parseHTML } from 'linkedom';

export const outDir = () => inject('outDir');
export const outPath = (p: string) => join(outDir(), p);
export const exists = (p: string) => existsSync(outPath(p));
export const read = (p: string) => readFileSync(outPath(p), 'utf8');
/** Parse a built page. `page('/blog/x/')` reads blog/x/index.html. */
export const page = (route: string) => {
  const file = route.endsWith('/') ? `${route}index.html` : route;
  return parseHTML(read(file.replace(/^\//, ''))).document;
};
