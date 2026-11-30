import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../../../site.config';
import { getPosts } from '../../../lib/content';
import { collectTags, slugifyTag } from '../../../lib/posts';
import { rssOptions, toFeedItems } from '../../../lib/feed';

export async function getStaticPaths() {
  const posts = await getPosts();
  return collectTags(posts).map((t) => ({
    params: { tag: t.slug },
    props: { label: t.label, posts: posts.filter((p) => p.data.tags.some((x) => slugifyTag(x) === t.slug)) },
  }));
}

type Props = Awaited<ReturnType<typeof getStaticPaths>>[number]['props'];

export async function GET({ params, props }: APIContext<Props>) {
  const { label, posts } = props;
  return rss(
    rssOptions(
      {
        title: `${site.title}: ${label}`,
        description: `Posts tagged “${label}” on ${site.title}.`,
        siteUrl: site.url,
        feedUrl: `${site.url}/tags/${params.tag}/rss.xml`,
        author: site.author.name,
        lang: site.lang,
      },
      toFeedItems(posts, site.url),
    ),
  );
}
