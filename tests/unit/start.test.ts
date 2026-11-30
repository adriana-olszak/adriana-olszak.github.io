import { describe, it, expect } from 'vitest';
import { startSections, visiblePage, FALLBACK_COUNT } from '../../src/lib/start';

const NOW = new Date('2026-06-01');
const post = (id: string, date: string, extra: Record<string, unknown> = {}) => ({
  id,
  data: { title: id, date: new Date(date), draft: false, tags: [] as string[], ...extra },
});
const feat = (pillar: string, order: number) => ({ featured: { pillar, order } });

describe('startSections', () => {
  it('groups featured posts by pillar and orders posts by order', () => {
    const posts = [
      post('a', '2026-01-01', feat('Delivery', 2)),
      post('b', '2026-01-02', feat('Delivery', 1)),
      post('c', '2026-01-03', feat('Events', 1)),
    ];
    const r = startSections(posts, { now: NOW });
    expect(r.fallback).toBe(false);
    expect(r.pillars.map((p) => [p.pillar, p.slug, p.posts.map((x) => x.id)])).toEqual([
      ['Delivery', 'delivery', ['b', 'a']],
      ['Events', 'events', ['c']],
    ]);
  });

  it('orders pillars by their lowest order, then name', () => {
    const posts = [
      post('a', '2026-01-01', feat('Zeta', 1)),
      post('b', '2026-01-02', feat('Alpha', 1)),
      post('c', '2026-01-03', feat('Beta', 0.5 as number)),
    ];
    const names = startSections(posts, { now: NOW }).pillars.map((p) => p.pillar);
    expect(names).toEqual(['Beta', 'Alpha', 'Zeta']);
  });

  it('never features drafts or scheduled posts', () => {
    const posts = [
      post('draft', '2026-01-01', { draft: true, ...feat('P', 1) }),
      post('future', '2027-01-01', feat('P', 2)),
      post('ok', '2026-01-01', feat('P', 3)),
    ];
    const r = startSections(posts, { now: NOW });
    expect(r.pillars[0].posts.map((p) => p.id)).toEqual(['ok']);
  });

  it('falls back to the newest 3 published posts when nothing is featured', () => {
    const posts = [
      post('old', '2026-01-01'),
      post('n1', '2026-05-01'),
      post('n2', '2026-04-01'),
      post('n3', '2026-03-01'),
      post('draft', '2026-05-20', { draft: true }),
    ];
    const r = startSections(posts, { now: NOW });
    expect(FALLBACK_COUNT).toBe(3);
    expect(r.fallback).toBe(true);
    expect(r.pillars).toHaveLength(1);
    expect(r.pillars[0].posts.map((p) => p.id)).toEqual(['n1', 'n2', 'n3']);
  });

  it('falls back when the only featured post is a draft', () => {
    const posts = [post('d', '2026-01-01', { draft: true, ...feat('P', 1) }), post('a', '2026-01-02')];
    const r = startSections(posts, { now: NOW });
    expect(r.fallback).toBe(true);
    expect(r.pillars[0].posts.map((p) => p.id)).toEqual(['a']);
  });

  it('returns no pillars for no posts', () => {
    expect(startSections([], { now: NOW }).pillars).toEqual([]);
  });
});

describe('visiblePage', () => {
  const page = (draft: boolean) => ({ id: 'playbook', data: { draft } });
  it('hides drafts in production and shows them with showDrafts', () => {
    expect(visiblePage(page(true), { showDrafts: false })).toBeUndefined();
    expect(visiblePage(page(true), { showDrafts: true })).toBeDefined();
    expect(visiblePage(page(false), { showDrafts: false })).toBeDefined();
    expect(visiblePage(undefined, { showDrafts: true })).toBeUndefined();
  });
});

describe('public content', () => {
  it('holds only published files: drafts live in the private notes repo', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const files = readdirSync('src/content', { recursive: true, encoding: 'utf8' }).filter((f) => /\.mdx?$/.test(f));
    for (const f of files) expect(readFileSync(`src/content/${f}`, 'utf8'), f).not.toMatch(/^draft: true$/m);
  });
});
