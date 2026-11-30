import { describe, it, expect } from 'vitest';
import { exists, page } from './helpers';

describe('build smoke', () => {
  it('renders the home page with the site title', () => {
    expect(exists('index.html')).toBe(true);
    expect(page('/').querySelector('title')?.textContent).toContain('Adriana Olszak');
  });
});
