# Sonido DJ

Sitio web estático de marketing para **Sonido DJ** (producción de eventos: sonido, DJ, iluminación, video y efectos especiales), construido con **Astro 7**, **Vue 3** (isla interactiva para el menú móvil) y **GSAP + ScrollTrigger**.

## Requisitos

- **Node.js** `>= 22.22.0` (recomendado **Node 26 LTS**)
- **pnpm**

## Comandos

| Comando | Descripción |
| :--- | :--- |
| `pnpm install` | Instala dependencias |
| `pnpm dev` | Inicia el servidor de desarrollo en `http://localhost:4321` |
| `pnpm astro check` | Verificación de tipos en archivos `.astro` y `.ts` |
| `pnpm build` | Genera la compilación estática de producción en `./dist/` |
| `pnpm preview` | Sirve `./dist/` localmente para vista previa |

## Estructura del proyecto

```text
/
├── public/                 # Assets estáticos (imágenes AVIF, favicon, etc.)
├── src/
│   ├── components/
│   │   ├── home/           # Secciones de la página principal (intro, servicios, paquetes, etc.)
│   │   ├── layout/         # Navbar, Footer, FloatingWhatsApp y MobileMenu.vue
│   │   └── ui/             # Componentes reutilizables (Button, Icon, PackageCard, ServiceCard)
│   ├── i18n/               # Textos centralizados por idioma (es / en) en strings.ts
│   ├── layouts/            # MainLayout.astro (SEO, JSON-LD, preloads, ClientRouter)
│   ├── pages/              # Rutas (index.astro)
│   ├── scripts/            # Animaciones GSAP + ScrollTrigger (homeAnimations.js)
│   └── styles/             # Tokens CSS (variables.css), estilos globales y animaciones
├── astro.config.mjs        # Configuración de Astro, integración Vue e i18n
└── tsconfig.json           # Configuración estricta de TypeScript (astro/tsconfigs/strict)
```

## Notas técnicas

- **i18n:** El idioma por defecto es español (`es`, servido en `/`). Todos los textos visibles viven en `src/i18n/strings.ts`.
- **Verificación de tipos:** `astro check` utiliza TypeScript 6 (`typescript@^6`) y `@astrojs/check` instalados como `devDependencies`.
