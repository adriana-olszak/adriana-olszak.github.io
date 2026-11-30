/**
 * Pages that hold Adriana's own words go live one by one, after she reviews them.
 * `site.pages` in site.config.ts switches each on; dev, preview builds (SHOW_PAGES=1) and the
 * build tests show everything so the pages can still be worked on.
 */
export const OPTIONAL_PAGES = ['about', 'now', 'uses', 'talks', 'start'] as const;
export type OptionalPage = (typeof OPTIONAL_PAGES)[number];
/** Optional pages plus `intro`: the personal paragraphs in the home page hero. */
export type PagesConfig = Record<OptionalPage | 'intro', boolean>;

export const isVisible = (key: keyof PagesConfig, cfg: PagesConfig, showAll: boolean) => showAll || cfg[key] === true;

export const visiblePages = (cfg: PagesConfig, showAll: boolean): OptionalPage[] =>
  OPTIONAL_PAGES.filter((p) => isVisible(p, cfg, showAll));

/** True in `astro dev`, and when SHOW_PAGES=1 or SHOW_DRAFTS=1 (preview builds, build tests). */
export const showAllPages = () =>
  import.meta.env?.MODE === 'development' || process.env.SHOW_PAGES === '1' || process.env.SHOW_DRAFTS === '1';
