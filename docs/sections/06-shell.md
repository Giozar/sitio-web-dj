# 06 · Estructura común: layout, navbar, footer, WhatsApp flotante

## Archivos

| Archivo | Contenido |
|---|---|
| `src/layouts/MainLayout.astro` | `<head>` (incluye `<SeoHead>`), precarga del hero, skip link, `ClientRouter` |
| `src/components/layout/Navbar.astro` | Barra fija: marca, enlaces, botón de cotizar |
| `src/components/layout/MobileMenu.vue` | Menú móvil (única isla Vue, `client:*`) |
| `src/components/layout/Footer.astro` | Marca, enlaces, teléfono, correo, redes |
| `src/components/layout/FloatingWhatsApp.astro` | Botón flotante de WhatsApp |
| `src/config/site.ts` | Datos que usan todos los anteriores |
| `astro.config.mjs` | `site` (dominio) desde `PUBLIC_SITE_URL` |

## MainLayout

Envuelve cada página: incluye `<SeoHead>` (todas las etiquetas SEO, iconos y JSON-LD; ver [07-seo.md](07-seo.md)), precarga las imágenes del hero, el skip link y el `ClientRouter`. Props opcionales por página: `title`, `description`, `ogImage`.

## Navbar

- Oculta al inicio. La intro la muestra al 85 % del recorrido (`is-visible`), y se vuelve más opaca al llegar a `#servicios` (`is-opaque`).
- `(max-width: 960px)`: se ocultan los enlaces y el botón, y aparece el menú móvil. Con menos ancho no caben la marca, los 4 enlaces y el botón.
- La marca usa `t.nav.brand` (= `site.name`), y el botón va a `#contact-form`.

## Menú móvil (`MobileMenu.vue`)

`<script setup>` con `isOpen`. Recibe los enlaces, el texto y el destino del botón (`ctaHref="#contact-form"`) y las etiquetas de abrir/cerrar. Se cierra con `Esc` o al elegir un enlace.

## Footer

- Marca y frase (`strings.footer`). Los enlaces usan `navHrefs` + `strings.footer.nav`.
- Contacto: `site.phone` y `site.email`.
- Redes: `site.social`. Cada una sale de `PUBLIC_INSTAGRAM_URL` / `PUBLIC_FACEBOOK_URL`; con `none` se oculta.
- Copyright: `strings.footer.copyright`, con el año calculado en el build.
- **Crédito del desarrollador** (abajo, a la derecha; centrado en móvil): "{`strings.footer.developedBy`} {nombre}", con datos de `site.developer`:
  - `PUBLIC_DEV_NAME` (por defecto vacío → se muestra el correo). Con `none` se oculta el crédito.
  - `PUBLIC_DEV_URL`: si existe, el nombre enlaza ahí (pestaña nueva).
  - `PUBLIC_DEV_EMAIL` (por defecto `dev@sonidodj.mx`): se muestra si no hay nombre, y es el enlace (`mailto:`) si no hay URL.
  - Sin URL ni correo, el nombre es texto plano.
  - Estilo: `.footer__dev*` (subrayado neón al pasar el mouse).

## WhatsApp flotante

- Círculo violeta oscuro con el ícono y el anillo en verde neón, y un pulso que se expande (`fab-pulse`).
- Aparece junto con la navbar (85 % de la intro) y se oculta en `#contacto`, donde ya está el botón de WhatsApp en línea.
- Enlace: `site.whatsapp.href`.

## Cambiar datos del negocio

Copia `.env.example` a `.env` y edita:

```
PUBLIC_SITE_NAME, PUBLIC_SITE_URL, PUBLIC_PHONE, PUBLIC_WHATSAPP,
PUBLIC_EMAIL, PUBLIC_INSTAGRAM_URL, PUBLIC_FACEBOOK_URL,
PUBLIC_DEV_NAME, PUBLIC_DEV_URL, PUBLIC_DEV_EMAIL
```

Lo que falte o esté vacío toma el valor por defecto de `src/config/site.ts`. Después reinicia `pnpm dev` o vuelve a compilar.
