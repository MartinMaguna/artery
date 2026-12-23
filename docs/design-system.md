# Design system de ARTERIA

Inspirado en dos referencias: una portada clara, aireada y con foto partida, y una landing oscura con
mayúsculas espaciadas y secciones numeradas. ARTERIA las combina: **fondo claro para leer**, **bloques
oscuros con gradiente** para portadas y el recorrido de secciones, y **una sola familia tipográfica**.

Todo está en `src/styles/base.css` (tokens en `:root`). Los componentes de Astro usan esos tokens:
no escribir colores ni tamaños sueltos.

## Color

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--fondo` | `#f3f3f2` | Fondo general | — |
| `--superficie` | `#ffffff` | Tarjetas | — |
| `--tinta` | `#111111` | Titulares, botones | 17,9:1 |
| `--texto` | `#2a2a2a` | Texto corrido | 13,4:1 |
| `--texto-suave` | `#575757` | Bajadas, etiquetas | 6,5:1 |
| `--linea` | `#d6d6d4` | Bordes y filetes | — |
| `--oscuro` / `--oscuro-2` | `#1c1d20` / `#2b2d32` | Bloques oscuros (`--gradiente-oscuro`), pie, menú del celular | — |
| `--sobre-oscuro` | `#ececec` | Texto sobre oscuro | 11,7:1 |
| `--sobre-oscuro-suave` | `#a8aab0` | Texto secundario sobre oscuro | 5,9:1 (peor caso) |
| `--foco` | `#ffbf47` | Contorno de foco del teclado | — |

Para un bloque oscuro alcanza con la clase `.sobre-oscuro`: aplica el gradiente y ajusta títulos, etiquetas,
bajadas y botones.

## Tipografía

**Jost** (variable, libre), geométrica, en todo el sitio. Excepción: el libro del Acróstico usa Crimson Pro.
Base del navegador (16 px): el texto corrido queda en 17 px.

| Token | Uso |
|---|---|
| `--t-h1` `clamp(2.5rem, 9vw, 4.5rem)` | Títulos de sección (`.titulo-seccion`, en mayúsculas) |
| `--t-h2` `clamp(1.75rem, 5vw, 2.5rem)` | Subtítulos |
| `--t-h3` `1.25rem` | Título de tarjeta |
| `--t-texto` `1.0625rem` (17 px), interlineado 1,7 | Texto corrido |
| `--t-chico` `0.9375rem` (15 px) | Resúmenes de tarjeta |
| `--t-etiqueta` `0.75rem`, mayúsculas, `--espaciado-mayus` 0,22em | Menú, etiquetas, botones |

## Componentes

- **Cabecera**: logo `ARTERIA` en mayúsculas espaciadas; menú en mayúsculas chicas. En celular y tablet
  (hasta 62rem = 992px), botón de tres líneas que abre un panel oscuro a pantalla completa con las secciones numeradas (el resto de la página
  queda inerte; Escape, el botón o un enlace lo cierran).
- **Encabezado de sección** (`EncabezadoSeccion.astro`): «Sección 0N», título en mayúsculas, filete y bajada.
- **Recorrido** (`Recorrido.astro`): en el inicio, un bloque oscuro por sección con número, título grande,
  texto de portada y botón; a la derecha la imagen de la sección o su número en contorno.
- **Tarjetas** (`.tarjetas` / `.tarjeta`): una por fila en celular y tablet, tres en escritorio (desde 62rem).
  Imagen 3:2 arriba, etiqueta, título, resumen y botón.
- **Tarjeta** (`Tarjeta.astro`): la misma en todas las secciones. Sin enlace dice «Próximamente»; sin imagen
  muestra la inicial del título sobre el gradiente oscuro.
- **Botón** (`.boton`): píldora negra en mayúsculas espaciadas; `.boton--claro` es la versión con contorno.
  Sobre oscuro se invierte solo.
- **Piezas de texto**: `.etiqueta`, `.numero`, `.filete` (línea corta de 2,5rem).
- **Pausa** (`[data-pausa]` en `Base.astro`): sin botón a la vista en ninguna obra; el control aparece al llegar con Tab, junto a «Saltar al contenido».
- **Pie**: solo «ARTERIA» y «Laboratorio de Arte», centrados.
- **Reproductor** (`Reproductor.astro`): estilo app de música, sobre oscuro. Portada del tema con forma de disco,
  título y artista, barra de avance con forma de onda (control deslizante con el tiempo en palabras), botones
  redondos anterior / reproducir / siguiente y la lista de temas con miniatura y duración (campo `duracion` de la pieza).
  Elegir un tema lo reproduce y al terminar sigue el próximo; también responde a los controles del celular
  (pantalla bloqueada). Sin JavaScript queda el reproductor del navegador. Se usa en el índice de Música
  (todos los temas) y en la página de cada artista. Las secciones con artistas se ven sobre blanco (`.musica-clara`).

- **Obras de portada** (`public/js/portadas/`): obras p5 a pantalla completa, con pausa y sin dibujar fuera de pantalla.
  Pulso: dos discos que laten y velos plegados (`src/scripts/pulso/discos.ts`, WebGL 2); debajo del encabezado, el retrato con glitch
  en un círculo centrado (`pulso-glitch.js`). Las secciones automáticas eligen la suya
  en el gestor (Secciones → Obra de portada): Música, partitura gráfica en franjas, sin reacción
  al cursor (`musica-partitura.js`); Visuales, montaña de hilos que se vuelve paisaje (`visuales-cordillera.js`).
  Siguen disponibles las anteriores (`musica-estocastica.js`, `visuales-cristal.js`). Obra nueva → `src/lib/portadas.ts` y `config.yml`.
  Las portadas no llevan flecha para bajar.
- **Portada** (`Portada.astro`): toda portada lleva el título encima, sobre negro: a la izquierda de la obra en
  escritorio y debajo en celular. La obra p5 ocupa el resto y sale del negro con un degradé; con `completa` la obra
  cubre todo y deja ella misma el espacio (en Pulso, un disco enorme).
- **Mapa de América Latina** (`PortadaPosdata.astro`): portada de Posdata, con el encabezado sobre negro al lado de la obra.
  Guía y parámetros en `docs/cartografias-mutantes.md`.
- **Obras de tarjeta**: Ensayos (`public/js/tarjetas/ensayos.js`, según `visual.contenedor`), Fungarium y Contrapikado (`src/lib/obras-propias.ts`).
- **Fungarium** (`src/pages/visuales/fungarium.astro` + `public/js/obras/fungarium.js`): obra con datos del tiempo de Open-Meteo.
  «Simular otros valores» abre controles y situaciones de prueba; «Restablecer valores reales» vuelve a los datos.
- **Contrapikado** (`src/pages/visuales/contrapikado.astro` + `public/js/obras/contrapikado.js`): fotogramas vueltos franjas de luz.
- **Recorrido del inicio** (`Recorrido.astro`): bloques negros con la obra de portada de cada sección; el título también es enlace.
- **Poesía sin Tierra**: atlas de Brasil sobre blanco (mapa, lectura y su onda) y ficha. Ver `docs/poesia-sin-tierra.md`.
- **Música en claro**: `.musica-clara` invierte los tokens oscuros del reproductor. Portada negra → lo que sigue, blanco.
- **Ficha de obra** (`src/pages/poesia/[slug].astro`): entrada de catálogo para una obra de Poesía con texto propio.
  Cabecera oscura con pieza gráfica, índice lateral en escritorio, texto, ficha técnica, próxima etapa y referencias.

## Secciones administrables

El menú, el pie y el recorrido del inicio salen de `src/content/secciones/` (gestor → **Secciones**).
- Las secciones con **ruta** (Ensayos, Poesía, Posdata, Pulso) tienen página hecha a medida.
- Las secciones **sin ruta** (Música y las que se creen) tienen página automática en `/<nombre>/` con sus
  **Piezas** (gestor → Piezas) como tarjetas, y cada pieza su página `/<sección>/<pieza>/`.
- Sin piezas, la sección muestra «Próximamente».
- Una sección con **Artistas** (gestor → Artistas) muestra primero sus artistas; cada uno tiene su página
  `/<sección>/<artista>/` con sus **Álbumes** (gestor → Álbumes) y la lista de reproducción de sus piezas con audio.
