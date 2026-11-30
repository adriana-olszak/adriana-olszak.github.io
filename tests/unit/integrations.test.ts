import { describe, it, expect } from 'vitest';
import { giscusEnabled, giscusAttributes, goatcounterSrc, buttondownAction } from '../../src/lib/integrations';

const giscus = { repo: 'a/b', repoId: 'R1', category: 'General', categoryId: 'C1' };

describe('giscusEnabled', () => {
  it('is true only when all four fields are set', () => {
    expect(giscusEnabled({ giscus })).toBe(true);
    expect(giscusEnabled({ giscus: { ...giscus, categoryId: '' } })).toBe(false);
    expect(giscusEnabled({ giscus: { ...giscus, repo: '' } })).toBe(false);
  });
  it('defaults to the (disabled) site config', () => {
    expect(giscusEnabled()).toBe(false);
  });
});

describe('giscusAttributes', () => {
  it('maps config to data attributes', () => {
    expect(giscusAttributes({ giscus })).toEqual({
      'data-repo': 'a/b',
      'data-repo-id': 'R1',
      'data-category': 'General',
      'data-category-id': 'C1',
      'data-mapping': 'pathname',
      'data-strict': '1',
      'data-reactions-enabled': '1',
      'data-emit-metadata': '0',
      'data-input-position': 'top',
      'data-theme': 'preferred_color_scheme',
      'data-lang': 'en',
      'data-loading': 'lazy',
    });
  });
});

describe('goatcounterSrc', () => {
  it('builds the endpoint or null', () => {
    expect(goatcounterSrc({ analytics: { goatcounter: 'ada' } })).toBe('https://ada.goatcounter.com/count');
    expect(goatcounterSrc({ analytics: { goatcounter: '' } })).toBeNull();
  });
});

describe('buttondownAction', () => {
  it('builds the embed action or null', () => {
    expect(buttondownAction({ newsletter: { buttondown: 'ada' } })).toBe(
      'https://buttondown.com/api/emails/embed-subscribe/ada',
    );
    expect(buttondownAction({ newsletter: { buttondown: '' } })).toBeNull();
  });
});

import { posthogEnabled, posthogSnippet, verificationTags } from '../../src/lib/integrations';

describe('posthog', () => {
  const on = { analytics: { posthog: { key: 'phc_abc', host: 'https://eu.i.posthog.com' } } };
  const off = { analytics: { posthog: { key: '', host: 'https://eu.i.posthog.com' } } };
  it('is disabled without a key, including by default', () => {
    expect(posthogEnabled(off)).toBe(false);
    expect(posthogSnippet(off)).toBeNull();
    expect(posthogEnabled()).toBe(false);
  });
  it('builds a privacy-first snippet when enabled', () => {
    const s = posthogSnippet(on)!;
    expect(posthogEnabled(on)).toBe(true);
    expect(s).toContain('phc_abc');
    expect(s).toContain('https://eu.i.posthog.com');
    expect(s).toContain("persistence:'memory'");
    expect(s).toContain('respect_dnt:true');
    expect(s).toContain("person_profiles:'identified_only'");
    expect(s).toContain('disable_session_recording:true');
    expect(s).toContain('autocapture:false');
    expect(s).toContain('capture_pageview:true');
    expect(s).toContain('capture_pageleave:true');
  });
  it('escapes script-breaking characters in the key', () => {
    expect(posthogSnippet({ analytics: { posthog: { key: '</script>', host: 'https://h' } } })).not.toContain('</script>');
  });
});

describe('verificationTags', () => {
  it('emits nothing when empty', () => {
    expect(verificationTags({ verification: { google: '', bing: '' } })).toEqual([]);
    expect(verificationTags()).toEqual([]);
  });
  it('emits only the set ones', () => {
    expect(verificationTags({ verification: { google: 'g1', bing: '' } })).toEqual([{ name: 'google-site-verification', content: 'g1' }]);
    expect(verificationTags({ verification: { google: '', bing: 'b1' } })).toEqual([{ name: 'msvalidate.01', content: 'b1' }]);
  });
});

describe('posthog landing_ref', () => {
  it('attaches utm_source/ref to events', () => {
    const s = posthogSnippet({ analytics: { posthog: { key: 'k', host: 'https://eu.i.posthog.com' } } })!;
    expect(s).toContain('landing_ref');
    expect(s).toContain("get('utm_source')");
    expect(s).toContain("get('ref')");
  });
});
