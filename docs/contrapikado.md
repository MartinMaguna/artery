# Contrapikado: mapa de películas

Página: `/visuales/contrapikado/`. Un globo muestra las películas de cada año, con un punto por película en cada país que la produjo. Al tocar un punto se abre su ficha.

## Actualizar las películas

1. Reemplazar `datos/contrapikado_peliculas.csv` por la versión nueva, con el mismo nombre y las mismas columnas.
2. Abrir un PR. El sitio rehace el mapa al compilar; no hay que tocar código.

Si aparece un país que el sitio no conoce, la compilación se detiene y dice cuál es y en qué película. Se suma en `src/lib/peliculas.ts` (`PAISES` si es nuevo, `VARIANTES` si es otra forma de escribir uno que ya está).

## Qué hace el sitio con los datos

- Une los registros con el mismo `obra_id_provisional`. También une dos obras con igual título y dirección, salvo que los años se contradigan: en ese caso quedan las dos.
- Unifica los nombres de país (EEUU, USA y EE.UU. → Estados Unidos). «Macedonia del Sur» y «Macedonia» se leen como Macedonia del Norte, y «Congo» como República Democrática del Congo.
- «1972/2023» se ubica en 1972 y la ficha muestra el dato como está en la fuente.
- Las películas sin año no aparecen en el mapa. La página dice cuántas son.
- Los campos vacíos no se muestran. No se completa nada que la fuente no diga.

El punto marca el país de producción, no el lugar de rodaje. Las películas de un mismo país se abren en espiral alrededor de su centro para que no se tapen.

## Archivos

- `src/lib/peliculas.ts`: lee y ordena el CSV. `src/pages/visuales/contrapikado/peliculas.json.ts` lo publica para el mapa.
- `src/scripts/contrapikado/globo.ts`: dibujo del globo. `index.ts`: barra de tiempo, ficha y lista.
- `scripts/geografia-mundo.mjs`: genera `public/asset/geo/mundo.webp` y `src/lib/centros-paises.json` desde Natural Earth (dominio público). Se corre a mano.
- Textos de la página: gestor → Piezas → Contrapikado.
