# Etapa 6: moderación del Acróstico

## Qué cambia

- **Envío**: cada verso nuevo se guarda con `estado: 'pendiente'`. Quien lo envía lee «Tu verso quedó en revisión».
- **Lectura**: el poema (`/poesia/acrostico/`) y la proyección muestran solo los versos con `estado: 'aprobado'`.
- **Panel** (`/poesia/acrostico/moderar/`): entrás con tu cuenta de Google y aprobás, rechazás o devolvés a pendiente.
  Rechazar no borra: saca el verso de la vista pública. Nadie puede borrar documentos.
  El panel no está enlazado desde el menú y no lo indexan los buscadores.
- **Proyección** (`/poesia/acrostico/proyeccion/`): pantalla completa para una sala. Muestra el último verso aprobado
  en grande, los seis anteriores y un QR que abre el formulario en el celular (`/poesia/acrostico/#sumar`).
  Los versos aparecen en tiempo real a medida que los aprobás.
- **Código**: la configuración de Firebase está en un solo lugar (`src/lib/firebase.ts`) y la lógica del Acróstico
  en `src/lib/acrostico.ts`. Firebase se instala con npm con versión fija, en lugar de cargarse desde el CDN de Google.

## Orden para activarlo sin cortar la obra

Las reglas cambian en dos pasos para que arteria.uy nunca quede sin versos.

| Paso | Quién | Qué |
|---|---|---|
| 1 | Martín | Activar el acceso con Google en Firebase y autorizar los dominios (abajo). |
| 2 | Martín | Entrar al panel en la vista previa del PR y pasarle a Claude el **UID** que muestra. |
| 3 | Claude | Poner ese UID en `reglas/firestore-etapa6-*.rules`. |
| 4 | Claude | ✅ 14/12/2026: reglas de transición publicadas con la herramienta de Firebase (lectura 200, borrado 403). |
| 5 | Martín | En el panel de la vista previa: **Aprobar los versos anteriores**. Probar enviar, aprobar y rechazar. |
| 6 | Claude + Martín | Unir a `develop` y a `main` (con tu confirmación). |
| 7 | Claude | Publicar `reglas/firestore-etapa6-final.rules` (con el OK de Martín) y copiarlo a `firestore.rules`. |

Si algo falla en el paso 4 o 7, se vuelve a pegar el texto de `firestore.rules` (lo que está en producción) y se publica.

### Paso 1: acceso con Google (consola de Firebase, proyecto arteria-62901)

1. **Authentication** → **Comenzar** (si no está activado) → **Método de acceso** → **Google** → Habilitar → Guardar.
2. **Authentication** → **Configuración** → **Dominios autorizados** → Agregar:
   - `arteria.uy`
   - `www.arteria.uy`
   - el dominio de la vista previa, por ejemplo `deploy-preview-6--roaring-nougat-f606e4.netlify.app`
     (Firebase no acepta comodines; cuando termine la etapa se puede quitar).

`localhost` ya viene autorizado.

### Paso 2: tu UID

Entrá a `/poesia/acrostico/moderar/` en la vista previa con tu cuenta de Google. El panel muestra
«Identificador (UID)». No es un secreto (solo identifica la cuenta; las reglas son las que dan el permiso), así que
puede ir en el repositorio.

## Reglas

- `firestore.rules`: lo que está **en producción** (nivel 1 hasta el paso 7).
- `reglas/firestore-etapa6-transicion.rules`: lectura pública como hoy; acepta versos viejos y pendientes;
  solo la cuenta moderadora cambia el `estado`.
- `reglas/firestore-etapa6-final.rules`: el público lee solo aprobados y crea solo pendientes; la moderadora lee todo
  y solo cambia el `estado`. Nadie modifica el texto ni borra.

> No se probaron en el emulador de Firebase. Antes de publicar, usá el **Rules Playground**: un *get* sin sesión
> a un documento aprobado debe permitirse y un *delete* debe denegarse.

Los 3 documentos con la forma más antigua (`letra`, `verso`) no se muestran en la obra desde antes de esta etapa
y quedan sin estado: con las reglas finales nadie los ve salvo la moderadora.

## Pendiente para más adelante

- **App Check** (frenar envíos automáticos con reCAPTCHA): decidido dejarlo para después.
- **Sesiones del Laboratorio** (`/laboratorio/<sesion>/proyeccion/` con publicación inmediata por sesión).
- **Copia de seguridad**: exportar la colección a JSON cada tanto.
