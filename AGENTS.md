# AGENTS.md — personal site of Adriana Olszak

Static personal site + blog built with **Astro 7**, deployed to **GitHub Pages**.
Purpose: publish about Agentic SDLC, event-driven architecture, DDD and engineering practice,
then syndicate (POSSE) to dev.to, LinkedIn, Hashnode, Bluesky, Mastodon and newsletter subscribers.
This site is canonical; every copy elsewhere links back to it with `rel=canonical`.

## Non-negotiable: TDD
1. Write or extend a test that fails for the right reason. Run it and see it **red**.
2. Write the minimum code to make it **green**.
3. Refactor with tests green.
Never write production code without a failing test first. Do not delete or weaken an existing test
to get green; if a test is wrong, say why in your report.

Test layers:
- **Unit** (`tests/unit/**/*.test.ts`, `scripts/**/*.test.mjs`): pure functions in `src/lib/` and `scripts/`.
  Keep logic out of `.astro` files and put it in `src/lib/*.ts` so it can be unit-tested.
  No network: inject `fetch` and mock it.
- **Build** (`tests/build/**/*.test.ts`): `tests/build/global-setup.ts` builds the site once against
  `tests/fixtures/content` into a unique `.out/build-*` dir. Use the helpers in `tests/build/helpers.ts`
  (`page('/route/')` returns a DOM, `read('file')`, `exists('file')`). Assert on generated HTML/XML.
  Fixture "now" is `2026-06-01`; `SITE_URL` is `https://example.test`.

Commands:
- `npm test`: unit tests (fast; run constantly)
- `npm run test:build`: build tests (builds once, ~seconds)
- `BUILD_OUT=.out/build-xyz npm run test:build`: reuse an existing build
- `npm run build`: production build plus Pagefind index

## Parallel-agent rules
- Several agents may work in this tree at once. **Only touch files your work item owns.** If you need
  a change in a file you don't own, stop and report it instead of editing.
- Never build into `dist/` or the default cache during tests: the build harness already isolates
  (`OUT_DIR`, `CACHE_DIR`). For ad-hoc builds use `OUT_DIR=.out/<you> CACHE_DIR=.out/<you>-cache`.
- Do not commit, push, create repos or call external services. The orchestrator commits.
- Do not install new dependencies without listing them in your report with the reason.
- Your final report should list: files created/changed, tests added (names), the test command output
  summary, and open TODOs.

## Layout and contracts
```
src/site.config.ts       site-wide settings (url, author, socials, giscus, analytics, newsletter)
src/content.config.ts    collections: blog, glossary (CONTENT_DIR env overrides the base dir)
src/lib/posts.ts         pure helpers: isPublished, sortByDateDesc, slugifyTag, collectTags, series*
src/lib/content.ts       astro:content wrappers: getPosts(), postUrl()
src/content/blog/*.md(x) published posts, URL /blog/<id>/   (never change a published id/slug)
```
URL contracts that every part relies on:
| What | URL |
|---|---|
| Post | `/blog/<id>/` |
| Tag page / tag feed | `/tags/<slugifyTag(tag)>/`, `/tags/<slug>/rss.xml` |
| Series page | `/series/<slugifyTag(name)>/` |
| Site feeds | `/rss.xml` (RSS 2.0, full content), `/atom.xml`, `/feed.json` (JSON Feed 1.1) |
| OG image | `/og/blog/<id>.png` per post, `/og/default.png` fallback (1200×630) |
| Search | header box on every page (`SiteSearch.astro`, Pagefind JS API; index at `/pagefind/`); no `/search/` page |
| Machine-readable | `/llms.txt`, `/robots.txt`, `/sitemap-index.xml` |

Feeds use the post `canonical` when set, otherwise `site.url + postUrl`. Feed item `guid`/`id` is the
canonical URL, which keeps cross-posting dedupe stable.

## Frontend conventions
- Minimal JS. No UI framework. Plain `.astro` components + one `src/styles/global.css`.
- Colours as CSS custom properties on `:root`, dark mode via `prefers-color-scheme` and a
  `data-theme` override (`light`/`dark`) set by the theme toggle.
- Accessibility: semantic landmarks, visible focus, WCAG AA contrast, `alt` on every image.
- Mermaid code fences are not highlighted (`excludeLangs`). They render as `<pre class="mermaid">`
  converted client-side, and the script loads only on pages that contain one.
- External scripts only when the matching `site.config.ts` value is set (giscus, GoatCounter).

## Content rules
- This repo is public and holds **published content only**. Drafts, demo content, writing workflows and
  the author's private content guardrails live in her private notes repo, checked out at `../site-notes`
  (`SITE_NOTES_DIR` overrides). Never copy anything from there into this repo unless she says it is ready.
- New drafts go to `../site-notes/drafts/` (`npm run new-post`, preview with `npm run dev:drafts`).
  A file moves into `src/content/` only when it is published; a unit test rejects `draft: true` here.
- Never invent facts, numbers or anecdotes. No phone number or private email on the site.

## Brand
Visual direction is M1 "Board + Serif" (whiteboard-grey ground, plum ink, Fraunces / Instrument Sans / DM Mono).
For any page, CSS, cover, share image, diagram, newsletter, slide or CV work, follow the guide `docs/BRAND.md`. Tokens live in `src/styles/brand.json`; never hard-code hex values in components.
