import { describe, it, expect } from 'vitest';
import { render } from '@react-email/render';
import brand from '../../src/styles/brand.json';
import NewPost from '../../emails/NewPost';
import Digest from '../../emails/Digest';
import { newPostPreview, digestPreview } from '../../emails/fixtures';

const p = newPostPreview;
const html = await render(<NewPost {...p} />);
const text = await render(<NewPost {...p} />, { plainText: true });

describe('NewPost email', () => {
  it('contains title, canonical link, button, unsubscribe placeholder and RSS link', () => {
    expect(html).toContain(p.title);
    expect(html).toContain(`href="${p.url}"`);
    expect(html).toContain('Read on the site');
    expect(html).toContain('{{ unsubscribe_url }}');
    expect(html).toContain(`href="${p.rssUrl}"`);
  });
  it('has the header with issue number and the kicker', () => {
    expect(html).toContain('Adriana Olszak');
    expect(html).toContain('Issue 03');
    expect(html).toContain(p.kicker!);
  });
  it('only uses colours from brand.json', () => {
    const allowed = new Set(
      Object.values(brand.colors).flatMap((c) => [c.light, c.dark]).map((h) => h.toLowerCase()),
    );
    const used = (html.match(/(?<!&)#[0-9a-fA-F]{3,8}\b/g) ?? []).map((h) => h.toLowerCase());
    expect(used.length).toBeGreaterThan(0);
    for (const h of used) expect(allowed.has(h), h).toBe(true);
  });
  it('never uses clay (event) or dark values', () => {
    const lower = html.toLowerCase();
    expect(lower).not.toContain(brand.colors.event.light.toLowerCase());
    expect(lower).not.toContain(brand.colors.bg.dark.toLowerCase());
  });
  it('has no <img> without alt, and no tracking pixels', async () => {
    const withImg = await render(<NewPost {...p} imageUrl="https://example.test/og/blog/x.png" imageAlt="Cover drawing" />);
    for (const tag of withImg.match(/<img\b[^>]*>/g) ?? []) expect(tag).toMatch(/\balt="[^"]+"/);
    expect(withImg).toContain('<img');
    expect(html).not.toMatch(/width="1"\s+height="1"|height="1"\s+width="1"/);
  });
  it('omits the image block when no image is given', () => {
    expect(html).not.toContain('<img');
  });
  it('is 600px max width', () => {
    expect(html).toMatch(/max-width:\s*600px/);
  });
  it('shows the personal note only when provided', async () => {
    expect(html).not.toContain('PERSONAL-NOTE');
    const withNote = await render(<NewPost {...p} note="PERSONAL-NOTE hello" />);
    expect(withNote).toContain('PERSONAL-NOTE hello');
  });
  it('plain text has the title and the full link', () => {
    expect(text).toContain(p.title);
    expect(text).toContain(p.url);
    expect(text).toContain('{{ unsubscribe_url }}');
    expect(text).not.toContain('<');
  });
});

describe('Digest email', () => {
  it('renders every item with title, summary and link', async () => {
    const out = await render(<Digest {...digestPreview} />);
    expect(out.match(/data-post-item/g)).toHaveLength(digestPreview.items.length);
    for (const i of digestPreview.items) {
      expect(out).toContain(i.title);
      expect(out).toContain(`href="${i.url}"`);
    }
    expect(out).toContain('{{ unsubscribe_url }}');
  });
  it('renders zero items without crashing', async () => {
    const out = await render(<Digest {...digestPreview} items={[]} />);
    expect(out).not.toContain('data-post-item');
  });
});
