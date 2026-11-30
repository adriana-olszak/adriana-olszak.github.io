#!/usr/bin/env node
// Crosspost new feed items (POSSE). Usage:
//   node scripts/crosspost/run.mjs [dist] [--previous previous-feed.json] [--first-run=all]
import { readFileSync, appendFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findNewItems, loadLiveFeed } from './diff.mjs';
import { postToBluesky } from './bluesky.mjs';
import { postToMastodon } from './mastodon.mjs';
import { createDevtoDraft } from './devto.mjs';
import { buildLinkedInPost } from './linkedin.mjs';

export function parseArgs(argv) {
  const out = { dist: 'dist', previous: undefined, firstRun: undefined };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--previous') out.previous = argv[++i];
    else if (a.startsWith('--previous=')) out.previous = a.slice('--previous='.length);
    else if (a === '--first-run') out.firstRun = argv[++i];
    else if (a.startsWith('--first-run=')) out.firstRun = a.slice('--first-run='.length);
    else positional.push(a);
  }
  if (positional[0]) out.dist = positional[0];
  return out;
}

const PLATFORMS = {
  bluesky: {
    secrets: ['BLUESKY_HANDLE', 'BLUESKY_APP_PASSWORD'],
    post: (item, env, fetchImpl) =>
      postToBluesky(item, { handle: env.BLUESKY_HANDLE, appPassword: env.BLUESKY_APP_PASSWORD, fetchImpl }),
  },
  mastodon: {
    secrets: ['MASTODON_INSTANCE', 'MASTODON_TOKEN'],
    post: (item, env, fetchImpl) =>
      postToMastodon(item, { instance: env.MASTODON_INSTANCE, token: env.MASTODON_TOKEN, fetchImpl }),
  },
  devto: {
    secrets: ['DEVTO_API_KEY'],
    post: (item, env, fetchImpl) => createDevtoDraft(item, { apiKey: env.DEVTO_API_KEY, fetchImpl }),
  },
};

export function configuredPlatforms(env) {
  return Object.entries(PLATFORMS)
    .filter(([, p]) => p.secrets.every((k) => env[k]))
    .map(([name]) => name);
}

export async function crosspost(items, { env, fetchImpl, dryRun = false, log = console.log }) {
  const platforms = configuredPlatforms(env);
  const results = [];
  for (const item of items) {
    for (const platform of platforms) {
      if (dryRun) {
        log(`[DRY RUN] would post "${item.title}" (${item.url}) to ${platform}`);
        results.push({ item, platform, ok: true, dryRun: true });
        continue;
      }
      try {
        const r = await PLATFORMS[platform].post(item, env, fetchImpl);
        log(`posted "${item.title}" to ${platform}${r?.url ? `: ${r.url}` : ''}`);
        results.push({ item, platform, ok: true, url: r?.url });
      } catch (err) {
        log(`FAILED "${item.title}" on ${platform}: ${err.message}`);
        results.push({ item, platform, ok: false, error: err.message });
      }
    }
  }
  return results;
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function renderSummary(items, results) {
  const lines = ['## Crosspost (POSSE)', ''];
  if (!items.length) {
    lines.push('No new items in the feed, nothing to syndicate.', '');
    return lines.join('\n');
  }
  lines.push('| Post | Platform | Result |', '|---|---|---|');
  for (const r of results) {
    const res = r.dryRun ? 'dry run' : r.ok ? `ok${r.url ? `: ${r.url}` : ''}` : `failed: ${r.error}`;
    lines.push(`| ${cell(r.item.title)} | ${r.platform} | ${cell(res)} |`);
  }
  if (!results.length) lines.push('| _(no platform secrets configured)_ | | |');
  lines.push('', '### LinkedIn (post manually)', '');
  for (const item of items) {
    lines.push(`**${item.title}**`, '', '```text', buildLinkedInPost(item), '```', '');
  }
  lines.push(
    'Add the syndicated URLs to each post frontmatter: `syndication: [{ platform, url }]`.',
    '',
  );
  return lines.join('\n');
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

export async function main(argv, { env = process.env, fetchImpl = globalThis.fetch, log = console.log } = {}) {
  const args = parseArgs(argv);
  const current = readJson(join(args.dist, 'feed.json'));
  if (!current) {
    log(`No readable feed at ${join(args.dist, 'feed.json')}`);
    return 1;
  }
  let previous;
  if (args.previous) {
    previous = readJson(args.previous);
  } else {
    const site = (env.SITE_URL || current.home_page_url || '').replace(/\/+$/, '');
    previous = site ? await loadLiveFeed(`${site}/feed.json`, fetchImpl) : null;
  }
  if (previous === null) log('No previous feed found: treating as first run.');

  const items = findNewItems(previous, current, { firstRun: args.firstRun ?? env.CROSSPOST_FIRST_RUN });
  log(`${items.length} new item(s): ${items.map((i) => i.id).join(', ') || '-'}`);

  const dryRun = env.DRY_RUN === '1' || env.DRY_RUN === 'true';
  const results = await crosspost(items, { env, fetchImpl, dryRun, log });

  const summary = renderSummary(items, results);
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, summary + '\n');
  else log(summary);

  const attempted = results.filter((r) => !r.dryRun);
  return attempted.length > 0 && attempted.every((r) => !r.ok) ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err) => {
      console.error(err);
      process.exit(1);
    },
  );
}
