import { describe, it, expect } from 'vitest';
import { read, page } from './helpers';

describe('analytics with empty keys', () => {
  it.each(['index.html', 'blog/index.html'])('%s has no posthog or verification tags', (f) => {
    const html = read(f);
    expect(html).not.toMatch(/posthog/i);
    expect(html).not.toContain('google-site-verification');
    expect(html).not.toContain('msvalidate.01');
  });
  it('home page loads no third-party analytics', () => {
    const d = page('/');
    expect(d.querySelector('script[src*="posthog"]')).toBeNull();
    expect(d.querySelector('script[data-goatcounter]')).toBeNull();
  });
});
