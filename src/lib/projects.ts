/** Pure helpers for the /projects/ pages. astro:content wrapper lives in ./content.ts. */

export type ProjectStatus = 'idea' | 'building' | 'released' | 'archived';

export interface ProjectLike {
  id: string;
  body?: string;
  data: {
    name: string;
    status: ProjectStatus | string;
    draft: boolean;
    order?: number;
    released?: Date;
    started?: Date;
  };
}

const LABELS: Record<string, string> = {
  released: 'Released',
  building: 'Building',
  idea: 'Idea',
  archived: 'Archived',
};

const HEADINGS: Record<string, string> = {
  released: 'Released',
  building: 'Building',
  idea: 'Ideas',
};

/** Display order of the visible groups; archived is handled separately. */
export const GROUP_ORDER = ['released', 'building', 'idea'] as const;

export const statusLabel = (s: string): string => LABELS[s] ?? s;

export const isVisibleProject = (p: ProjectLike, opts: { showDrafts: boolean }): boolean =>
  opts.showDrafts || !p.data.draft;

export const hasDetailPage = (p: ProjectLike): boolean => (p.body ?? '').trim().length > 0;

const time = (p: ProjectLike) => (p.data.released ?? p.data.started)?.getTime() ?? -Infinity;

/** Explicit `order` first (ascending), then newest release/start, then name. */
export function sortProjects<T extends ProjectLike>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    const ao = a.data.order ?? Infinity;
    const bo = b.data.order ?? Infinity;
    if (ao !== bo) return ao < bo ? -1 : 1;
    const at = time(a);
    const bt = time(b);
    if (at !== bt) return bt > at ? 1 : -1;
    return a.data.name.localeCompare(b.data.name);
  });
}

export function groupProjects<T extends ProjectLike>(list: T[]) {
  const sorted = sortProjects(list);
  const groups = GROUP_ORDER.map((status) => ({
    status,
    heading: HEADINGS[status],
    items: sorted.filter((p) => p.data.status === status),
  })).filter((g) => g.items.length > 0);
  return { groups, archived: sorted.filter((p) => p.data.status === 'archived') };
}
