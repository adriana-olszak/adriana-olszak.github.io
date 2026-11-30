import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import type { TestProject } from 'vitest/node';

/**
 * Builds the site ONCE against tests/fixtures/content into an isolated dir.
 * Set BUILD_OUT=<dir> to reuse an existing build (skips building).
 */
export default async function setup(project: TestProject) {
  const root = resolve(import.meta.dirname, '../..');
  let out = process.env.BUILD_OUT;
  if (!out || !existsSync(out)) {
    const id = `${Date.now()}-${process.pid}`;
    out = resolve(root, '.out', `build-${id}`);
    mkdirSync(out, { recursive: true });
    execSync('npm run build', {
      cwd: root,
      stdio: 'inherit',
      env: {
        ...process.env,
        OUT_DIR: out,
        CACHE_DIR: resolve(root, '.out', `cache-${id}`),
        CONTENT_DIR: resolve(root, 'tests/fixtures/content'),
        SITE_URL: 'https://example.test',
        BUILD_NOW: '2026-06-01T00:00:00Z',
        NODE_ENV: 'production',
        // Build every optional page (about, now, ...) so their markup stays tested before they are published.
        SHOW_PAGES: '1',
      },
    });
  }
  project.provide('outDir', out);
}

declare module 'vitest' {
  export interface ProvidedContext {
    outDir: string;
  }
}
