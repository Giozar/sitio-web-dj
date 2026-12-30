// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import sitemap from '@astrojs/sitemap';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import aws from 'astro-sst';
// Same default as src/config/site.ts (PUBLIC_SITE_URL in .env overrides it).
// The config runs before Vite loads .env, so read it here.
/** @type {Record<string, string | undefined>} */
let fileEnv = {};
try {
  fileEnv = parseEnv(readFileSync(new URL('./.env', import.meta.url), 'utf8'));
} catch {
  // No .env: use the default
}
const siteUrl = (process.env.PUBLIC_SITE_URL || fileEnv.PUBLIC_SITE_URL || '').trim() || 'https://sonidodj.mx';

export default defineConfig({
  site: siteUrl,
  output: 'server',
  adapter: aws(),
  // sitemap → /sitemap-index.xml (uses `site`); docs/sections/07-seo.md
  integrations: [vue(), sitemap()],
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
});
