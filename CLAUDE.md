# ARTERIA — contexto permanente para Claude Code

El plan completo, con la auditoría y las etapas, está en `PLAN-ARTERIA.md`. Leelo antes de empezar cualquier etapa.

## Identidad
ARTERIA (arteria.uy) es un laboratorio de arte electrónico-digital de Uruguay: revista cultural independiente,
laboratorio de humanidades digitales, periodismo de datos y creación computacional.

- **Ensayos**: pensamiento crítico e investigación (literatura electrónica, arte electrónico, estética del dato, apropiación).
- **Narrativa** (sección automática, `/narrativa/`): Volver a Martes, Tratado Universal de Historia Familiar y La fonda.
- **Poesía**: creación literaria y poesía expandida, interactiva y participativa (Poéticas Transfronterizas, Acróstico, Poesía sin Tierra).
- **Posdata**: poesía basada en datos. Una pata racional (ciencia de datos, estadística, periodismo de datos,
  visualización, datos abiertos) y otra sensible (poesía, arte generativo, sonificación, narrativas experimentales).
  No solo conocer la realidad a través de los datos, sino también sentirla, interrogarla y resignificarla.
- **Pulso**: sobre el proyecto (`/pulso/`).
- **Laboratorio** (futuro): instalaciones interactivas y experiencias participativas (envíos por QR, proyección en vivo).

## Estado actual (Etapas 0 a 7 hechas)
- Astro 7 (estático). `npm run build` genera `dist/`, que es lo que publica Netlify (`netlify.toml`, Node 24).
- `src/`: layout único (`layouts/Base.astro`: cabecera, menú accesible, saltar al contenido, pie),
  componente `Portada.astro` (obra a pantalla completa con el título encima, siempre sobre negro), estilos mobile first
  en `styles/base.css` (tokens en `:root`), y las páginas `/`, `/ensayos/`, `/poesia/`, `/posdata/`, `/pulso/`.
- `src/content/` (esquemas en `src/content.config.ts`; el build falla si falta un campo obligatorio):
  - `ensayos/*.md`: un ensayo por archivo. Cuerpo = texto; frontmatter = título, resumen, orden, estado
    (`borrador` no se publica), `visual` (obra p5 de portada), `linea_tiempo.hitos`, `categorias`, `referencias`.
    Página: `src/pages/ensayos/[slug].astro` → `/ensayos/<archivo>/`. Con línea de tiempo y categorías, pestañas ARIA.
  - `poesia/*.md`: tarjeta de cada obra (las obras interactivas siguen en `public/poesia/`).
    Si el archivo tiene texto, además genera su ficha de catálogo en `/poesia/<archivo>/` (`src/pages/poesia/[slug].astro`).
  - `paginas/pulso.md`: nombre y bio de Pulso.
  - `obras/**/*.md`: obras interactivas con audio y visuales (ficha, descripción, transcripción, medios).
    Página: `src/pages/poesia/[...ruta].astro` → `/poesia/<ruta>/`, con «Iniciar obra», pausa, silencio,
    pausa al cambiar de pestaña y movimiento reducido. El campo `motor` elige el script de `public/js/obras/`
    (`video-intervenido` con p5.js, `hydra-imagen` con Hydra), que lee `#obra-config` y expone `window.ArteriaObra`.
  - Acróstico (Firestore): libro en `src/pages/poesia/acrostico.astro` + `src/scripts/acrostico-libro.ts`;
    panel `/poesia/acrostico/moderar/` (login con Google, `src/scripts/acrostico-moderar.ts`);
    proyección con QR `/poesia/acrostico/proyeccion/`. Datos y validación en `src/lib/acrostico.ts`.
    Los versos se crean `pendiente` y el público ve solo los `aprobado` (ver `docs/etapa-6-moderacion.md`).
  - Los campos cortos aceptan Markdown en línea (`src/lib/markdown.ts`).
  - Campos opcionales vacíos (`""` o `null`, como los guarda el CMS) se tratan como ausentes.
- Gestor: Sveltia CMS en `public/admin/` (`config.yml` refleja `content.config.ts`: **si cambia un campo, cambiar ambos**).
  Backend GitHub sobre `main`, login con GitHub vía OAuth de Netlify, `publish_mode: editorial_workflow`
  (cada edición es un PR `cms/...` con Deploy Preview). Imágenes nuevas en `public/asset/subidas/`.
  Guía de uso y configuración: `docs/gestor-de-contenidos.md`.
- `public/`: todo lo anterior a Astro, publicado tal cual y con sus URL de siempre: obras (`ensayos/`, `poesia/`),
  medios (`asset/`), sketches de portada (`pages/*.js`), borradores (`laboratorio/borradores/`) y los
  `style.css`/`script.js` que usan las obras viejas. No editar el HTML viejo salvo para arreglos puntuales.
- `public/js/obras.js`: se carga tras p5.js; registra las instancias de p5 para pausarlas (control `[data-pausa]` de `Base.astro`)
  y las detiene a los 3 s con `prefers-reduced-motion`. Las páginas que usan p5 llevan `<Base conP5>`.
- Las URL viejas (`/pages/*.html`, borradores movidos) redirigen con 301 desde `netlify.toml`.
- Medios que no usaba ninguna página: copiados fuera del repo en `Downloads/arteria-medios-archivo/`
  (máquina de Martín) y quitados del repo. Inventario en `docs/etapa-1-limpieza.md`.
- Firestore solo en Acróstico (colección `versosUPM`, proyecto `arteria-62901`), con configuración única en
  `src/lib/firebase.ts` (paquete npm `firebase`, sin CDN).
  `firestore.rules` refleja las reglas EN PRODUCCIÓN (Etapa 6 final desde el 14/12/2026: el público lee solo
  `aprobado` y crea solo `pendiente`; la cuenta moderadora, por UID, lee todo y solo cambia `estado`; nadie borra).
  Historia en `docs/firestore-reglas-propuesta.md` y `docs/etapa-6-moderacion.md`; `reglas/` guarda la transición.

- Obras en WebGL 2 (sin p5): `src/scripts/obra-gl.ts` es la base común; la usan la portada de Posdata
  (`src/scripts/cartografias/`, ver `docs/cartografias-mutantes.md`) y la de Pulso (`src/scripts/pulso/discos.ts`).
  Lo procedural nunca se presenta como dato real.
- Poesía sin Tierra (`/poesia/poesia-sin-tierra/`): mapa de Brasil sobre blanco; solo suenan las lecturas grabadas, sin música.
  Datos en `src/content/territorios/`, código en `src/scripts/brasil/`, guía en `docs/poesia-sin-tierra.md`. Versos solo de dominio
  público o autorizados.
- Visuales: Ritornelo, Intersticios y Chispa de mar tienen página propia y guía en `docs/` (`ritornelo.md`, `intersticios.md`, `chispa-de-mar.md`).
  Las grabaciones de aves no se publican (sin licencia). El mapa de Intersticios se recalcula a mano con `scripts/intersticios.mjs`; nunca inventar
  definiciones ni versos del corpus. En Chispa de mar la imagen de la cámara no sale del navegador: no quitar el corte de red de `chispa-vision.js`.
- Visuales: Jardín Insular (`/visuales/jardin-insular/`): jardín p5 que vive de un poema por día. La regla y la energía están en `src/lib/jardin.ts`;
  los poemas quedan solo en el navegador de quien escribe. Ver `docs/jardin-insular.md`.
- Portadas fijas (pedido de Martín): Poesía y Ensayos son láminas en canvas, sin animación ni p5. La partitura de Música es fija en el inicio (`data-quieta`) y se mueve en su sección.
- Portada de Narrativa: relatos combinatorios (`public/js/portadas/narrativa-combinatoria.js`, canvas 2D). Cada fragmento tiene que combinar con cualquiera del renglón siguiente.
- Temas del álbum Subtropical: todos menos «Subtropical» tienen un audio provisorio (el mismo archivo), a reemplazar desde el gestor.
- Visuales: Fungarium y Contrapikado tienen página propia en `src/pages/visuales/` y su obra p5 en la tarjeta (`src/lib/obras-propias.ts`).
  Contrapikado abre con un globo (WebGL 2, `src/scripts/contrapikado/`) con un punto por película y una barra de años; los datos salen de
  `datos/contrapikado_peliculas.csv` al compilar (`src/lib/peliculas.ts`). Los años que faltaban están en `datos/contrapikado_anios.csv` y los errores corregidos en `datos/contrapikado_correcciones.csv`, con su fuente. No inventar ni completar datos sin fuente. Ver `docs/contrapikado.md`.
  Los fotogramas de Contrapikado son contenido (pieza `contrapikado`): solo de dominio público o autorizados, con crédito y fuente.
- El inicio muestra en cada sección la misma obra de su portada (`Recorrido.astro` + `src/lib/portadas.ts`), cargada al acercarse.

- Posdata: «La última vez que alguien dijo» (`/posdata/la-ultima-vez-que-alguien-dijo/`): versos reales de Bluesky. Escucha en `escucha/` y `netlify/functions/`
  (programada, solo producción; datos en Netlify Blobs), página en `src/scripts/ultima-vez/`. Nunca mostrar versos inventados ni decir que escucha si no escucha.
  Las formas dudosas del diccionario no se activan sin el OK de Martín. Ver `docs/ultima-vez.md`.
- Acróstico: el libro lleva tapa jaspeada en WebGL 2 que va del azul al verde (`src/scripts/acrostico-tapa.ts`).

## Hacia dónde va
- Firestore solo para la participación del público, con configuración única en `src/lib/firebase.ts` y reglas en `firestore.rules`.
- Medios pesados (video, audio, 3D) en Cloudinary, fuera del repositorio.
- Python/Pandas solo en `datos/`, fuera del sitio; el sitio consume los CSV/JSON resultantes.
- Librerías de obras (p5.js, Hydra, Three.js, RiTa, D3, Tone.js) cargadas solo en la página que las usa, con versión fija.

## Ramas y deploy
- `main` = producción (arteria.uy). Nunca se commitea directo.
- `develop` = integración y pruebas (branch deploy de Netlify).
- `feat/<nombre>` = cada cambio de código; PR hacia `develop` → revisar el Deploy Preview → PR de `develop` a `main`.
- `cms/...` = ramas que crea el gestor para cada edición de contenido; sus PR van directo a `main`.
  Si `develop` está atrasada, traer `main` a `develop` antes de seguir con código.
- Commits en español.

## Reglas
- Mobile first: CSS con `min-width` desde 320 px, áreas táctiles de al menos 44 px, canvas con `dvh` y pausa fuera de pantalla.
- WCAG 2.2 AA: un `h1` por página, landmarks, «Saltar al contenido», foco visible, contraste ≥ 4,5:1,
  `alt` obligatorio, transcripción para audio y subtítulos para video.
- Toda obra interactiva tiene título, descripción textual, pausa con el teclado (sin botón a la vista: pedido de Martín; aparece con Tab), respeto a `prefers-reduced-motion`
  y manejo con teclado y tacto. Ningún contenido existe solo dentro de un canvas.
- Contenido editorial en Markdown en `src/content/`; nunca texto editorial dentro de código.
- Participación del público: solo crear documentos validados, leer solo lo aprobado, moderación por defecto.
- No romper URL publicadas: toda ruta movida lleva su redirección 301 en `netlify.toml`.
- Antes de borrar o renombrar archivos, mostrar la lista exacta y pedir confirmación.
- Datos de Firestore en producción: nunca los toca Claude (aprobar o rechazar versos es desde el panel).
- Reglas de Firestore: Claude las publica con la herramienta de Firebase (`npx firebase-tools deploy --only firestore:rules --project arteria-62901`)
  solo con el OK explícito de Martín para cada cambio, y `firestore.rules` queda igual a lo publicado.
- Ningún secreto en el repo (`.env` está ignorado).

## Design system y secciones
- Estado `proximamente` (ensayos, poesía, piezas): se ve solo la tarjeta, sin enlace ni página.
- Tarjetas con `src/components/Tarjeta.astro` en todas las secciones.
- Estilos y tokens en `src/styles/base.css`; guía en `docs/design-system.md`. Jost en todo el sitio, fondo claro
  y bloques oscuros (`.sobre-oscuro`). No escribir colores ni tamaños sueltos: usar los tokens.
- Menú, pie y recorrido del inicio salen de `src/content/secciones/`. Secciones sin `ruta` → páginas automáticas
  `src/pages/[seccion]/` con sus piezas (`src/content/piezas/`). Sección nueva → sumar su URL a `scripts/paginas.json`.

## Calidad y seguridad (Etapa 7)
- Cada PR corre `.github/workflows/calidad.yml`: build + enlaces internos (`npm run verificar:enlaces`),
  axe (`scripts/accesibilidad.cjs` sobre `scripts/paginas.json`) y Lighthouse (`lighthouserc.json`, accesibilidad ≥ 95 bloquea). No unir con controles en rojo.
- Página nueva → sumarla a `scripts/paginas.json`.
- CSP de las páginas de Astro en `src/lib/seguridad.ts` (meta). Origen externo nuevo → agregarlo ahí.
  `unsafe-eval` solo en obras con Hydra (`conEval`). Política mínima global y `Permissions-Policy` en `netlify.toml`.

## Comandos
- `npm run dev`     → servidor de desarrollo (http://localhost:4321)
- `npm run build`   → build de producción en `dist/`
- `npm run preview` → sirve `dist/` en local (las redirecciones de Netlify no aplican en local)
