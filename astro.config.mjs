// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { brandTheme } from './src/lib/shiki-theme.ts';

const SITE_URL = process.env.SITE_URL ?? 'https://adriana-olszak.github.io';

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  // OUT_DIR / CACHE_DIR let parallel builds (tests, agents) not collide.
  outDir: process.env.OUT_DIR ?? './dist',
  cacheDir: process.env.CACHE_DIR ?? './node_modules/.astro',
  integrations: [mdx(), sitemap()],
  markdown: {
    syntaxHighlight: { type: 'shiki', excludeLangs: ['mermaid', 'math'] },
    shikiConfig: {
      theme: brandTheme,
    },
  },
});
