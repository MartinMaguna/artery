# Intersticios

Ensayo inmersivo en mil palabras (`/visuales/intersticios/`). Palabras en tres dimensiones, ubicadas por un modelo de lenguaje.

| Qué | Dónde |
| --- | --- |
| Corpus (una palabra por archivo) | `src/content/corpus/` · en el gestor, «Intersticios · corpus» |
| Textos de la página | `src/content/piezas/intersticios.md` |
| Mapa que lee la obra | `public/visuales/intersticios/mapa.json` (lo escribe el script, no se edita) |
| Vectores ya calculados | `datos/intersticios_vectores.json` (para no repetir trabajo) |
| Obra y controles | `public/js/obras/intersticios.js`, `src/scripts/intersticios/mesa.ts` |

## Agregar palabras, definiciones o fragmentos
1. Cargarlas en el gestor. Una definición solo cuenta si está «aprobada» y tiene fuente; un fragmento, si está «aprobado» y tiene autoría. Nadie las inventa: si faltan, la cartografía se muestra «en formación».
2. Recalcular el mapa en una computadora (no lo hace la compilación del sitio):

   ```
   npm install --prefix ../herramientas @huggingface/transformers umap-js
   HERRAMIENTAS=../herramientas node scripts/intersticios.mjs cartografiar
   ```
3. `node scripts/intersticios.mjs revisar` muestra la cobertura, posibles repetidas y si el mapa quedó viejo.
4. Subir juntos el corpus, el mapa y los vectores.

Una palabra nueva aparece en la lista de texto enseguida, y en el espacio recién después de recalcular.

## Cómo se calcula
- Modelo `jinaai/jina-embeddings-v2-base-es` (Apache-2.0), corrido en la propia computadora. Se eligió entre cuatro comparando qué tan cerca dejaba pares de palabras relacionadas.
- Vecinas y lejanas: similitud coseno entre vectores completos.
- Posiciones: UMAP a tres dimensiones con semilla fija (PCA entre 12 y 29 entradas; con menos no se dibuja). Conserva alrededor de la mitad de las vecinas: la cercanía en pantalla es una aproximación.

## Privacidad
El itinerario de quien visita queda en su navegador (`localStorage`). No se envía ni se guarda en el sitio.
