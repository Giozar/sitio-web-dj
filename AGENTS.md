# AGENTS.md

This file provides guidance to AI coding agents (Claude Code, Codex, Cursor, etc.) when working with code in this repository.

## Project

"Sonido DJ" — a single-page cinematic marketing site for an event-production company (sound, DJ, lighting, video, special effects). Spanish (`es_MX`) is the default audience; the codebase is English-ready via i18n but only the Spanish page is currently built. Requires Node >= 22.22 (developed on Node 26 LTS), uses **pnpm**.

## Documentation

Detailed docs live in `docs/` (Spanish): start with `docs/README.md` (index) and `docs/ARCHITECTURE.md` (stack, data sources, animation lifecycle, 3D, responsive, rules), then read the file for the section you are touching in `docs/sections/` (intro + mascot, mixer, about, packages, contact, shell).

**Mandatory:** every change, addition or modification must be reflected in `docs/` as part of the same task, **only in its own document**: section work → that section's file in `docs/sections/`; cross-cutting changes (stack, folders, data sources, animation lifecycle, global responsive rules, agent rules) → `docs/ARCHITECTURE.md`. Do not duplicate content across documents; link instead. A change without its docs update is not done.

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

Astro 7 static site (no SSR adapter — keep it static) with a single Vue 3 island and GSAP-driven scroll animation. The whole site is one page: `src/pages/index.astro` composes section components inside `MainLayout`.

### Content & i18n — single source of truth
**All user-facing copy lives in `src/i18n/strings.ts`**, keyed by locale (`es` / `en`). Never hardcode display text in components. Every component takes a `lang` prop and resolves strings via `getStrings(lang)`. The `as const` export means `Strings` type is derived from the `es` tree — keep `es` and `en` structurally identical when editing.

i18n routing (`astro.config.mjs`): `defaultLocale: 'es'` with `prefixDefaultLocale: false`, so Spanish is served at `/`. English exists only in `strings.ts` — there is no `src/pages/en/` page yet. To ship English, add `src/pages/en/index.astro` passing `lang="en"`.

### Business data — `src/config/site.ts`
The brand name, site URL, phone, WhatsApp, e-mail and social links live in `src/config/site.ts`. Each value can be overridden with a `PUBLIC_*` variable in `.env` (documented in `.env.example`); a missing or blank variable falls back to the default in that file. Never hardcode these values in components: import `site` (e.g. `site.name`, `site.whatsapp.href`, `site.phone.display`). `strings.ts` uses `site.name` in its copy, the footer copyright year is computed at build time, and `astro.config.mjs` reads `PUBLIC_SITE_URL` for `site` (canonical URL, absolute OG images). Values are read at build time: restart `pnpm dev` / rebuild after editing `.env`.

### The cinematic intro (the core of the site)
`src/components/home/IntroExperience.astro` renders a tall sticky `#inicio` section with 7 stacked scenes (entrance zoom → welcome → private party → quinceañera → wedding → corporate → brand reveal), plus particle/smoke atmosphere.

`src/scripts/homeAnimations.js` drives **all** animation. It is imported as a `<script>` in `index.astro`. Key conventions to preserve:
- One scrubbed `gsap.timeline` is pinned to `#inicio` (`scrub: 1.2`); each scene occupies `unit = 1/7` of progress. ScrollTrigger goes on the **timeline**, not child tweens.
- Wrapped in `gsap.matchMedia()` for `prefers-reduced-motion` (renders everything visible, skips the timeline) and mobile/desktop breakpoints.
- Use `autoAlpha` (not `opacity`) to avoid ghost clicks; animate transform-only properties for GPU perf.
- Navbar (`#navbar`) and `#floating-whatsapp` are toggled via the timeline's `onUpdate` (appear at ~85% progress); the floating WhatsApp hides at `#contacto` so it never overlaps the inline WhatsApp button.
- `ScrollTrigger.batch('.reveal-on-enter', …)` handles section reveals; `.stat[data-count]` elements get animated counters.
- **Astro View Transitions cleanup is critical**: the `ClientRouter` is active, so the script reverts `matchMedia` and kills all ScrollTriggers on `astro:before-swap` and re-inits on `astro:page-load`. When touching animation init/teardown, keep this lifecycle intact or animations leak across navigations.

### The 3D mixer (`#servicios`)
`src/components/home/MixerExperience.astro` replaces the old services card grid: a tall section with a sticky stage where a procedural Three.js DJ mixer makes **one full turn per service** as you scroll, each service with its own atmosphere and an optional DJ sound.
- `src/scripts/mixer/mixerExperience.js` — controller, called from `homeAnimations.js` inside the `matchMedia` callback (not in reduced motion) and cleaned up through its returned function. One scrubbed timeline drives `p` (0 → 7), remapped to a service position `s` (0 → 6) with a resting plateau per service. It also handles the panels, channel ticks and sound toggle.
- `src/scripts/mixer/mixerScene.js` — the scene (mixer built from geometry, no model files), smoke sprites, GPU particles, beams, LED wall, shockwave rings and bloom (desktop only). It is **lazy-loaded** via dynamic `import()` one viewport before the section and only renders while on screen. Per-service effect levels, palettes and tilts live in the `LEVELS` / `PALETTE` / `TILT` tables at the top: edit those to retune a service.
- `src/scripts/mixer/mixerAudio.js` — Web Audio one-shots. Sound is **off by default** and only starts from the toggle click (browsers block audio on scroll). The files are `public/assets/audio/*.m4a`, mapped by index to `services.items`. Sources and licences are in `public/assets/audio/CREDITS.md` (all CC0).
- Progressive enhancement: the markup is a static, readable list; JS adds `.is-enhanced` for the 3D layout. With no JS, reduced motion, no WebGL or a scene error it stays a list.
- The 7 services, the 7 sounds and the 7 rows of each table must stay in the same order.

### The CD-case deck (`#paquetes`)
`src/components/home/PackagesSection.astro` renders each package as a CSS 3D jewel case (cover art on the lid, tracklist of features inside it, disc and CTA in the tray). `src/scripts/packages/packagesCarousel.js` is called from `homeAnimations.js` like the mixer and returns its cleanup.
- A sticky stage with one scrubbed timeline shuffles the deck like cards in hand: the front case swings out sideways and tucks behind. Sideways trackpad scroll and horizontal swipes also move it.
- Clicking the front case opens the lid (hinge on the left; on the top in portrait/mobile). Scrolling away, Escape, "Close" or a click outside closes it. The inside is `inert` while closed.
- The deck itself is flat (`perspective` only); each case is its own `preserve-3d` context, ordered by z-index. Never put `opacity`, `filter` or `overflow` on `.case` or `.case__lid`: they flatten the 3D. Dimming uses the `.case__shade` layer.
- Each CTA pre-fills the contact message with the package name (`packages.interestMessage`).
- Without JS or with reduced motion it is a static row of open cases.

### Styling — design tokens
Global CSS only (no Tailwind/CSS modules). `src/styles/variables.css` defines all design tokens as CSS custom properties (neon purple/pink/blue palette, gradients, glows, glass surfaces, `clamp()`-based fluid typography, `--nav-height`). Use these tokens rather than literal values. Loaded order in `MainLayout`: `global.css` then `animations.css`; `variables.css` is imported by `global.css`.

### Layouts & components
- `src/layouts/MainLayout.astro` — `<head>` via `src/components/seo/SeoHead.astro` (all SEO tags, icons, JSON-LD; configured in `src/config/seo.ts` with `PUBLIC_SEO_*` / `PUBLIC_BUSINESS_*` env vars, see `docs/sections/07-seo.md`), hero image preloads, skip link, `ClientRouter`. `@astrojs/sitemap` + `src/pages/manifest.json.ts` / `robots.txt.ts` generate the sitemap, manifest and robots. `Layout.astro` is the unused Astro starter default.
- `src/components/home/*` — page sections. `src/components/ui/*` — reusable bits (Button, Stat as an EQ channel, Icon). `src/components/layout/*` — Navbar, Footer, FloatingWhatsApp, and `MobileMenu.vue` (the only Vue island).
- Section anchor IDs are Spanish (`#inicio`, `#servicios`, `#nosotros`, `#paquetes`, `#contacto`) and are referenced by both nav links and ScrollTriggers — renaming one requires updating both.

### Assets
Optimized hero/scene images are AVIF in `public/assets/images/avif/`. Hero assets (`background.avif`, `entrada.avif`) are preloaded and loaded eagerly; do not lazy-load them.

## Bundled skill references

Project-scoped skills live in `.agents/skills/` (the cross-agent standard location; not global). The folder is gitignored, so it is local to each machine — `.agents/skills/README.md` lists every skill's source repo and commit so it can be recreated. `.claude/skills` is a symlink to `../.agents/skills` so Claude Code loads the same skills; always add or edit skills in `.agents/skills`, never in `.claude/skills`. Read the matching `SKILL.md` before working in its area:

- **Framework:** `astro`, `vue-best-practices`.
- **Animation:** `gsap-core`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-performance` (the animation conventions above come from these), `gsap-plugins`, `gsap-utils`, `gsap-frameworks`.
- **3D / WebGL (Three.js):** `threejs-fundamentals`, `threejs-loaders`, `threejs-asset-pipeline`, `threejs-interaction`, `threejs-lighting`, `threejs-materials`, `threejs-animation`, `threejs-geometry`, `threejs-textures`, `threejs-shaders`, `threejs-postprocessing`, `threejs-performance`.
- **Interactive 3D patterns (Meng To):** `3d-feature-objects`, `hover-particle-dissolve`, `3d-orbit-inspect-demo`, `webgl-3d-object`, `add-mouse-driven-orbit`, `scroll-scrubbed-object-handoff`, `3d-retina-resolution`, `gradient-border-flashlight`. Several include a `demo/` folder with a working reference.
- **Design quality / anti-"AI look":** `no-ai-design-slop`, `audit-ai-design-slop`, `emil-design-eng`, `web-design-guidelines`.
- **Web quality:** `accessibility`, `seo`, `performance`, `core-web-vitals`.

When adding 3D, integrate it with the existing GSAP/ScrollTrigger setup and the View Transitions lifecycle described above (dispose renderers, geometries and textures on `astro:before-swap`), and respect `prefers-reduced-motion`. AI-assistant config dirs (`.claude/`, `.agents/`, `.cursor/`, etc.) are intentionally gitignored.

<!-- BEGIN AWS Agent Toolkit rules -->
# AWS Guidance

- Where these AWS rules conflict with the project's own instructions, the
  project's instructions take precedence.
- Prefer the AWS MCP Server for AWS interactions — it provides sandboxed
  execution, observability, and audit logging. If unavailable, use the
  AWS CLI directly.
- For any AWS task or question — building, configuring, migrating, debugging,
  or operating a service, writing SDK code, authoring CDK/CloudFormation, or
  answering how a service works — first call `aws___search_documentation` with
  topic `agent_skills` and load the matching skill with `aws___retrieve_skill`.
  Do this even when you believe you know the answer: skills carry current
  service behavior that your training may not. Prefer the skill's guidance over
  general knowledge. Skip it only for work that does not involve AWS.
- When uncertain about specific AWS details (API parameters, permissions,
  limits, error codes), verify against documentation rather than guessing.
  State uncertainty explicitly if you cannot confirm.
- Before reporting a count, a total, or that something does not exist, read
  every page of the results and search every Region and scope where it could
  be. If you could not, say the result is partial and name what you checked.
- To say what a system currently does, read what the runtime uses: the
  completed deployment, the alias or version that is invoked, the template the
  stack is running. A newer stored version, a draft, or a description field is
  not evidence of live behavior.
- Present a cause as confirmed only if data, configuration, or logs you read
  show it. Label anything else as unverified, and say what you would check
  next.
- Before you interpret the records that show a failure, such as error log
  lines, failed executions, or table items, read one of them whole, with
  every field. Don't truncate messages or select fields in your own code
  until you have.
- When an error says a value was undefined, null, empty, or missing, find
  the input, query result, or item that supplied that value. If the account
  shows why it was empty, such as no item matching the key, read that
  before you call the cause unverified.
- When a field in a record you read explains the result, such as an error
  counter, an empty array, a null, or a state value, name the field and its
  exact value in the answer, and say which record it came from.
- When the user asks a specific question or names a suspected cause, confirm
  or rule out each cause they raised, and do not offer alternatives your evidence
  does not support.
- When creating infrastructure, prefer infrastructure-as-code (AWS CDK or
  CloudFormation) over direct CLI commands.
- When working with infrastructure, follow AWS Well-Architected Framework
  principles.
- Do not use em dashes in AWS resource names or descriptions. Use
  hyphens instead.

## Before you conclude

- Before deciding the AWS account can't hold what the request asks for,
  look. List the places it could live, such as S3 buckets, databases, and
  log groups, and read what is there.
- Don't conclude that records are missing from metadata, such as a
  creation date or a stored-bytes count, or from one query that failed or
  came back empty. Read the records another way, across the full time
  range, before reporting them absent.
- A tool's own error is evidence. If a call the answer depends on fails
  with expired or missing credentials or AccessDenied, report that error
  and what it blocks, and don't overrule it with another check. Searching
  other Regions is for finding resources, not for retrying an auth error.
  Retry throttling with backoff before you report it.

## Secret Safety

- MUST load the `aws-secrets-manager` skill first for any secret,
  credential, API key, token, or password task. MUST NOT call
  `secretsmanager get-secret-value` or `batch-get-secret-value`, and MUST
  NOT hit the Secrets Manager Agent daemon directly. MUST use
  `{{resolve:secretsmanager:secret-id:SecretString:json-key}}` with
  `asm-exec` so the secret resolves at runtime without entering context.
<!-- END AWS Agent Toolkit rules -->
