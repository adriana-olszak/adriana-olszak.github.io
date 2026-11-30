import { describe, it, expect } from 'vitest';
import { buildLinkedInPost } from './linkedin.mjs';
import { item } from './fixtures.mjs';

describe('buildLinkedInPost', () => {
  it('starts with the summary as the hook', () => {
    expect(buildLinkedInPost(item()).startsWith('A first post.')).toBe(true);
  });
  it('includes at most 3 hashtags derived from tags', () => {
    const text = buildLinkedInPost(item({ tags: ['DDD', 'Event-Driven Architecture', 'Kafka', 'Testing'] }));
    expect(text).toContain('#DDD #EventDrivenArchitecture #Kafka');
    expect(text).not.toContain('#Testing');
  });
  it('tells the author to put the link in the first comment, and gives the link', () => {
    const text = buildLinkedInPost(item());
    expect(text.toLowerCase()).toContain('first comment');
    expect(text).toContain(item().url);
  });
  it('omits the hashtag line when there are no tags', () => {
    expect(buildLinkedInPost(item({ tags: [] }))).not.toContain('#');
  });
});
