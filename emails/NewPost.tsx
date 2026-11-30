import { Img, Link, Section, Text } from '@react-email/components';
import { Layout } from './components/Layout';
import { Button } from './components/Button';
import { colors, fonts } from './theme';

export interface NewPostProps {
  title: string;
  summary: string;
  /** Canonical URL of the post. */
  url: string;
  issue: number;
  /** Series name or first tag. */
  kicker?: string;
  /** Share image (/og/blog/<id>.png). Optional; the email must read fine without it. */
  imageUrl?: string;
  imageAlt?: string;
  /** Short personal note, plain text written by the author. Never generated. */
  note?: string;
  authorName?: string;
  siteUrl: string;
  rssUrl: string;
  unsubscribeUrl?: string;
}

export default function NewPost({
  title, summary, url, issue, kicker, imageUrl, imageAlt, note,
  authorName = 'Adriana Olszak', siteUrl, rssUrl, unsubscribeUrl,
}: NewPostProps) {
  const issueLabel = `Issue ${String(issue).padStart(2, '0')}`;
  return (
    <Layout preview={summary} authorName={authorName} issueLabel={issueLabel} siteUrl={siteUrl} rssUrl={rssUrl} unsubscribeUrl={unsubscribeUrl}>
      {note ? (
        <Text style={{ margin: '0 0 20px', padding: '0 0 0 12px', borderLeft: `2px solid ${colors.rule}`, fontFamily: fonts.body, fontSize: '16px', lineHeight: '1.65', color: colors.ink, whiteSpace: 'pre-line' }}>
          {note}
        </Text>
      ) : null}
      {kicker ? (
        <Text style={{ margin: '0 0 8px', fontFamily: fonts.mono, fontSize: '12px', color: colors.muted }}>{kicker}</Text>
      ) : null}
      <Text style={{ margin: '0 0 14px', fontFamily: fonts.title, fontSize: '30px', lineHeight: '1.15', fontWeight: 700, color: colors.ink }}>
        <Link href={url} style={{ color: colors.ink, textDecoration: 'none' }}>{title}</Link>
      </Text>
      {imageUrl ? (
        <Img src={imageUrl} alt={imageAlt || title} width="544" style={{ width: '100%', maxWidth: '544px', height: 'auto', borderRadius: '4px', margin: '0 0 16px' }} />
      ) : null}
      <Text style={{ margin: '0 0 24px', fontFamily: fonts.body, fontSize: '17px', lineHeight: '1.65', color: colors.ink }}>{summary}</Text>
      <Section style={{ margin: '0 0 12px' }}>
        <Button href={url}>Read on the site</Button>
      </Section>
    </Layout>
  );
}

import { newPostPreview } from './fixtures';
NewPost.PreviewProps = newPostPreview;
