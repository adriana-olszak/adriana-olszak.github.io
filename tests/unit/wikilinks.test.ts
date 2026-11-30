import { describe, it, expect } from 'vitest';
import { buildIndex, resolve, transformWikilinks, backlinks, stripWikilinks } from '../../src/lib/wikilinks';

const terms = [
  { slug: 'tdd', term: 'TDD', short: 'Test first.', aliases: ['Test-driven development'] },
  { slug: 'outbox-pattern', term: 'Outbox pattern', short: 'Write events with the data.', aliases: ['Transactional outbox'] },
  { slug: 'adr', term: 'ADR', short: 'Decision record <b>', aliases: [] },
];
const index = buildIndex(terms);

describe('resolve', () => {
  it('matches slug, term and alias case-insensitively', () => {
    expect(resolve(index, 'tdd')?.entry?.slug).toBe('tdd');
    expect(resolve(index, 'Outbox Pattern')?.entry?.slug).toBe('outbox-pattern');
    expect(resolve(index, 'transactional OUTBOX')?.entry?.slug).toBe('outbox-pattern');
    expect(resolve(index, 'Test-driven development')?.entry?.slug).toBe('tdd');
  });
  it('uses the display text by default and the pipe text when given', () => {
    expect(resolve(index, 'TDD')?.label).toBe('TDD');
    expect(resolve(index, 'outbox-pattern|the outbox')?.label).toBe('the outbox');
    expect(resolve(index, 'outbox-pattern|the outbox')?.entry?.slug).toBe('outbox-pattern');
  });
  it('returns an entry-less result for unknown terms', () => {
    expect(resolve(index, 'Nope')).toEqual({ entry: null, label: 'Nope' });
  });
});

describe('transformWikilinks', () => {
  it('renders a link with class, href and data-term', () => {
    const r = transformWikilinks('<p>Use [[TDD]] daily.</p>', index);
    expect(r.html).toBe('<p>Use <a class="wikilink" href="/glossary/tdd/" data-term="tdd">TDD</a> daily.</p>');
    expect(r.used).toEqual(['tdd']);
    expect(r.missing).toEqual([]);
  });
  it('supports pipe text and aliases, dedupes used', () => {
    const r = transformWikilinks('<p>[[outbox-pattern|the outbox]] [[Transactional outbox]] [[outbox pattern]]</p>', index);
    expect(r.html).toContain('>the outbox</a>');
    expect(r.html).toContain('>Transactional outbox</a>');
    expect(r.used).toEqual(['outbox-pattern']);
  });
  it('renders unknown terms as a missing span and reports them', () => {
    const r = transformWikilinks('<p>See [[Unknown Thing]] and [[Unknown Thing]].</p>', index);
    expect(r.html).toContain('<span class="wikilink missing">Unknown Thing</span>');
    expect(r.html).not.toContain('[[');
    expect(r.missing).toEqual(['Unknown Thing']);
    expect(r.used).toEqual([]);
  });
  it('leaves code, pre, anchors and headings alone', () => {
    const html = '<code>[[TDD]]</code><pre><code>[[TDD]]</code></pre><a href="/x">[[TDD]]</a><h2 id="a">[[TDD]]</h2>';
    const r = transformWikilinks(html, index);
    expect(r.html).toBe(html);
    expect(r.used).toEqual([]);
  });
  it('resumes after an excluded element closes', () => {
    const r = transformWikilinks('<code>[[TDD]]</code> [[ADR]]', index);
    expect(r.html).toContain('<code>[[TDD]]</code>');
    expect(r.html).toContain('data-term="adr"');
  });
  it('handles HTML-escaped text and escapes output', () => {
    const r = transformWikilinks('<p>[[tdd|a &amp; b &lt;i&gt;]] [[x &amp; y]]</p>', index);
    expect(r.html).toContain('>a &amp; b &lt;i&gt;</a>');
    expect(r.html).toContain('<span class="wikilink missing">x &amp; y</span>');
    expect(r.missing).toEqual(['x & y']);
  });
  it('does not touch attributes or text without wikilinks', () => {
    const html = '<p title="[[TDD]]">plain [ok] text</p>';
    expect(transformWikilinks(html, index).html).toBe(html);
  });
});

describe('backlinks', () => {
  it('maps term slugs to the entries that reference them, ignoring code', () => {
    const entries = [
      { kind: 'post' as const, id: 'a', title: 'A', body: 'Hi [[TDD]] and [[outbox-pattern|x]].\n\n```\n[[ADR]]\n```\n`[[ADR]]`' },
      { kind: 'post' as const, id: 'n', title: 'N', body: '[[Test-driven development]] [[tdd]] [[ghost]]' },
    ];
    const b = backlinks(entries, index);
    expect(b.get('tdd')?.map((e) => e.id)).toEqual(['a', 'n']);
    expect(b.get('outbox-pattern')?.map((e) => e.id)).toEqual(['a']);
    expect(b.has('adr')).toBe(false);
    expect(b.has('ghost')).toBe(false);
  });
});

describe('stripWikilinks', () => {
  it('turns [[slug|Text]] into Text and [[Term]] into Term', () => {
    expect(stripWikilinks('Use [[outbox-pattern|the outbox]] and [[TDD]].')).toBe('Use the outbox and TDD.');
  });
  it('trims whitespace inside the brackets', () => {
    expect(stripWikilinks('[[ TDD ]] [[ tdd | the test ]]')).toBe('TDD the test');
  });
  it('leaves inline code untouched', () => {
    expect(stripWikilinks('Literal `[[TDD]]` but [[TDD]] is a link.')).toBe('Literal `[[TDD]]` but TDD is a link.');
  });
  it('leaves fenced code blocks untouched (backtick and tilde fences)', () => {
    const md = 'Start [[TDD]].\n\n```md\n[[outbox-pattern|x]]\n```\n\n~~~\n[[ADR]]\n~~~\n\nEnd [[ADR]]';
    expect(stripWikilinks(md)).toBe('Start TDD.\n\n```md\n[[outbox-pattern|x]]\n```\n\n~~~\n[[ADR]]\n~~~\n\nEnd ADR');
  });
  it('leaves text without wikilinks unchanged', () => {
    const md = '# Title\n\nPlain [single] brackets and a [link](/x/).';
    expect(stripWikilinks(md)).toBe(md);
    expect(stripWikilinks('')).toBe('');
  });
});
