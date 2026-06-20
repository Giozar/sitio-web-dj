# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"Sonido DJ" — a single-page cinematic marketing site for an event-production company (sound, DJ, lighting, video, special effects). Spanish (`es_MX`) is the default audience; the codebase is English-ready via i18n but only the Spanish page is currently built. Requires Node >= 22.12, uses **pnpm**.

## Commands

```sh
pnpm install          # install deps
pnpm dev              # dev server at localhost:4321
pnpm build            # production build to ./dist/
pnpm preview          # serve the built ./dist/ locally
pnpm astro check      # type-check .astro/.ts (no separate lint/test setup exists)
```

There is no test runner, linter, or formatter configured — `astro check` is the only verification step.

## Architecture

Astro 6 static site (no SSR adapter — keep it static) with a single Vue 3 island and GSAP-driven scroll animation. The whole site is one page: `src/pages/index.astro` composes section components inside `MainLayout`.

### Content & i18n — single source of truth
**All user-facing copy lives in `src/i18n/strings.ts`**, keyed by locale (`es` / `en`). Never hardcode display text in components. Every component takes a `lang` prop and resolves strings via `getStrings(lang)`. The `as const` export means `Strings` type is derived from the `es` tree — keep `es` and `en` structurally identical when editing.

i18n routing (`astro.config.mjs`): `defaultLocale: 'es'` with `prefixDefaultLocale: false`, so Spanish is served at `/`. English exists only in `strings.ts` — there is no `src/pages/en/` page yet. To ship English, add `src/pages/en/index.astro` passing `lang="en"`.

### The cinematic intro (the core of the site)
`src/components/home/IntroExperience.astro` renders a tall sticky `#inicio` section with 7 stacked scenes (entrance zoom → welcome → private party → quinceañera → wedding → corporate → brand reveal), plus particle/smoke atmosphere.

`src/scripts/homeAnimations.js` drives **all** animation. It is imported as a `<script>` in `index.astro`. Key conventions to preserve:
- One scrubbed `gsap.timeline` is pinned to `#inicio` (`scrub: 1.2`); each scene occupies `unit = 1/7` of progress. ScrollTrigger goes on the **timeline**, not child tweens.
- Wrapped in `gsap.matchMedia()` for `prefers-reduced-motion` (renders everything visible, skips the timeline) and mobile/desktop breakpoints.
- Use `autoAlpha` (not `opacity`) to avoid ghost clicks; animate transform-only properties for GPU perf.
- Navbar (`#navbar`) and `#floating-whatsapp` are toggled via the timeline's `onUpdate` (appear at ~85% progress); the floating WhatsApp hides at `#contacto` so it never overlaps the inline WhatsApp button.
- `ScrollTrigger.batch('.reveal-on-enter', …)` handles section reveals; `.stat[data-count]` elements get animated counters.
- **Astro View Transitions cleanup is critical**: the `ClientRouter` is active, so the script reverts `matchMedia` and kills all ScrollTriggers on `astro:before-swap` and re-inits on `astro:page-load`. When touching animation init/teardown, keep this lifecycle intact or animations leak across navigations.

### Styling — design tokens
Global CSS only (no Tailwind/CSS modules). `src/styles/variables.css` defines all design tokens as CSS custom properties (neon purple/pink/blue palette, gradients, glows, glass surfaces, `clamp()`-based fluid typography, `--nav-height`). Use these tokens rather than literal values. Loaded order in `MainLayout`: `global.css` then `animations.css`; `variables.css` is imported by `global.css`.

### Layouts & components
- `src/layouts/MainLayout.astro` — `<head>` with full SEO (canonical, hreflang, OpenGraph/Twitter, `LocalBusiness` JSON-LD), hero image preloads, skip link, `ClientRouter`. `Layout.astro` is the unused Astro starter default.
- `src/components/home/*` — page sections. `src/components/ui/*` — reusable bits (Button, ServiceCard, etc.). `src/components/layout/*` — Navbar, Footer, FloatingWhatsApp, and `MobileMenu.vue` (the only Vue island).
- Section anchor IDs are Spanish (`#inicio`, `#servicios`, `#nosotros`, `#paquetes`, `#contacto`) and are referenced by both nav links and ScrollTriggers — renaming one requires updating both.

### Assets
Optimized hero/scene images are AVIF in `public/assets/images/avif/`. Hero assets (`background.avif`, `entrada.avif`) are preloaded and loaded eagerly; do not lazy-load them.

## Bundled skill references

`.agents/skills/` contains gitignored reference guides this project was built against — consult them when relevant: `astro`, `gsap-core` / `gsap-scrolltrigger` / `gsap-timeline` / `gsap-performance` (the animation conventions above come from these), `vue` / `vue-best-practices`, `accessibility`, `seo`, `typescript-advanced-types`. AI-assistant config dirs (`.claude/`, `.agents/`, `.cursor/`, etc.) are intentionally gitignored.
