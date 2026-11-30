import type { APIRoute, GetStaticPaths } from 'astro';
import { getPosts, type BlogPost } from '../../../lib/content';
import { coverSpec } from '../../../lib/cover';
import { coverPng } from '../../../lib/og';
import { readingMinutes } from '../../../lib/share';

export const prerender = true;

/** Dark-mode variant of the cover, shown on the site only (og:image stays the light /og/blog/<id>.png). */
export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: BlogPost }> = async ({ props }) => {
  const { post } = props;
  const { title, tags, series, cover } = post.data;
  const spec = coverSpec({ id: post.id, title, tags, series, cover, minutes: readingMinutes(post.body ?? '') });
  const png = await coverPng(spec, 'dark');
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
};
