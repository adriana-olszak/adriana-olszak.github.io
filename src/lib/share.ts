/** Pure helpers for the post page: share URLs and reading time. */
import readingTime from 'reading-time';

export interface ShareLink {
  id: string;
  label: string;
  href: string;
}

export function shareLinks({ url, title }: { url: string; title: string }): ShareLink[] {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const tu = encodeURIComponent(`${title} ${url}`);
  return [
    { id: 'linkedin', label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { id: 'x', label: 'X', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { id: 'bluesky', label: 'Bluesky', href: `https://bsky.app/intent/compose?text=${tu}` },
    { id: 'mastodon', label: 'Mastodon', href: `https://mastodonshare.com/?text=${t}&url=${u}` },
    { id: 'hn', label: 'Hacker News', href: `https://news.ycombinator.com/submitlink?u=${u}&t=${t}` },
    { id: 'reddit', label: 'Reddit', href: `https://www.reddit.com/submit?url=${u}&title=${t}` },
    { id: 'email', label: 'Email', href: `mailto:?subject=${t}&body=${u}` },
  ];
}

export function readingMinutes(text: string): number {
  return Math.max(1, Math.ceil(readingTime(text).minutes));
}
