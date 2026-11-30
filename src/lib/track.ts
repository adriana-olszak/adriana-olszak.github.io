/** Pure classification of DOM interactions into analytics events. No PostHog calls here. */
export type TrackEvent = { event: string; props: Record<string, string> };

const LABELS: [string, string][] = [
  ['linkedin.com', 'linkedin'],
  ['github.com', 'github'],
  ['dev.to', 'devto'],
  ['bsky.app', 'bluesky'],
];
const FEEDS = new Set(['/rss.xml', '/atom.xml', '/feed.json']);

const hostLabel = (host: string) => LABELS.find(([d]) => host === d || host.endsWith('.' + d))?.[1];

function parse(href: string, origin: string): URL | null {
  try {
    return new URL(href, origin);
  } catch {
    return null;
  }
}

export function classifyClick(target: Element | null, origin: string): TrackEvent | null {
  if (!target || typeof target.closest !== 'function') return null;
  if (target.closest('[data-copy-page]')) return { event: 'copy_page', props: {} };
  if (target.closest('button[data-copy]')) return { event: 'copy_link', props: {} };
  if (target.closest('[data-enlarge]')) return { event: 'enlarge_figure', props: {} };

  const a = target.closest('a[href]');
  if (!a) return null;
  const href = a.getAttribute('href') ?? '';
  const url = parse(href, origin);
  if (!url) return null;
  const external = url.origin !== new URL(origin).origin;

  if (a.closest('.share-links')) {
    return { event: 'share_click', props: { network: hostLabel(url.hostname) ?? url.hostname.replace(/^www\./, '') } };
  }
  if (!external && FEEDS.has(url.pathname)) return { event: 'rss_click', props: { feed: url.pathname } };
  if (a.closest('.series-nav')) {
    const rel = a.getAttribute('rel');
    if (rel === 'prev' || rel === 'next') return { event: 'series_nav', props: { direction: rel, href } };
    return null;
  }
  if (external && /^https?:$/.test(url.protocol)) {
    return {
      event: 'outbound_click',
      props: { domain: url.hostname, href: url.href, label: hostLabel(url.hostname) ?? 'other' },
    };
  }
  return null;
}

export function classifySubmit(form: Element | null): TrackEvent | null {
  if (form && typeof form.closest === 'function' && form.closest('.subscribe-box, .subscribe')) {
    return { event: 'subscribe_submit', props: {} };
  }
  return null;
}
