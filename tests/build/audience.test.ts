import { describe, it, expect } from 'vitest';
import { exists, page, read } from './helpers';

describe('audience features (all disabled by default)', () => {
  it.each(['index.html', 'about/index.html'])('%s has no giscus or goatcounter scripts', (f) => {
    const html = read(f);
    expect(html).not.toContain('giscus.app');
    expect(html).not.toContain('goatcounter');
    expect(html).not.toContain('gc.zgo.at');
  });

  it('home has the subscribe box with an RSS link', () => {
    const box = page('/').querySelector('.subscribe');
    expect(box).not.toBeNull();
    expect(box!.querySelector('a[href="/rss.xml"]')).not.toBeNull();
    expect(box!.querySelector('a[href="/feed.json"]')).not.toBeNull();
  });

  it('has no form action when Buttondown is empty', () => {
    expect(page('/').querySelector('.subscribe form')).toBeNull();
    expect(read('index.html')).not.toContain('buttondown.com');
  });


  it('pagefind assets are generated', () => {
    expect(exists('pagefind/pagefind-ui.js')).toBe(true);
  });
});
