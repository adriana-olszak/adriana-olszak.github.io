/**
 * Single source of truth for site-wide settings.
 * Integrations that need an external account are disabled until their
 * value is filled in (see README → "Accounts to connect").
 */
export const site = {
  // Canonical origin. Switch to the custom domain BEFORE the first cross-post.
  url: process.env.SITE_URL ?? 'https://adrianaolszak.dev',
  title: 'Adriana Olszak',
  tagline: 'Agentic SDLC, event-driven architecture and engineering practice',
  description:
    'Writing by Adriana Olszak, Staff Software Engineer, on agentic software delivery, event-driven architecture, DDD and the craft of designing systems with people.',
  lang: 'en',
  /** Pages with Adriana's own words: switch each on after review (all visible in dev). See src/lib/pages-visibility.ts. */
  pages: { about: false, now: false, uses: false, talks: false, start: false, intro: false },
  author: {
    name: 'Adriana Olszak',
    jobTitle: 'Staff Software Engineer',
    // TODO(adriana): confirm before launch
    location: 'Poland',
  },
  socials: {
    github: 'https://github.com/adriana-olszak',
    linkedin: '', // TODO(adriana): https://www.linkedin.com/in/<handle>
    devto: '', // TODO(adriana): https://dev.to/<handle>
    bluesky: '', // TODO(adriana): https://bsky.app/profile/<handle>
    mastodon: '', // TODO(adriana): https://<instance>/@<handle>
  },
  /** giscus.app → fill all four to enable comments */
  giscus: { repo: '', repoId: '', category: '', categoryId: '' },
  /**
   * Analytics: pick ONE. Empty = disabled.
   * posthog: project API key (phc_...); EU host because GDPR applies. Cookieless (see docs/TOOLING.md).
   * goatcounter: the "<code>" in <code>.goatcounter.com.
   */
  analytics: { posthog: { key: '', host: 'https://eu.i.posthog.com' }, goatcounter: '' },
  /** Search engine verification tokens (content value only). Empty = no meta tag. */
  verification: { google: '', bing: '' },
  /** Buttondown username; empty = subscribe box links to RSS only */
  newsletter: { buttondown: '' },
} as const;

export type SiteConfig = typeof site;
