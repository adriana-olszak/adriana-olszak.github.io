# Syndication (POSSE)

**P**ublish on your **O**wn **S**ite, **S**yndicate **E**lsewhere. This site is the canonical copy.
Every copy on another platform links back here, with `rel=canonical` where the platform supports it.

## How it works

1. You merge a post to `main`, or the daily 06:00 UTC run picks up a post whose `date` has arrived.
2. `.github/workflows/deploy.yml` builds the site. **Before** deploying, it saves the live
   `feed.json` as `previous-feed.json`, then deploys to GitHub Pages.
3. The `crosspost` job runs `node scripts/crosspost/run.mjs feeds --previous feeds/previous-feed.json`.
   It diffs the new feed against the snapshot by item `id` (the canonical URL) and, for each new item:
   - **Bluesky**: posts title + link with a link card (if the secrets are set).
   - **Mastodon**: posts title + link + hashtags. The item id is the `Idempotency-Key`, so retries don't double-post.
   - **dev.to**: creates an unpublished **draft** with `canonical_url` set. Review and publish it yourself.
   - **LinkedIn**: no API. Suggested post text goes into the job summary for you to post by hand.
4. Open the workflow run and read the **Summary** tab. It has a results table and the LinkedIn text.

Notes:
- On the very first deploy there is no previous feed, so nothing is posted. This avoids posting your
  whole archive at once. To post everything once on purpose, run the script locally with `--first-run=all`.
- A platform with no secrets is skipped. If one platform fails, the others still run. The job is
  `continue-on-error`, so a syndication failure never blocks the deploy.
- Dry run: run the workflow by hand (Actions → Deploy → Run workflow) with **dry_run** ticked, or run
  locally with `DRY_RUN=1 node scripts/crosspost/run.mjs dist`. Nothing gets posted. The script prints
  what it would do.

## Repository settings

Settings → Secrets and variables → Actions.

### Variables

| Name | Value |
|---|---|
| `SITE_URL` | Your public origin, e.g. `https://example.com` for a custom domain. If unset, it falls back to `https://<owner>.github.io`. It sets canonical URLs, feed ids, and the URL the live feed snapshot is fetched from. |

Also set Settings → Pages → Source to **GitHub Actions**.

### Secrets

| Secret | How to get it |
|---|---|
| `BLUESKY_HANDLE` | Your handle, e.g. `name.bsky.social` (or your custom domain handle). |
| `BLUESKY_APP_PASSWORD` | Bluesky → Settings → Privacy and security → **App passwords** → Add. Use an app password, never your main password. You can revoke it at any time. |
| `MASTODON_INSTANCE` | Your server, e.g. `mastodon.social` or `https://hachyderm.io`. |
| `MASTODON_TOKEN` | On your instance: Preferences → Development → **New application**. Grant only the `write:statuses` scope, save, then copy **Your access token**. |
| `DEVTO_API_KEY` | dev.to → Settings → Extensions → **DEV Community API Keys** → Generate. Only needed for the API-draft approach (see below). |

## dev.to: pick ONE approach

**Option A: API drafts (this repo).** Set `DEVTO_API_KEY`. Every new post becomes an unpublished
draft with `canonical_url` set, the post's tags (max 4, normalised to lowercase alphanumerics), and an
"Originally published at …" note. The HTML is converted to Markdown best-effort, so check code
blocks and images before you publish.

**Option B: "Publishing from RSS".** dev.to → Settings → Extensions → **Publishing to DEV Community
from RSS**. Enter the feed URL (`<SITE_URL>/rss.xml`, which has full content). Tick "Mark the RSS
source as canonical URL by default". dev.to imports new items as drafts and sets the canonical URL for you.

**Do not enable both.** You'd get two drafts per post. If you pick Option B, delete the
`DEVTO_API_KEY` secret.

## Hashnode

Hashnode → your blog dashboard → **Import** → RSS importer (or "Import from Medium/dev.to").
Use `<SITE_URL>/rss.xml`. After import, open each post → settings → "Are you republishing?" and set
the **original URL** to the canonical post URL. Hashnode has no maintained RSS auto-sync, so do a
manual import per post (or a batch import now and then).

## Medium

Medium has no working publish API for new integrations. Use the **Import a story** tool
(`https://medium.com/p/import`, or your profile → Stories → Import a story). Paste the canonical post
URL. Medium sets `rel=canonical` to the original automatically. Check the formatting of code blocks
afterwards. Wait a few days after publishing here so search engines index the original first.

## LinkedIn

There is no API integration (LinkedIn's posting API needs an approved app). Manual flow:

1. Open the deploy run → **Summary** → "LinkedIn (post manually)".
2. Copy the text. It opens with the post summary as the hook, then the title and 3 hashtags.
3. Post it **without the link** in the body. LinkedIn shows posts with external links to fewer people.
4. Add the link as the **first comment** right after posting.

**LinkedIn Newsletter option:** for long-form reach, turn on Creator mode or the newsletter feature
(Write article → Create a newsletter). Republish selected posts as newsletter articles. Paste the
content, add "Originally published at <canonical URL>" at the top, and link back. LinkedIn articles
can't set `rel=canonical`, so republish only selected posts, and do it after the original has been indexed.

## Record where a post was syndicated

After a copy goes live, add its URL to the post frontmatter so the site can link to it (and so you
have a record):

```yaml
syndication:
  - platform: devto
    url: https://dev.to/you/your-post-abc1
  - platform: bluesky
    url: https://bsky.app/profile/you.bsky.social/post/3k...
  - platform: mastodon
    url: https://mastodon.social/@you/1131...
  - platform: linkedin
    url: https://www.linkedin.com/posts/...
```

The job summary lists the Bluesky, Mastodon and dev.to URLs it created. Copy them from there.
Editing frontmatter does not change the feed item `id`, so the next deploy won't post the item again.

## Troubleshooting

- **Nothing posted:** the item id was already in the previous feed. A post's id is its canonical URL,
  so renaming a slug or changing `canonical` looks like a new post. Never change a published slug.
- **Posted twice:** the Mastodon `Idempotency-Key` prevents duplicates there. For other platforms,
  check whether the snapshot step failed (the live site was down), which is treated as a first run and
  posts nothing, or whether both dev.to approaches are on.
- **Bluesky 401:** the app password was revoked or the handle changed.
