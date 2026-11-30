// Writes src/styles/tokens.css from src/styles/brand.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { toCss } from '../src/lib/brand.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const brand = JSON.parse(readFileSync(`${root}src/styles/brand.json`, 'utf8'));
writeFileSync(`${root}src/styles/tokens.css`, toCss(brand));
console.log('wrote src/styles/tokens.css');
