# Poesía sin Tierra: atlas poético y musical de Brasil

Página: `/poesia/poesia-sin-tierra/`. Se elige un estado (en el mapa o en la lista) y suenan un ritmo inspirado en su música y los versos de la voz poética vinculada.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Datos de los 27 territorios | `src/content/territorios/*.md` (gestor: «Territorios (Poesía sin Tierra)») |
| Texto «Sobre esta cartografía» | `src/content/paginas/poesia-sin-tierra.md` |
| Página y estilos | `src/pages/poesia/poesia-sin-tierra/index.astro` |
| Interfaz (elegir, pistas, ondas) | `src/scripts/brasil/atlas.ts` |
| Dibujo del mapa (WebGL 2) | `src/scripts/brasil/mapa.ts` |
| Música (Strudel y sonidos) | `src/scripts/brasil/sonido.ts` |
| Límites de los estados | `src/data/brasil-estados.json`, generado por `scripts/geografia-brasil.mjs` (fuente: IBGE) |

La investigación de base es el dossier «Brasil: geografías sonoras y poéticas de la resistencia» (22/12/2026).

## Versos

Qué suena en la pista «Poesía», en este orden:

1. **`lecturas`**: obras de ARTERIA con la lectura grabada (hoy, Pará y Minas Gerais).
2. **`versos` con `versos_audio`**: grabación propia de esos versos.
3. **`versos` solos**: los lee la voz en portugués del navegador; si no tiene, aparecen en pantalla de a uno.
4. Nada: la ficha dice que faltan por autorización y suena solo la música.

**Regla:** cargar versos únicamente si son de dominio público o hay autorización, y decirlo en `versos_credito` (obligatorio). No inventar versos ni atribuirlos.

Diferencias con el dossier: en Minas Gerais figura Zé Pintos, que ya tiene su lectura en el sitio. El dossier propone a Pedro Ernesto de Lima, pero pide contactarlo antes de publicar su nombre (la fuente es de cuando era niño).

`vinculo`: A directo con el MST y documentado, B cultural o político, C afinidad provisional (Acre, Amapá, Roraima, Distrito Federal): conviene confirmarlos.

## Música

- Los patrones usan la mini-notación de Strudel. Un ciclo es un compás; `bpm` y `compas` dan el tempo.
- Strudel arma las capas, las variaciones (cada 3, 4 u 8 compases) y los tiempos. Los timbres se sintetizan en `sonido.ts`, sin descargar muestras: son aproximaciones, no instrumentos grabados.
- Son bocetos originales, no transcripciones. Roraima usa una textura genérica a propósito: no imita un canto ni un toque indígena.
- El código de cada patrón se ve en la ficha y se puede abrir en strudel.cc.
- Strudel se carga recién al elegir el primer estado.

### Licencia

Strudel (`@strudel/core` y `@strudel/mini`) es AGPL-3.0: quien use la página tiene que poder acceder al código fuente. Por eso la página enlaza a Strudel y a este repositorio, que debe seguir público. El repositorio todavía no tiene archivo de licencia; falta decidirla (para esta obra tiene que ser compatible con AGPL-3.0).
