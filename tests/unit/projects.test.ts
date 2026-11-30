import { describe, it, expect } from 'vitest';
import { groupProjects, sortProjects, statusLabel, hasDetailPage, isVisibleProject } from '../../src/lib/projects';

const p = (id: string, status: string, extra: Record<string, unknown> = {}, body = '') => ({
  id,
  body,
  data: { name: id, status, tags: [], relatedPosts: [], draft: false, ...extra },
});

describe('projects helpers', () => {
  it('labels statuses', () => {
    expect(statusLabel('released')).toBe('Released');
    expect(statusLabel('building')).toBe('Building');
    expect(statusLabel('idea')).toBe('Idea');
    expect(statusLabel('archived')).toBe('Archived');
  });

  it('drops drafts unless showDrafts', () => {
    const list = [p('a', 'idea'), p('b', 'idea', { draft: true })];
    expect(list.filter((x) => isVisibleProject(x, { showDrafts: false })).map((x) => x.id)).toEqual(['a']);
    expect(list.filter((x) => isVisibleProject(x, { showDrafts: true }))).toHaveLength(2);
  });

  it('sorts by order, then newest release/start, then name', () => {
    const out = sortProjects([
      p('z', 'released'),
      p('a', 'released'),
      p('o2', 'released', { order: 2 }),
      p('o1', 'released', { order: 1 }),
      p('new', 'released', { released: new Date('2026-05-01') }),
      p('old', 'released', { released: new Date('2025-05-01') }),
    ]);
    expect(out.map((x) => x.id)).toEqual(['o1', 'o2', 'new', 'old', 'a', 'z']);
  });

  it('groups Released, Building, Idea, hides empty groups, archived apart', () => {
    const g = groupProjects([p('i', 'idea'), p('r', 'released'), p('x', 'archived'), p('i2', 'idea')]);
    expect(g.groups.map((x) => x.status)).toEqual(['released', 'idea']);
    expect(g.groups[1].items.map((x) => x.id)).toEqual(['i', 'i2']);
    expect(g.groups[1].heading).toBe('Ideas');
    expect(g.archived.map((x) => x.id)).toEqual(['x']);
  });

  it('orders building between released and idea', () => {
    const g = groupProjects([p('i', 'idea'), p('b', 'building'), p('r', 'released')]);
    expect(g.groups.map((x) => x.status)).toEqual(['released', 'building', 'idea']);
  });

  it('empty input gives no groups', () => {
    expect(groupProjects([])).toEqual({ groups: [], archived: [] });
  });

  it('detail page only when body has content', () => {
    expect(hasDetailPage(p('a', 'idea', {}, '  \n '))).toBe(false);
    expect(hasDetailPage(p('a', 'idea', {}, undefined as any))).toBe(false);
    expect(hasDetailPage(p('a', 'idea', {}, 'Hello'))).toBe(true);
  });
});
