import { describe, it, expect, vi } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs, configuredPlatforms, crosspost, renderSummary, main } from './run.mjs';
import { item, feed, jsonResponse, mockFetch } from './fixtures.mjs';

const old = item({ id: 'https://example.test/blog/old/', url: 'https://example.test/blog/old/' });
const fresh = item({ id: 'https://example.test/blog/new/', url: 'https://example.test/blog/new/', title: 'New' });

describe('parseArgs', () => {
  it('reads the positional dist path and --previous', () => {
    expect(parseArgs(['dist', '--previous', 'prev.json'])).toEqual({ dist: 'dist', previous: 'prev.json', firstRun: undefined });
  });
  it('supports --previous=, --first-run=all and defaults dist', () => {
    expect(parseArgs(['--previous=p.json', '--first-run=all'])).toEqual({ dist: 'dist', previous: 'p.json', firstRun: 'all' });
  });
});

describe('configuredPlatforms', () => {
  it('only includes platforms whose secrets are all set', () => {
    expect(configuredPlatforms({})).toEqual([]);
    expect(configuredPlatforms({ BLUESKY_HANDLE: 'h' })).toEqual([]);
    expect(
      configuredPlatforms({
        BLUESKY_HANDLE: 'h', BLUESKY_APP_PASSWORD: 'p', MASTODON_INSTANCE: 'm', MASTODON_TOKEN: 't', DEVTO_API_KEY: 'k',
      }),
    ).toEqual(['bluesky', 'mastodon', 'devto']);
  });
});

describe('crosspost', () => {
  const env = { BLUESKY_HANDLE: 'h', BLUESKY_APP_PASSWORD: 'p', MASTODON_INSTANCE: 'm.test', MASTODON_TOKEN: 't', DEVTO_API_KEY: 'k' };

  it('continues after one platform fails and records each result', async () => {
    const f = mockFetch((url) => {
      if (url.includes('bsky.social')) return jsonResponse({}, 500);
      if (url.includes('m.test')) return jsonResponse({ url: 'https://m.test/@me/1' });
      return jsonResponse({ url: 'https://dev.to/x' }, 201);
    });
    const results = await crosspost([fresh], { env, fetchImpl: f, log: () => {} });
    expect(results.map((r) => [r.platform, r.ok])).toEqual([
      ['bluesky', false], ['mastodon', true], ['devto', true],
    ]);
    expect(results[0].error).toMatch(/500/);
    expect(results[1].url).toBe('https://m.test/@me/1');
  });

  it('makes no network calls with dryRun', async () => {
    const f = vi.fn();
    const log = vi.fn();
    const results = await crosspost([fresh], { env, fetchImpl: f, dryRun: true, log });
    expect(f).not.toHaveBeenCalled();
    expect(results.every((r) => r.ok && r.dryRun)).toBe(true);
    expect(log.mock.calls.join('\n')).toMatch(/DRY RUN.*bluesky/i);
  });
});

describe('renderSummary', () => {
  it('includes a results table and the LinkedIn text', () => {
    const md = renderSummary([fresh], [
      { item: fresh, platform: 'mastodon', ok: true, url: 'https://m.test/@me/1' },
      { item: fresh, platform: 'bluesky', ok: false, error: 'HTTP 500' },
    ]);
    expect(md).toContain('| Post | Platform | Result |');
    expect(md).toContain('| New | mastodon | ok: https://m.test/@me/1 |');
    expect(md).toContain('| New | bluesky | failed: HTTP 500 |');
    expect(md).toContain('LinkedIn');
    expect(md.toLowerCase()).toContain('first comment');
  });
  it('says when there is nothing new', () => {
    expect(renderSummary([], [])).toMatch(/No new items/);
  });
});

describe('main', () => {
  const setup = (previous) => {
    const dir = mkdtempSync(join(tmpdir(), 'crosspost-'));
    writeFileSync(join(dir, 'feed.json'), JSON.stringify(feed([fresh, old])));
    const args = ['--dist', dir];
    if (previous !== undefined) {
      writeFileSync(join(dir, 'prev.json'), previous);
      args.splice(0, 2, dir, '--previous', join(dir, 'prev.json'));
    } else args.splice(0, 2, dir);
    const summary = join(dir, 'summary.md');
    return { dir, args, summary };
  };

  it('uses --previous snapshot, posts new items, writes the step summary, exits 0', async () => {
    const { args, summary } = setup(JSON.stringify(feed([old])));
    const f = mockFetch(() => jsonResponse({ url: 'https://m.test/@me/1' }));
    const code = await main(args, {
      env: { SITE_URL: 'https://example.test', MASTODON_INSTANCE: 'm.test', MASTODON_TOKEN: 't', GITHUB_STEP_SUMMARY: summary },
      fetchImpl: f,
      log: () => {},
    });
    expect(code).toBe(0);
    expect(f.calls.map((c) => c.url)).toEqual(['https://m.test/api/v1/statuses']);
    expect(f.calls[0].init.headers['Idempotency-Key']).toBe(fresh.id);
    const md = readFileSync(summary, 'utf8');
    expect(md).toContain('| New | mastodon | ok');
    expect(md).toContain('LinkedIn');
  });

  it('fetches SITE_URL/feed.json when no --previous is given', async () => {
    const { args } = setup();
    const f = mockFetch((url) => (url.endsWith('/feed.json') ? jsonResponse(feed([old])) : jsonResponse({ url: 'u' })));
    await main(args, { env: { SITE_URL: 'https://example.test/', MASTODON_INSTANCE: 'm.test', MASTODON_TOKEN: 't' }, fetchImpl: f, log: () => {} });
    expect(f.calls[0].url).toBe('https://example.test/feed.json');
    expect(f.calls).toHaveLength(2);
  });

  it('treats an unreadable/empty --previous file as first run (no posts)', async () => {
    const { args } = setup('');
    const f = mockFetch(() => jsonResponse({}));
    const code = await main(args, { env: { MASTODON_INSTANCE: 'm.test', MASTODON_TOKEN: 't' }, fetchImpl: f, log: () => {} });
    expect(code).toBe(0);
    expect(f.calls).toHaveLength(0);
  });

  it('exits non-zero only when all attempted posts failed', async () => {
    const { args } = setup(JSON.stringify(feed([old])));
    const env = { MASTODON_INSTANCE: 'm.test', MASTODON_TOKEN: 't', DEVTO_API_KEY: 'k' };
    const allFail = mockFetch(() => jsonResponse({}, 500));
    expect(await main(args, { env, fetchImpl: allFail, log: () => {} })).toBe(1);
    const someFail = mockFetch((url) => (url.includes('dev.to') ? jsonResponse({ url: 'd' }, 201) : jsonResponse({}, 500)));
    expect(await main(args, { env, fetchImpl: someFail, log: () => {} })).toBe(0);
  });

  it('DRY_RUN=1 makes no network posts', async () => {
    const { args } = setup(JSON.stringify(feed([old])));
    const f = vi.fn();
    const code = await main(args, { env: { DRY_RUN: '1', DEVTO_API_KEY: 'k' }, fetchImpl: f, log: () => {} });
    expect(code).toBe(0);
    expect(f).not.toHaveBeenCalled();
  });
});
