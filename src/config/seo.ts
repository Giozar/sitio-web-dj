/**
 * SEO configuration, grouped by category. Every value can be overridden with a
 * `PUBLIC_SEO_*` (or `PUBLIC_BUSINESS_*`) variable in `.env` — see the SEO
 * block of `.env.example`. Missing or blank variables use the defaults below.
 *
 * Titles and descriptions default to the localized copy in `strings.ts`
 * (`seo.*`); the env overrides apply to the default locale (Spanish), which is
 * the only page built today.
 *
 * Consumed by `src/components/seo/SeoHead.astro`, `src/pages/manifest.json.ts`
 * and `src/pages/robots.txt.ts`. Documentation: docs/sections/07-seo.md.
 */
import { site } from './site';

const env = import.meta.env;

/** Trimmed env value, or the fallback when it is missing or blank. */
function read(key: string, fallback: string): string {
  const value = env[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

/** Comma-separated env value → array (empty entries dropped). */
function readList(key: string, fallback: string[]): string[] {
  const raw = read(key, '');
  if (!raw) return fallback;
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Optional value: '' when not set (the tag is then omitted). */
const optional = (key: string) => read(key, '');

/** Absolute URL on the site's domain for a path (or an already absolute URL). */
export const absolute = (pathOrUrl: string) => new URL(pathOrUrl, `${site.url}/`).href;

// ── 1. General ──────────────────────────────────────────────────────────────
const general = {
  /** Overrides strings.seo.title for the Spanish page ('' = use strings) */
  title: optional('PUBLIC_SEO_TITLE'),
  /** Overrides strings.seo.description ('' = use strings) */
  description: optional('PUBLIC_SEO_DESCRIPTION'),
  author: read('PUBLIC_SEO_AUTHOR', site.name),
  keywords: readList('PUBLIC_SEO_KEYWORDS', [
    'DJ para eventos',
    'sonido para eventos',
    'iluminación para eventos',
    'renta de audio e iluminación',
    'DJ para bodas',
    'DJ para XV años',
    'quinceañeras',
    'fiestas privadas',
    'eventos corporativos',
    'pantallas LED',
    'efectos especiales para eventos',
    'producción de eventos',
  ]),
  /** BCP 47 language tag */
  language: read('PUBLIC_SEO_LANGUAGE', 'es-MX'),
  robots: read('PUBLIC_SEO_ROBOTS', 'index, follow, max-image-preview:large, max-snippet:-1'),
  /** Name shown when the site is installed / pinned (apple + application-name) */
  appName: read('PUBLIC_SEO_APP_NAME', site.name),
};

// ── 2. Theme / browser UI ───────────────────────────────────────────────────
const theme = {
  /** The site is dark in both schemes, so both default to --color-black */
  colorLight: read('PUBLIC_SEO_THEME_COLOR_LIGHT', '#030007'),
  colorDark: read('PUBLIC_SEO_THEME_COLOR_DARK', '#030007'),
  /** Splash background of the installed app (manifest) */
  background: read('PUBLIC_SEO_BACKGROUND_COLOR', '#030007'),
};

// ── 3. Social: Open Graph (Facebook, WhatsApp, LinkedIn…) ──────────────────
const DEFAULT_SHARE_IMAGE = '/assets/images/og/og-image.jpg';
const openGraph = {
  title: optional('PUBLIC_SEO_OG_TITLE'), // '' = page title
  description: optional('PUBLIC_SEO_OG_DESCRIPTION'), // '' = page description
  image: absolute(read('PUBLIC_SEO_OG_IMAGE', DEFAULT_SHARE_IMAGE)),
  imageAlt: read('PUBLIC_SEO_OG_IMAGE_ALT', `${site.name}: sonido, iluminación y producción de eventos`),
  /** Only declared for the default image, whose size is known */
  imageWidth: read('PUBLIC_SEO_OG_IMAGE', '') ? '' : '1200',
  imageHeight: read('PUBLIC_SEO_OG_IMAGE', '') ? '' : '630',
  locale: read('PUBLIC_SEO_LOCALE', 'es_MX'),
  type: 'website',
  /** Facebook App ID (optional, for Facebook Insights) */
  facebookAppId: optional('PUBLIC_SEO_FACEBOOK_APP_ID'),
};

// ── 4. Social: X / Twitter cards ────────────────────────────────────────────
const twitter = {
  card: read('PUBLIC_SEO_TWITTER_CARD', 'summary_large_image'),
  title: optional('PUBLIC_SEO_TWITTER_TITLE'), // '' = Open Graph title
  description: optional('PUBLIC_SEO_TWITTER_DESCRIPTION'), // '' = OG description
  image: absolute(read('PUBLIC_SEO_TWITTER_IMAGE', read('PUBLIC_SEO_OG_IMAGE', DEFAULT_SHARE_IMAGE))),
  /** @handle of the site's account (optional) */
  site: optional('PUBLIC_SEO_TWITTER_SITE'),
};

// ── 5. Icons ────────────────────────────────────────────────────────────────
const icons = {
  svg: read('PUBLIC_SEO_ICON_SVG', '/favicon.svg'),
  ico: read('PUBLIC_SEO_ICON_ICO', '/favicon.ico'), // 16 + 32 + 48 inside
  png16: read('PUBLIC_SEO_ICON_PNG16', '/icons/favicon-16.png'),
  png32: read('PUBLIC_SEO_ICON_PNG32', '/icons/favicon-32.png'),
  appleTouch: read('PUBLIC_SEO_ICON_APPLE', '/icons/apple-touch-icon.png'), // 180×180
  png192: read('PUBLIC_SEO_ICON_192', '/icons/icon-192.png'),
  png512: read('PUBLIC_SEO_ICON_512', '/icons/icon-512.png'),
  maskable: read('PUBLIC_SEO_ICON_MASKABLE', '/icons/icon-maskable-512.png'),
};

// ── 6. Performance hints ────────────────────────────────────────────────────
const performance = {
  /** External origins to preconnect to (e.g. a CDN). None needed today:
   *  fonts and assets are self-hosted. */
  preconnect: readList('PUBLIC_SEO_PRECONNECT', []),
};

// ── 7. Security & policies ──────────────────────────────────────────────────
const security = {
  /** Content-Security-Policy (production builds only; dev needs HMR).
   *  'unsafe-inline' is required by Astro's inline scripts/styles and the
   *  JSON-LD. Add domains here if you load third-party content (e.g. a form
   *  service in form-action/connect-src). `none` disables the tag. */
  csp: read(
    'PUBLIC_SEO_CSP',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "media-src 'self' blob:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  ),
  referrer: read('PUBLIC_SEO_REFERRER', 'strict-origin-when-cross-origin'),
};

// ── 8. Search engine verification (tags only emitted when set) ─────────────
const verification = {
  google: optional('PUBLIC_SEO_GOOGLE_VERIFICATION'),
  bing: optional('PUBLIC_SEO_BING_VERIFICATION'),
  yandex: optional('PUBLIC_SEO_YANDEX_VERIFICATION'),
  facebookDomain: optional('PUBLIC_SEO_FACEBOOK_DOMAIN_VERIFICATION'),
};

// ── 9. Local business (schema.org LocalBusiness) ────────────────────────────
const business = {
  type: read('PUBLIC_BUSINESS_TYPE', 'EntertainmentBusiness'),
  description: read(
    'PUBLIC_BUSINESS_DESCRIPTION',
    'Producción de eventos profesionales: sonido, iluminación, DJ, pantallas LED, video y efectos especiales para quinceañeras, bodas, fiestas privadas y eventos corporativos.',
  ),
  priceRange: read('PUBLIC_BUSINESS_PRICE_RANGE', '$$'),
  street: optional('PUBLIC_BUSINESS_STREET'),
  city: optional('PUBLIC_BUSINESS_CITY'),
  region: optional('PUBLIC_BUSINESS_REGION'),
  postalCode: optional('PUBLIC_BUSINESS_POSTAL_CODE'),
  country: read('PUBLIC_BUSINESS_COUNTRY', 'MX'),
  /** Cities / states you serve, comma-separated (helps local search) */
  areaServed: readList('PUBLIC_BUSINESS_AREA_SERVED', []),
  latitude: optional('PUBLIC_BUSINESS_LATITUDE'),
  longitude: optional('PUBLIC_BUSINESS_LONGITUDE'),
  /** schema.org openingHours, comma-separated, e.g. "Mo-Fr 09:00-19:00, Sa 10:00-14:00" */
  openingHours: readList('PUBLIC_BUSINESS_OPENING_HOURS', []),
  services: readList('PUBLIC_BUSINESS_SERVICES', [
    'Sonido profesional y DJ',
    'Iluminación ambiental',
    'Iluminación de pista',
    'Pantallas LED y video',
    'Efectos especiales',
    'Diseño de ambiente',
    'Producción técnica integral',
  ]),
};

export const seo = {
  general,
  theme,
  openGraph,
  twitter,
  icons,
  performance,
  security,
  verification,
  business,
} as const;

export type Seo = typeof seo;
