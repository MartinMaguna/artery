# ARTERIA · Plan de migración a sitio gestionable

> Sitio mobile first, responsive, accesible y con gestor de contenidos (CMS), desarrollado desde Claude Code y desplegado en Netlify.
> Repositorio: `https://github.com/MartinMaguna/artery` · Dominio: `arteria.uy`
> Documento elaborado tras auditar el código real del repositorio (rama `main`, último commit `20ba496`, 12/11/2025).

---

## 0. Cómo usar este documento

1. Abrí el repositorio en Claude Code (app de escritorio, terminal o web).
2. Pedile: **«Leé `PLAN-ARTERIA.md` y ejecutá la Etapa 0»**.
3. Avanzá etapa por etapa. Cada etapa termina en un Deploy Preview de Netlify que revisás antes de pasar a `main`.

La sección 7 trae el prompt listo para pegar y la sección 8 el contenido del `CLAUDE.md` que queda como memoria permanente del proyecto.

---

## 1. Qué hay realmente en el repositorio (auditoría)

| Aspecto | Situación actual |
|---|---|
| Tipo de sitio | HTML, CSS y JavaScript «a mano», sin framework ni paso de build. Netlify publica la carpeta tal cual. |
| Configuración de Netlify | **No existe** `netlify.toml` ni `_redirects`. Todo se configuró desde el panel. |
| Backend | **No hay backend.** `package.json` declara `backend/acrostico-server.js` con Express, pero esa carpeta no existe. Las dependencias `express`, `body-parser`, `cors`, `nodemon` y `firebase` (npm) no se usan. |
| Firebase / Firestore | Solo lo usa **una obra**: *Acróstico* (`poesia/acrostico/`). Escribe y lee en tiempo real la colección `versosUPM` directamente desde el navegador (SDK 10.7.0 por CDN). `prueba/prueba.js` importa `../firebase.js`, que no existe: esa página está rota. |
| Contenido | Mezclado con el código: textos dentro de HTML, de JSON (`ensayos/*.json`, `pages/posdata.json`) y hasta dibujados dentro del canvas de p5.js (la línea de tiempo de Posdata). |
| Secciones | Ensayos, Poesía, Posdata y Pulso (`pages/about.html`). |
| Librerías | p5.js, p5.sound, Hydra, RiTa, Three.js, D3 y Lottie, todas por CDN y con versiones mezcladas (p5 1.9.2 y 1.11.3; RiTa 2.8 por CDN y 3.1 en npm). |
| Peso | ~270 MB. Modelos 3D (`.obj` de 6 MB, `.glb` de 10 MB), videos de 11 MB, audios duplicados en varios formatos y `mushroom-2.obj` repetido en dos carpetas. |
| Restos | Archivos vacíos (`poema-criptograma.json`, `estetica-dato.js`, `posdata-arte.json`, `sketch-about.js`), tres ensayos que son la misma plantilla (`idea.html`, `musica.html`, `ensayo-estetica-dato.html`), y las carpetas `prueba/` y `z lottie/` (con espacio en el nombre). |

### Problemas a resolver

**Gestión de contenido**
- Para publicar un ensayo o un poema hay que copiar un HTML entero y editar código.
- El encabezado y el menú están copiados a mano en cada página: un cambio de menú implica editar más de diez archivos.

**Mobile first y responsive**
- `style.css` mezcla `max-width` y `min-width`: parte del CSS es desktop first.
- El menú móvil (`script.js`) clona el DOM y aplica estilos inline desde JavaScript; sin JavaScript no hay navegación.
- Hay un selector roto: `nav btnon` (debería ser `nav button`).
- Estilos sueltos dentro de `<style>` en las páginas (por ejemplo `about.html`).
- Los sketches de p5 ocupan `windowWidth × windowHeight` sin considerar la barra del navegador móvil ni el ahorro de batería.

**Accesibilidad**
- Imágenes con `alt=""` que no son decorativas, y `alt` poco descriptivos («acróstico»).
- `meta description` y `keywords` vacíos en todas las páginas.
- Contenido que solo existe dentro de un `<canvas>` (la línea de tiempo de Posdata): un lector de pantalla no lo lee.
- La línea de tiempo de Posdata solo avanza con la rueda del mouse: no funciona con teclado ni en pantallas táctiles.
- Animaciones sin botón de pausa y sin respetar `prefers-reduced-motion`.
- Sin enlace «Saltar al contenido», con varios `<h1>` por página y sin foco visible definido.
- Audios y videos sin transcripción ni subtítulos.
- Nombres de archivo con espacios y tildes (`Poéticas Transfronterizas.png`), que se rompen en algunas URL.

**Seguridad**
- La `apiKey` de Firebase en `firebase-config.js` **no es un secreto**: las claves web de Firebase son públicas por diseño. El riesgo real está en las **reglas de Firestore**, que no están en el repo. Si permiten `write: if true`, cualquiera puede escribir lo que quiera o borrar `versosUPM`. Hay que revisarlas y versionarlas.
- No hay moderación: lo que envía el público se publica al instante.
- No hay límite de longitud ni de frecuencia en los envíos.

**Rendimiento**
- p5.js se carga de forma bloqueante en el `<head>`.
- Imágenes PNG y GIF pesadas, sin `srcset` ni `loading="lazy"`.
- Modelos 3D y videos dentro del repositorio, lo que vuelve lento cada clonado y cada deploy.

---

## 2. Correcciones a la propuesta anterior

| Lo que se planteó | Corrección |
|---|---|
| «Cloud Code» | La herramienta es **Claude Code**. |
| «Creo que una parte tiene Firebase» | Es así, pero solo en *Acróstico*. No hay ningún backend que migrar. |
| Migrar a Netlify Functions + MongoDB Atlas para mostrar poemas en pantalla | **No por ahora.** Las Functions de Netlify no mantienen conexiones abiertas (WebSockets): para «ver mensajes en pantalla en tiempo real» con Atlas habría que consultar cada pocos segundos o montar un servidor aparte. Firestore ya da tiempo real gratis y ya funciona. **Decisión: mantener Firestore para lo participativo** y asegurarlo. Atlas queda como opción futura para el archivo o para búsquedas complejas. |
| Guardar poemas y ensayos en una base de datos | El contenido editorial (ensayos, poemas, piezas de Posdata, Pulso) va mejor como **archivos Markdown en Git**, editados desde un CMS. Así hay historial, se revisa cada cambio en un preview, no hay costo de base de datos y nada se cae si un servicio externo falla. La base de datos queda solo para lo que envía el público. |
| «Convertirla en una aplicación MERN» | No hace falta. Alcanza con un **generador estático (Astro) + un CMS basado en Git + Firestore** para lo participativo. |
| MDX para ensayos con visualizaciones | Los CMS visuales editan mal MDX. Mejor: Markdown en el cuerpo, más un campo «pieza interactiva» que inserta el sketch o la visualización por su nombre. |
| Python y Pandas dentro de la plataforma | Python se usa **fuera del sitio**: en notebooks de `datos/` que generan CSV o JSON. El sitio solo publica esos resultados. |
| Instalar p5, Hydra, Tone, D3 y demás desde el principio | Cargar cada librería **solo en la página que la usa**, con versión fija. |
| Migrar a Vercel «como Relatos al Margen» | **Mantener Netlify**: ya tiene el dominio, los Deploy Previews por rama y una buena integración con un CMS basado en Git. |
| `develop` como rama de trabajo | Se mantiene, y se suma una rama por funcionalidad (`feat/...`). Cada Pull Request genera su Deploy Preview. |

---

## 3. Arquitectura propuesta

```
Claude Code ──► GitHub (main = producción · develop = pruebas · feat/* = cambios)
                   │
                   ▼
              Netlify build (Astro) ──► arteria.uy
                   │                      ├─ /ensayos, /poesia, /posdata, /pulso, /laboratorio
                   │                      ├─ /obras/<slug>   (piezas interactivas p5/Hydra/Three/D3)
                   │                      └─ /admin          (CMS: edita Markdown en GitHub)
                   │
Público (celular, QR) ──► Firestore (envíos participativos, moderación, tiempo real)
Medios pesados ──► Cloudinary (o similar): video, audio, modelos 3D
```

### Stack

| Capa | Elección | Por qué |
|---|---|---|
| Framework | **Astro** (versión estable vigente) | Genera HTML estático: rápido en celulares y accesible por defecto. Permite componentes reutilizables (encabezado, menú y tarjetas una sola vez) y cargar JavaScript solo donde hay obra interactiva. Las obras actuales de p5 se pueden reutilizar casi sin cambios. |
| CMS | **Sveltia CMS** (compatible con la configuración de Decap CMS) con backend de **GitHub** | Panel en `arteria.uy/admin`, gratuito y sin servidor. Guarda cada edición como commit en el repositorio. Funciona en el celular. Evita Netlify Identity y Git Gateway, que Netlify discontinuó. |
| Autenticación del CMS | Inicio de sesión con GitHub mediante una OAuth App y una pequeña función en Netlify (o un token personal, si edita una sola persona) | Solo quienes tengan permiso en el repositorio pueden editar. |
| Participación | **Firestore**, como ahora, con reglas versionadas, moderación y App Check | Tiempo real sin servidor propio. |
| Medios | Cloudinary (u otro servicio de objetos) para video, audio y 3D; las imágenes, en el repo y optimizadas por Astro | Repo liviano y deploys rápidos. |
| Hosting | Netlify | Ya está funcionando con el dominio. |

### Estructura de carpetas objetivo

```
artery/
├─ CLAUDE.md
├─ PLAN-ARTERIA.md
├─ netlify.toml                # build, headers, redirecciones de URL viejas
├─ astro.config.mjs
├─ firestore.rules             # reglas versionadas
├─ public/
│  ├─ admin/                   # Sveltia CMS: index.html + config.yml
│  └─ obras-legado/            # obras actuales copiadas tal cual mientras se migran
├─ src/
│  ├─ content/                 # TODO el contenido editable desde el CMS
│  │  ├─ ensayos/*.md
│  │  ├─ poesia/*.md
│  │  ├─ posdata/*.md
│  │  ├─ laboratorio/*.md
│  │  └─ paginas/pulso.md
│  ├─ content.config.ts        # esquemas (campos obligatorios, alt, etc.)
│  ├─ layouts/Base.astro       # encabezado, menú, pie, saltar al contenido
│  ├─ components/              # Card, Menu, MediaPlayer, PausaAnimacion, Obra…
│  ├─ obras/                   # sketches p5/Hydra/Three como módulos
│  ├─ lib/firebase.ts          # un solo punto de configuración de Firebase
│  ├─ styles/                  # tokens.css (colores, tipografía, espacios) + base.css
│  └─ pages/                   # rutas: /, /ensayos/[slug], /poesia/[slug]…
└─ datos/                      # notebooks y scripts de Posdata (no se publican)
```

---

## 4. Modelo de contenido (lo que se edita en el CMS)

Todos los tipos comparten estos campos: `titulo`, `slug`, `fecha`, `autoria`, `resumen` (se usa también como meta description), `portada.imagen`, `portada.alt` (**obligatorio**), `etiquetas` y `estado` (`borrador` | `publicado`).

| Colección | Campos propios |
|---|---|
| **Ensayos** | `cuerpo` (Markdown), `obra_interactiva` (opcional, se elige de una lista), `referencias` (lista) |
| **Poesía** | `tipo` (`texto` · `interactiva` · `participativa`), `cuerpo`, `obra_interactiva`, `audio` + `transcripcion` (obligatoria si hay audio), `video` + `subtitulos.vtt` |
| **Posdata** | `pregunta`, `fuentes_de_datos` (nombre, URL, licencia), `dataset` (CSV o JSON), `metodologia`, `visualizacion`, `texto_poetico`: la parte racional y la sensible en la misma ficha |
| **Laboratorio** | Instalaciones y experiencias participativas: `sesion`, `codigo_qr`, `estado_participacion` (abierta/cerrada), `modo_moderacion` |
| **Pulso** | Página única: texto «sobre ARTERIA», créditos, contacto |
| **Configuración** | Menú, pie de página, redes, datos para buscadores y redes sociales |

Regla general: **ningún medio se publica sin su alternativa accesible**. El CMS no guarda una imagen sin `alt`, un audio sin transcripción ni un video sin subtítulos (o una justificación explícita).

---

## 5. Requisitos no negociables

### Mobile first y responsive
- CSS escrito desde 320 px hacia arriba, solo con `min-width`, con unidades fluidas (`clamp()`) y *container queries* para las tarjetas.
- Menú accesible con `<button aria-expanded>` y un panel que funciona aunque JavaScript falle (`<details>` o enlaces visibles).
- Canvas con `100dvh` y redimensionado con *debounce*. Las animaciones se pausan cuando la pestaña o la obra no están a la vista (`IntersectionObserver`, `visibilitychange`).
- Áreas táctiles de al menos 44 × 44 px.
- Objetivos con conexión móvil: LCP < 2,5 s, CLS < 0,1, y menos de 100 KB de JavaScript en páginas sin obra.

### Accesibilidad (WCAG 2.2 nivel AA)
- `lang="es"`, un solo `<h1>` por página, encabezados en orden y *landmarks* (`header`, `nav`, `main`, `footer`).
- Enlace «Saltar al contenido» y foco siempre visible.
- Contraste mínimo de 4,5:1, verificado también en modo oscuro.
- **Cada obra interactiva** tiene título, una descripción textual de lo que muestra y cómo se usa, botón de **pausa** (WCAG 2.2.2), respeto a `prefers-reduced-motion` y manejo con teclado y tacto (nada que dependa solo de la rueda del mouse o de pasar el cursor).
- El texto que hoy se dibuja en el canvas (línea de tiempo de Posdata) también existe como HTML real, sea visible o en una lista alternativa.
- Formularios con `<label>`, mensajes en `aria-live`, errores descriptivos y límite de caracteres visible.
- Audios con transcripción; videos con subtítulos y sin reproducción automática con sonido.
- Controles automáticos (axe/Pa11y en CI) y una revisión manual con lector de pantalla (NVDA en Windows, TalkBack en Android) antes de cada lanzamiento.

### Seguridad
- `firestore.rules` versionado: solo se permite **crear** documentos con campos y longitudes validadas; leer solo los `aprobado == true`; nunca actualizar ni borrar desde el público.
- Moderación: los envíos nuevos quedan en `pendiente` y se aprueban desde un panel protegido. En una instalación en vivo puede activarse la publicación inmediata por sesión.
- **Firebase App Check** para frenar envíos automatizados.
- Restringir la API key de Firebase a los dominios `arteria.uy` y `*.netlify.app` en Google Cloud.
- Encabezados de seguridad en `netlify.toml` (`Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
- Ningún secreto en el repo: `.env` en `.gitignore` y `.env.example` documentado.

### No romper lo publicado
- Redirecciones 301 de todas las URL viejas (`/pages/poesia.html` → `/poesia/`, `/poesia/acrostico/poema-acrostico.html` → `/poesia/acrostico/`, etc.).
- Las obras actuales siguen funcionando desde el primer día (en `public/obras-legado/`) y se migran una por una.
- La colección `versosUPM` y sus versos se conservan.

---

## 6. Plan por etapas

Cada etapa se hace en su propia rama `feat/...`, abre un Pull Request hacia `develop`, se revisa en el Deploy Preview y recién después pasa a `main`.

| Etapa | Objetivo | Resultado verificable |
|---|---|---|
| **0. Preparación** ✅ | Crear la rama `develop`, el `CLAUDE.md` y `netlify.toml` (publicando la carpeta raíz, sin cambios visibles), activar Deploy Previews y Branch Deploys, y documentar las reglas actuales de Firestore (pedírselas al usuario o leerlas con la CLI de Firebase). | arteria.uy queda idéntico, pero ahora con configuración versionada. |
| **1. Limpieza** ✅ | Quitar las dependencias que no se usan del `package.json`, borrar archivos vacíos, `prueba/`, `borrador-sketches.js` y duplicados (**con confirmación del usuario, lista en mano**), renombrar archivos con espacios o tildes y mover video, audio y 3D a Cloudinary. | El repositorio pesa mucho menos y no se rompe ningún enlace. |
| **2. Base Astro** ✅ | Inicializar Astro, crear `Base.astro` (encabezado, menú y pie únicos), los tokens de diseño y el CSS mobile first; copiar las obras actuales a `public/obras-legado/` y configurar las redirecciones. | Mismo sitio, ahora construido con Astro, y Lighthouse de accesibilidad ≥ 95 en móvil. |
| **3. Contenido a Markdown** ✅ | Definir las colecciones y sus esquemas, migrar ensayos (desde sus JSON y HTML), poemas, la línea de tiempo de Posdata y Pulso, y completar `alt` y `meta description`. | Todo el texto vive en `src/content/` y ninguna página repite código. |
| **4. CMS** ✅ | Instalar Sveltia CMS en `/admin`, escribir `config.yml` a partir de los esquemas, configurar el login con GitHub, el flujo editorial (borrador → revisión → publicado) y la vista previa. | Martín crea un poema desde el celular y aparece en un preview tras un PR. |
| **5. Obras accesibles** | Migrar cada obra a `src/obras/` con un componente `Obra` (título, descripción, pausa, movimiento reducido, teclado, tacto). Empezar por la línea de tiempo de Posdata y *Acróstico*. | Cada obra pasa axe y funciona con teclado. |
| **6. Participación segura** | Centralizar Firebase en `src/lib/firebase.ts`, aplicar reglas versionadas, moderación (`pendiente`/`aprobado`), App Check y una vista `/laboratorio/<sesion>/proyeccion` en pantalla completa. | Envío desde el celular → moderación → aparece en la proyección. |
| **7. Calidad continua** | GitHub Actions con build, axe/Pa11y, Lighthouse CI y verificación de enlaces en cada PR, y un `README.md` actualizado. | Ningún PR rompe accesibilidad ni rendimiento sin aviso. |
| **Futuro** | Atlas o Firestore para el archivo histórico, sonificación con Tone.js, carga de CSV en Posdata y sesiones con QR. | Se decide en su momento. |

---

## 7. Prompt para Claude Code (copiar y pegar)

```text
Actuá como desarrollador full stack senior especializado en accesibilidad web y sitios estáticos.

Este repositorio es arteria.uy (ARTERIA, laboratorio de arte electrónico-digital), publicado en Netlify desde la rama main.
Leé PLAN-ARTERIA.md completo: contiene la auditoría del código, las decisiones de arquitectura (Astro + Sveltia CMS con backend GitHub + Firestore para lo participativo, deploy en Netlify) y el plan por etapas.

Reglas de trabajo:
- Trabajá etapa por etapa, cada una en una rama feat/<nombre> que sale de develop. No toques main.
- Al empezar cada etapa, mostrame el plan concreto (archivos a crear, modificar, mover o borrar) y esperá mi aprobación.
- No borres ni renombres archivos de contenido u obras sin mostrarme antes la lista exacta.
- No rompas URL publicadas: cada ruta vieja debe tener su redirección 301 en netlify.toml.
- No toques datos de Firestore en producción. Cualquier cambio en las reglas me lo proponés y lo aplico yo.
- No escribas secretos en el repositorio; usá .env (ignorado) y documentá .env.example.
- Mobile first (CSS con min-width desde 320 px), WCAG 2.2 AA, rendimiento móvil: son requisitos, no extras.
- Al terminar cada etapa: corré el build, verificá con axe o Pa11y las páginas cambiadas, hacé commit con mensajes en español, abrí el PR hacia develop y decime la URL del Deploy Preview y qué revisar.

Empezá por la Etapa 0.
```

---

## 8. Contenido del `CLAUDE.md` (se crea en la Etapa 0)

```markdown
# ARTERIA — contexto permanente para Claude Code

## Identidad
ARTERIA (arteria.uy) es un laboratorio de arte electrónico-digital de Uruguay: revista cultural independiente,
laboratorio de humanidades digitales, periodismo de datos y creación computacional.
Secciones:
- Ensayos: pensamiento crítico e investigación (literatura electrónica, arte electrónico, estética del dato, apropiación).
- Poesía: creación literaria, poesía expandida, interactiva y participativa (Poéticas Transfronterizas, Acróstico, Poesía sin Tierra).
- Posdata: poesía basada en datos. Una pata racional (ciencia de datos, estadística, periodismo de datos, visualización,
  datos abiertos) y otra sensible (poesía, arte generativo, sonificación, narrativas experimentales).
  No solo conocer la realidad a través de los datos, sino también sentirla, interrogarla y resignificarla.
- Pulso: sobre el proyecto.
- Laboratorio: instalaciones interactivas y experiencias participativas (envíos desde celulares por QR, proyección en vivo).

## Stack
- Astro (estático) + Sveltia CMS en /admin (backend GitHub, edita src/content/**).
- Firestore solo para participación del público; configuración única en src/lib/firebase.ts; reglas en firestore.rules.
- Netlify: main = producción (arteria.uy), develop = pruebas, feat/* = Deploy Previews.
- Obras: p5.js, Hydra, Three.js, RiTa, D3, Tone.js. Se cargan solo en la página que las usa, con versión fija.
- Medios pesados (video, audio, 3D) en Cloudinary, no en el repositorio.
- Python/Pandas solo en datos/ (fuera del sitio); el sitio consume los CSV/JSON resultantes.

## Reglas
- Mobile first: CSS con min-width desde 320 px; áreas táctiles de al menos 44 px; canvas con dvh y pausa fuera de pantalla.
- WCAG 2.2 AA: un h1 por página, landmarks, saltar al contenido, foco visible, contraste ≥ 4,5:1, alt obligatorio,
  transcripción para audio, subtítulos para video.
- Toda obra interactiva usa el componente Obra: título, descripción textual, botón de pausa,
  prefers-reduced-motion, manejo con teclado y tacto. Ningún contenido existe solo dentro de un canvas.
- Contenido editorial = Markdown en src/content/ con esquema en content.config.ts. Nunca texto editorial dentro de .astro o .js.
- Participación: el público solo puede crear documentos validados; se lee solo lo aprobado; moderación por defecto.
- No romper URL publicadas (redirecciones 301 en netlify.toml).
- Ramas feat/* → PR a develop → revisar el Deploy Preview → main. Commits en español.
- Antes de borrar o renombrar archivos, mostrar la lista y pedir confirmación.

## Comandos
- npm run dev      → servidor local
- npm run build    → build de producción
- npm run check    → tipos y esquemas de contenido
- npm run test:a11y → axe/Pa11y sobre el build
```

---

## 9. Qué tiene que hacer Martín (no lo puede hacer Claude)

- [ ] En Netlify: confirmar qué sitio publica `arteria.uy` y activar **Deploy Previews** y **Branch deploys** para `develop`.
- [x] En Firebase (proyecto `arteria-62901`): versionar las reglas y aplicar el nivel 1 (hecho el 14/12/2026).
- [ ] En Google Cloud: restringir la API key de Firebase a `arteria.uy` y `*.netlify.app`.
- [ ] En GitHub y Netlify: crear la OAuth App del CMS y cargarla en Netlify (pasos en `docs/gestor-de-contenidos.md`).
- [ ] En Cloudinary (u otro servicio): crear la cuenta para los medios pesados (Etapa 1).
- [ ] Revisar y aprobar cada Deploy Preview antes de pasar a `main`.
