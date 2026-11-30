import { describe, it, expect } from 'vitest';
import { page, exists, read } from './helpers';

describe('/projects/', () => {
  const doc = page('/projects/');
  const text = (el: Element | null) => el?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  it('has eyebrow and h1', () => {
    expect(text(doc.querySelector('.eyebrow'))).toBe('PROJECTS');
    expect(doc.querySelector('h1')).toBeTruthy();
  });

  it('excludes drafts everywhere', () => {
    expect(read('projects/index.html')).not.toContain('Draft fixture project');
    expect(exists('projects/draft-project/index.html')).toBe(false);
  });

  it('groups Released, Building, Ideas in order; hides empty groups', () => {
    const heads = [...doc.querySelectorAll('.projects-page section > h2')].map((h) => text(h));
    expect(heads).toEqual(['Released', 'Building', 'Ideas']);
  });

  it('puts archived in a details element at the bottom', () => {
    const d = doc.querySelector('details.archived');
    expect(d).toBeTruthy();
    expect(text(d)).toContain('Archived fixture');
    expect(doc.querySelector('.projects-page')!.lastElementChild!.tagName).toBe('DETAILS');
  });

  it('renders status pills with status classes', () => {
    const pills = [...doc.querySelectorAll('.status-pill')].map((p) => [p.className.match(/status-(\w+)$/)?.[1] ?? p.className, text(p)]);
    expect(pills.map((p) => p[1])).toEqual(expect.arrayContaining(['Released', 'Building', 'Idea', 'Archived']));
    expect(read('projects/index.html')).not.toMatch(/status-pill[^>]*event/);
  });

  it('external links carry rel=noopener', () => {
    const links = [...doc.querySelectorAll('.project-links a')];
    expect(links.map(text)).toEqual(['Repo ↗', 'Site ↗']);
    for (const a of links) expect(a.getAttribute('rel')).toContain('noopener');
  });

  it('links related posts', () => {
    expect(doc.querySelector('.project-card .related a[href="/blog/published-post/"]')).toBeTruthy();
  });

  it('detail page only when the body is non-empty', () => {
    expect(exists('projects/released-tool/index.html')).toBe(true);
    expect(exists('projects/building-card-only/index.html')).toBe(false);
    expect(doc.querySelector('a[href="/projects/released-tool/"]')).toBeTruthy();
    expect(doc.querySelector('a[href="/projects/building-card-only/"]')).toBeNull();
  });

  it('detail page shows title, status, links, body, related posts', () => {
    const d = page('/projects/released-tool/');
    expect(text(d.querySelector('h1'))).toBe('Released fixture tool');
    expect(text(d.querySelector('.status-pill'))).toBe('Released');
    expect(text(d.querySelector('.prose'))).toContain('Longer description');
    expect(d.querySelector('a[href="/blog/published-post/"]')).toBeTruthy();
    expect(d.querySelector('.project-links a')!.getAttribute('rel')).toContain('noopener');
  });
});
