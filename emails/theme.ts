import brand from '../src/styles/brand.json';

/** Light values only: email is light-only (docs/BRAND.md section 8). */
const c = (name: keyof typeof brand.colors) => brand.colors[name].light;

export const colors = {
  ground: c('bg'),
  card: c('card'),
  ink: c('ink'),
  muted: c('muted'),
  link: c('link'),
  onLink: c('on-link'),
  rule: c('rule'),
} as const;

const stack = (f: { family: string; fallback: string[] }) =>
  [f.family, ...f.fallback].map((n) => (n.includes(' ') ? `'${n}'` : n)).join(', ');

export const fonts = {
  title: stack(brand.fonts.title), // Fraunces first, Georgia fallback
  body: stack({ family: brand.fonts.body.family, fallback: brand.fonts.body.fallback }),
  mono: stack(brand.fonts.mono),
};

export const MAX_WIDTH = 600;
export const UNSUBSCRIBE_PLACEHOLDER = '{{ unsubscribe_url }}';
