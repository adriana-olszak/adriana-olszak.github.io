/** Prefix every id in serialized SVG (and every reference to it) so a clone can live beside the original. */
export function prefixSvgIds(markup: string, prefix: string): string {
  const ids = [...new Set([...markup.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))];
  if (!ids.length) return markup;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(ids.sort((a, b) => b.length - a.length).map(esc).join('|'), 'g');
  return markup.replace(re, (m) => prefix + m);
}
