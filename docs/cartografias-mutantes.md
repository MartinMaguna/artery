# Cartografías mutantes

Portada de Posdata (`/posdata/`). El contorno real de América Latina y el Caribe se transforma sin cortes entre
cuatro sistemas de representación, en un ciclo de 36 segundos (después de una entrada más rápida): topografía, red orgánica, retícula y atlas.

**Lo que se ve dentro del contorno es procedural.** Las curvas no son elevación, los nodos no son ciudades, los
recorridos no son rutas y los vacíos no son faltantes de datos. Lo único real, por ahora, es la geometría.

## Fuente geográfica
- [Natural Earth](https://www.naturalearthdata.com/) 1:50m, **dominio público**, en la edición TopoJSON del paquete
  `world-atlas` 2 (licencia ISC).
- `scripts/geografia-latam.mjs` une los territorios de la región en una superficie sin fronteras internas y guarda
  `public/asset/geo/america-latina-y-el-caribe.json` (157 polígonos, 6.314 vértices, 107 KB). No simplifica la costa.
- Quedan afuera, por lejanía, Rapa Nui y Georgias del Sur. A esta escala, los islotes más chicos no figuran en la fuente.
- Proyección acimutal equivalente de Lambert centrada en 76° O, 12° S: conserva las áreas.

## Archivos
| Archivo | Qué hace |
|---|---|
| `src/components/PortadaPosdata.astro` | Portada: lienzo, texto en HTML, descripción accesible |
| `src/scripts/cartografias/config.ts` | **Parámetros visuales** y vínculos con datos |
| `src/scripts/cartografias/geografia.ts` | Lectura, proyección y distancia a la costa |
| `src/scripts/cartografias/red.ts` | Puntos, triangulación de Delaunay, recorridos, trayectorias |
| `src/scripts/cartografias/transicion.ts` | Motor de transformación: fase, pesos, posición de cada punto |
| `src/scripts/cartografias/{topografia,reticula,atlas}.ts` | Estados 1, 3 y 4 (GLSL) |
| `src/scripts/cartografias/capas.ts` | Dibujo: superficie, trazos y partículas (estado 2 y mezcla) |
| `src/scripts/obra-gl.ts` | Base WebGL 2 compartida con Pulso: ciclo, tamaño, pausa, calidad |

## Cambiar cómo se ve
Todo está en `config.ts`:
- `entrada`: los primeros 6 segundos, más rápidos: la red aparece, enseguida se vuelve retícula y de ahí pasa al atlas. `quieta`: qué segundo se ve con movimiento reducido.
- `ciclo`: segundos de la vuelta completa. `transicion`: cuánto dura cada mutación.
- `semilla`: otra red. `atlas.semilla`: otro reparto de celdas.
- `color.acento`: el cobrizo. `densidad`: cantidad de nodos, partículas y recorridos (escritorio y pantallas chicas).
- `topografia.curvas`, `reticula.paso`, `atlas.celda`, `atlas.vacios`: el detalle de cada estado.
- `intensidad`: cuánto se ve cada capa en cada estado, en el orden topografía, red, retícula, atlas.

Para mirar un momento puntual, en la consola: `ArteriaObras.pausar(true); Cartografias.ir(3.4)`.
Retícula: 3,4 s · atlas: 7,6 s · topografía: 16,6 s · red: 25,6 s.

El contorno se dibuja apenas llega la geometría, en un lienzo común; la obra lo reemplaza cuando termina sus cálculos.
«Cartografías mutantes» es el nombre interno: no aparece en la página.

## Decisiones técnicas
- **WebGL 2 sin Three.js**: es una escena plana; con sombreadores propios alcanza y la página carga menos.
- **d3-geo** proyecta y **d3-delaunay** arma la red. Las isolíneas se calculan en el sombreador y no con d3-contour,
  porque el campo cambia en cada cuadro.
- **Un solo conjunto de puntos** para los cuatro estados: caen sobre la curva de nivel, derivan en la red, se alinean a
  la retícula y se juntan en el borde de su celda. Las conexiones pasan de curva a codo de 90°.
- El tiempo del ruido no se reinicia, por eso el ciclo cierra sin salto.
- Se detiene fuera de pantalla y con la pestaña oculta; baja la resolución si el equipo no llega. Con movimiento
  reducido queda quieta. Sin WebGL 2 se dibuja una versión fija con la misma geometría.

## Pasar a datos reales
1. Preparar los datos en `datos/` y publicar el JSON resultante, con su fuente y licencia.
2. Crear una `CapaDeDatos`: una función que, para una longitud y latitud, devuelve un valor de 0 a 1, o `null` si no hay dato.
3. Sumarla a `VINCULOS` con su parámetro: `densidad`, `conexion`, `relieve` o `fragmentacion`.
4. Contar en la página qué se está viendo y de dónde sale.

`null` se dibuja como neutro: si la ausencia de datos es parte de la obra, conviene vincularla a `fragmentacion`.
