/**
 * Business data for the whole site: name, contact and social links.
 *
 * Every value can be overridden from `.env` (see `.env.example`); anything not
 * set there falls back to the defaults below. Values are read at build time
 * (static site), so rebuild after changing `.env`.
 *
 * Use this module instead of hardcoding the brand, phone, e-mail or URLs.
 */
const env = import.meta.env;

/** Trimmed env value, or the fallback when it is missing or blank. */
function read(key: string, fallback: string): string {
  const value = env[key];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

const digits = (s: string) => s.replace(/\D/g, '');

// ── Defaults (the values the site had hardcoded) ──
const DEFAULTS = {
  name: 'Sonido DJ',
  url: 'https://sonidodj.mx',
  phone: '+52 (123) 456-7890',
  email: 'info@sonidodj.mx',
  instagram: '#',
  facebook: '#',
};

const name = read('PUBLIC_SITE_NAME', DEFAULTS.name);
const url = read('PUBLIC_SITE_URL', DEFAULTS.url).replace(/\/+$/, '');
const phoneDisplay = read('PUBLIC_PHONE', DEFAULTS.phone);
// WhatsApp number in international format, digits only (e.g. 5215512345678).
// Defaults to the phone's digits.
const whatsapp = digits(read('PUBLIC_WHATSAPP', phoneDisplay));
const email = read('PUBLIC_EMAIL', DEFAULTS.email);

/** Social profiles. A blank value falls back to the default, so write `none`
 *  to hide a network from the footer. */
const social = [
  { id: 'instagram', label: 'Instagram', href: read('PUBLIC_INSTAGRAM_URL', DEFAULTS.instagram) },
  { id: 'facebook', label: 'Facebook', href: read('PUBLIC_FACEBOOK_URL', DEFAULTS.facebook) },
].filter((s) => s.href.toLowerCase() !== 'none') as {
  id: 'instagram' | 'facebook';
  label: string;
  href: string;
}[];

export const site = {
  name,
  url,
  phone: {
    /** As shown to people, e.g. "+52 (123) 456-7890" */
    display: phoneDisplay,
    /** For tel: links, e.g. "tel:+521234567890" */
    href: `tel:+${digits(phoneDisplay)}`,
  },
  whatsapp: {
    number: whatsapp,
    href: `https://wa.me/${whatsapp}`,
  },
  email: {
    address: email,
    href: `mailto:${email}`,
  },
  social,
  /** Real profile URLs only (for schema.org `sameAs`) */
  socialUrls: social.map((s) => s.href).filter((h) => /^https?:\/\//.test(h)),
} as const;

export type Site = typeof site;
