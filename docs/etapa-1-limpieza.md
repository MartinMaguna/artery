# Etapa 1 · Limpieza: inventario y propuesta

> **Aplicada el 14/12/2026** con las opciones recomendadas: A y B completos, C archivados en `Downloads/arteria-medios-archivo/` (32 archivos, copia verificada byte a byte) y quitados del repo, D movidos a `laboratorio/borradores/` con redirecciones 301.

Inventario hecho el 14/12/2026 sobre la rama `feat/etapa-1`: qué archivo se usa desde qué página (HTML, JS, CSS y JSON) y qué referencias apuntan a archivos que no existen.

«Publicado» significa que se llega a la página desde el menú o desde una sección. «Borrador» significa que existe en el servidor pero ninguna página enlaza a ella.

> Todo lo que se borra sigue en el historial de Git y se puede recuperar. Borrar archivos **no achica** lo que pesa el repositorio al clonarlo (~265 MB de historial): para eso hay que reescribir el historial, algo que solo conviene hacer al final de la migración y con una decisión aparte.

## A. Arreglos de cosas rotas (el sitio publicado mejora)

| Archivo | Problema | Arreglo |
|---|---|---|
| `poesia/poema-sintierra_3.js` | Pide `asset/maos/maos04.webm`, que no existe (da 404 en arteria.uy). Existe `maos04.mp4`. | Apuntar a `maos04.mp4`. |
| `pages/about.html` | Carga `/pages/pulso.js`, que fue borrado (404). El poema de Pulso ya funciona con el código que está dentro de la página. | Quitar esa etiqueta `<script>`. |
| `pages/poesia.html` | Imágenes con espacios y tildes en el nombre. | Renombrar a `poeticas-transfronterizas-portada.png` y `acrostico-portada.png` y actualizar la referencia. |

## B. Borrar: vacíos, duplicados exactos y rotos (sin efecto en el sitio publicado)

| Archivo | Motivo |
|---|---|
| `pages/sketch-about.js`, `poesia/poema-criptograma.json`, `posdata/posdata-arte.json` | Vacíos (0 bytes) y nadie los usa. |
| `ensayos/idea.html`, `ensayos/musica.html` | Copias exactas de la plantilla de `ensayo-estetica-dato.html`; ninguna página enlaza a ellas. |
| `prueba/` | Página rota: importa `../firebase.js`, que no existe. |
| `asset/espinadorsal03.jpg` | Copia exacta de `espinadorsal02.jpg`. |
| `asset/poesiasintierra-tati.mp3` | Copia exacta de `jandi-poesiasintierra-02.mp3`. |
| `posdata/mushroom-2.obj` | Copia exacta de `asset/mushroom-2.obj` (2,3 MB). |
| `asset/gen_titeratura-electrónica/` | Dos imágenes que no usa nadie (una es copia de `gen_copiar/`); la carpeta tiene una errata y una tilde en el nombre. |
| `asset/Portada Acróstico.png` | Nadie la usa. |
| `package-lock.json` | Bloquea dependencias que no se usan. |

Y además:
- `package.json` queda mínimo: nombre `arteria`, privado, sin dependencias. Sacamos Express, body-parser, cors, nodemon, Firebase y RiTa por npm, que no se usan: Firebase y RiTa se cargan desde CDN. Netlify deja de instalar paquetes en cada deploy.
- `asset/cdn.txt` pasa a `docs/librerias-cdn.md`, para que deje de publicarse.

## C. Medios sin uso (~71 MB): decisión de Martín

Ninguna página los usa. Pueden ser materia prima para obras futuras.

| Tipo | Archivos |
|---|---|
| Audio | `Argentina_Zamba_70bpm.mp3`, `Brasil_Forro_70bpm.mp3`, `Uruguay_Candombe_70bpm.mp3`, `abisal.mp3`, `abisal1.mp3`, `viento.mp3`, `vitruvio1.mp3`, `voz_poesiasintierra.mp3` (6,7 MB), `jandi-poesiasintierra-01.mp3/.ogg`, `jandi-poesiasintierra-02.mp3/.ogg` |
| Video | `videosintierra.mp4` (la obra usa la versión `.webm`) |
| 3D | `marte.glb` (10 MB), `planta.obj`, `usdz.obj`, `scene.gltf`, `scene.obj`, `mushroom-2.obj` (+ `posdata/mushroom-2.mtl`, `posdata/mushroom-2.jpg`) |
| Imagen | `Portada_UPM.gif` (9 MB), `Portada_Acrostico.gif`, `UPM.png`, `earthmap.jpg`, `earthnormal.jpg`, `espinadorsal01.jpg`, `espinadorsal02.jpg`, `poesiasintierra.jpg`, `poesiasintierra_image_02.png`, `poesiasintierra_image_03.png`, `gen_arte_electronico/Arpanet_1972_Map.png` |

Opción recomendada: copiarlos a una carpeta fuera del repositorio (`Downloads/arteria-medios-archivo/`) y después sacarlos del repo. Cuando haya cuenta de Cloudinary, se suben allí.

## D. Borradores y experimentos (sin enlaces): decisión de Martín

`poesia/poema-criptograma.*`, `poesia/poema-exhumar-lengua.js`, `poesia/poema-transfronterizo2.js` (comentado), `posdata/posdata-fungarium.*` (+ `asset/reconstructed_base_shape.obj`, 6 MB), `posdata/posdata-herbario.html` y `posdata/posdata-arte.html` (cargan un JS que no existe), `posdata/estetica-dato.*` (JS vacío), `posdata/rita.*`, `posdata/hydra.*`, `shader/`, `three.js/`, `z lottie/`, `borrador-sketches.js`, `pages/sketch-ensayos.js`.

Opciones:
1. **Moverlos a `laboratorio/borradores/`** (recomendada): quedan juntos, siguen accesibles por URL para probarlos y en la Etapa 5 se decide cuál se convierte en obra.
2. Dejarlos donde están.
3. Borrarlos (siguen en el historial de Git).

## Fuera de esta etapa

- Subir los medios de las obras publicadas a Cloudinary: cuando exista la cuenta (Etapa 1b).
- `ensayos/ensayo-estetica-dato.html` está enlazado desde Ensayos pero es una plantilla sin contenido: se resuelve en la Etapa 3.
