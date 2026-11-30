import { hashtag, descriptionOf } from './http.mjs';

/** Pure: suggested LinkedIn post text for manual posting (no API). */
export function buildLinkedInPost(item) {
  const hook = descriptionOf(item) || item.title;
  const tags = (item.tags ?? []).map(hashtag).filter(Boolean).slice(0, 3).map((t) => `#${t}`);
  return [
    hook,
    `New post: ${item.title}`,
    tags.length ? tags.join(' ') : null,
    `(Put the link in the first comment: ${item.url})`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
