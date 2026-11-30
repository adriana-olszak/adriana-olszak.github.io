// PLACEHOLDER content for previews and tests only. Nothing here is a claim about the author.
import type { NewPostProps } from './NewPost';
import type { DigestProps } from './Digest';

const siteUrl = 'https://example.test';
const rssUrl = `${siteUrl}/rss.xml`;

export const newPostPreview: NewPostProps = {
  title: 'Placeholder post title that may wrap onto a second line',
  summary: 'Placeholder summary. Two or three sentences that say what the post is about, written by the author for the real issue.',
  url: `${siteUrl}/blog/placeholder-post/`,
  issue: 3,
  kicker: 'Placeholder series',
  siteUrl,
  rssUrl,
};

export const digestPreview: DigestProps = {
  heading: 'Placeholder digest',
  issue: 4,
  siteUrl,
  rssUrl,
  items: [
    { kind: 'Post', title: 'Placeholder post one', summary: 'Placeholder summary one.', url: `${siteUrl}/blog/placeholder-one/` },
    { kind: 'Post', title: 'Placeholder post two', summary: 'Placeholder summary two.', url: `${siteUrl}/blog/placeholder-two/` },
  ],
};
