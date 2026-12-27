# Chispa de mar

Ecosistema bioluminiscente (`/visuales/chispa-de-mar/`), a partir del poema de Martín Maguna. WebGL 2 sin librerías, sobre la base común `src/scripts/obra-gl.ts`.

| Archivo | Qué hace |
| --- | --- |
| `src/scripts/chispa/vida.ts` | Los organismos y cómo reaccionan. No sabe nada del dibujo |
| `src/scripts/chispa/sombras.ts` | Sombreadores: criaturas, cuerpo, estelas, resplandor |
| `src/scripts/chispa/obra.ts` | Arma la escena por capas y lee el movimiento de la silueta |
| `src/scripts/chispa/camara.ts` | Abre y apaga la cámara |
| `public/js/obras/chispa-vision.js` | Encuentra la silueta, en un proceso aparte |
| `src/scripts/chispa/mesa.ts` | Controles, versos y ajustes |
| `src/scripts/chispa/valores.ts` | Valores iniciales y lectura de configuraciones importadas |

El poema está en `src/content/piezas/chispa-de-mar.md`. Los versos que aparecen sobre la obra están en `mesa.ts`: si cambia el poema, cambiarlos también ahí.

## Decisiones
- **Sin Three.js.** El sitio ya tiene una base propia de WebGL 2 y las criaturas son procedurales: sumar otro motor agregaba peso sin cambiar el resultado.
- **Sin seguimiento de articulaciones.** Alcanza con la silueta y su diferencia entre un momento y otro, que responde igual a una mano que a todo el cuerpo, de pie o en una silla.
- **Sin sonido** por ahora.
- **Sin cámara** la obra está completa: cursor, dedo o flechas.
- **Movimiento reducido:** si el sistema lo pide, la obra está quieta hasta entrar y después va mucho más lenta y sin estelas.

## Privacidad
La imagen se procesa en el navegador y se descarta. No se graba, guarda ni envía. MediaPipe trae un aviso de uso hacia un servidor de Google: `chispa-vision.js` corta toda conexión externa **antes** de cargarlo. No quitar ese bloque al actualizar la librería.

## Recursos y licencias
| Recurso | Origen | Licencia |
| --- | --- | --- |
| Criaturas, plantas, fondo y estelas | Código propio | Del proyecto |
| MediaPipe Tasks Vision 1.5.0 | npm `@mediapipe/tasks-vision`, en `public/asset/mediapipe-1.5.0/` | Apache-2.0 (`LICENSE` y `NOTICE` en la carpeta) |
| Modelo `selfie_segmenter` (float16) | storage.googleapis.com/mediapipe-models | Apache-2.0, según la [ficha del modelo](https://developers.google.com/static/ml-kit/images/vision/selfie-segmentation/selfie-model-card.pdf) de Google |

Las imágenes de referencia no se usan ni se publican.

## Agregar una especie
Sumar sus agentes en `Vida.poblar` y `avanzar`, su par de sombreadores en `ESPECIES` y su llamada en `organismos()` de `obra.ts`.
