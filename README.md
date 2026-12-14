# ARTERIA

Laboratorio de arte electrónico-digital de Uruguay: revista cultural, humanidades digitales,
periodismo de datos y creación computacional. Sitio publicado en **https://arteria.uy**.

- **Ensayos**: pensamiento crítico e investigación.
- **Poesía**: poesía expandida, interactiva y participativa (Poéticas Transfronterizas, Acróstico, Poesía sin Tierra).
- **Posdata**: poesía basada en datos.
- **Música**: sonido, composición y escucha.
- **Pulso**: sobre el proyecto.

Las secciones se crean y ordenan desde el gestor; el diseño está documentado en `docs/design-system.md`.

## Cómo está hecho

| Parte | Qué se usa |
|---|---|
| Sitio | [Astro](https://astro.build) estático, mobile first, WCAG 2.2 AA |
| Contenido | Markdown en `src/content/`, con esquemas en `src/content.config.ts` |
| Gestor | [Sveltia CMS](https://sveltiacms.app) en `/admin`, con login de GitHub (guía: `docs/gestor-de-contenidos.md`) |
| Participación | Firestore (Acróstico) con moderación; reglas en `firestore.rules` (ver `docs/etapa-6-moderacion.md`) |
| Publicación | Netlify: `main` → arteria.uy, `develop` y cada PR → vista previa |

## Trabajar en local

Requiere Node 24 (`.nvmrc`).

```sh
npm install
npm run dev                 # http://localhost:4321
npm run build               # genera dist/
npm run preview             # sirve dist/ (sin las redirecciones de Netlify)
npm run verificar:enlaces   # después de build: enlaces internos rotos
```

## Ramas y publicación

1. Cada cambio de código va en una rama `feat/<nombre>` con un PR hacia `develop`.
2. Netlify publica una vista previa del PR y GitHub Actions corre los **controles de calidad**.
3. Se une a `develop`, y de `develop` a `main` para publicar en arteria.uy.

Las ediciones hechas desde el gestor abren PR `cms/...` directo a `main`.

## Controles de calidad (`.github/workflows/calidad.yml`)

En cada PR hacia `develop` o `main`:

| Control | Qué revisa | Si falla |
|---|---|---|
| Build y enlaces internos | Que el sitio compile (y el contenido cumpla los esquemas) y que no haya enlaces internos rotos | Bloquea |
| Accesibilidad | axe (WCAG 2.2 AA) sobre las páginas de `scripts/paginas.json` (`scripts/accesibilidad.cjs`). Lo que axe no puede decidir solo se lista «para revisar a mano» | Bloquea |
| Lighthouse | Accesibilidad ≥ 95 (bloquea); rendimiento, buenas prácticas y SEO solo avisan (`lighthouserc.json`) | Bloquea solo por accesibilidad |

Los informes de Lighthouse quedan como artefacto descargable en la ejecución del workflow.
Al agregar una página nueva, sumarla a `scripts/paginas.json` (y a `lighthouserc.json` si es importante).

Para correr la revisión de accesibilidad en local (con `npm run preview` en otra terminal):

```sh
npm i --no-save puppeteer@24 axe-core@4.11
node scripts/accesibilidad.cjs
```

## Seguridad

- **Content-Security-Policy**: las páginas de Astro la llevan como `<meta>` (`src/lib/seguridad.ts`): lista los
  únicos orígenes externos permitidos. Una obra que cargue algo de otro dominio tiene que sumarlo ahí.
  `netlify.toml` agrega para todo el sitio una política mínima (sin plugins, sin `<base>` ajeno, sin
  incrustar el sitio en otros) y `Permissions-Policy`.
- Ningún secreto en el repositorio. La configuración web de Firebase es pública por diseño; la protegen las reglas.

## Para trabajar con Claude Code

`CLAUDE.md` tiene el contexto permanente y las reglas del proyecto; `PLAN-ARTERIA.md`, el plan por etapas.
