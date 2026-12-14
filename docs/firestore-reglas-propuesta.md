# Reglas de Firestore: diagnóstico y propuesta

Proyecto: `arteria-62901` · Colección: `versosUPM` (obra *Acróstico*, `poesia/acrostico/`)

## Qué permitían hasta el 14/12/2026

```
match /versosUPM/{docId} {
  allow read, write: if true;
}
```

`write` incluye **crear, modificar y borrar**, y no hay ninguna condición. Como la configuración web de Firebase es pública por diseño, cualquier persona puede, con unas líneas de código y sin pasar por el formulario:

| Riesgo | Consecuencia |
|---|---|
| Borrar todos los documentos | Se pierden los 37 versos reunidos desde mayo de 2025. Firestore no tiene papelera. |
| Modificar versos existentes | Se reescribe lo que escribió el público. |
| Crear documentos sin límite | Spam, textos ofensivos o de miles de caracteres que aparecen en la obra al instante, y consumo de la cuota gratuita. |
| Saltear las validaciones | La regla «empieza con U, P o M» solo existe en el navegador. |

Estado de los datos al 14/12/2026 (lectura pública): 37 documentos. 34 tienen la forma actual (`versoCompleto`, `palabras`, `timestamp`) y 3 tienen una forma anterior (`letra`, `verso`, `timestamp`) que la obra ya no muestra. No se ven señales de vandalismo.

## Nivel 1: compatible con la obra actual — ✅ APLICADO el 14/12/2026

Verificado ese día: borrar un documento devuelve 403, la lectura pública funciona y un verso enviado desde la obra se guardó correctamente.

No requiere cambiar código. La obra sigue leyendo todo y creando versos igual que ahora, pero:

- nadie puede modificar ni borrar;
- solo se aceptan documentos con exactamente los campos que envía el formulario;
- cada palabra o verso empieza con U/Ú, P y M respectivamente y tiene como máximo 120 caracteres;
- `versoCompleto` tiene que ser la unión de las tres palabras (no se puede colar otro texto);
- la fecha la pone el servidor (`serverTimestamp()`), no el visitante.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function textoValido(t, patron) {
      return t is string && t.size() > 0 && t.size() <= 120 && t.matches(patron);
    }

    function versoValido(d) {
      return d.keys().hasOnly(['versoCompleto', 'palabras', 'timestamp'])
        && d.keys().hasAll(['versoCompleto', 'palabras', 'timestamp'])
        && d.palabras is map
        && d.palabras.keys().hasOnly(['U', 'P', 'M'])
        && d.palabras.keys().hasAll(['U', 'P', 'M'])
        && textoValido(d.palabras.U, '[UÚ].*')
        && textoValido(d.palabras.P, 'P.*')
        && textoValido(d.palabras.M, 'M.*')
        && d.versoCompleto == d.palabras.U + ' ' + d.palabras.P + ' ' + d.palabras.M
        && d.timestamp == request.time;
    }

    match /versosUPM/{docId} {
      allow read: if true;
      allow create: if versoValido(request.resource.data);
      allow update, delete: if false;
    }
  }
}
```

La página `prueba/` envía otra forma de documento y quedaría rechazada, pero ya está rota (importa un archivo que no existe) y se elimina en la Etapa 1.

### Cómo aplicarlo (lo hace Martín)

1. Consola de Firebase → **Firestore Database** → **Reglas**.
2. Reemplazar el texto por el de arriba.
3. Antes de publicar, usar el **Rules Playground** (botón en la misma pantalla) para probar *delete* en `/versosUPM/cualquiera`: debe **denegarse**. (La creación no se puede simular bien ahí, porque el playground no reproduce `serverTimestamp()`.)
4. **Publicar** y enviar un verso real desde https://arteria.uy/poesia/acrostico/poema-acrostico.html. Tiene que aparecer el mensaje «¡Versos enviados correctamente!» y el verso en el poema.
5. Si aparece «Error al guardar los versos», volver a pegar las reglas anteriores (están en `firestore.rules`), publicarlas y avisarle a Claude con el error que muestre la consola del navegador.
6. Si funciona, avisarle a Claude para que actualice `firestore.rules` con lo aplicado.

> Estas reglas no se probaron en el emulador de Firebase. Los pasos 3 a 5 sirven para comprobarlas, y el paso 5 permite volver atrás en un minuto.

## Nivel 2: Etapa 6 (moderación)

> Implementado en la Etapa 6 con algunos cambios (sin App Check por ahora; aprobación de los versos anteriores desde el panel, sin script). Ver `docs/etapa-6-moderacion.md`.

Requiere cambiar la obra, por eso se hace junto con la Etapa 6:

- Cada envío nuevo se guarda con `estado: 'pendiente'`. Solo se permite crearlo así.
- El público lee solo los documentos con `estado == 'aprobado'`, y la consulta de la obra agrega ese filtro.
- La aprobación se hace desde un panel protegido con Firebase Authentication (solo la cuenta de Martín, verificada por UID en las reglas).
- Los 34 versos actuales se marcan como `aprobado` con un script de migración que se revisa antes de ejecutarlo.
- Se activa Firebase App Check (reCAPTCHA Enterprise) para frenar envíos automatizados.
- En instalaciones en vivo, cada sesión puede configurarse con publicación inmediata.

## Otras medidas (independientes de las reglas)

- **Restringir la API key** en Google Cloud Console → *APIs y servicios* → *Credenciales*: limitar los referentes HTTP a `arteria.uy/*`, `*.arteria.uy/*` y `*.netlify.app/*`. Esto no reemplaza a las reglas, pero dificulta el uso de la clave desde otros sitios.
- **Copias de seguridad**: las copias programadas y la recuperación a un momento dado (PITR) de Firestore requieren el plan Blaze. En el plan gratuito, exportar la colección periódicamente (Claude puede preparar un script que la guarde como JSON).
