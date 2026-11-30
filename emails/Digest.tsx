import { Text } from '@react-email/components';
import { Layout } from './components/Layout';
import { PostItem, type PostItemData } from './components/PostItem';
import { colors, fonts } from './theme';

export interface DigestProps {
  heading: string;
  issue: number;
  items: PostItemData[];
  note?: string;
  authorName?: string;
  siteUrl: string;
  rssUrl: string;
  unsubscribeUrl?: string;
}

export default function Digest({
  heading, issue, items, note, authorName = 'Adriana Olszak', siteUrl, rssUrl, unsubscribeUrl,
}: DigestProps) {
  return (
    <Layout preview={`${heading}: ${items.map((i) => i.title).join(', ')}`} authorName={authorName}
      issueLabel={`Issue ${String(issue).padStart(2, '0')}`} siteUrl={siteUrl} rssUrl={rssUrl} unsubscribeUrl={unsubscribeUrl}>
      <Text style={{ margin: '0 0 12px', fontFamily: fonts.title, fontSize: '28px', lineHeight: '1.15', fontWeight: 700, color: colors.ink }}>{heading}</Text>
      {note ? (
        <Text style={{ margin: '0 0 12px', fontFamily: fonts.body, fontSize: '16px', lineHeight: '1.65', color: colors.ink, whiteSpace: 'pre-line' }}>{note}</Text>
      ) : null}
      {items.map((i) => (
        <PostItem key={i.url} {...i} />
      ))}
    </Layout>
  );
}

import { digestPreview } from './fixtures';
Digest.PreviewProps = digestPreview;
