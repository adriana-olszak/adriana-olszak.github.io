import { postJson, hashtag } from './http.mjs';

/** Pure: status text = title, url, hashtags. */
export function buildMastodonStatus(item) {
  const tags = (item.tags ?? []).map(hashtag).filter(Boolean).map((t) => `#${t}`);
  return [item.title, item.url, tags.join(' ')].filter(Boolean).join('\n\n');
}

const baseUrl = (instance) => {
  const s = String(instance).trim().replace(/\/+$/, '');
  return /^https?:\/\//.test(s) ? s : `https://${s}`;
};

export async function postToMastodon(item, { instance, token, fetchImpl = globalThis.fetch }) {
  const data = await postJson(
    fetchImpl,
    `${baseUrl(instance)}/api/v1/statuses`,
    { status: buildMastodonStatus(item), visibility: 'public', language: item.language },
    { Authorization: `Bearer ${token}`, 'Idempotency-Key': item.id },
  );
  return { id: data.id, url: data.url };
}
