# Poesía sin Tierra: atlas de voces de Brasil

Página: `/poesia/poesia-sin-tierra/`. Se elige un estado (en el mapa o en la lista) y, si tiene una lectura grabada, se escucha. Si no, se leen su ficha y sus versos.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Datos de los 27 territorios | `src/content/territorios/*.md` (gestor: «Territorios (Poesía sin Tierra)») |
| Texto «Sobre esta cartografía» | `src/content/paginas/poesia-sin-tierra.md` |
| Página y estilos | `src/pages/poesia/poesia-sin-tierra/index.astro` |
| Interfaz (elegir, lectura, onda) | `src/scripts/brasil/atlas.ts` |
| Dibujo del mapa (WebGL 2) | `src/scripts/brasil/mapa.ts` |
| Límites de los estados | `src/data/brasil-estados.json`, generado por `scripts/geografia-brasil.mjs` (fuente: IBGE) |

La investigación de base es el dossier «Brasil: geografías sonoras y poéticas de la resistencia» (22/12/2026).

## Versos

Qué suena, en este orden:

1. **`lecturas`**: obras de ARTERIA con la lectura grabada (hoy, Pará y Minas Gerais).
2. **`versos` con `versos_audio`**: grabación propia de esos versos.
3. **`versos` solos**: se leen en pantalla, sin audio.
4. Nada: la ficha dice que faltan por autorización.

**Regla:** cargar versos únicamente si son de dominio público o hay autorización, y decirlo en `versos_credito` (obligatorio). No inventar versos ni atribuirlos.

Diferencias con el dossier: en Minas Gerais figura Zé Pintos, que ya tiene su lectura en el sitio. El dossier propone a Pedro Ernesto de Lima, pero pide contactarlo antes de publicar su nombre (la fuente es de cuando era niño).

`vinculo`: A directo con el MST y documentado, B cultural o político, C afinidad provisional (Acre, Amapá, Roraima, Distrito Federal): conviene confirmarlos.

## Sonido

Solo se escuchan las lecturas grabadas. La obra no tiene música ni voz sintética.
