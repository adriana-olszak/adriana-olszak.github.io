// Small shared helpers for the crosspost modules.
export async function postJson(fetchImpl, url, body, headers = {}) {
  const res = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const detail = data?.error || data?.message || data?.raw || '';
    throw new Error(`HTTP ${res.status} from ${url}${detail ? `: ${String(detail).slice(0, 200)}` : ''}`);
  }
  return data;
}

/** "Event-Driven Architecture" -> "EventDrivenArchitecture" (keeps Unicode letters). */
export function hashtag(tag) {
  return String(tag)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join('');
}

export const descriptionOf = (item) => item.summary ?? item.content_text ?? '';
