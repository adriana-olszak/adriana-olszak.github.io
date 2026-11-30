import { describe, it, expect } from 'vitest';
import { prefixSvgIds } from '../../src/lib/svg-ids';

describe('prefixSvgIds', () => {
  const svg =
    '<svg id="mermaid-0"><style>#mermaid-0 .a{fill:red}#mermaid-0_p{x:1}</style>' +
    '<defs><marker id="mermaid-0_end"/></defs><path marker-end="url(#mermaid-0_end)"/><use href="#mermaid-0_end"/></svg>';
  it('prefixes every id and every reference exactly once', () => {
    const out = prefixSvgIds(svg, 'lb-');
    expect(out).toContain('id="lb-mermaid-0"');
    expect(out).toContain('id="lb-mermaid-0_end"');
    expect(out).toContain('url(#lb-mermaid-0_end)');
    expect(out).toContain('href="#lb-mermaid-0_end"');
    expect(out).toContain('#lb-mermaid-0 .a');
    expect(out).not.toContain('lb-lb-');
  });
  it('leaves markup without ids untouched', () => {
    expect(prefixSvgIds('<svg><path/></svg>', 'lb-')).toBe('<svg><path/></svg>');
  });
});
