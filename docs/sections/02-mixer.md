# 02 · Mezcladora DJ 3D — `#servicios`

Una mezcladora DJ hecha en Three.js gira una vuelta completa por cada servicio al hacer scroll. Cada servicio tiene su propia atmósfera (humo, partículas de luz, haces, muro LED, ondas) y un sonido opcional.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/components/home/MixerExperience.astro` | Marcado (lista de servicios, botón de sonido, ticks) y estilos (lista estática y modo `.is-enhanced`) |
| `src/scripts/mixer/mixerExperience.js` | Controlador: timeline de scroll, paneles, ticks, sonido, carga diferida del 3D |
| `src/scripts/mixer/mixerScene.js` | Escena Three.js completa |
| `src/scripts/mixer/mixerAudio.js` | Motor de audio (Web Audio) |
| `public/assets/audio/*.m4a` + `CREDITS.md` | Sonidos (CC0) y sus créditos |
| `src/i18n/strings.ts` → `services` | Título, servicios (`items`), textos del botón de sonido |

## Tecnologías

Three.js (WebGL2), shaders GLSL, `EffectComposer` + `UnrealBloomPass` (solo desktop), GSAP + ScrollTrigger, Web Audio API, `localStorage` (preferencia de sonido).

## Cómo funciona

1. `homeAnimations.js` llama `initMixerExperience({ mobile })` (no en movimiento reducido) y guarda la limpieza.
2. Añade `.is-enhanced` → la sección mide `--services × 110svh` (`× 100svh` en vertical) y el escenario queda sticky.
3. Timeline `scrub: 1`: `p` 0 → 7. `toServicePosition(p, count)` → `s` 0 → 6 con meseta: cada servicio descansa el primer y último 30 % de su tramo y gira en el 40 % central.
4. `update(p)`: `scene.setProgress(s)`, paneles (`opacity` + `y`), ticks (`aria-current`), y al cambiar de servicio `scene.pulse()` + sonido (con 90 ms de debounce).
5. Triggers:
   - `introST`: la mezcladora "sube del humo" (`setIntro`) y la UI aparece con fundido (`setEntry`). Al aterrizar lanza una ráfaga de ondas (`pulse`), que continúa las de la intro.
   - `visibilityST`: arranca/detiene el render.
   - `loaderST`: importa `mixerScene.js` una pantalla antes de llegar.
6. Si WebGL falla, quita `.is-enhanced` y queda la lista estática.

## La escena (`mixerScene.js`)

`createMixerScene(canvas, { mobile })` → `{ setProgress, setIntro, pulse, start, stop, dispose }`.

Tablas al inicio del archivo (**una fila por servicio, mismo orden que `strings.services.items`**):

| Tabla | Qué controla |
|---|---|
| `LEVELS` | Intensidad de cada efecto por servicio. Columnas: `smoke, particles, beams, screen, warm, rings, ledWall` (0–1) |
| `ENERGY` | Energía general (velocidad del beat visual, pads, VU) |
| `PALETTE` | Par de colores `[colA, colB]` por servicio |
| `TILT` | Inclinación de la mezcladora hacia la cámara en reposo (radianes) |
| `BPM` | Ritmo (124) |
| `C` | Colores base |

Bloques del archivo (buscar el comentario `// ──`):

| Bloque | Qué es |
|---|---|
| Lights | Hemisférica, luz principal, luces de borde, luz cálida |
| Hierarchy | `root` (layout) → `floater` (flota) → `mixer` (gira + inclina) |
| Mixer body | Cuerpo, placa, 2 jog wheels con aro LED, 16 pads (instanced), 6 perillas, faders, crossfader, VU (instanced), pantalla EQ (shader) |
| Floor glow / Shockwave rings | Brillo del piso y 3 anillos que se expanden con el beat |
| Smoke | Sprites con textura procedural (`makeSmokeTexture`) — 14 móvil / 30 desktop |
| Light particles | `Points` animados en GPU — 500 / 1400 |
| Dance-floor beams | 5 conos aditivos con shader |
| LED wall | Rejilla de puntos detrás — 36×18 / 64×26 |
| Post-processing | Bloom solo en desktop |
| State / frame | Interpolación de niveles, colores, luces por cuadro |
| Layout / resize | Horizontal: mezcladora a la derecha. Vertical (`aspect < 1`): arriba y escalada |

Calibración de luz actual: exposición `0.85` y `environmentIntensity` `0.2`. La intensidad del bloom está en el constructor de `UnrealBloomPass` y en `bloom.strength` dentro del frame; las luces de borde se definen con `14 + kick*8 + pulse*14`.

## Sonido (`mixerAudio.js` + controlador)

- `SERVICE_SOUNDS = ['warmth', 'pad', 'pluck', 'shimmer', 'riser', 'sweep', 'cheer']` → `public/assets/audio/<nombre>.m4a`, en el orden de los servicios.
- **Activo por defecto:** el botón empieza en "Apagar sonido". El navegador solo permite audio tras un gesto (clic, toque o tecla; el scroll no cuenta), así que el motor se desbloquea con el primer gesto en cualquier parte de la página. Solo suena si la mezcladora está en pantalla.
- Si la persona lo apaga se guarda en `localStorage` (`sonido-dj:sound = off`) y la siguiente visita empieza apagado.
- Volumen general: `master.gain.value = 0.7` en `mixerAudio.js`.

**Cambiar un sonido:** reemplaza el `.m4a` (mismo nombre) o añade uno nuevo y cambia su posición en `SERVICE_SOUNDS`; actualiza `CREDITS.md`. Mantén niveles parejos: los sonidos actuales están normalizados (RMS ≈ 0.09–0.15, con fades), ambientales y sin golpes fuertes, porque los sonidos agresivos fueron rechazados.

## Añadir o quitar un servicio

1. `strings.ts` → `services.items` (es y en).
2. Una fila nueva en `LEVELS`, `ENERGY`, `PALETTE`, `TILT`.
3. Un sonido en `SERVICE_SOUNDS` (+ archivo + créditos).
4. La altura se ajusta sola (`--services`).

## Responsivo

- `(orientation: portrait)`: mezcladora arriba, texto abajo, ticks horizontales (decidido por forma, igual que el 3D).
- `(orientation: portrait) and (max-height: 700px)`: celulares bajos, textos compactos.
- `(max-height: 560px) and (orientation: landscape)`: celular horizontal, columna de texto más angosta, ticks compactos.
- Escena ligera (sin bloom, menos partículas, pixel ratio ≤ 1.5) cuando `isMobile`.

## Transiciones con las secciones vecinas

- Arriba: `margin-top: -20svh` en `.mixer.is-enhanced` solapa el final de la intro (que ya es negro por el outro). El velo `.mixer__veil` tiene un degradado superior largo.
- Abajo: el velo termina en `--color-black`, igual que el inicio de `#nosotros`.
