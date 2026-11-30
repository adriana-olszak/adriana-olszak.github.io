import { postJson, descriptionOf } from './http.mjs';

const MAX_GRAPHEMES = 300;
const utf8Length = (s) => new TextEncoder().encode(s).length;
const graphemes = (s) => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(s)].map((g) => g.segment);

/** Pure: build an app.bsky.feed.post record for a JSON Feed item. */
export function buildBlueskyRecord(item, now = new Date()) {
  const url = item.url;
  let title = item.title ?? '';
  const budget = MAX_GRAPHEMES - graphemes(url).length - 1;
  const t = graphemes(title);
  if (t.length > budget) title = t.slice(0, Math.max(0, budget - 1)).join('') + '…';

  const prefix = `${title}\n`;
  const text = prefix + url;
  const byteStart = utf8Length(prefix);
  return {
    $type: 'app.bsky.feed.post',
    text,
    createdAt: now.toISOString(),
    facets: [
      {
        index: { byteStart, byteEnd: byteStart + utf8Length(url) },
        features: [{ $type: 'app.bsky.richtext.facet#link', uri: url }],
      },
    ],
    embed: {
      $type: 'app.bsky.embed.external',
      external: { uri: url, title: item.title ?? '', description: descriptionOf(item) },
    },
  };
}

export async function postToBluesky(item, { handle, appPassword, fetchImpl = globalThis.fetch, service = 'https://bsky.social', now = new Date() }) {
  const session = await postJson(fetchImpl, `${service}/xrpc/com.atproto.server.createSession`, {
    identifier: handle,
    password: appPassword,
  });
  const created = await postJson(
    fetchImpl,
    `${service}/xrpc/com.atproto.repo.createRecord`,
    { repo: session.did, collection: 'app.bsky.feed.post', record: buildBlueskyRecord(item, now) },
    { Authorization: `Bearer ${session.accessJwt}` },
  );
  const rkey = String(created.uri ?? '').split('/').pop();
  return { uri: created.uri, cid: created.cid, url: rkey ? `https://bsky.app/profile/${handle}/post/${rkey}` : undefined };
}
