# ARTERIA — contexto permanente para Claude Code

El plan completo, con la auditoría y las etapas, está en `PLAN-ARTERIA.md`. Leelo antes de empezar cualquier etapa.

## Identidad
ARTERIA (arteria.uy) es un laboratorio de arte electrónico-digital de Uruguay: revista cultural independiente,
laboratorio de humanidades digitales, periodismo de datos y creación computacional.

- **Ensayos**: pensamiento crítico e investigación (literatura electrónica, arte electrónico, estética del dato, apropiación).
- **Poesía**: creación literaria y poesía expandida, interactiva y participativa (Poéticas Transfronterizas, Acróstico, Poesía sin Tierra).
- **Posdata**: poesía basada en datos. Una pata racional (ciencia de datos, estadística, periodismo de datos,
  visualización, datos abiertos) y otra sensible (poesía, arte generativo, sonificación, narrativas experimentales).
  No solo conocer la realidad a través de los datos, sino también sentirla, interrogarla y resignificarla.
- **Pulso**: sobre el proyecto (`pages/about.html`).
- **Laboratorio** (futuro): instalaciones interactivas y experiencias participativas (envíos por QR, proyección en vivo).

## Estado actual (Etapa 1 hecha)
- Sitio estático hecho a mano (HTML/CSS/JS, sin build). Netlify publica la raíz del repo (`netlify.toml`).
- Páginas de sección en `pages/`; obras publicadas en `ensayos/` y `poesia/`; medios en `asset/`.
- Borradores y experimentos sin enlaces en `laboratorio/borradores/` (se decide cuáles migrar en la Etapa 5).
  Las rutas viejas tienen redirección 301 en `netlify.toml`.
- Medios que no usaba ninguna página: copiados fuera del repo en `Downloads/arteria-medios-archivo/`
  (máquina de Martín) y quitados del repo. Inventario en `docs/etapa-1-limpieza.md`.
- `package.json` mínimo, sin dependencias. Las librerías se cargan por CDN (lista en `docs/librerias-cdn.md`).
- Firestore solo en `poesia/acrostico/` (colección `versosUPM`, proyecto `arteria-62901`).
  `firestore.rules` refleja las reglas EN PRODUCCIÓN (nivel 1 desde el 14/12/2026: lectura pública,
  creación validada, sin modificar ni borrar).
  Diagnóstico y propuesta en `docs/firestore-reglas-propuesta.md`. Las reglas las aplica Martín desde la consola;
  cuando cambien, actualizar `firestore.rules` para que siga reflejando producción.

## Hacia dónde va
- Astro (estático) + Sveltia CMS en `/admin` (backend GitHub, edita `src/content/**`).
- Firestore solo para la participación del público, con configuración única en `src/lib/firebase.ts` y reglas en `firestore.rules`.
- Medios pesados (video, audio, 3D) en Cloudinary, fuera del repositorio.
- Python/Pandas solo en `datos/`, fuera del sitio; el sitio consume los CSV/JSON resultantes.
- Librerías de obras (p5.js, Hydra, Three.js, RiTa, D3, Tone.js) cargadas solo en la página que las usa, con versión fija.

## Ramas y deploy
- `main` = producción (arteria.uy). Nunca se commitea directo.
- `develop` = integración y pruebas (branch deploy de Netlify).
- `feat/<nombre>` = cada cambio; PR hacia `develop` → revisar el Deploy Preview → PR de `develop` a `main`.
- Commits en español.

## Reglas
- Mobile first: CSS con `min-width` desde 320 px, áreas táctiles de al menos 44 px, canvas con `dvh` y pausa fuera de pantalla.
- WCAG 2.2 AA: un `h1` por página, landmarks, «Saltar al contenido», foco visible, contraste ≥ 4,5:1,
  `alt` obligatorio, transcripción para audio y subtítulos para video.
- Toda obra interactiva tiene título, descripción textual, botón de pausa, respeto a `prefers-reduced-motion`
  y manejo con teclado y tacto. Ningún contenido existe solo dentro de un canvas.
- Contenido editorial en Markdown (desde la Etapa 3); nunca texto editorial dentro de código.
- Participación del público: solo crear documentos validados, leer solo lo aprobado, moderación por defecto.
- No romper URL publicadas: toda ruta movida lleva su redirección 301 en `netlify.toml`.
- Antes de borrar o renombrar archivos, mostrar la lista exacta y pedir confirmación.
- Nunca tocar datos ni reglas de Firestore en producción: proponer el cambio y lo aplica Martín.
- Ningún secreto en el repo (`.env` está ignorado).

## Comandos
Todavía no hay build. Para ver el sitio en local, servir la raíz con cualquier servidor estático, por ejemplo:
`npm run dev` (equivale a `npx serve .`).
