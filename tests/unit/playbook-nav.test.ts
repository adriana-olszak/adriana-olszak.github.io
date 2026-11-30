import { describe, it, expect } from 'vitest';
import { navItems } from '../../src/lib/nav';

describe('primary nav', () => {
  it('shows Playbook only when the playbook page is published', () => {
    expect(navItems({ playbook: true }).map((i) => i.href)).toEqual(['/start/', '/blog/', '/series/', '/playbook/', '/projects/', '/about/']);
    expect(navItems({ playbook: false }).map((i) => i.href)).not.toContain('/playbook/');
  });
});
