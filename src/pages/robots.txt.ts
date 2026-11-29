/**
 * /robots.txt, generated at build time. Points crawlers to the sitemap on the
 * configured domain (PUBLIC_SITE_URL). Set PUBLIC_SEO_ROBOTS to a value with
 * "noindex" (e.g. on a staging build) to block crawling entirely.
 * Docs: docs/sections/07-seo.md.
 */
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { seo } from '../config/seo';

export const GET: APIRoute = () => {
  const blocked = /noindex/i.test(seo.general.robots);
  const body = [
    'User-agent: *',
    blocked ? 'Disallow: /' : 'Allow: /',
    '',
    `Sitemap: ${site.url}/sitemap-index.xml`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
