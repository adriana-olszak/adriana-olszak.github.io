import { Button as REButton } from '@react-email/components';
import { colors, fonts } from '../theme';

export function Button({ href, children }: { href: string; children: string }) {
  return (
    <REButton
      href={href}
      style={{
        backgroundColor: colors.link,
        color: colors.onLink,
        fontFamily: fonts.body,
        fontSize: '16px',
        fontWeight: 600,
        textDecoration: 'none',
        borderRadius: '4px',
        padding: '12px 22px',
        display: 'inline-block',
      }}
    >
      {children}
    </REButton>
  );
}
