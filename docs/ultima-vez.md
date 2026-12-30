# La última vez que alguien dijo

Obra de Posdata: `/posdata/la-ultima-vez-que-alguien-dijo/`. Un poema hecho con publicaciones reales de Bluesky que contienen alguna de las 102 palabras elegidas por Martín.

## Cómo funciona

1. `netlify/functions/escucha.mjs` corre cada 30 minutos, **solo en producción**. Retoma el flujo público de Bluesky (Jetstream) en el punto exacto donde quedó y lee lo publicado desde entonces.
2. Se queda con lo que está en español y contiene una forma del diccionario, comprueba que la publicación siga en pie y no tenga restricciones, y guarda un tramo seguido, sin cambiarle nada.
3. Todo queda en Netlify Blobs (almacén `ultima-vez`). `netlify/functions/poesia.mjs` lo sirve en `/api/poesia/`.
4. La página se compila sin versos y los pide al abrirse. Sin datos o sin conexión, lo dice; nunca muestra versos de ejemplo.

No hay claves ni cuentas nuevas: el flujo y la búsqueda de Bluesky son públicos.

| Archivo | Qué tiene |
| --- | --- |
| `escucha/lexico.json` | Las 102 palabras y las reglas de sus formas. **Se edita a mano.** |
| `escucha/diccionario.json` | Lista final de formas. Se genera con `npm run escucha:diccionario`. |
| `escucha/config.mjs` | Ajustes: niveles, largo de los versos, topes por cuenta y por palabra. |
| `escucha/texto.mjs`, `moderacion.mjs` | Idioma, coincidencias, recorte y filtros. |
| `escucha/tanda.mjs`, `registro.mjs` | Una tanda de escucha y el archivo. |
| `src/scripts/ultima-vez/` | La página: Poema, Sedimentos, Deriva, Silencio y Léxico. |
| `src/content/piezas/la-ultima-vez-que-alguien-dijo.md` | Textos de la obra. |

## Diccionario

Cada forma tiene un nivel: exacta, flexiva (género, número, conjugación) o derivativa (otra palabra de la familia). Las formas ambiguas están en `dudosas` y **no se escuchan** hasta que Martín las apruebe: para aprobar una, se pasa a la regla que corresponda y se regenera el diccionario. En la página, cada palabra muestra en Léxico qué formas escucha y cuáles no.

## Operación

- **Apagarla:** variable `ESCUCHA_ACTIVA=no` en Netlify y volver a publicar. Deja de escuchar y de mostrar versos.
- **Otras variables, optativas:** `ESCUCHA_SERVIDORES` (Jetstream, separados por comas) y `ESCUCHA_BUSQUEDA`.
- **Moderar:** `/posdata/la-ultima-vez-que-alguien-dijo/moderar/`, con la misma cuenta de Google que el Acróstico. La sesión se verifica en el servidor.
- **Ver si anda:** el estado de la portada. «Interrumpida» aparece si pasan más de 95 minutos sin una tanda. El detalle está en Netlify, Logs, Functions, `escucha`.
- **Probar en la máquina:** `npm run build` y `node escucha/local.mjs --horas 1 --servir 4321`. Guarda en `.escucha/`, fuera del repositorio. Con `--seguir` escucha de continuo.
- **Pruebas:** `npm run probar:escucha`, también en cada PR.

### Vistas previas

Netlify no dispara funciones programadas en las vistas previas. Al compilarlas, `escucha/vista-previa.mjs` hace una tanda corta (unos 30 segundos) y deja la muestra en el almacén de ese deploy. A los siete días deja de verse, porque nadie comprueba ya si esos textos siguen publicados. Si falla, la vista previa sale sin versos.

## Costo

Sin servicios nuevos. En producción, la primera tanda completa (30/12/2026) tardó unos 20 segundos. A 48 tandas por día y 1 GB de memoria son unos 8 GB-hora por mes: **cerca de 80 créditos** en el plan por créditos de Netlify, más las visitas. Es una estimación: el dato cierto está en el panel de uso. El plan gratuito trae 300 por mes y, si se agotan, Netlify pausa todos los sitios de la cuenta. Cada publicación en producción gasta 15.

Netlify corta la función a los 30 segundos y la repite. Por eso los días del archivo se leen y guardan en paralelo, y una tanda que llega a menos de diez minutos de la anterior no hace nada.

Escuchar una vez por hora ahorra poco: casi todo el tiempo se va en leer el flujo, y habría que leer el doble en cada tanda. Para gastar menos hay que escuchar solo una parte del día (el resto queda como período no observado) o correr la escucha en una máquina propia.

## Personas

- No se guardan nombres, perfiles, imágenes ni la publicación entera. El enlace a la fuente incluye el identificador público de la cuenta.
- Salidas: borrar la publicación, publicar `#fueradelpoema` o señalar el verso. También se van los versos de cuentas cerradas o que piden no mostrarse sin sesión. En cada tanda se vuelven a comprobar 200 versos, por turno.
- De quien sale se guarda solo una huella, para no volver a incluirlo.
- Hasta diez versos señalados quedan ocultos a la espera de revisión; el resto entra a la lista sin ocultarse, para que nadie pueda vaciar la obra.
- **Falta:** las [guías de Bluesky](https://bsky.network/docs/developer-guidelines/) piden un contacto público que alguien lea. Hay que elegir cuál y sumarlo a «Si un verso es tuyo».
- Este documento no es un dictamen jurídico sobre el uso de los fragmentos.

## Límites

- La búsqueda hacia atrás es una muestra (hasta 8 versos por palabra), no el historial de Bluesky. Se marca y se cuenta aparte.
- Los filtros son listas y reglas: se les pueden escapar textos hirientes o ironías. Para eso están la señal y el panel.
- Se usa Jetstream v1: para retomar media hora de flujo tarda unos segundos, contra varios minutos de v2 en las pruebas. Bluesky recomienda [v2](https://bsky.network/docs/jetstream) para proyectos nuevos; si retiran v1, hay que cambiar `escucha/red.mjs`.
- Si el servicio está caído más tiempo del que Jetstream retiene, ese período queda anotado como no observado.
- El archivo no tiene copia de seguridad automática fuera de Netlify.
