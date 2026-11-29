/**
 * Web app manifest (/manifest.json), generated at build time from
 * src/config/site.ts + src/config/seo.ts. Docs: docs/sections/07-seo.md.
 */
import type { APIRoute } from 'astro';
import { site } from '../config/site';
import { seo } from '../config/seo';
import { getStrings } from '../i18n/strings';

export const GET: APIRoute = () => {
  const t = getStrings('es');
  const manifest = {
    name: site.name,
    short_name: seo.general.appName,
    description: seo.general.description || t.seo.description,
    lang: seo.general.language,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: seo.theme.background,
    theme_color: seo.theme.colorDark,
    icons: [
      { src: seo.icons.png192, sizes: '192x192', type: 'image/png' },
      { src: seo.icons.png512, sizes: '512x512', type: 'image/png' },
      { src: seo.icons.maskable, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
