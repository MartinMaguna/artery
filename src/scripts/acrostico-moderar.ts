// Panel de moderación del Acróstico. Solo la cuenta cuyo UID figura en firestore.rules puede cambiar estados.
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, updateDoc, writeBatch, type Unsubscribe } from 'firebase/firestore';
import { app, db } from '../lib/firebase';
import { versos, aVerso, porFecha, COLECCION, type Estado, type Verso } from '../lib/acrostico';

const auth = getAuth(app);
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const aviso = $('aviso');
const formatoFecha = new Intl.DateTimeFormat('es-UY', { dateStyle: 'medium', timeStyle: 'short' });

let dejarDeEscuchar: Unsubscribe | null = null;
let anteriores: Verso[] = [];

function avisar(texto: string, error = false) {
  aviso.textContent = texto;
  aviso.className = 'moderar__aviso' + (error ? ' error' : '');
}

function explicarError(e: unknown) {
  const codigo = (e as { code?: string })?.code ?? '';
  if (codigo.includes('permission-denied')) {
    return `Esta cuenta no tiene permiso para moderar. Si es la tuya, pasale este identificador a Claude para sumarlo a las reglas: ${auth.currentUser?.uid ?? ''}`;
  }
  if (codigo.includes('popup-closed') || codigo.includes('cancelled-popup')) return 'Se cerró la ventana de Google antes de entrar.';
  if (codigo.includes('unauthorized-domain')) return 'Este dominio no está autorizado en Firebase Authentication (Configuración → Dominios autorizados).';
  return 'Algo salió mal. Detalle técnico: ' + (codigo || String(e));
}

$('entrar').addEventListener('click', async () => {
  avisar('');
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    avisar(explicarError(e), true);
  }
});
$('salir').addEventListener('click', () => signOut(auth));

onAuthStateChanged(auth, (usuario) => {
  document.querySelectorAll<HTMLElement>('[data-con-sesion]').forEach((el) => (el.hidden = !usuario));
  document.querySelectorAll<HTMLElement>('[data-sin-sesion]').forEach((el) => (el.hidden = !!usuario));
  dejarDeEscuchar?.();
  dejarDeEscuchar = null;
  if (!usuario) return;
  $('cuenta').textContent = usuario.email ?? usuario.displayName ?? 'cuenta sin correo';
  $('uid').textContent = usuario.uid;
  dejarDeEscuchar = onSnapshot(
    versos(),
    (snap) => {
      const todos: Verso[] = [];
      snap.forEach((d) => {
        const v = aVerso(d.id, d.data());
        if (v) todos.push(v);
      });
      todos.sort(porFecha).reverse(); // lo más nuevo primero
      pintar(todos);
    },
    (e) => avisar(explicarError(e), true),
  );
});

function pintar(todos: Verso[]) {
  const grupos: Record<Estado, Verso[]> = { pendiente: [], aprobado: [], rechazado: [] };
  anteriores = [];
  for (const v of todos) {
    if (v.estado && v.estado in grupos) grupos[v.estado].push(v);
    else anteriores.push(v);
  }
  for (const estado of Object.keys(grupos) as Estado[]) {
    $(`cuenta-${estado}`).textContent = `(${grupos[estado].length})`;
    $(`lista-${estado}`).replaceChildren(...grupos[estado].map(item));
  }
  $('bloque-anteriores').hidden = anteriores.length === 0;
  $('cuenta-anteriores').textContent = String(anteriores.length);
  $('lista-anteriores').replaceChildren(...anteriores.map(item));
}

const ACCIONES: Record<Estado, string> = { aprobado: 'Aprobar', rechazado: 'Rechazar', pendiente: 'Volver a pendiente' };

function item(v: Verso) {
  const li = document.createElement('li');
  const texto = document.createElement('p');
  texto.className = 'verso';
  texto.textContent = v.versoCompleto;
  const fecha = document.createElement('span');
  fecha.className = 'fecha';
  fecha.textContent = v.fecha ? formatoFecha.format(v.fecha) : 'sin fecha';
  texto.append(fecha);

  const acciones = document.createElement('div');
  acciones.className = 'acciones';
  const destinos: Estado[] =
    v.estado === 'aprobado' ? ['rechazado'] : v.estado === 'rechazado' ? ['aprobado', 'pendiente'] : ['aprobado', 'rechazado'];
  for (const destino of destinos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.estado = destino;
    b.textContent = ACCIONES[destino];
    b.setAttribute('aria-label', `${ACCIONES[destino]}: ${v.versoCompleto}`);
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await updateDoc(doc(db, COLECCION, v.id), { estado: destino });
        avisar(`${ACCIONES[destino]} hecho: «${v.versoCompleto}».`);
      } catch (e) {
        b.disabled = false;
        avisar(explicarError(e), true);
      }
    });
    acciones.append(b);
  }
  li.append(texto, acciones);
  return li;
}

$('aprobar-anteriores').addEventListener('click', async () => {
  const boton = $<HTMLButtonElement>('aprobar-anteriores');
  if (!anteriores.length) return;
  if (!confirm(`¿Aprobar los ${anteriores.length} versos anteriores? Siguen visibles en el poema como hasta ahora.`)) return;
  boton.disabled = true;
  try {
    // Un lote admite hasta 500 escrituras
    for (let i = 0; i < anteriores.length; i += 400) {
      const lote = writeBatch(db);
      anteriores.slice(i, i + 400).forEach((v) => lote.update(doc(db, COLECCION, v.id), { estado: 'aprobado' }));
      await lote.commit();
    }
    avisar('Listo: los versos anteriores quedaron aprobados.');
  } catch (e) {
    avisar(explicarError(e), true);
  } finally {
    boton.disabled = false;
  }
});
