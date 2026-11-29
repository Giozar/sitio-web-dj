# 04 · Paquetes — `#paquetes`

Cada paquete es una **caja de CD** en 3D. Al hacer scroll (o deslizar de lado) las cajas se barajan como cartas en la mano; al dar clic en la del frente, la tapa se abre y muestra lo que incluye y el botón de ese paquete. Detrás hay luces de escenario como las de la mezcladora.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/components/home/PackagesSection.astro` | Marcado de las cajas, luces del escenario, navegación, todos los estilos (estático, 3D, responsivo) y el script que rellena el mensaje del formulario |
| `src/scripts/packages/packagesCarousel.js` | Controlador: barajeo con scroll, snap, apertura/cierre, gestos, colores de luces |
| `src/components/ui/Button.astro` | Botón de cada paquete (acepta atributos `data-*`) |
| `src/i18n/strings.ts` → `packages` | Nombres, frases, características, botones y textos de ayuda |
| `src/config/site.ts` → `site.name` | Texto de la parte superior de la portada |

## Tecnologías

CSS 3D (`perspective`, `preserve-3d`, `backface-visibility`), container queries (`cqi`/`cqh`), `@property` (transición de colores), GSAP + ScrollTrigger (scrub + snap). **Sin WebGL**: los botones de dentro son enlaces reales y accesibles.

## Anatomía de una caja (`li.case`)

```
li.case                      (preserve-3d; GSAP le pone x/y/z/rotación/zIndex/--open/--dim)
 ├─ .case__tray              bandeja (z=0): disco (.case__disc) + botón (.case__cta)
 ├─ .case__spine             lomo izquierdo (nombre vertical, colores del paquete)
 ├─ .case__edge              canto derecho
 └─ .case__lid               tapa (bisagra izquierda; arriba en vertical)
     ├─ .case__cover         portada: fila superior (marca · Vol. 0N), aviso "Clic para ver
     │                       el contenido", número grande, nombre, frase, estampa "Más popular",
     │                       brillo de plástico, sombra, botón invisible .case__toggle
     └─ .case__booklet       interior de la tapa: "Incluye" + lista numerada + "Cerrar"
```

- La tapa gira con `--open` (0 → 1): `rotateY(-165deg)` en horizontal, `rotateX(165deg)` en vertical.
- El disco gira mientras la caja está abierta (`case-spin`).
- Colores de portada por paquete: array `ACCENTS` (mismo orden que `packages.items`).

## Barajeo y apertura (`packagesCarousel.js`)

- Timeline con `scrub: 0.7` y `snap` a cada paquete (y a los bordes, para no frenar la salida). `toDeckPosition(p, count)` con meseta corta: `REST = 0.1` por lado.
- `deckPose(k, stacked)`: pose de cada caja según su profundidad `k` en el mazo (abanico: desplazamiento, profundidad, rotaciones).
- La caja que sale se tira hacia un lado y se mete atrás (arco `Math.sin(π·u)`, desplazamiento lateral `95`/`70`).
- `render()`: compone mazo + reparto inicial (las cajas suben al entrar) + apertura (la caja abierta se centra; en vertical se centra bajo la navbar con `openShiftY`) y oscurece las demás (`--dim` → `.case__shade`).
- Abrir: clic en la caja del frente (`.case__toggle`). Una caja de atrás se trae al frente. Cerrar: seguir con el scroll, `Esc`, "Cerrar" o un clic fuera. Lo de dentro está `inert` mientras está cerrada.
- Gestos: scroll horizontal de trackpad mueve el mazo; deslizar de lado en touch cambia de paquete; flechas ←/→ y contador.
- Clases que pone en la sección: `is-enhanced`, `is-live` (luces animadas en pantalla), `is-moving` (oculta el aviso), `has-open`, `has-opened` (el aviso deja de pulsar), y `--stage-a/--stage-b/--entry`.

**Reglas del 3D:**
- El mazo (`.cases__deck`) es plano y solo tiene `perspective`; cada caja es su propio contexto 3D y el orden se da con `z-index`.
- **No pongas `opacity`, `filter` ni `overflow` en `.case` ni en `.case__lid`**, porque aplanan el 3D. Para oscurecer se usa la capa `.case__shade`.

## Aviso "Clic / Toca para ver el contenido"

Etiqueta centrada bajo la fila superior de la portada (`.case__open-hint`, play en SVG). Solo aparece en la caja del frente cerrada y quieta. El contorno respira en rosa hasta que la persona abre una caja por primera vez. El texto cambia según el dispositivo: `openHintClick` (mouse) u `openHintTap` (`hover: none`).

## Luces del escenario (`.cases__lights`)

| Capa | Qué es | Editar |
|---|---|---|
| `.cases__haze` | Bruma de color arriba y al centro | Degradados |
| `.cases__beam` ×5 | Conos de luz que barren lento (`cases-sweep`) | Array `BEAMS` (posición, rango, duración) e intensidad `opacity: 0.26` |
| `.cases__floor` | Brillo del piso que pulsa a 124 BPM | `cases-pulse` |
| `.cases__ring` ×2 | Ondas elípticas en el piso | `cases-wave` |
| `.cases__mote` ×26 | Partículas que suben | Estilos inline del frontmatter |

Los colores siguen al paquete del frente: `setActive` copia `--accent-a/--accent-b` de la caja a `--stage-a/--stage-b` de la sección, que se interpolan suavemente (registradas con `@property`). Las luces se encienden con la entrada (`opacity: var(--entry)`) y se pausan fuera de pantalla.

## Botones de los paquetes

Cada `.case__cta` lleva a `#contact-form` y tiene `data-interest` ("Hola, me interesa el paquete X."). Un script delegado en `PackagesSection.astro` rellena el mensaje del formulario con ese texto si el mensaje está vacío. Funciona también sin animaciones.

## Cómo editar

| Quiero… | Dónde |
|---|---|
| Cambiar textos, características o botón | `strings.ts` → `packages.items` |
| Colores de una portada | `ACCENTS` en `PackagesSection.astro` |
| Tamaño de las cajas | `--case-w` (desktop) y su versión en `@media (orientation: portrait)` |
| Más/menos pausa en cada caja | `REST` en `packagesCarousel.js` |
| Velocidad del snap | `snap.duration` |
| Largo de la sección | `height: calc(var(--count) * 85svh)` (80svh en vertical) |
| Abanico/barajeo | `deckPose()` y el bloque de la caja que sale en `render()` |
| Añadir un paquete | Item en `strings.ts` + color en `ACCENTS` (el resto se adapta) |

## Responsivo

- **Tamaño:** `--case-w` se limita por ancho y por alto, para que la caja abierta siempre quepa. En vertical cuenta 2 alturas de caja, porque la tapa abre hacia arriba.
- **Vertical** (`orientation: portrait`, igual que `STACK_MQ`): la tapa abre hacia arriba, y mientras hay una caja abierta se ocultan el título y las flechas.
- **Celular horizontal** (`max-height: 500px`): sin etiqueta ni texto de ayuda, y cajas escaladas por altura.
- **Lista interior:** se mide también por la altura de la tapa (`container-type: size`, unidades `cqh`), para que 6 características siempre quepan.

## Sin JS o con movimiento reducido

Fila de cajas abiertas (portada, lista y botón) sin 3D. Las luces, las flechas y el botón invisible quedan ocultos.
