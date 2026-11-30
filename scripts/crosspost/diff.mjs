/**
 * Return items in currentFeed whose id is not in previousFeed.
 * previousFeed === null means first deploy: return [] unless { firstRun: 'all' }.
 */
export function findNewItems(previousFeed, currentFeed, { firstRun = 'none' } = {}) {
  const current = currentFeed?.items ?? [];
  if (previousFeed == null) return firstRun === 'all' ? [...current] : [];
  const seen = new Set((previousFeed.items ?? []).map((i) => i.id));
  return current.filter((i) => !seen.has(i.id));
}

/** Fetch and parse a JSON Feed. Returns null on 404, other HTTP errors, network errors or bad JSON. */
export async function loadLiveFeed(url, fetchImpl = globalThis.fetch) {
  try {
    const res = await fetchImpl(url, { headers: { Accept: 'application/feed+json, application/json' } });
    if (!res.ok) return null;
    return JSON.parse(await res.text());
  } catch {
    return null;
  }
}
