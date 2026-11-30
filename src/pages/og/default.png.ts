import type { APIRoute } from 'astro';
import { coverPng, defaultCoverSpec } from '../../lib/og';

export const prerender = true;

export const GET: APIRoute = async () => {
  const png = await coverPng(defaultCoverSpec(), 'light');
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png' } });
};
