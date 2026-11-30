import { describe, it, expect } from 'vitest';
import { postMarkdown } from '../../src/lib/copy-page';

describe('postMarkdown', () => {
  it('joins the title as an h1 and the raw body', () => {
    expect(postMarkdown('My post', 'Body **here**.\n')).toBe('# My post\n\nBody **here**.\n');
  });
  it('handles an empty body', () => {
    expect(postMarkdown('T', undefined)).toBe('# T\n');
  });
  it('strips wikilinks to plain text outside code', () => {
    expect(postMarkdown('T', 'See [[TDD]], [[outbox-pattern|the outbox]] and `[[TDD]]`.')).toBe(
      '# T\n\nSee TDD, the outbox and `[[TDD]]`.\n',
    );
  });
  it('trims leading blank lines and ensures a single trailing newline', () => {
    expect(postMarkdown('T', '\n\nx\n\n\n')).toBe('# T\n\nx\n');
  });
});
