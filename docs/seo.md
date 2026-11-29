---
const { frontmatter } = Astro.props;

import {
  IconSiteIco48,
  IconSiteIco96,
  IconSiteIco144,
  IconSitePng16,
  IconSitePng32,
  IconSitePng180
} from "../config";
---

<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,minimum-scale=1,initial-scale=1" />
<link rel="sitemap" href="/sitemap-index.xml" />
<link rel="manifest" href="/manifest.json" />

<!-- Etiquetas para preconectar con servidores externos / CDN (opcional) -->
<link rel="preconnect" href="https://cdn.ejemplo.com" />
<link rel="preconnect" href="https://s3.amazonaws.com/tu-bucket-ejemplo" />

<!-- Etiquetas de seguridad y políticas -->
<meta
  http-equiv="Content-Security-Policy"
  content="default-src * 'unsafe-eval' 'unsafe-inline' data:; font-src * data:; object-src 'none'; img-src * data:"
/>
<meta name="Referrer-Policy" content="no-referrer, strict-origin-when-cross-origin" />

<!-- Iconos del sitio -->
<link rel="icon" type="image/x-icon" sizes="48x48" href={IconSiteIco48} />
<link rel="icon" type="image/x-icon" sizes="96x96" href={IconSiteIco96} />
<link rel="icon" type="image/x-icon" sizes="144x144" href={IconSiteIco144} />
<link rel="apple-touch-icon" type="image/x-icon" sizes="48x48" href={IconSiteIco48} />
<link rel="apple-touch-icon" type="image/x-icon" sizes="96x96" href={IconSiteIco96} />
<link rel="apple-touch-icon" type="image/x-icon" sizes="144x144" href={IconSiteIco144} />
<link rel="apple-touch-icon-precomposed" sizes="48x48" type="image/x-icon" href={IconSiteIco48} />
<link rel="apple-touch-icon-precomposed" sizes="96x96" type="image/x-icon" href={IconSiteIco96} />
<link rel="apple-touch-icon-precomposed" sizes="144x144" type="image/x-icon" href={IconSiteIco144} />
<link rel="shortcut icon" type="image/x-icon" sizes="48x48" href={IconSiteIco48} />
<link rel="shortcut icon" type="image/x-icon" sizes="96x96" href={IconSiteIco96} />
<link rel="shortcut icon" type="image/x-icon" sizes="144x144" href={IconSiteIco144} />

<link rel="icon" type="image/png" sizes="16x16" href={IconSitePng16.src} />
<link rel="icon" type="image/png" sizes="32x32" href={IconSitePng32.src} />
<link rel="apple-touch-icon" type="image/png" sizes="180x180" href={IconSitePng180.src} />

<!-- Información general -->
<title>{frontmatter.title}</title>
<meta name="author" content={frontmatter.authorName} />
<meta name="description" content={frontmatter.description} />

<!-- Etiquetas para el nombre del sitio -->
<meta name="apple-mobile-web-app-title" content="Nombre del Sitio" />
<meta name="application-name" content="Nombre del Sitio" />

<!-- Etiqueta para el color del tema de la página -->
<meta name="theme-color" content="#F2F2F2" />
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#F2F2F2" />
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#111827" />
<meta name="keywords" content={frontmatter.keywords} />
<meta name="language" content={frontmatter.language} />
<meta name="robots" content="index, follow" />
<link rel="canonical" href={frontmatter.canonicalUrl.replace(/\/$/, '')} />

<!-- Etiquetas Open Graph para redes sociales -->
<meta property="og:title" content={frontmatter.facebookTitle} />
<meta property="og:description" content={frontmatter.facebookDescription} />
<meta property="og:image" content={frontmatter.facebookImage} />
<meta property="og:url" content={frontmatter.facebookURL.replace(/\/$/, '')} />
<meta property="og:type" content="website" />
<meta property="og:locale" content="es_MX" />
<meta property="og:site_name" content="Nombre del Sitio" />

<!-- Etiquetas Twitter Card para redes sociales -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content={frontmatter.twitterTitle} />
<meta name="twitter:description" content={frontmatter.twitterDescription} />
<meta name="twitter:image" content={frontmatter.twitterImage} />