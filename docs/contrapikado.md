# Contrapikado: mapa de películas

Página: `/visuales/contrapikado/`. Un globo muestra las películas de cada año, con un punto por película en cada país que la produjo. Al tocar un punto se abre su ficha.

## Actualizar las películas

1. Reemplazar `datos/contrapikado_peliculas.csv` por la versión nueva, con el mismo nombre y las mismas columnas.
2. Abrir un PR. El sitio rehace el mapa al compilar; no hay que tocar código.

Si aparece un país que el sitio no conoce, la compilación se detiene y dice cuál es y en qué película. Se suma en `src/lib/peliculas.ts` (`PAISES` si es nuevo, `VARIANTES` si es otra forma de escribir uno que ya está).

## Años investigados

`datos/contrapikado_anios.csv` guarda los años que el archivo principal no trae (75 películas) o trae dos veces con valores distintos (5), cada uno con su fuente. Se buscaron en diciembre de 2026.

- Es el año de producción. Casi todos salen de la ficha del festival; si otra fuente muestra que la película ya existía antes, vale esa.
- `anio_original` es lo que dice el archivo principal. El año investigado se usa solo mientras ese valor no cambie: si se corrige en el archivo principal, vale el de ahí.
- `direccion` y `paises` se completan solo en dos películas que venían sin esos datos (*Aljana* y *Sultana's Dream*); sin país no tendrían punto.
- Para sumar un año: agregar una línea con el `obra_id_provisional` y la fuente.

## Correcciones

`datos/contrapikado_correcciones.csv` corrige errores comprobados del archivo principal en el título, la dirección o los países, cada uno con su fuente. Una columna vacía deja el dato como está.

`titulo_original` y `direccion_original` copian el error tal como aparece. La corrección se usa solo mientras los dos coincidan: si se arregla en el archivo principal, vale el de ahí.

## Qué hace el sitio con los datos

- Une los registros con el mismo `obra_id_provisional`. También une dos obras con igual título y dirección, salvo que los años se contradigan: en ese caso quedan las dos.
- Unifica los nombres de país (EEUU, USA y EE.UU. → Estados Unidos). «Macedonia del Sur» y «Macedonia» se leen como Macedonia del Norte, y «Congo» como República Democrática del Congo.
- «1972/2023» se ubica en 1972 y la ficha muestra el dato como está en la fuente.
- Las películas sin año no aparecen en el mapa. La página dice cuántas son.
- Los campos vacíos no se muestran. Fuera de los años investigados y las correcciones, no se completa nada que la fuente no diga.

El punto marca el país de producción, no el lugar de rodaje. Las películas de un mismo país se abren en espiral alrededor de su centro para que no se tapen.

## Archivos

- `src/lib/peliculas.ts`: lee y ordena el CSV. `src/pages/visuales/contrapikado/peliculas.json.ts` lo publica para el mapa.
- `src/scripts/contrapikado/globo.ts`: dibujo del globo. `index.ts`: barra de tiempo, ficha y lista.
- `scripts/geografia-mundo.mjs`: genera `public/asset/geo/mundo.webp` y `src/lib/centros-paises.json` desde Natural Earth (dominio público). Se corre a mano.
- Textos de la página: gestor → Piezas → Contrapikado.
