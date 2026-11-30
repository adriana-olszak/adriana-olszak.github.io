import { site } from '../site.config';
import { getPosts } from '../lib/content';
import { buildJsonFeed, toFeedItems } from '../lib/feed';

export async function GET() {
  const items = toFeedItems(await getPosts(), site.url);
  const feed = buildJsonFeed(
    {
      title: site.title,
      description: site.description,
      siteUrl: site.url,
      feedUrl: `${site.url}/feed.json`,
      author: site.author.name,
      lang: site.lang,
    },
    items,
  );
  return new Response(JSON.stringify(feed, null, 2), {
    headers: { 'Content-Type': 'application/feed+json; charset=utf-8' },
  });
}
