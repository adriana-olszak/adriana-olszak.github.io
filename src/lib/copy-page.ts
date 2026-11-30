import { stripWikilinks } from './wikilinks';

/** The Markdown a reader copies with "Copy page": title as h1, then the body with wikilinks as plain text. */
export function postMarkdown(title: string, body: string | undefined): string {
  const text = stripWikilinks(body ?? '').replace(/^\s*\n/, '').replace(/\s+$/, '');
  return text ? `# ${title}\n\n${text}\n` : `# ${title}\n`;
}
