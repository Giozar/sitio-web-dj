# Arquitectura

Sitio de una sola página para **Sonido DJ** (producción de eventos: sonido, DJ, iluminación, pantallas, efectos). La experiencia es cinematográfica y guiada por el scroll: cada sección es una "escena" con animación, varias con 3D.

## 1. Stack

| Capa | Tecnología | Uso |
|---|---|---|
| Framework | **Astro 7** (estático, sin SSR) | Páginas y componentes `.astro`; todo se genera en build |
| Isla interactiva | **Vue 3** (`@astrojs/vue`) | Solo `MobileMenu.vue` |
| Animación | **GSAP 3 + ScrollTrigger** | Timelines ligados al scroll (`scrub`), snap, triggers de entrada |
| 3D WebGL | **Three.js 0.187** | Mezcladora DJ (`#servicios`) y mascota DJ (`#inicio`). Geometría procedural, sin modelos externos |
| 3D CSS | Transforms 3D (`perspective`, `preserve-3d`) | Cajas de CD (`#paquetes`) |
| Audio | **Web Audio API** | Sonidos de la mezcladora (archivos `.m4a` CC0) |
| Estilos | CSS global + `<style>` con scope por componente | Tokens en `variables.css`; sin Tailwind |
| Tipografía | Fontsource: Playfair Display (display), Manrope (texto) | |
| Navegación | `ClientRouter` de Astro (View Transitions) | Obliga a limpiar animaciones entre navegaciones |
| SEO | `@astrojs/sitemap` + endpoints `manifest.json` / `robots.txt` | Ver `docs/sections/07-seo.md` |
| Gestor | **pnpm**, Node ≥ 22.22 | |

Comandos: `pnpm dev` (localhost:4321), `pnpm build`, `pnpm preview`, `pnpm astro check` (única verificación; no hay tests ni linter).

## 2. Estructura de carpetas

```
astro.config.mjs          Astro: i18n, `site` (lee PUBLIC_SITE_URL de .env)
.env.example              Plantilla de datos del negocio (copiar a .env)
docs/                     Esta documentación
public/assets/
  images/avif/            Imágenes de la intro (AVIF)
  images/og/og-image.jpg  Imagen para compartir en redes (1200×630)
  audio/*.m4a             Sonidos de la mezcladora + CREDITS.md (licencias CC0)
public/favicon.svg|ico, public/icons/   Iconos de la marca (ver 07-seo.md)
src/
  config/site.ts          Datos del negocio (nombre, teléfono, WhatsApp, correo, redes, URL)
  config/seo.ts           Configuración SEO por categorías (env)
  i18n/strings.ts         TODOS los textos visibles (es / en)
  layouts/MainLayout.astro  <head> (con SeoHead), ClientRouter
  pages/manifest.json.ts  /manifest.json      pages/robots.txt.ts  /robots.txt
  pages/index.astro       Compone la página y carga homeAnimations.js
  components/
    home/                 Una sección por archivo (Intro, Mixer, About, Packages, Contact)
    layout/               Navbar, MobileMenu.vue, Footer, FloatingWhatsApp
    ui/                   Button, Icon, Stat (canal de ecualizador)
    seo/SeoHead.astro     Todas las etiquetas SEO del <head>
  scripts/
    homeAnimations.js     Orquestador único de animaciones (GSAP + matchMedia)
    mascot/               Mascota DJ 3D del inicio (heroMascot.js, mascotScene.js)
    mixer/                Mezcladora 3D (mixerExperience.js, mixerScene.js, mixerAudio.js)
    packages/             Carrusel de CDs (packagesCarousel.js)
  styles/                 variables.css (tokens), global.css, animations.css
```

Archivos sin uso heredados del starter: `src/layouts/Layout.astro`, `src/components/Welcome.astro`.

## 3. Composición de la página

`src/pages/index.astro`:

```
MainLayout
 ├─ Navbar (+ MobileMenu.vue)
 ├─ main#main-content
 │   ├─ IntroExperience   #inicio     → docs/sections/01-intro.md
 │   ├─ MixerExperience   #servicios  → docs/sections/02-mixer.md
 │   ├─ AboutSection      #nosotros   → docs/sections/03-about.md
 │   ├─ PackagesSection   #paquetes   → docs/sections/04-packages.md
 │   └─ ContactSection    #contacto   → docs/sections/05-contact.md
 ├─ Footer
 └─ FloatingWhatsApp
<script> import homeAnimations.js
```

Los IDs de sección están en español y los usan los enlaces del menú y los ScrollTriggers: si renombras uno, actualiza ambos. Los botones de cotizar apuntan a `#contact-form` (el formulario), el enlace "Contacto" del menú a `#contacto`.

## 4. Fuentes de datos (nunca hardcodear)

| Qué | Dónde | Notas |
|---|---|---|
| Textos visibles | `src/i18n/strings.ts` | `getStrings(lang)`. El tipo se deriva de `es`: mantener `es` y `en` con la misma forma. Solo se construye la página en español (`/`); para inglés crear `src/pages/en/index.astro` con `lang="en"` |
| SEO (metadatos, redes, JSON-LD, iconos, CSP) | `src/config/seo.ts` | Variables `PUBLIC_SEO_*` y `PUBLIC_BUSINESS_*`; detalle en `docs/sections/07-seo.md` |
| Datos del negocio | `src/config/site.ts` | Cada valor se puede sobrescribir con `PUBLIC_*` en `.env`; si falta o está vacío usa el valor por defecto. Se lee en build: reiniciar `pnpm dev` tras editar `.env`. Ver tabla en `.env.example` |
| Diseño | `src/styles/variables.css` | Colores (`--color-*`), degradados, glows, tipografía fluida (`--text-*` con `clamp`), espacios (`--space-*`), `--nav-height`, z-index, `--color-whatsapp` |
| Orden de servicios / paquetes | `strings.ts` | Varias tablas dependen del orden (ver cada sección) |

`site` expone: `site.name`, `site.url`, `site.phone.{display,href}`, `site.whatsapp.{number,href}`, `site.email.{address,href}`, `site.social[]`, `site.socialUrls`. `strings.ts` usa `site.name` dentro de sus textos y calcula el año del copyright.

## 5. Ciclo de vida de las animaciones

Todo lo animado se inicia en **`src/scripts/homeAnimations.js`**:

```
initHomeAnimations()
 └─ gsap.matchMedia().add({ reduceMotion, noReduceMotion, isMobile, isDesktop }, ctx => {
      if reduceMotion → todo visible, sin timelines (solo el trigger del WhatsApp flotante)
      ├─ initHeroMascot()          mascota 3D (lazy)            → mascot.cleanup()
      ├─ timeline de la intro (#inicio, scrub 1.2, 7 escenas + outro de ondas)
      ├─ initMixerExperience({ mobile })                         → cleanupMixer()
      ├─ initPackagesCarousel()                                  → cleanupPackages()
      ├─ triggers: navbar opaca, WhatsApp flotante, parallax de #nosotros,
      │            ScrollTrigger.batch('.reveal-on-enter'), contadores + ecualizador
      └─ return cleanup  (se llama al revertir matchMedia)
    })
document 'astro:page-load'   → revert + init
document 'astro:before-swap' → revert + kill de todos los ScrollTriggers
```

Reglas:
- Cada módulo nuevo devuelve una función de limpieza y se llama desde el cleanup del `matchMedia`. Debe matar sus ScrollTriggers, tweens y listeners, y liberar WebGL (`dispose()` + `forceContextLoss()`).
- `ScrollTrigger` va en el **timeline**, no en tweens hijos.
- Usar `autoAlpha` (opacity + visibility) para mostrar/ocultar; animar solo `transform`/`opacity`.
- `isMobile` = `(max-width: 768px), (max-height: 560px) and (pointer: coarse)` → escenas 3D ligeras.

## 6. Patrón de las secciones "sticky" con scroll

Intro, mezcladora y paquetes comparten el mismo patrón:

1. Sección alta (`height: N × svh`) + escenario interno `position: sticky; top: 0; height: 100svh`.
2. Un timeline con `scrub` que anima un proxy `p` de 0 a N.
3. `p` se remapea con mesetas (cada elemento descansa un tramo y transiciona en el resto) → función `toServicePosition` / `toDeckPosition`.
4. Un `render`/`update` aplica el estado (transformaciones, uniforms de shaders, clases).
5. Mejora progresiva: el HTML base es una lista legible; JS añade `.is-enhanced` para el modo animado. Sin JS, con `prefers-reduced-motion`, sin WebGL o con error → se queda la lista.

## 7. 3D: dónde está y cómo funciona

| Elemento | Técnica | Archivos | Carga |
|---|---|---|---|
| Mascota DJ (inicio) | Three.js, geometría procedural + shader del visor LED | `scripts/mascot/*` | `import()` tras `window.load` + `requestIdleCallback`; render solo mientras se ve la escena 1 |
| Mezcladora DJ (servicios) | Three.js: geometría procedural, PMREM, bloom (solo desktop), partículas GPU, sprites de humo, shaders | `scripts/mixer/*` | `import()` una pantalla antes de la sección; render solo en pantalla |
| Cajas de CD (paquetes) | CSS 3D + GSAP | `PackagesSection.astro`, `scripts/packages/*` | Sin WebGL |

Three.js se separa en su propio chunk (compartido por mezcladora y mascota) y nunca se precarga en el HTML. Ambas escenas usan `NeutralToneMapping`, `setAnimationLoop` y `THREE.Timer`, y se liberan por completo en su `dispose()`.

## 8. Rendimiento

- Imágenes del hero (`background.avif`, `entrada.avif`) precargadas y `eager`; el resto `lazy`.
- 3D diferido (ver tabla) y pausado fuera de pantalla; animaciones CSS de luces en pausa fuera de pantalla (`.is-live`).
- Efectos de luz animados solo con `transform`/`opacity` (sin `mix-blend-mode` ni máscaras animadas).
- Audio: no se crea nada hasta el primer gesto del usuario.

## 9. Responsivo

Breakpoints principales (cada sección añade los suyos):

| Consulta | Uso |
|---|---|
| `(max-width: 960px)` | Navbar → menú móvil |
| `(max-width: 900px)` | Nosotros y contacto a una columna |
| `(max-width: 768px)` | Ajustes de móvil en la intro |
| `(orientation: portrait)` | Layout vertical de mezcladora y paquetes (igual que el 3D, que decide por aspecto) |
| `(orientation: portrait) and (max-height: 700px)` | Celulares bajos (iPhone SE ≈ 375×548 visibles) |
| `(max-height: 500/560px) and (orientation: landscape)` | Celular horizontal |

Usar `svh` para alturas de pantalla (barras del navegador móvil). Los inputs del formulario tienen mínimo 16px (evita el zoom de iOS).

## 10. Accesibilidad

- Skip link, foco visible, `aria-*` en controles (sonido, ticks, cajas de CD con `aria-expanded`/`aria-controls`).
- Contenido cerrado de los CDs con `inert`.
- Paneles de la mezcladora con `opacity` (no `visibility`) para que los lectores de pantalla lean todos los servicios.
- Todo lo decorativo (canvas, ondas, luces) con `aria-hidden="true"`.
- `prefers-reduced-motion`: sin timelines, sin 3D, contenido estático completo (`animations.css` anula animaciones CSS).

## 11. Reglas para agentes

0. **Documentación sincronizada (obligatorio):** todo cambio, agregado o modificación se documenta en el mismo trabajo, **solo en su documento**: una sección → su archivo en `docs/sections/`; algo transversal → este archivo. Sin duplicar información entre documentos (enlaza al que corresponde). Un cambio sin documentar no está terminado.
1. Lee la sección correspondiente en `docs/sections/` antes de editar.
2. No hardcodees textos, datos del negocio ni colores (sección 4).
3. Respeta el ciclo de vida (sección 5) y la mejora progresiva (sección 6).
4. Mantén el **orden** de listas paralelas: servicios ↔ sonidos ↔ tablas `LEVELS/ENERGY/PALETTE/TILT`; paquetes ↔ `ACCENTS`.
5. En las cajas de CD no pongas `opacity`, `filter` ni `overflow` en `.case` o `.case__lid` (aplanan el 3D).
6. Verifica con `pnpm astro check` y `pnpm build`. No levantes `pnpm dev` salvo que se pida.
7. No hagas commits sin que se pida; sin líneas de coautoría de Claude.
8. Skills del proyecto en `.agents/skills/` (ver `AGENTS.md`).
9. Pendiente conocido: el formulario de contacto es un **stub** (no envía datos a ningún servicio).
