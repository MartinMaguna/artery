# Jardín Insular

Obra de Visuales (`/visuales/jardin-insular/`). Una isla con plantas que va de marchita a espléndida según los poemas que recibe.

- Obra: `public/js/obras/jardin-insular.js` (p5.js). Página y formulario: `src/pages/visuales/jardin-insular.astro`.
- Regla y energía: `src/lib/jardin.ts`. Textos: `src/content/piezas/jardin-insular.md`.

## La regla
Ocho líneas, una por cifra de la fecha (DD-MM-AAAA). La cifra es la cantidad de palabras; el cero es una línea en blanco. 30-12-2026 → 3, 0, 1, 2, 2, 0, 2, 6. La fecha es siempre la de Uruguay. Cuenta como palabra todo grupo separado por espacios que tenga una letra o un número.

## La energía
Va de 0 a 1. Un poema suma el 35 % de lo que falta para llegar a 1; un día sin poema quita el 25 % de lo que hay. El día en curso no resta.

| Días seguidos con poema | Energía | Estado |
| --- | --- | --- |
| 0 | 0 | Marchito |
| 1 | 0,35 | Con brotes |
| 3 | 0,73 | Verde |
| 5 | 0,88 | Frondoso |
| 7 | 0,95 | Espléndido |

## Dónde quedan los poemas
En el navegador de cada persona (`localStorage`, clave `arteria-jardin-insular`). No se envía nada: cada visitante tiene su jardín. Se pueden descargar en un .txt y borrar desde la página. Un jardín único y compartido necesitaría Firestore, reglas nuevas y moderación.

## La planta del poema
Cada poema suma una planta: una rama por línea y una hoja por palabra. La obra dibuja las últimas: hasta 24 en una pantalla grande y unas 10 en un teléfono.
