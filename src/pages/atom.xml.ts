import { site } from '../site.config';
import { getPosts } from '../lib/content';
import { buildAtom, toFeedItems } from '../lib/feed';

export async function GET() {
  const items = toFeedItems(await getPosts(), site.url);
  const xml = buildAtom(
    {
      title: site.title,
      description: site.description,
      siteUrl: site.url,
      feedUrl: `${site.url}/atom.xml`,
      author: site.author.name,
      lang: site.lang,
    },
    items,
  );
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
}
