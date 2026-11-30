import { describe, it, expect } from 'vitest';
import { extractDiagrams, mermaidLabel, mermaidIsWide } from '../../src/lib/diagrams';

const post = (body: string, html?: string) => ({ id: 'p1', title: 'Post One', body, html });

describe('extractDiagrams', () => {
  it('finds a lone image paragraph', () => {
    const [d] = extractDiagrams(post('Intro\n\n![A flow](./img/a.svg)\n\nOutro'));
    expect(d).toMatchObject({ postId: 'p1', postTitle: 'Post One', kind: 'image', caption: 'A flow', src: './img/a.svg', index: 1, anchor: 'diagram-1' });
  });
  it('ignores inline and linked images', () => {
    expect(extractDiagrams(post('See ![i](/i.png) here\n\n[![x](/x.png)](/y)'))).toEqual([]);
  });
  it('finds mermaid fences and keeps their code', () => {
    const [d] = extractDiagrams(post('```mermaid\nsequenceDiagram\n  A->>B: hi\n```'));
    expect(d.kind).toBe('mermaid');
    expect(d.code).toBe('sequenceDiagram\n  A->>B: hi');
    expect(d.caption).toBe('Sequence diagram');
  });
  it('ignores images and mermaid inside other code fences, and non-mermaid fences', () => {
    const body = '```md\n![x](/x.png)\n```\n\n````md\n```mermaid\nflowchart LR\n```\n````\n\n```ts\nconst a = 1;\n```';
    expect(extractDiagrams(post(body))).toEqual([]);
  });
  it('keeps document order and numbers items', () => {
    const items = extractDiagrams(post('![a](/a.png)\n\n```mermaid\nflowchart TD\n A-->B\n```\n\n![b](/b.png)'));
    expect(items.map((i) => [i.kind, i.index])).toEqual([['image', 1], ['mermaid', 2], ['image', 3]]);
  });
  it('skips images with no alt text', () => {
    expect(extractDiagrams(post('![](/a.png)'))).toEqual([]);
  });
  it('resolves image src from rendered html by position', () => {
    const html = '<p>x</p><p><img alt="A flow" src="/_astro/a.HASH.svg" width="1"></p>';
    const [d] = extractDiagrams(post('![A flow](./img/a.svg)', html));
    expect(d.src).toBe('/_astro/a.HASH.svg');
  });
});

describe('mermaid helpers', () => {
  it('prefers a frontmatter title', () => {
    expect(mermaidLabel('---\ntitle: Outbox relay\nconfig:\n  look: handDrawn\n---\nflowchart LR\n A-->B')).toBe('Outbox relay');
  });
  it('labels by diagram type, skipping frontmatter and directives', () => {
    expect(mermaidLabel('---\nconfig:\n  look: handDrawn\n---\n%%comment\nflowchart LR\n A-->B')).toBe('Flowchart');
    expect(mermaidLabel('stateDiagram-v2\n [*]-->A')).toBe('State diagram');
    expect(mermaidLabel('weird\n')).toBe('Diagram');
  });
  it('flags wide diagrams', () => {
    expect(mermaidIsWide('flowchart LR\n A-->B-->C-->D-->E')).toBe(true);
    expect(mermaidIsWide('flowchart LR\n A-->B')).toBe(false);
    expect(mermaidIsWide('flowchart TD\n A-->B-->C-->D-->E')).toBe(false);
    expect(mermaidIsWide('sequenceDiagram\n participant A\n participant B\n participant C\n participant D\n A->>B: x')).toBe(true);
  });
});
