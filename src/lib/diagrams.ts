/**
 * Collects every diagram of a post: lone-image paragraphs (the ones markFigures makes wide figures)
 * and ```mermaid fences. Pure; the gallery page feeds it each published post.
 * Optional `html` (the post's rendered HTML, before markFigures) is used to resolve image URLs,
 * because Astro rewrites relative image paths to /_astro/... at build time.
 */
export interface DiagramPost { id: string; title: string; body?: string; html?: string }
export interface DiagramItem {
  postId: string;
  postTitle: string;
  kind: 'image' | 'mermaid';
  caption: string;
  src?: string;
  code?: string;
  /** 1-based position among the post's diagrams. */
  index: number;
  anchor: string;
  /** Should the card span two columns? Images are not judged, only mermaid. */
  wide: boolean;
}

const LONE_IMAGE = /^!\[([^\]]*)\]\(\s*(<[^>]*>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)\s*$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)/;

const TYPES: [RegExp, string][] = [
  [/^(flowchart|graph)\b/, 'Flowchart'],
  [/^sequenceDiagram\b/, 'Sequence diagram'],
  [/^stateDiagram/, 'State diagram'],
  [/^classDiagram/, 'Class diagram'],
  [/^erDiagram\b/, 'ER diagram'],
  [/^gantt\b/, 'Gantt chart'],
  [/^journey\b/, 'User journey'],
  [/^timeline\b/, 'Timeline'],
  [/^mindmap\b/, 'Mind map'],
  [/^gitGraph\b/, 'Git graph'],
  [/^C4/, 'C4 diagram'],
];

function splitFrontmatter(code: string): { front: string; rest: string } {
  const m = code.match(/^\s*---\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  return m ? { front: m[1], rest: m[2] } : { front: '', rest: code };
}

const firstLine = (rest: string) =>
  rest.split('\n').map((l) => l.trim()).find((l) => l && !l.startsWith('%%')) ?? '';

export function mermaidLabel(code: string): string {
  const { front, rest } = splitFrontmatter(code);
  const title = front.match(/^title:\s*(.+)$/m)?.[1].trim().replace(/^["']|["']$/g, '');
  if (title) return title;
  const line = firstLine(rest);
  return TYPES.find(([re]) => re.test(line))?.[1] ?? 'Diagram';
}

/** Wide = left-to-right flowchart with 5+ nodes, or a sequence diagram with 4+ participants. */
export function mermaidIsWide(code: string): boolean {
  const { rest } = splitFrontmatter(code);
  const line = firstLine(rest);
  if (/^(flowchart|graph)\s+(LR|RL)\b/.test(line)) {
    const ids = new Set(rest.match(/(?:^|[\s&;>-])([A-Za-z_][\w]*)(?=\s*(?:[[({>]|-->|---|-\.|==|--|&|$))/gm));
    return ids.size >= 5;
  }
  if (/^sequenceDiagram\b/.test(line)) return (rest.match(/^\s*(?:participant|actor)\b/gm) ?? []).length >= 4;
  return false;
}

const htmlImages = (html: string) =>
  [...html.matchAll(/<p>\s*<img\b([^>]*)>\s*<\/p>/g)].map((m) => m[1].match(/\ssrc="([^"]*)"/)?.[1]);

export function extractDiagrams(post: DiagramPost): DiagramItem[] {
  const lines = (post.body ?? '').replace(/\r\n?/g, '\n').split('\n');
  const rendered = post.html ? htmlImages(post.html) : [];
  const out: DiagramItem[] = [];
  let imageNo = 0;
  const base = { postId: post.id, postTitle: post.title };
  const push = (d: Omit<DiagramItem, 'postId' | 'postTitle' | 'index' | 'anchor'>) => {
    const index = out.length + 1;
    out.push({ ...base, ...d, index, anchor: `diagram-${index}` });
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const f = line.match(FENCE);
    if (f) {
      const [, marks, lang] = f;
      const body: string[] = [];
      let j = i + 1;
      while (j < lines.length) {
        const c = lines[j].match(/^ {0,3}(`{3,}|~{3,})\s*$/);
        if (c && c[1][0] === marks[0] && c[1].length >= marks.length) break;
        body.push(lines[j++]);
      }
      if (lang === 'mermaid') {
        const code = body.join('\n').replace(/\s+$/, '');
        push({ kind: 'mermaid', caption: mermaidLabel(code), code, wide: mermaidIsWide(code) });
      }
      i = j;
      continue;
    }
    const prevBlank = i === 0 || lines[i - 1].trim() === '';
    const nextBlank = i === lines.length - 1 || lines[i + 1].trim() === '';
    const m = prevBlank && nextBlank ? line.trim().match(LONE_IMAGE) : null;
    if (m) {
      const alt = m[1].trim();
      const mdSrc = m[2].replace(/^<|>$/g, '');
      const n = imageNo++;
      if (alt) push({ kind: 'image', caption: alt, src: rendered[n] ?? mdSrc, wide: false });
    }
  }
  return out;
}
