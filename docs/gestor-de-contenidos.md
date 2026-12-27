# Gestor de contenidos de ARTERIA

Panel: **https://arteria.uy/admin/** · Software: [Sveltia CMS](https://sveltiacms.app/docs) · Configuración: `public/admin/config.yml`

El gestor edita los archivos de `src/content/` directamente en GitHub. No hay base de datos: cada cambio es un commit, con historial y la posibilidad de volver atrás.

> **Requisito:** el gestor trabaja sobre la rama `main`. Funciona recién cuando las Etapas 0 a 4 estén unidas a `main`, porque antes `main` no tiene `src/content/`.

---

## 1. Configuración inicial (una sola vez)

### a) Crear la OAuth App en GitHub

1. Entrá a GitHub → **Settings** (de tu cuenta) → **Developer settings** → **OAuth Apps** → **New OAuth App**.
2. Completá:

   | Campo | Valor |
   |---|---|
   | Application name | `ARTERIA CMS` |
   | Homepage URL | `https://arteria.uy` |
   | Authorization callback URL | `https://api.netlify.com/auth/done` |

3. **Register application** → copiá el **Client ID** → **Generate a new client secret** y copiá el secreto. El secreto se ve una sola vez: no lo pegues en el chat ni en el repositorio.

### b) Cargarla en Netlify

1. En Netlify, abrí el sitio de arteria.uy → **Project configuration** → **Security** (puede aparecer como *Access & security*) → **OAuth**.
2. **Install provider** → **GitHub** → pegá el Client ID y el Client secret → **Install**.

### c) Probar

1. Entrá a https://arteria.uy/admin/ → **Iniciar sesión con GitHub** → autorizá la app.
2. Tenés que ver las colecciones **Ensayos**, **Poesía** y **Páginas**.

**Alternativa sin OAuth:** «Iniciar sesión con token de acceso». Creá en GitHub un *fine-grained token* solo para el repositorio `artery`, con permisos **Contents: Read and write** y **Pull requests: Read and write**. El token queda guardado en ese navegador.

---

## 2. Cómo se publica (flujo editorial)

Cada cambio pasa por tres columnas en la pestaña **Flujo de trabajo editorial**:

1. **Borrador**: guardás tantas veces como quieras. GitHub crea una rama `cms/...` y un Pull Request.
2. **En revisión**: Netlify genera un **Deploy Preview** de ese Pull Request; el gestor muestra el enlace para verlo como quedará.
3. **Listo para publicar** → **Publicar**: el Pull Request se une a `main` y en uno o dos minutos está en arteria.uy.

Además, cada ensayo y obra tiene el campo **Estado**: con «Borrador» no aparece en el sitio aunque se publique. Sirve para subir textos sin terminar.

Si el build falla (por ejemplo, una imagen sin texto alternativo), el Deploy Preview queda en rojo con el motivo, y arteria.uy no cambia.

---

## 3. Qué se edita

| Colección | Qué contiene | Dónde aparece |
|---|---|---|
| **Ensayos** | Texto del ensayo, resumen, orden, estado, línea de tiempo (hitos con imagen opcional), categorías, referencias | `/ensayos/` y `/ensayos/<nombre>/` |
| **Poesía** | Tarjeta de cada obra: título, imagen, texto alternativo, enlace, orden, estado | `/poesia/` |
| **Obras interactivas** | Ficha, descripción, texto del poema (transcripción y traducción) y medios de Poéticas Transfronterizas y de los tres poemas de Poesía sin Tierra | `/poesia/<obra>/` |
| **Intersticios · corpus** | Las palabras de la obra, con su definición y su fragmento cuando los haya. Ver [la guía](intersticios.md) | `/visuales/intersticios/` |
| **Páginas → Pulso** | Versos del poema y verso final | `/pulso/` |

El **código** de las obras (p5.js, Hydra, Firestore) no se edita desde el gestor: se trabaja con Claude Code. Desde el gestor se editan sus textos y medios.

**Transcripciones pendientes:** los tres poemas de Poesía sin Tierra muestran «Transcripción en preparación» hasta que se cargue su texto en **Obras interactivas → Texto del poema** (y la traducción, si se quiere).

### Reglas que el sitio controla

- **Resumen** de un ensayo: al menos 40 caracteres (se usa en la tarjeta y en buscadores).
- **Imagen sin texto alternativo**: el sitio no se publica. Describí lo que se ve en una oración.
- **Imágenes nuevas**: se guardan en `public/asset/subidas/`. Preferí JPG o WebP de no más de 1600 px de ancho.
- En los campos cortos podés usar `*cursiva*`, `**negrita**` y `[enlaces](https://...)`.

---

## 4. Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| «Iniciar sesión con GitHub» abre una ventana y falla | Revisá que la URL de callback sea exactamente `https://api.netlify.com/auth/done` y que el proveedor esté instalado en el sitio correcto de Netlify. |
| No veo el enlace al Deploy Preview | Activá Deploy Previews en Netlify (Site configuration → Build & deploy → Deploy Previews). |
| El Deploy Preview falla | Abrí el log del deploy en Netlify: el error dice qué archivo y qué campo no cumple la regla. |
| «Trabajar con un repositorio local» está deshabilitado | Solo funciona en Chrome o Edge, en `http://localhost:4321/admin/index.html` con `npm run dev`. |
