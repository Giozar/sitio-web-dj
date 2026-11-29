# 05 · Contacto — `#contacto`

Bloque final con el botón de WhatsApp y el formulario de cotización.

## Archivos

| Archivo | Contenido |
|---|---|
| `src/components/home/ContactSection.astro` | Marcado, estilos y script de validación del formulario |
| `src/i18n/strings.ts` → `contact` | Título, textos del formulario, tipos de evento, mensajes de error/éxito |
| `src/config/site.ts` → `site.whatsapp.href` | Enlace de WhatsApp |
| `src/styles/variables.css` → `--color-whatsapp`, `--color-whatsapp-glow` | Verde neón de WhatsApp |

## Tecnologías

Astro + CSS; script inline con `define:vars` (recibe los mensajes traducidos). Sin GSAP propio (usa `.reveal-on-enter`).

## WhatsApp

`.whatsapp-btn`: fondo violeta oscuro, contorno y brillo verde neón (`--color-whatsapp`), ícono verde. El número viene de `PUBLIC_WHATSAPP` (o del teléfono) en `.env`. El mismo estilo y número los usa el botón flotante (`docs/sections/06-shell.md`).

## Formulario (`#contact-form`)

- Campos: nombre, teléfono, correo, tipo de evento (`eventTypeOptions`), fecha, invitados, mensaje.
- Validación en el cliente: nombre requerido, teléfono (`/^[\d\s+\-()]{7,}$/`), correo. Los errores se marcan con `aria-invalid` y se muestran en `#form-status`/`*-error`.
- **Envío: es un stub.** Simula el envío con `setTimeout` y muestra el mensaje de éxito; no manda datos a ningún lado. Para conectarlo, reemplaza el bloque `// Stub: replace with real API call` por un `fetch` a tu servicio (Formspree, una API propia, etc.).
- Todos los botones de cotizar del sitio (intro, navbar, menú móvil, paquetes) apuntan a `#contact-form`. El formulario tiene `scroll-margin-top`, así no queda bajo la navbar.
- Los paquetes rellenan el campo `message` con el paquete elegido si está vacío (script en `PackagesSection.astro`).
- Los inputs tienen al menos 16px (`max(1rem, …)`), así iOS no hace zoom al enfocarlos.

## Responsivo

`(max-width: 900px)`: una columna y campos dobles apilados.
