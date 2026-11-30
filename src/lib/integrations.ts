import { site } from '../site.config';

type Giscus = { repo: string; repoId: string; category: string; categoryId: string };

export function giscusEnabled(cfg: { giscus: Giscus } = site): boolean {
  const g = cfg.giscus;
  return Boolean(g.repo && g.repoId && g.category && g.categoryId);
}

export function giscusAttributes(cfg: { giscus: Giscus } = site): Record<string, string> {
  const g = cfg.giscus;
  return {
    'data-repo': g.repo,
    'data-repo-id': g.repoId,
    'data-category': g.category,
    'data-category-id': g.categoryId,
    'data-mapping': 'pathname',
    'data-strict': '1',
    'data-reactions-enabled': '1',
    'data-emit-metadata': '0',
    'data-input-position': 'top',
    'data-theme': 'preferred_color_scheme',
    'data-lang': 'en',
    'data-loading': 'lazy',
  };
}

export function goatcounterSrc(cfg: { analytics: { goatcounter: string } } = site): string | null {
  const code = cfg.analytics.goatcounter;
  return code ? `https://${code}.goatcounter.com/count` : null;
}

export function buttondownAction(cfg: { newsletter: { buttondown: string } } = site): string | null {
  const user = cfg.newsletter.buttondown;
  return user ? `https://buttondown.com/api/emails/embed-subscribe/${user}` : null;
}

type Posthog = { key: string; host: string };

export function posthogEnabled(cfg: { analytics: { posthog: Posthog } } = site): boolean {
  return Boolean(cfg.analytics.posthog.key);
}

/** JSON for embedding in an inline script: no `</script>` breakout. */
const js = (v: string) => JSON.stringify(v).replace(/</g, '\\u003c');

/**
 * PostHog array loader (no npm dependency), cookieless and DNT-respecting.
 * Returns null when no key is configured.
 */
export function posthogSnippet(cfg: { analytics: { posthog: Posthog } } = site): string | null {
  const { key, host } = cfg.analytics.posthog;
  if (!key) return null;
  return (
    `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister identify reset opt_out_capturing opt_in_capturing has_opted_out_capturing".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);` +
    `posthog.init(${js(key)},{api_host:${js(host)},ui_host:${js(host.replace('.i.posthog.com', '.posthog.com'))},persistence:'memory',person_profiles:'identified_only',disable_session_recording:true,capture_pageview:true,capture_pageleave:true,autocapture:false,respect_dnt:true,before_send:function(e){var q=new URLSearchParams(location.search),r=q.get('utm_source')||q.get('ref');if(r&&e&&e.properties)e.properties.landing_ref=r;return e}});`
  );
}

export function verificationTags(
  cfg: { verification: { google: string; bing: string } } = site,
): { name: string; content: string }[] {
  const v = cfg.verification;
  return [
    v.google && { name: 'google-site-verification', content: v.google },
    v.bing && { name: 'msvalidate.01', content: v.bing },
  ].filter(Boolean) as { name: string; content: string }[];
}
