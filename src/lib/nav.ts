/** Primary navigation. Playbook appears only once the playbook page is published. */
export interface NavItem {
  href: string;
  label: string;
}

export function navItems(opts: { playbook: boolean; start?: boolean; about?: boolean }): NavItem[] {
  return [
    ...(opts.start !== false ? [{ href: '/start/', label: 'Start here' }] : []),
    { href: '/blog/', label: 'Blog' },
    { href: '/series/', label: 'Series' },
    ...(opts.playbook ? [{ href: '/playbook/', label: 'Playbook' }] : []),
    { href: '/projects/', label: 'Projects' },
    ...(opts.about !== false ? [{ href: '/about/', label: 'About' }] : []),
  ];
}
