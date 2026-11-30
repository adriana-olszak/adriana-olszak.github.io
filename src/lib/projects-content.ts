/** astro:content wrapper for projects. Logic lives in ./projects.ts (unit-tested). */
import { getCollection, type CollectionEntry } from 'astro:content';
import { isVisibleProject, sortProjects } from './projects';

export type Project = CollectionEntry<'projects'>;

const showDrafts = import.meta.env.MODE === 'development' || process.env.SHOW_DRAFTS === '1';

export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects');
  return sortProjects(all.filter((p) => isVisibleProject(p, { showDrafts })));
}

export const projectUrl = (p: Project) => `/projects/${p.id}/`;
