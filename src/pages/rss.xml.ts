import rss from '@astrojs/rss';
import { site } from '../site.config';
import { getPosts } from '../lib/content';
import { rssOptions, toFeedItems } from '../lib/feed';

export async function GET() {
  const items = toFeedItems(await getPosts(), site.url);
  return rss(
    rssOptions(
      {
        title: site.title,
        description: site.description,
        siteUrl: site.url,
        feedUrl: `${site.url}/rss.xml`,
        author: site.author.name,
        lang: site.lang,
      },
      items,
    ),
  );
}
