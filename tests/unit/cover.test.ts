import { describe, it, expect } from 'vitest';
import { seedFrom, coverSpec, renderCoverSvg, MAX_LABEL } from '../../src/lib/cover';
import brand from '../../src/styles/brand.json';

const post = (over: Record<string, unknown> = {}) => ({
  id: 'outbox-pattern',
  title: 'Why the outbox beats dual writes',
  tags: ['EDA', 'Kafka', 'Outbox'],
  ...over,
});
const hexes = (svg: string) => [...svg.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toUpperCase());
const allowed = (mode: 'light' | 'dark') =>
  new Set(Object.values(brand.colors).map((c) => c[mode].toUpperCase()));

describe('seedFrom', () => {
  it('is stable, non-negative and integer', () => {
    expect(seedFrom('abc')).toBe(seedFrom('abc'));
    expect(Number.isInteger(seedFrom('abc'))).toBe(true);
    expect(seedFrom('abc')).toBeGreaterThanOrEqual(0);
    expect(seedFrom('abc')).not.toBe(seedFrom('abd'));
  });
});

describe('coverSpec', () => {
  it('uses series name as kicker, else first tag', () => {
    expect(coverSpec(post({ series: { name: 'TDD with agents', order: 1 } })).kicker).toBe('TDD with agents');
    expect(coverSpec(post()).kicker).toBe('EDA');
  });
  it('takes labels from frontmatter cover, falling back to tags', () => {
    expect(coverSpec(post({ cover: { labels: ['a', 'b'], marked: 1 } }))).toMatchObject({
      labels: ['a', 'b'],
      marked: 1,
    });
    expect(coverSpec(post()).labels).toEqual(['EDA', 'Kafka', 'Outbox']);
  });
  it('keeps at most 4 labels and truncates long ones', () => {
    const s = coverSpec(post({ cover: { labels: ['1', '2', '3', '4', '5'.repeat(1)] } }));
    expect(s.labels).toHaveLength(4);
    const long = coverSpec(post({ cover: { labels: ['x'.repeat(60)] } }));
    expect([...long.labels[0]].length).toBeLessThanOrEqual(MAX_LABEL);
  });
  it('drops a marked index that has no box', () => {
    expect(coverSpec(post({ cover: { labels: ['a'], marked: 3 } })).marked).toBeUndefined();
  });
});

describe('renderCoverSvg', () => {
  const spec = coverSpec(post({ cover: { labels: ['producer', 'topic', 'consumer', 'DLQ'], marked: 3 } }));

  it('is a 1200x630 SVG', () => {
    const svg = renderCoverSvg(spec, 'light');
    expect(svg).toMatch(/^<svg[^>]*width="1200"[^>]*height="630"/);
    expect(svg).toContain('viewBox="0 0 1200 630"');
  });
  it('is deterministic per id and differs between ids', () => {
    expect(renderCoverSvg(spec, 'light')).toBe(renderCoverSvg(coverSpec(post({ cover: { labels: ['producer', 'topic', 'consumer', 'DLQ'], marked: 3 } })), 'light'));
    const other = coverSpec(post({ id: 'another-post', cover: { labels: ['producer', 'topic', 'consumer', 'DLQ'], marked: 3 } }));
    const d = (s: string) => [...s.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]).join('|');
    expect(d(renderCoverSvg(other, 'light'))).not.toBe(d(renderCoverSvg(spec, 'light')));
  });
  it('contains the title, XML-escaped', () => {
    const s = coverSpec(post({ title: 'A & B <tags> "quoted"' }));
    const svg = renderCoverSvg(s, 'light');
    expect(svg).toContain('A &amp; B');
    expect(svg).toContain('&lt;tags&gt;');
    expect(svg).not.toContain('<tags>');
  });
  it('draws at most 4 boxes', () => {
    const svg = renderCoverSvg(coverSpec(post({ tags: ['a', 'b', 'c', 'd', 'e', 'f'] })), 'light');
    expect(svg.match(/data-box="/g)).toHaveLength(4);
  });
  it('uses clay only when a box is marked', () => {
    const clay = (m: 'light' | 'dark') => brand.colors.event[m].toUpperCase();
    for (const m of ['light', 'dark'] as const) {
      expect(hexes(renderCoverSvg(spec, m))).toContain(clay(m));
      const plain = coverSpec(post({ cover: { labels: ['a', 'b', 'c'] } }));
      expect(hexes(renderCoverSvg(plain, m))).not.toContain(clay(m));
    }
  });
  it('uses only brand.json colours, in both modes', () => {
    for (const m of ['light', 'dark'] as const) {
      for (const h of hexes(renderCoverSvg(spec, m))) expect(allowed(m).has(h)).toBe(true);
    }
  });
  it('keeps Polish characters', () => {
    const svg = renderCoverSvg(coverSpec(post({ title: 'Zażółć gęślą jaźń', cover: { labels: ['łódź'] } })), 'light');
    const text = svg.replace(/<[^>]+>/g, '');
    for (const w of ['Zażółć', 'gęślą', 'jaźń']) expect(text).toContain(w);
    expect(text).toContain('łódź');
  });
  it('does not colour the kicker clay and shows the byline', () => {
    const svg = renderCoverSvg(coverSpec(post()), 'light');
    expect(svg).toContain('adriana olszak');
    const kick = svg.match(/<text[^>]*data-role="kicker"[^>]*>/)![0];
    expect(kick).toContain(brand.colors.muted.light);
  });
  it('shows the main tag slug and read time as a pill bottom-right', () => {
    const svg = renderCoverSvg(coverSpec(post({ tags: ['Agentic SDLC'], minutes: 8 })), 'light');
    expect(svg).toContain('#agentic-sdlc · 8 min');
    const pill = svg.match(/<g data-role="pill">(.*?)<\/g>/)![1];
    expect(pill).toContain(brand.colors.card.light);
    expect(pill).toContain(brand.colors.rule.light);
    expect(pill).toContain(brand.colors.muted.light);
  });
  it('omits the pill without tag and minutes', () => {
    expect(renderCoverSvg(coverSpec(post({ tags: [] })), 'light')).not.toContain('data-role="pill"');
  });
});
