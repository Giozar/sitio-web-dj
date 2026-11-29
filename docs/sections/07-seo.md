# 07 · SEO, iconos y metadatos

Todo lo que buscadores, redes sociales y navegadores leen del sitio: etiquetas del `<head>`, datos estructurados, sitemap, robots, manifest e iconos. Sigue la estructura de la plantilla del proyecto (`docs/seo.md`) y **todo se configura con variables de entorno**.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/config/seo.ts` | Configuración SEO por categorías (lee `.env`, con valores por defecto) |
| `src/components/seo/SeoHead.astro` | Todas las etiquetas del `<head>`, agrupadas como la plantilla |
| `src/layouts/MainLayout.astro` | Usa `<SeoHead>`; acepta `title`, `description`, `ogImage` por página |
| `src/pages/manifest.json.ts` | Genera `/manifest.json` (app instalable) |
| `src/pages/robots.txt.ts` | Genera `/robots.txt` con la ruta del sitemap |
| `astro.config.mjs` | Integración `@astrojs/sitemap` → `/sitemap-index.xml` (usa `site` = `PUBLIC_SITE_URL`) |
| `public/favicon.svg`, `public/favicon.ico`, `public/icons/*` | Iconos (ver abajo) |
| `public/assets/images/og/og-image.jpg` | Imagen para compartir en redes (1200×630) |
| `.env.example` | Bloque "SEO" con todas las variables, por categoría |
| `src/i18n/strings.ts` → `seo` | Título y descripciones por defecto (por idioma) |

## Orden de prioridad de cada valor

1. Prop de la página (`<MainLayout title=… description=… ogImage=…>`).
2. Variable de entorno (solo para el idioma por defecto, español).
3. Texto de `strings.ts` o valor por defecto de `seo.ts`.

Variables vacías = valor por defecto; las etiquetas opcionales (verificaciones, `fb:app_id`, `twitter:site`, preconnect) no se imprimen si están vacías.

## Variables por categoría

| # | Categoría | Variables | Qué generan |
|---|---|---|---|
| 1 | General | `PUBLIC_SEO_TITLE`, `_DESCRIPTION`, `_AUTHOR`, `_KEYWORDS` (lista), `_LANGUAGE`, `_ROBOTS`, `_APP_NAME` | `<title>`, `description`, `author`, `keywords`, `language`, `robots`, `canonical` (sin `/` final), `hreflang`, `application-name`, `apple-mobile-web-app-title` |
| 2 | Tema | `PUBLIC_SEO_THEME_COLOR_LIGHT`, `_DARK`, `PUBLIC_SEO_BACKGROUND_COLOR` | `theme-color` (claro/oscuro), `color-scheme`, colores del manifest |
| 3 | Open Graph | `PUBLIC_SEO_OG_TITLE`, `_DESCRIPTION`, `_IMAGE`, `_IMAGE_ALT`, `PUBLIC_SEO_LOCALE`, `PUBLIC_SEO_FACEBOOK_APP_ID` | `og:*` (URL e imagen absolutas, tamaño 1200×630 si es la imagen por defecto) |
| 4 | X / Twitter | `PUBLIC_SEO_TWITTER_CARD`, `_TITLE`, `_DESCRIPTION`, `_IMAGE`, `_SITE` | `twitter:*` (si faltan, usan los de Open Graph) |
| 5 | Iconos | `PUBLIC_SEO_ICON_SVG`, `_ICO`, `_PNG16`, `_PNG32`, `_APPLE`, `_192`, `_512`, `_MASKABLE` | `<link rel="icon">`, `apple-touch-icon`, iconos del manifest, `logo` del JSON-LD |
| 6 | Rendimiento | `PUBLIC_SEO_PRECONNECT` (lista) | `<link rel="preconnect">` |
| 7 | Seguridad | `PUBLIC_SEO_CSP`, `PUBLIC_SEO_REFERRER` | `Content-Security-Policy` (solo en build de producción), `<meta name="referrer">` |
| 8 | Verificación | `PUBLIC_SEO_GOOGLE_VERIFICATION`, `_BING_`, `_YANDEX_`, `_FACEBOOK_DOMAIN_VERIFICATION` | Metas de verificación de Search Console, Bing, etc. |
| 9 | Negocio local | `PUBLIC_BUSINESS_TYPE`, `_DESCRIPTION`, `_PRICE_RANGE`, `_STREET`, `_CITY`, `_REGION`, `_POSTAL_CODE`, `_COUNTRY`, `_AREA_SERVED` (lista), `_LATITUDE`, `_LONGITUDE`, `_OPENING_HOURS` (lista), `_SERVICES` (lista) | JSON-LD `EntertainmentBusiness` |

Los datos del negocio (nombre, URL, teléfono, correo, redes) siguen en `src/config/site.ts` (`PUBLIC_SITE_*`, `PUBLIC_PHONE`…) y el SEO los reutiliza.

## Datos estructurados (JSON-LD)

`SeoHead.astro` imprime un `@graph` con:
- **`EntertainmentBusiness`** (tipo configurable): nombre, descripción, URL, teléfono, correo, imagen, logo, rango de precio, dirección, coordenadas, zona de servicio, horario, redes (`sameAs`) y catálogo de servicios.
- **`WebSite`**: URL, nombre, idioma, enlazado al negocio por `@id`.

Para el posicionamiento local lo más valioso es llenar ciudad, región, zona de servicio (`PUBLIC_BUSINESS_AREA_SERVED`) y redes reales. Valídalo en el [Rich Results Test](https://search.google.com/test/rich-results) una vez publicado.

## Seguridad (CSP)

Política por defecto (solo en producción; en `pnpm dev` no se aplica porque bloquearía la recarga en caliente):

```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self';
worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'
```

- `'unsafe-inline'` es necesario por los scripts/estilos en línea de Astro y el JSON-LD.
- **Si agregas un servicio externo** (formulario tipo Formspree, analytics, mapas, fuentes de un CDN) añade su dominio a la directiva que corresponda (`form-action`, `connect-src`, `script-src`, `img-src`…) en `PUBLIC_SEO_CSP`, o el navegador lo bloqueará.
- `PUBLIC_SEO_CSP=none` desactiva la etiqueta.
- Encabezados que una `<meta>` no puede poner (`frame-ancestors`, HSTS, `X-Content-Type-Options`) se configuran en el hosting.

## Iconos e imagen para compartir

- `public/favicon.svg`: ícono original de la marca (vinilo neón con el degradado del sitio). Es la fuente de todos los demás.
- Generados a partir del SVG: `favicon.ico` (16/32/48), `icons/favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (con margen de seguridad para Android).
- `og-image.jpg`: el salón de la intro oscurecido con el ícono, 1200×630 en JPG (las redes no muestran AVIF/WebP). No lleva texto, así que no depende del nombre configurado.

Para regenerarlos tras cambiar el SVG: con `sharp` (ya está en `node_modules/.pnpm/sharp@*`) exporta cada tamaño, o usa cualquier generador de favicons, y conserva las mismas rutas (o cambia las variables `PUBLIC_SEO_ICON_*`).

## Sitemap y robots

- `@astrojs/sitemap` genera `sitemap-index.xml` + `sitemap-0.xml` con todas las páginas en el dominio de `PUBLIC_SITE_URL`.
- `robots.txt` permite todo y apunta al sitemap. Si `PUBLIC_SEO_ROBOTS` contiene `noindex` (útil para un sitio de pruebas), robots bloquea todo.
- Tras publicar: registra el sitio en Google Search Console (pega el token en `PUBLIC_SEO_GOOGLE_VERIFICATION`) y envía `https://<dominio>/sitemap-index.xml`.

## Añadir una página nueva

Usa `MainLayout` y pasa sus propios `title`/`description`/`ogImage`; el canonical, Open Graph, Twitter y el sitemap se generan solos.
