# Adriana Olszak: personal site

Static blog about Agentic SDLC, event-driven architecture, DDD and engineering practice.
This site is canonical (POSSE): copies on dev.to, LinkedIn, Bluesky and others link back here.
See `AGENTS.md` for conventions and `docs/SYNDICATION.md` for cross-posting.

## Stack
Astro 7, Markdown/MDX content collections, Pagefind search, Mermaid, RSS/Atom/JSON feeds,
generated OG images, GitHub Pages and GitHub Actions. Tests with Vitest.

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run dev:drafts` | Dev server over the private drafts in `../site-notes/drafts` |
| `npm run dev:demo` | Dev server over the private demo content in `../site-notes/demo-content` |
| `npm run build` | Production build plus Pagefind index |
| `npm test` | Unit tests |
| `npm run test:build` | Build tests |
| `npm run test:all` | Unit and build tests |
| `npm run test:watch` | Unit tests in watch mode |
| `npm run preview` | Serve the built site |
| `npm run check` | `astro check` (types) |
| `npm run new-post -- "Title" --tags a,b --series "Name:2"` | Scaffold a draft post in `../site-notes/drafts/blog` |
| `npm run check-post -- <file.md>` | Pre-publish lint (phrase checks need `../site-notes/denylist.mjs`) |

## Layout
```
src/content/        published content only (blog, glossary, pages, projects)
src/site.config.ts  site settings and integrations
src/lib/            tested helpers
scripts/            new-post, check-post, crosspost/
docs/               brand, newsletter, syndication, tooling
```

## Public repo, private notes
This repo is public and holds the site code and **published** content only. Drafts, demo content, the writing
workflow (Claude Code skills), content guardrails and plans live in a private repo checked out next to this one
at `../site-notes` (`SITE_NOTES_DIR` overrides). The site builds, tests and deploys without it.

## Writing workflow
1. `npm run new-post -- "Title" --tags ...` creates a draft in `../site-notes/drafts/blog/`.
2. Write, preview with `npm run dev:drafts`, then `npm run check-post -- <file>` until there are no errors.
3. When it is approved, move the file to `src/content/blog/`, set `draft: false`, open a PR, wait for CI, merge.
4. The deploy workflow publishes to GitHub Pages, then auto cross-posts (see `docs/SYNDICATION.md`).
5. Add syndication URLs back to the frontmatter.

## Drafts and scheduling
- Drafts are not committed here (a unit test rejects `draft: true` in `src/content/`); they stay in `../site-notes/drafts/`.
- Scheduling: set `draft: false` and a `date` in the future, then merge. The daily 06:00 UTC cron
  (`.github/workflows/deploy.yml`) rebuilds, and the post goes live once its date has arrived.

## Testing
- Unit (`npm test`): pure functions in `src/lib/` and `scripts/`, no network.
- Build (`npm run test:build`): builds the site once against `tests/fixtures/content` into `.out/build-*`
  and asserts on the generated HTML and feeds. Reuse an existing build with
  `BUILD_OUT=.out/build-xyz npm run test:build`.
- `npm run test:all` runs both. Ad-hoc builds: `OUT_DIR=.out/me CACHE_DIR=.out/me-cache npm run build`.

## Brand
Visual direction M1 "Board + Serif": see `docs/BRAND.md`. Tokens live in `src/styles/brand.json`.

## Publishing your own pages
The site launches empty: nothing in your voice goes live until you have reviewed it.
- **About, Now, Uses, Talks, Start here and the home intro:** set the flag to `true` in `pages` in
  `src/site.config.ts` (`about`, `now`, `uses`, `talks`, `start`, `intro`). Until then the page is not built,
  and its menu and footer links are hidden.
- **Your text for those pages** is drafted in the private notes (`drafts/page-content/`); copy it in when it is ready.
- **Playbook, glossary terms, projects and posts:** move the file from `../site-notes/drafts/` into the matching
  `src/content/` folder with `draft: false`.
- `npm run dev:drafts` and `npm run dev:demo` show every page, so you can work on them before publishing.

## Launch checklist
- [ ] Create the GitHub repo `adriana-olszak.github.io` and push.
- [ ] Settings, Pages, Source: **GitHub Actions**.
- [x] Buy the domain: **adrianaolszak.dev** (GoDaddy). `public/CNAME` and the default `site.url` are set.
- [ ] GitHub, account Settings, Pages, **Verified domains**: add `adrianaolszak.dev`, then add the TXT record it
      shows (`_github-pages-challenge-adriana-olszak`) in GoDaddy. This stops anyone else claiming the domain.
- [ ] GoDaddy, Domain, **DNS records**: delete the default `A @ Parked` record and the default `CNAME www`, then add:
      | Type | Name | Value |
      |---|---|---|
      | A | @ | 185.199.108.153 |
      | A | @ | 185.199.109.153 |
      | A | @ | 185.199.110.153 |
      | A | @ | 185.199.111.153 |
      | AAAA | @ | 2606:50c0:8000::153 |
      | AAAA | @ | 2606:50c0:8001::153 |
      | AAAA | @ | 2606:50c0:8002::153 |
      | AAAA | @ | 2606:50c0:8003::153 |
      | CNAME | www | adriana-olszak.github.io |
- [ ] Repo Settings, Pages, Custom domain: `adrianaolszak.dev` (the CNAME file sets it on deploy too).
      `.dev` only works over HTTPS, so the site shows nothing until GitHub issues the certificate (minutes to ~1 hour).
- [ ] `SITE_URL` repo variable is optional now (defaults to https://adrianaolszak.dev).
- [ ] Enforce HTTPS in Pages settings.
- [ ] Fill the TODOs in `src/site.config.ts` (LinkedIn, dev.to, Bluesky, Mastodon, location).
- [ ] Connect accounts per `docs/SYNDICATION.md`: giscus (comments), GoatCounter (analytics),
      Buttondown (newsletter), dev.to, Bluesky, Mastodon (secrets).
- [ ] Review and rewrite the draft starter content in `../site-notes/drafts/`, then publish.
