import { site } from '../site.config';
import { getPlaybook } from '../lib/pages-content';
import { OPTIONAL_PAGES, visiblePages, showAllPages } from '../lib/pages-visibility';
import { getPosts } from '../lib/content';
import { buildLlmsTxt } from '../lib/feed';
import { getGlossary } from '../lib/glossary';
import { seriesSummaries } from '../lib/listing';
import { getProjects } from '../lib/projects-content';
import { hasDetailPage } from '../lib/projects';

const basePages = [
  { path: 'start', title: 'Start here', description: 'The best posts to read first, by topic' },
  { path: 'about', title: 'About', description: `Who ${site.author.name} is and what she works on` },
  { path: 'now', title: 'Now', description: 'What she is focused on at the moment' },
  { path: 'uses', title: 'Uses', description: 'Tools, hardware and software she uses' },
  { path: 'talks', title: 'Talks', description: 'Conference talks and presentations' },
  { path: 'projects', title: 'Projects', description: 'Open-source and side projects' },
  { path: 'diagrams', title: 'Diagrams', description: 'Every diagram from the posts, in one gallery' },
];

export async function GET() {
  const base = site.url.replace(/\/+$/, '');
  const posts = await getPosts();
  const playbook = await getPlaybook();
  const shown: string[] = visiblePages(site.pages, showAllPages());
  const published = basePages.filter((p) => !(OPTIONAL_PAGES as readonly string[]).includes(p.path) || shown.includes(p.path));
  const pages = playbook
    ? [...published, { path: 'playbook', title: playbook.data.title, description: playbook.data.description }]
    : published;
  const txt = buildLlmsTxt({
    title: site.title,
    description: site.description,
    siteUrl: base,
    posts: posts.map((p) => ({
      title: p.data.title,
      url: p.data.canonical ?? `${base}/blog/${p.id}/`,
      description: p.data.description,
    })),
    pages: pages.map((p) => ({ title: p.title, url: `${base}/${p.path}/`, description: p.description })),
  });
  const terms = await getGlossary();
  const glossary = terms.length
    ? `\n## Glossary\n\n${terms.map((t) => `- [${t.data.term}](${base}/glossary/${t.id}/): ${t.data.short}`).join('\n')}\n`
    : '';
  const series = seriesSummaries(posts);
  const seriesTxt = series.length
    ? `\n## Series\n\n${series.map((s) => `- [${s.name}](${base}/series/${s.slug}/)`).join('\n')}\n`
    : '';
  const projects = await getProjects();
  const projectsTxt = projects.length
    ? `\n## Projects\n\n${projects.map((p) => `- [${p.data.name}](${base}/projects/${hasDetailPage(p) ? p.id + '/' : ''}): ${p.data.summary}`).join('\n')}\n`
    : '';
  return new Response(txt + seriesTxt + glossary + projectsTxt, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
