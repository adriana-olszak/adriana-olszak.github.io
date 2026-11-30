import { getCollection } from 'astro:content';
import { visiblePage } from './start';

/** The playbook entry if it is visible in this build (drafts only in dev / SHOW_DRAFTS=1). */
export async function getPlaybook() {
  const showDrafts = import.meta.env.MODE === 'development' || process.env.SHOW_DRAFTS === '1';
  return visiblePage((await getCollection('pages')).find((p) => p.id === 'playbook'), { showDrafts });
}
