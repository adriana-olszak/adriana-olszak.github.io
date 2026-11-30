/** astro:content wrappers for the glossary. Pure logic lives in ./wikilinks.ts (unit-tested). */
import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublished } from './posts';
import { getPosts } from './content';
import { buildIndex, backlinks, transformWikilinks, type BacklinkSource, type TermIndex } from './wikilinks';

export type GlossaryTerm = CollectionEntry<'glossary'>;

const showDrafts = import.meta.env.MODE === 'development' || process.env.SHOW_DRAFTS === '1';

export async function getGlossary(): Promise<GlossaryTerm[]> {
  const all = await getCollection('glossary');
  return all
    .filter((t) => isPublished({ id: t.id, data: { title: t.data.term, date: new Date(0), draft: t.data.draft, tags: [] } }, { showDrafts }))
    .sort((a, b) => a.data.term.localeCompare(b.data.term, 'en', { sensitivity: 'base' }));
}

export const termInputs = (terms: GlossaryTerm[]) =>
  terms.map((t) => ({ slug: t.id, term: t.data.term, short: t.data.short, aliases: t.data.aliases }));

let cache: Promise<{ terms: GlossaryTerm[]; index: TermIndex; backlinks: Map<string, BacklinkSource[]> }> | undefined;

/** Terms, the lookup index and backlinks (published posts only). Memoised per build. */
export function glossaryContext() {
  cache ??= (async () => {
    const terms = await getGlossary();
    const index = buildIndex(termInputs(terms));
    const posts = await getPosts();
    const sources: BacklinkSource[] = [
      ...posts.map((p) => ({ kind: 'post' as const, id: p.id, title: p.data.title, body: p.body ?? '' })),
    ];
    return { terms, index, backlinks: backlinks(sources, index) };
  })();
  return cache;
}

/** Apply wikilinks to rendered HTML; warns (never throws) on unknown terms. Returns data for TermCard. */
export async function linkTerms(html: string, where: string) {
  const { index } = await glossaryContext();
  const r = transformWikilinks(html, index);
  for (const m of r.missing) console.warn(`[wikilinks] ${where}: unknown glossary term "${m}"`);
  const data: Record<string, { term: string; short: string }> = {};
  for (const slug of r.used) {
    const t = [...index.byKey.values()].find((x) => x.slug === slug)!;
    data[slug] = { term: t.term, short: t.short };
  }
  return { html: r.html, used: r.used, data };
}
