import { Link, Section, Text } from '@react-email/components';
import { colors, fonts } from '../theme';

export interface PostItemData {
  title: string;
  summary: string;
  url: string;
  /** Small label above the title, e.g. "Post". */
  kind?: string;
}

export function PostItem({ title, summary, url, kind }: PostItemData) {
  return (
    <Section data-post-item style={{ padding: '16px 0', borderTop: `1px solid ${colors.rule}` }}>
      {kind ? (
        <Text style={{ margin: '0 0 4px', fontFamily: fonts.mono, fontSize: '12px', color: colors.muted }}>{kind}</Text>
      ) : null}
      <Text style={{ margin: '0 0 6px', fontFamily: fonts.title, fontSize: '22px', lineHeight: '1.25', fontWeight: 700, color: colors.ink }}>
        <Link href={url} style={{ color: colors.ink, textDecoration: 'none' }}>{title}</Link>
      </Text>
      <Text style={{ margin: '0 0 8px', fontFamily: fonts.body, fontSize: '16px', lineHeight: '1.6', color: colors.ink }}>{summary}</Text>
      <Link href={url} style={{ fontFamily: fonts.body, fontSize: '15px', fontWeight: 600, color: colors.link, textDecoration: 'underline' }}>
        Read →
      </Link>
    </Section>
  );
}
