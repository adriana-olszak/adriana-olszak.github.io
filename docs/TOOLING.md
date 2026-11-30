# Free tooling

Everything is disabled until its value is filled in `src/site.config.ts`. Nothing here costs money at personal-blog scale.

| Tool | For | Sign up | Config field | Cost |
|---|---|---|---|---|
| PostHog (EU cloud) | Analytics and custom events | eu.posthog.com, create a project, copy the project API key | `analytics.posthog.key` | Free: 1M events/month |
| GoatCounter (alternative) | Simple pageview counts | goatcounter.com | `analytics.goatcounter` | Free for non-commercial use |
| Google Search Console | Indexing and search queries | search.google.com/search-console, add the site | `verification.google` (the `content` value of the meta tag) | Free |
| Bing Webmaster Tools | Bing and DuckDuckGo indexing | bing.com/webmasters (can import from GSC) | `verification.bing` (the `msvalidate.01` value) | Free |
| giscus | Comments backed by GitHub Discussions | giscus.app, install the app on the repo, enable Discussions | `giscus.*` (four fields) | Free |
| Buttondown | Newsletter | buttondown.com | `newsletter.buttondown` | Free up to 100 subscribers |
| dev.to RSS import | Cross-post drafts from `/rss.xml` | dev.to, Settings, Extensions, "Publishing from RSS" | none (see docs/SYNDICATION.md) | Free |
| Bluesky and Mastodon tokens | Auto-posting links | See docs/SYNDICATION.md | repo secrets, not config | Free |
| Lighthouse CI / PageSpeed Insights | Performance and accessibility checks | pagespeed.web.dev needs no account; Lighthouse CI runs in GitHub Actions | none | Free |
| cal.com | Optional "book a chat" link | cal.com, free individual plan | not wired; link it from the About page if wanted | Free tier |

## Analytics: pick one

Use PostHog or GoatCounter, not both. PostHog gives events and funnels; GoatCounter is lighter and only counts pageviews. If both keys are set, both load, so leave one empty.

### Why PostHog is configured the way it is

The author is in Poland, so GDPR and ePrivacy apply. The config avoids needing a consent banner:

- EU host (`https://eu.i.posthog.com`): data stays in the EU.
- `persistence: 'memory'`: no cookies, no localStorage. A visitor is anonymous per page load, so unique-visitor counts are approximate. That is the price of no banner.
- `person_profiles: 'identified_only'`: no person profile is created for anonymous visitors (cheaper, more private).
- `disable_session_recording: true` and `autocapture: false`: no keystroke or DOM capture; only the explicit events below.
- `respect_dnt: true`: Do Not Track is honoured.
- Loaded from the official array loader snippet, no npm dependency.

If you later switch to cookie persistence or enable recordings, add a consent banner first.

## Events we track and why

All are sent by one delegated click/submit listener (`src/lib/track.ts` classifies, `src/components/Analytics.astro` sends). It does nothing when PostHog is not loaded.

| Event | Properties | Why |
|---|---|---|
| `$pageview`, `$pageleave` | `landing_ref` (from `utm_source` or `ref`) | Top posts, reading time, which cross-post sent the visit. Use `?ref=devto` etc. in links back from syndicated copies |
| `outbound_click` | `domain`, `href`, `label` (linkedin, github, devto, bluesky, other) | Hiring-interest signal when visitors go to LinkedIn or GitHub |
| `share_click` | `network` | Which networks readers share to |
| `copy_link`, `copy_page` | none | Copy page (Markdown for LLMs) usage |
| `subscribe_submit` | none | Newsletter conversion |
| `rss_click` | `feed` | Feed readers interest |
| `enlarge_figure` | none | Whether diagrams get inspected |
| `series_nav` | `direction`, `href` | Do readers continue a series |

## Dashboards to create in PostHog

1. Top posts: trend of `$pageview` broken down by `$pathname`, filtered to `/blog/`.
2. Referrers: `$pageview` broken down by `landing_ref` and `$referring_domain` (dev.to, LinkedIn, Bluesky, Google).
3. Hiring interest: `outbound_click` where `label` is `linkedin` or `github`.
4. Subscribe conversion: funnel `$pageview` then `subscribe_submit`.
5. Copy page usage: `copy_page` count per post.

## Search engines

1. Google Search Console: add the property, choose "HTML tag", paste the `content` value into `verification.google`, deploy, verify, then submit `https://<site>/sitemap-index.xml`.
2. Bing Webmaster Tools: same with `verification.bing`, and submit the same sitemap index.
3. IndexNow (optional): speeds up Bing/Yandex indexing of new posts; not needed for a small blog.
