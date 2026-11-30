import { site } from '../site.config';
import { buildRobotsTxt } from '../lib/feed';

export function GET() {
  return new Response(buildRobotsTxt(site.url), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
