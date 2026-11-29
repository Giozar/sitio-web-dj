# 01 · Intro cinematográfica — `#inicio`

Primera pantalla: un recorrido de 7 escenas controlado por el scroll, con la mascota DJ 3D, la placa con el nombre y un cierre con ondas que funde la intro con la mezcladora.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/components/home/IntroExperience.astro` | Marcado y estilos de las escenas, mascota (canvas), placa del nombre, capa de ondas (outro) y fallback de movimiento reducido |
| `src/scripts/homeAnimations.js` | Timeline principal de la intro + outro + control de la mascota |
| `src/scripts/mascot/heroMascot.js` | Carga diferida de la mascota y arranque/parada del render |
| `src/scripts/mascot/mascotScene.js` | La mascota en Three.js |
| `src/i18n/strings.ts` → `scene.s1…s7` | Textos de cada escena |
| `src/config/site.ts` → `site.name` | Nombre de la placa y de "Sonido DJ" de la escena 7 |
| `public/assets/images/avif/*.avif` | Fondo del salón, entrada y fotos de personas |

## Tecnologías

Astro (marcado), CSS (capas, sombras de contraste), GSAP + ScrollTrigger (timeline con `scrub`), Three.js (mascota), WebGL shader (visor LED).

## Estructura y escenas

`.scroll-experience` mide `700vh`; dentro, `.scroll-experience__sticky` (100svh) contiene todas las capas apiladas por `z-index` (tokens `--z-*`):

| Capa | Elemento |
|---|---|
| Fondo | `.scene-background` (salón) + `.scene-bg-overlay` |
| Atmósfera | `.scene-particles` (partículas y humo CSS) |
| Outro | `.scene-outro` (vacío negro + anillos) |
| Entrada | `.scene--entrance` (imagen de la puerta) |
| Personas | `.scene--people` (s3–s6) |
| Textos | `.scene-content--s1…s7` |

El timeline (`homeAnimations.js`, `scrub: 1.2`) divide el progreso en `unit = 1/7`:

| Etiqueta | Escena |
|---|---|
| `entrance` (0) | Zoom a la puerta, se desvanece el texto inicial |
| `welcome` (1u) | Bienvenida |
| `private-party` (2u) | Fiesta privada (texto izquierda) |
| `quinceanera` (3u) | Quinceañera (texto derecha) |
| `wedding` (4u) | Boda (texto izquierda) |
| `corporate` (5u) | Corporativo (texto arriba) |
| `brand` (6u) | "Sonido DJ" + botones (cotizar → `#contact-form`, servicios → `#servicios`) |
| `outro` (6.0u) | Ondas + vacío negro (ver abajo) |

En `onUpdate` del timeline: navbar y WhatsApp flotante aparecen al 85 %, la escena 7 recibe clics desde el 87 %, la mascota solo renderiza con progreso < 10 %.

## Botón "Saltar la intro"

Flecha circular debajo del título inicial (`button.scene-skip`, etiqueta accesible `strings.scene.s1.skip`). Al tocarla, la página baja sola hasta la escena de marca, donde "Sonido DJ" ya se ve y aparece la navbar.

- Lógica en `homeAnimations.js` (`onSkip`): calcula el scroll del punto `SKIP_TO = unit * 6.5` dentro del timeline (`st.start + (SKIP_TO / tl.duration()) * (st.end - st.start)`) y lo recorre con **GSAP ScrollToPlugin** (`duration: 2.2`, `power2.inOut`).
- `autoKill: true`: si la persona hace scroll durante el recorrido, se detiene y le devuelve el control.
- Durante el recorrido desactiva temporalmente `scroll-behavior: smooth` del `<html>` (si no, choca con el `scrollTo` por cuadro) y lo restaura al terminar o al interrumpirse.
- Se desvanece junto con la escena 1. Necesita `pointer-events: auto` porque `.scene-content` los desactiva.

Editar: destino → `SKIP_TO`; velocidad → `duration`; tamaño y estilo → `.scene-skip` en `IntroExperience.astro` (con versiones para pantallas bajas y celular horizontal); la animación de la flecha → `scene-skip-bob`.

### Editar una escena

- Texto → `strings.ts` (`scene.sN`).
- Imagen → `IntroExperience.astro` (rutas AVIF) y tamaño en `.scene-people-img--sN`.
- Tiempos → bloque de la escena en `homeAnimations.js` (posiciones relativas a su etiqueta, en fracciones de `unit`).
- Contraste del texto → `.scene-content--sN::before` (degradado radial oscuro que sigue al texto).

## Outro: ondas hacia la mezcladora

Marcado: `.scene-outro` con `.scene-outro__void` (círculo de borde suave en `--color-black`) y 4 `.scene-outro__ring` (elipses neón morado/rosa).
Animación (`homeAnimations.js`, bloque "Outro"): los anillos se expanden escalonados desde la etiqueta `outro` (6.0u, separación `i * 0.08`) y el vacío crece hasta cubrir todo hacia ~6.55u. Así, cuando la sección siguiente se superpone (`#servicios` tiene `margin-top: -20svh`), el borde que entra ya es negro y no hay corte visible.

Si cambias el `margin-top` negativo de la mezcladora, ajusta el inicio del outro para que el vacío termine antes del solapamiento.

## Mascota DJ 3D (personaje original)

Robot DJ: casco redondeado, visor LED, audífonos con vinilo girando en un auricular, micrófono de diadema y rejilla de bocina como boca. Paleta del sitio.

**Carga** (`heroMascot.js`): sin WebGL no hace nada (el canvas queda oculto). Tras `window.load` + `requestIdleCallback` importa `mascotScene.js`, añade `.is-ready` al canvas (aparece con fundido) y arranca. `setActive(bool)` lo llama el timeline para pausar fuera de la escena 1. `cleanup()` libera todo.

**Escena** (`mascotScene.js`, `createMascotScene(canvas)` → `{ start, stop, dispose }`):

| Parte | Cómo está hecha |
|---|---|
| Casco | `RoundedBoxGeometry(1.5, 1.42, 1.36, 6, 0.48)`, `MeshStandardMaterial` violeta metálico |
| Visor | Segmento de `CylinderGeometry` con `ShaderMaterial` (`visorFragment`): matriz LED 30×9 con ojos que parpadean (`uBlink`), miran al puntero (`uLook`) y se convierten en ecualizador (`uMix`) 3 s de cada 9 |
| Marco del visor | Dos `TorusGeometry` parciales |
| Boca | 3 ranuras emisivas que siguen la curva del casco y pulsan con el bajo |
| Audífonos | Diadema (`TorusGeometry` media vuelta) + franja emisiva, copas (`CylinderGeometry`), almohadillas, aros; vinilo con textura de canvas (`makeVinylTexture`) que gira |
| Micrófono | `TubeGeometry` sobre una curva Catmull-Rom + punta emisiva |
| Halo | `Sprite` aditivo con textura radial (`makeGlowTexture`) |
| Luces | Hemisférica, direccional, dos puntuales de borde (morado y rosa) |

Animación por cuadro (`frame()`): giro continuo (`spin += dt * 0.75`), cabeceo a 124 BPM (`BPM`), inclinación hacia el puntero, parpadeo aleatorio, modo ecualizador, vinilo girando, brillo de micrófono/boca/halo con el "kick".

**Dónde editar:**
- Colores → objeto `C` al inicio de `mascotScene.js` (comentado con el token CSS equivalente).
- Velocidad de giro → `spin += dt * 0.75`. Ritmo → `BPM`.
- Ojos/ecualizador → `visorFragment` (posición de ojos `9.5` / `20.5`, alto `h`, columnas `cells`).
- Tamaño en pantalla → `.scene-mascot` en `IntroExperience.astro` (`clamp(120px, 22vh, 230px)`, con versiones para pantallas bajas).

## Placa del nombre

Debajo de la mascota: `p.scene-brand` con `site.name`.
- `.scene-brand__text`: letras casi blancas vistas a través de una rejilla de puntos LED (máscara `radial-gradient` de 2.5px).
- `.scene-brand__glow`: copia desenfocada con el degradado de marca que late a 124 BPM (`scene-brand-beat`, 0.968s).
- `.scene-brand__eq`: mini ecualizadores (3 barras por lado, `scene-brand-eq`).
- `.scene-brand::before`: halo oscuro sin bordes para separarla del fondo neón.
- Entrada: `scene-brand-in` (letras que se juntan y enfocan).

Editar: tamaño en `font-size` de `.scene-brand`; tamaño de puntos en la máscara de `.scene-brand__text`; contraste en el halo `::before`.

## Responsivo

- `(max-width: 768px)`: textos laterales pasan a una banda inferior, imágenes más grandes.
- `(max-width: 768px) and (orientation: portrait)`: personas elevadas para no quedar bajo el texto.
- `(orientation: portrait) and (max-height: 700px)`: celulares bajos, títulos más chicos.
- `(max-height: 500px) and (orientation: landscape)`: celular horizontal, todo escalado por altura.

## Movimiento reducido

`.scroll-experience__sticky` se oculta y se muestra `.reduced-motion-content` (imagen fija, título, texto y botones). La mascota no se carga.
