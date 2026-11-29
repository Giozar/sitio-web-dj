# Documentación — Sonido DJ

Guía para personas y agentes de IA que trabajen en este sitio. Empieza por la arquitectura y luego abre la sección que vas a tocar.

| Documento | Qué cubre |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, estructura de carpetas, flujo de datos, ciclo de vida de animaciones, 3D, rendimiento, responsivo, accesibilidad, reglas generales |
| [sections/01-intro.md](sections/01-intro.md) | `#inicio`: intro cinematográfica, mascota DJ 3D, placa del nombre, transición con ondas hacia la mezcladora |
| [sections/02-mixer.md](sections/02-mixer.md) | `#servicios`: mezcladora DJ 3D (Three.js) que gira con el scroll, efectos y sonidos |
| [sections/03-about.md](sections/03-about.md) | `#nosotros`: fondo con humo y onda de sonido, datos como ecualizador LED |
| [sections/04-packages.md](sections/04-packages.md) | `#paquetes`: cajas de CD en 3D (CSS), barajeo con scroll, apertura, luces de escenario |
| [sections/05-contact.md](sections/05-contact.md) | `#contacto`: WhatsApp y formulario |
| [sections/06-shell.md](sections/06-shell.md) | Layout, navbar, menú móvil, footer, botón flotante de WhatsApp |
| [sections/07-seo.md](sections/07-seo.md) | SEO: metadatos, Open Graph/X, JSON-LD, sitemap, robots, manifest, iconos, CSP; todo por variables de entorno |

**Regla obligatoria — documentación sincronizada:** todo cambio, agregado o modificación en el sitio se refleja en `docs/` en el mismo trabajo, **solo en el documento que le corresponde**: lo de una sección en su archivo de `docs/sections/`; lo transversal (stack, carpetas, fuentes de datos, ciclo de vida de animaciones, responsivo general, reglas) en `ARCHITECTURE.md`. No dupliques la información en otros documentos; si otro documento la necesita, enlaza al correspondiente. Un cambio sin su documentación no está terminado.

Reglas rápidas (detalle en [ARCHITECTURE.md](ARCHITECTURE.md#reglas-para-agentes)):

- Textos visibles → `src/i18n/strings.ts` (español e inglés con la misma estructura).
- Datos del negocio (nombre, teléfono, WhatsApp, correo, redes, dominio) → `src/config/site.ts` / `.env`.
- Colores, tamaños, espacios → tokens de `src/styles/variables.css`.
- Toda animación pasa por `src/scripts/homeAnimations.js` y debe limpiarse en `astro:before-swap`.
- Verificación: `pnpm astro check` y `pnpm build` (no hay tests ni linter). No levantar `pnpm dev` salvo que la persona lo pida.
