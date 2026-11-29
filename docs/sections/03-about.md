# 03 · Nosotros — `#nosotros`

Texto de presentación y los datos del negocio mostrados como un **ecualizador LED**. El fondo continúa la atmósfera de la mezcladora (humo, ondas) y anticipa las luces de paquetes.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/components/home/AboutSection.astro` | Marcado, fondo (humo, ondas, onda de sonido SVG, fuga de luz), layout |
| `src/components/ui/Stat.astro` | Un dato = un canal de ecualizador (número, barras LED, pico, etiqueta) |
| `src/scripts/homeAnimations.js` | Conteo de números, subida y rebote de barras, parallax del fondo |
| `src/i18n/strings.ts` → `about` | Título, descripción, `channelLabel` ("CH") y `stats` |

## Tecnologías

CSS (degradados, máscaras, `-webkit-box-reflect`), SVG generado en build, GSAP + ScrollTrigger. Sin WebGL.

## Fondo (capas en `.about-section__bg`)

| Capa | Qué es | Editar |
|---|---|---|
| Base | Degradado `--color-black` → violeta → `--color-black` (sin cortes con las secciones vecinas) | `background` de `.about-section` |
| `.about-section__smoke-layer` | 3 nubes de degradado radial que se mueven lento (`about-drift`), se desvanecen a media sección | Colores/opacidad en `.about-section__smoke--1/2/3` |
| `.about-section__wave--1/2` | Elipses tenues arriba: las ondas de la mezcladora llegando | Bordes en esas clases |
| `.about-section__sound` | Onda de sonido SVG que avanza en bucle (`about-flow`, 40 s) | Intensidad `opacity: 0.4`; forma en `wavePath()` (frontmatter) |
| `.about-section__leak` | Brillo azul abajo: luz del escenario de paquetes | Color en el `radial-gradient` |
| `.about-section__stats::before` | Luz de los medidores sobre el "piso" | Degradados del `::before` |

`wavePath(seed)` (frontmatter) suma senos cuyos ciclos dividen el ancho del mosaico (1200), así dos mosaicos seguidos forman un bucle sin cortes.

Parallax (`homeAnimations.js`, bloque "#nosotros"): el humo baja y la onda sube con el scroll.

## Ecualizador (`Stat.astro`)

Props: `value`, `suffix`, `label`, `max`, `channelLabel`, `channel`.

- **Nivel de la barra** = `value / max`, ajustado **hacia abajo** a segmentos enteros (`SEGMENTS = 18`). Así solo un 100 % real enciende el último segmento (98 % queda uno abajo).
- Marcado: `.stat__channel` (CH 01), número (`.stat__value` + `.stat__suffix`), `.stat__meter` con dos barras (`.stat__bar`, estéreo) y `.stat__peak` (línea blanca = valor real), `.stat__label`.
- Cada barra tiene dos capas del mismo degradado VU (azul → morado → rosa → ámbar) recortado en segmentos con `mask`: apagada (`::before`, 10 %) y encendida (`::after`, recortada con `clip-path` según `--fill`).
- Reflejo en el "piso": `-webkit-box-reflect` (no existe en Firefox; ahí simplemente no aparece).

Animación (`homeAnimations.js`, bloque "Stats as EQ channels"):
1. El HTML ya trae el número real y las barras en su nivel (sin JS / movimiento reducido se ve así).
2. Con animación: número a 0 y barras a 0; al entrar (`top 82%`) el número cuenta y las barras suben (`power3.out`, 1.6 s).
3. Después rebotan entre 72 % y 100 % de su nivel (`gsap.utils.random(0.72, 1)`), solo mientras el bloque está en pantalla.

## Cómo editar los datos

En `strings.ts` → `about.stats` (es y en):

```ts
{ value: 50, suffix: '+', label: 'Eventos producidos', max: 60 },
```

- `max` es la escala de la barra: 50 de 60 = 83 %.
- `es` y `en` tienen hoy datos distintos (en: 500+ eventos, 10+ años). Revisa ambos al cambiar.
- Más o menos de 4 datos: la rejilla es `repeat(4, …)` en `.about-section__stats`.

## Responsivo

- `(max-width: 900px)`: una columna (texto arriba, ecualizador abajo).
- `(max-width: 600px)`: canales más compactos; los 4 siguen en una fila.
