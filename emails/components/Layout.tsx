import type { ReactNode } from 'react';
import { Body, Container, Head, Hr, Html, Link, Preview, Section, Text } from '@react-email/components';
import { colors, fonts, MAX_WIDTH, UNSUBSCRIBE_PLACEHOLDER } from '../theme';

export interface LayoutProps {
  /** Inbox preview text. */
  preview: string;
  authorName: string;
  /** "Issue 03" style label; shown after the author name. */
  issueLabel?: string;
  siteUrl: string;
  rssUrl: string;
  unsubscribeUrl?: string;
  children: ReactNode;
}

const small = { margin: '0 0 8px', fontFamily: fonts.body, fontSize: '13px', lineHeight: '1.6', color: colors.muted } as const;

export function Layout({
  preview, authorName, issueLabel, siteUrl, rssUrl, unsubscribeUrl = UNSUBSCRIBE_PLACEHOLDER, children,
}: LayoutProps) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light only" />
        <meta name="supported-color-schemes" content="light only" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ margin: 0, padding: '24px 12px', backgroundColor: colors.ground, color: colors.ink, fontFamily: fonts.body }}>
        <Container style={{ width: '100%', maxWidth: `${MAX_WIDTH}px`, margin: '0 auto' }}>
          <Section style={{ padding: '0 4px 12px' }}>
            <Text style={{ margin: 0, fontFamily: fonts.mono, fontSize: '13px', color: colors.muted }}>
              {authorName}{issueLabel ? ` · ${issueLabel}` : ''}
            </Text>
          </Section>
          <Section style={{ backgroundColor: colors.card, border: `1px solid ${colors.rule}`, borderRadius: '4px', padding: '28px 28px 20px' }}>
            {children}
          </Section>
          <Section style={{ padding: '16px 4px 0' }}>
            <Hr style={{ border: 'none', borderTop: `1px solid ${colors.rule}`, margin: '0 0 12px' }} />
            <Text style={small}>
              You are getting this because you subscribed to {authorName}&apos;s newsletter on{' '}
              <Link href={siteUrl} style={{ color: colors.link }}>{siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}</Link>.
            </Text>
            <Text style={small}>
              <Link href={unsubscribeUrl} style={{ color: colors.link }}>Unsubscribe</Link>
              {' · '}
              <Link href={rssUrl} style={{ color: colors.link }}>RSS feed</Link>
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
