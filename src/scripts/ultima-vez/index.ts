/**
 * «La última vez que alguien dijo»: las cinco formas de leer.
 * Todo texto que llega se escribe con textContent: nada de lo que alguien publicó se interpreta como HTML.
 */
import { sorteo } from '../obra-gl';
import { archivo, cifra, fechaDia, fechaHora, hace, plural, presente, senalar, type Familia, type Fragmento, type Presente } from './datos';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const crear = <K extends keyof HTMLElementTagNameMap>(tipo: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...hijos: (Node | string)[]) => {
  const n = Object.assign(document.createElement(tipo), props);
  n.append(...hijos);
  return n;
};
const quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TIPO = { exacta: 'tal cual', flexiva: 'en otra forma', derivativa: 'en una palabra de su familia' } as const;

let datos: Presente | null = null;
const fragmentos = new Map<string, Fragmento>();
const etiqueta = (id: string) => datos?.familias.find((f) => f.id === id)?.etiqueta ?? id;

// ---------- Un verso ----------
function pintar(nodo: HTMLElement, f: Fragmento) {
  nodo.replaceChildren();
  let i = 0;
  for (const h of [...f.halladas].sort((a, b) => a.inicio - b.inicio)) {
    if (h.inicio < i) continue;
    nodo.append(f.texto.slice(i, h.inicio), crear('em', { textContent: f.texto.slice(h.inicio, h.inicio + h.largo) }));
    i = h.inicio + h.largo;
  }
  nodo.append(f.texto.slice(i));
}
function verso(f: Fragmento) {
  fragmentos.set(f.id, f);
  const b = crear('button', { type: 'button', className: 'verso' });
  b.dataset.id = f.id;
  b.setAttribute('aria-haspopup', 'dialog');
  pintar(b, f);
  return b;
}
/** Cambia un verso por otro sin mover el foco ni la lectura. */
function reemplazar(b: HTMLElement, f: Fragmento) {
  fragmentos.set(f.id, f);
  b.dataset.id = f.id;
  if (quieta) return pintar(b, f);
  b.dataset.cambia = '';
  setTimeout(() => { pintar(b, f); delete b.dataset.cambia; }, 700);
}

// ---------- Estado de la escucha ----------
function decirEstado() {
  const n = $('[data-estado]'), p = $('[data-punto]');
  const d = datos;
  p.toggleAttribute('data-vivo', d?.estado === 'escuchando');
  const texto = !d ? 'No se pudo abrir el archivo. Probá de nuevo en un rato.'
    : d.estado === 'sin-datos' ? 'La escucha todavía no empezó: no hay versos.'
    : d.estado === 'iniciando' ? 'Empezando a escuchar.'
    : d.estado === 'muestra' ? `Vista previa: versos reales, encontrados ${hace(d.actualizado!)}. Acá no se sigue escuchando.`
    : d.estado === 'interrumpida' ? `Escucha interrumpida${d.actualizado ? `. La última fue ${hace(d.actualizado)}` : ''}.`
    : `Escuchando. La última escucha fue ${hace(d.actualizado!)}; vuelve cada ${d.cadencia} minutos.`;
  if (n.textContent !== texto) n.textContent = texto;
}

// ---------- Portada: el vocabulario, más nítido cuanto más reciente ----------
function encender() {
  if (!datos) return;
  for (const f of datos.familias) {
    const s = document.querySelector<HTMLElement>(`[data-palabra="${f.id}"]`);
    if (!s) continue;
    const dias = f.ultima ? (Date.now() - f.ultima) / 864e5 : Infinity;
    s.dataset.luz = dias < 1 ? '3' : dias < 7 ? '2' : dias < 45 ? '1' : '0';
  }
}

// ---------- Poema perpetuo ----------
const poema = $<HTMLOListElement>('[data-poema]');
const cantidad = $<HTMLSelectElement>('[data-cantidad]');
let semillaPoema = Math.floor(Math.random() * 1e6);
let pausado = false;

function mezclar<T>(lista: T[], semilla: number) {
  const azar = sorteo(semilla), l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
/** Las palabras elegidas quedan fijas hasta que se pida otra selección; el orden es el del vocabulario. */
function elegidas() {
  const n = Number(cantidad.value), ids = datos!.familias.map((f) => f.id);
  const quedan = new Set(n >= ids.length ? ids : mezclar(ids, semillaPoema).slice(0, n));
  return datos!.familias.filter((f) => quedan.has(f.id));
}
function renglon(f: Familia) {
  const li = crear('li');
  li.dataset.familia = f.id;
  li.append(f.verso ? verso(f.verso) : crear('p', { className: 'espera', textContent: `${f.etiqueta.toLowerCase()}, en espera` }));
  return li;
}
function armarPoema() {
  const hay = !!datos?.total;
  $('[data-vacio-poema]').hidden = hay;
  $('[data-vacio-poema]').textContent = datos ? 'Todavía no hay versos. Aparecerán cuando la escucha encuentre las primeras palabras.' : 'El archivo no responde. Los versos no se inventan: cuando vuelva, van a estar acá.';
  if (!hay) return poema.replaceChildren();
  poema.replaceChildren(...elegidas().map((f, i) => {
    const li = renglon(f);
    li.style.setProperty('--sangria', String([0, 14, 4, 30, 9, 22, 0, 38, 17][i % 9]));
    return li;
  }));
}
function actualizarPoema() {
  if (pausado || !datos) return;
  if (!poema.children.length) return armarPoema();
  for (const li of [...poema.children] as HTMLElement[]) {
    const f = datos.familias.find((x) => x.id === li.dataset.familia), b = li.querySelector<HTMLElement>('.verso');
    if (!f) continue;
    if (f.verso && b) { if (b.dataset.id !== f.verso.id) reemplazar(b, f.verso); } else if (f.verso || b) li.replaceChildren(renglon(f).firstChild!);
  }
}
cantidad.addEventListener('change', () => datos && armarPoema());
$('[data-otra]').addEventListener('click', () => { semillaPoema = Math.floor(Math.random() * 1e6); if (datos) armarPoema(); });
$('[data-pausar]').addEventListener('click', (e) => {
  pausado = !pausado;
  const b = e.currentTarget as HTMLElement;
  b.setAttribute('aria-pressed', String(pausado));
  b.textContent = pausado ? 'Seguir' : 'Pausar';
  if (!pausado) refrescar();
});

// ---------- Sedimentos ----------
const capas = $('[data-sedimentos]'), mas = $<HTMLButtonElement>('[data-mas]'), fin = $('[data-fin]'), nuevas = $<HTMLButtonElement>('[data-nuevas]');
const filtros = $<HTMLFormElement>('[data-filtros]');
const lectura = { cursor: null as string | null, frontera: 0, pidiendo: false, empezo: false, agotado: false, turno: 0, dia: '' };
/** Más que esto en la página y se sueltan las capas de más arriba, sin mover lo que se está leyendo */
const MAXIMO = 1200;

const consulta = () => {
  const d = new FormData(filtros);
  return { familia: d.getAll('familia').join(','), tipo: d.get('tipo') as string, origen: d.get('origen') as string, desde: d.get('desde') as string, hasta: d.get('hasta') as string, orden: d.get('orden') as string };
};
async function cargar(reiniciar = false) {
  if (reiniciar) {
    Object.assign(lectura, { cursor: null, agotado: false, empezo: true, dia: '', pidiendo: false, turno: lectura.turno + 1, frontera: datos?.actualizado ?? Date.now() });
    capas.replaceChildren();
    fin.textContent = '';
    nuevas.hidden = true;
  }
  if (lectura.pidiendo || lectura.agotado) return;
  lectura.pidiendo = true;
  mas.hidden = true;
  const turno = lectura.turno, q = consulta();
  try {
    const r = await archivo({ ...q, limite: 40, cursor: lectura.cursor, frontera: lectura.frontera });
    if (turno !== lectura.turno) return;
    for (const f of r.fragmentos) {
      if (capas.querySelector(`[data-id="${f.id}"]`)) continue;
      const dia = fechaDia(f.publicado);
      if (dia !== lectura.dia) { lectura.dia = dia; capas.append(crear('h3', { textContent: dia })); }
      capas.append(verso(f));
    }
    lectura.cursor = r.cursor;
    lectura.agotado = r.fin;
    if (r.fin) {
      const hay = capas.childElementCount > 0, filtrado = !!(q.familia || q.tipo || q.origen || q.desde || q.hasta);
      fin.textContent = !hay ? (filtrado ? 'No hay versos registrados con esa búsqueda.' : 'El archivo todavía está vacío.')
        : filtrado || q.orden === 'asc' ? 'No hay más versos.'
        : `Inicio del archivo. La escucha empezó el ${fechaHora(datos?.inicio ?? lectura.frontera)}; lo anterior viene de una búsqueda hacia atrás.`;
    }
    podar();
  } catch (e) {
    if (turno !== lectura.turno) return;
    console.warn(e);
    fin.textContent = 'No se pudo leer el archivo.';
    lectura.agotado = false;
  } finally {
    if (turno === lectura.turno) { lectura.pidiendo = false; mas.hidden = lectura.agotado; mas.textContent = fin.textContent.startsWith('No se pudo') ? 'Probar de nuevo' : 'Cargar más'; }
  }
}
function podar() {
  const sobran = capas.childElementCount - MAXIMO;
  if (sobran <= 0 || capas.contains(document.activeElement)) return;
  const antes = capas.getBoundingClientRect().height;
  for (let i = 0; i < sobran; i++) capas.firstElementChild!.remove();
  if (!capas.previousElementSibling?.matches('[data-podadas]')) {
    const b = crear('button', { type: 'button', className: 'enlace', textContent: 'Volver al principio' });
    b.dataset.podadas = '';
    b.addEventListener('click', () => { b.remove(); cargar(true); $('#lectura').scrollIntoView(); });
    capas.before(b);
  }
  window.scrollBy(0, capas.getBoundingClientRect().height - antes);
}
mas.addEventListener('click', async () => {
  // Con el teclado, el foco sigue en el primer verso nuevo
  const ultimo = capas.lastElementChild, conTeclado = mas.matches(':focus-visible');
  await cargar();
  if (conTeclado) [...capas.querySelectorAll<HTMLElement>('.verso')].find((v) => !ultimo || ultimo.compareDocumentPosition(v) & Node.DOCUMENT_POSITION_FOLLOWING)?.focus();
});
new IntersectionObserver(([e]) => { if (e.isIntersecting && lectura.empezo && !fin.textContent!.startsWith('No se pudo')) cargar(); }, { rootMargin: '900px 0px' }).observe(fin);
filtros.addEventListener('submit', (e) => { e.preventDefault(); cargar(true); });
filtros.addEventListener('reset', () => setTimeout(() => cargar(true)));
nuevas.addEventListener('click', () => { cargar(true); $('#lectura').scrollIntoView({ behavior: quieta ? 'auto' : 'smooth' }); });

function avisarNuevas() {
  if (!datos || !lectura.empezo) return;
  const n = datos.tandas.filter(([t]) => t > lectura.frontera).reduce((s, [, c]) => s + c, 0);
  nuevas.hidden = !n;
  if (n) nuevas.textContent = n === 1 ? 'Apareció un verso nuevo' : `Aparecieron ${cifra(n)} versos nuevos`;
}

// ---------- Deriva ----------
const deriva = $<HTMLOListElement>('[data-deriva]'), cantidadDeriva = $<HTMLSelectElement>('[data-cantidad-deriva]'), fuenteDeriva = $<HTMLSelectElement>('[data-fuente-deriva]');
async function derivar(semilla = Math.floor(Math.random() * 1e6)) {
  if (!datos) return;
  const n = Number(cantidadDeriva.value), azar = sorteo(semilla);
  let fuente = datos.familias.map((f) => f.verso).filter((v): v is Fragmento => !!v);
  if (fuenteDeriva.value === 'archivo' && datos.diaInicial) {
    // Tres tramos del archivo, desde fechas al azar entre el inicio y hoy
    const desde = Date.parse(datos.diaInicial), hasta = datos.actualizado ?? Date.now();
    try {
      const tramos = await Promise.all([0, 1, 2].map(() => archivo({ limite: 60, frontera: datos!.actualizado, hasta: new Date(desde + (hasta - desde) * Math.sqrt(azar()) + 864e5).toISOString().slice(0, 10) })));
      fuente = tramos.flatMap((t) => t.fragmentos);
    } catch (e) { console.warn(e); }
  }
  const unicos = [...new Map(fuente.map((f) => [f.id, f])).values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  const elegidos = mezclar(unicos, semilla).slice(0, n);
  deriva.replaceChildren(...elegidos.map((f) => crear('li', {}, verso(f))));
  $('[data-vacio-deriva]').hidden = elegidos.length > 0;
  $('[data-vacio-deriva]').textContent = 'Todavía no hay versos para combinar.';
  $('[data-semilla]').textContent = elegidos.length ? `Composición ${semilla}. ${elegidos.length < n ? `Por ahora hay ${plural(elegidos.length, 'verso', 'versos')} para combinar.` : ''}` : '';
  history.replaceState(null, '', `#deriva-${semilla}`);
}
$('[data-derivar]').addEventListener('click', () => derivar());
cantidadDeriva.addEventListener('change', () => derivar());
fuenteDeriva.addEventListener('change', () => derivar());

// ---------- La frecuencia del silencio ----------
function armarSilencio() {
  if (!datos) return;
  const dichas = datos.familias.filter((f) => f.ultima).sort((a, b) => b.ultima! - a.ultima!);
  $('[data-silencio]').replaceChildren(...dichas.map((f) => {
    // De una hora a un año, en escala logarítmica
    const lejos = Math.min(100, Math.max(0, (Math.log10(Math.max(1, (Date.now() - f.ultima!) / 36e5)) / Math.log10(24 * 365)) * 100));
    const b = crear('button', { type: 'button', textContent: f.etiqueta.toLowerCase() });
    b.addEventListener('click', () => f.verso && abrir(f.verso));
    const li = crear('li', {}, b, crear('small', { textContent: hace(f.ultima!) + (f.vivo ? '' : ', antes de la escucha') }));
    li.style.setProperty('--lejos', lejos.toFixed(1));
    li.style.setProperty('--peso', String(Math.round(700 - lejos * 4)));
    return li;
  }));
  const nunca = datos.familias.filter((f) => !f.ultima);
  $('[data-nunca]').replaceChildren(...(nunca.length ? [crear('h3', { textContent: 'Nunca observadas' }), crear('p', { textContent: nunca.map((f) => f.etiqueta.toLowerCase()).join(', ') + '.' })] : []));
  const h = $('[data-huecos]');
  h.replaceChildren(crear('h3', { textContent: 'Cuando nadie escuchaba' }));
  if (!datos.huecos.length) h.append(crear('p', { textContent: datos.inicio ? `La escucha empezó el ${fechaHora(datos.inicio)} y no tuvo interrupciones.` : 'La escucha todavía no empezó.' }));
  else h.append(crear('p', { textContent: 'En estos períodos la obra no pudo escuchar. No se sabe qué se dijo.' }), crear('ul', {}, ...datos.huecos.slice(-20).reverse().map(([a, b]) => crear('li', { textContent: `Del ${fechaHora(a)} al ${fechaHora(b)}` }))));
}

// ---------- Léxico y observatorio ----------
/** Días entre apariciones, sobre lo escuchado en vivo */
const recurrencia = (f: Familia) => (f.vivo > 1 && datos?.metricas ? datos.metricas.segundos / 86400 / f.vivo : null);
function armarLexico() {
  if (!datos) return;
  const m = datos.metricas, dl = $('[data-cobertura]');
  const fila = (t: string, d: string) => crear('div', {}, crear('dt', { textContent: t }), crear('dd', { textContent: d }));
  dl.replaceChildren(...(m ? [
    fila('Tiempo escuchado', plural(Math.round(m.segundos / 3600), 'hora', 'horas')),
    fila('Publicaciones leídas, en todos los idiomas', cifra(m.publicaciones)),
    fila('En español', cifra(m.espanol)),
    fila('Con alguna de las palabras', cifra(m.coincidentes)),
    fila('Versos de la escucha', cifra(m.fragmentos)),
    fila('Versos de la búsqueda hacia atrás', cifra(datos.historico?.fragmentos ?? 0)),
    fila('Que no entraron', cifra(m.noElegibles)),
    fila('Retirados', cifra(m.retirados)),
  ] : [fila('Cobertura', 'Todavía no hay datos')]));
  for (const f of datos.familias) {
    const d = document.querySelector<HTMLElement>(`details[data-familia="${f.id}"]`);
    if (!d) continue;
    d.querySelector('[data-cuenta]')!.textContent = f.ultima ? hace(f.ultima) : 'nunca observada';
    const formas = Object.entries(f.formas).sort((a, b) => b[1] - a[1]), r = recurrencia(f);
    d.querySelector('[data-datos]')!.replaceChildren(
      crear('p', { textContent: `${plural(f.vivo, 'aparición', 'apariciones')} en la escucha y ${cifra(f.busqueda)} en la búsqueda hacia atrás.${r ? ` Vuelve cada ${r < 1 ? plural(Math.max(1, Math.round(r * 24)), 'hora', 'horas') : plural(Math.round(r), 'día', 'días')}, en promedio.` : ''}` }),
      ...(formas.length ? [crear('p', {}, crear('strong', { textContent: 'Formas encontradas: ' }), formas.map(([k, n]) => `${k} (${n})`).join(', ') + '.')] : []),
    );
  }
}
function descargar(nombre: string, tipo: string, texto: string) {
  const a = crear('a', { href: URL.createObjectURL(new Blob([texto], { type: tipo })), download: nombre });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const cuentas = () => datos!.familias.map((f) => ({
  palabra: f.etiqueta, apariciones_escucha: f.vivo, apariciones_busqueda: f.busqueda, exactas: f.niveles.e, flexivas: f.niveles.f, derivativas: f.niveles.d,
  primera: f.primera ? new Date(f.primera).toISOString() : '', ultima: f.ultima ? new Date(f.ultima).toISOString() : '', formas: Object.entries(f.formas).map(([k, n]) => `${k}:${n}`).join(' '),
}));
$('[data-csv]').addEventListener('click', () => {
  if (!datos) return;
  const l = cuentas(), campos = Object.keys(l[0]) as (keyof (typeof l)[0])[];
  const cobertura = `# La última vez que alguien dijo. Diccionario ${datos.diccionario}. Unidad: apariciones en versos exhibidos. Escucha desde ${datos.inicio ? new Date(datos.inicio).toISOString() : 'sin datos'}, ${datos.metricas?.segundos ?? 0} segundos escuchados, ${datos.huecos.length} interrupciones.`;
  // Comillas dobladas y sin fórmulas: una planilla no tiene que ejecutar nada
  const celda = (v: string | number) => `"${String(v).replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  descargar('la-ultima-vez-cuentas.csv', 'text/csv;charset=utf-8', '\ufeff' + [cobertura, campos.join(','), ...l.map((f) => campos.map((c) => celda(f[c])).join(','))].join('\r\n'));
});
$('[data-json]').addEventListener('click', () => {
  if (!datos) return;
  const { diccionario, inicio, actualizado, metricas, historico, huecos } = datos;
  descargar('la-ultima-vez-cuentas.json', 'application/json', JSON.stringify({ obra: 'La última vez que alguien dijo', unidad: 'apariciones en versos exhibidos', diccionario, inicio, actualizado, escucha: metricas, busqueda: historico, huecos, palabras: cuentas() }, null, 2));
});
document.querySelectorAll<HTMLElement>('[data-ver]').forEach((b) => b.addEventListener('click', () => {
  filtros.reset();
  for (const o of (filtros.elements.namedItem('familia') as HTMLSelectElement).options) o.selected = o.value === b.dataset.ver;
  $<HTMLDetailsElement>('.filtros').open = true;
  lectura.empezo = true;
  ver('sedimentos', true);
}));

// ---------- Procedencia ----------
const dialogo = $<HTMLDialogElement>('[data-procedencia]'), aviso = $('[data-aviso]');
let abierto: Fragmento | null = null;
function abrir(f: Fragmento) {
  abierto = f;
  pintar($('[data-cita]'), f);
  const par = (t: string, d: string) => [crear('dt', { textContent: t }), crear('dd', { textContent: d })];
  $('[data-ficha]').replaceChildren(
    ...f.halladas.flatMap((h) => par(etiqueta(h.familia), h.tipo === 'exacta' ? TIPO.exacta : `«${h.forma}», ${TIPO[h.tipo]}`)),
    ...par('Publicado', fechaHora(f.publicado)),
    ...par('Encontrado', fechaHora(f.capturado)),
    ...par('Por', f.origen === 'vivo' ? 'la escucha' : 'la búsqueda hacia atrás'),
  );
  const a = $<HTMLAnchorElement>('[data-fuente]');
  if (/^https:\/\/bsky\.app\/profile\/did:[\w:.%-]+\/post\/[2-7a-z]{13}$/.test(f.fuente)) { a.href = f.fuente; a.hidden = false; } else a.hidden = true;
  aviso.textContent = '';
  dialogo.showModal();
  dialogo.scrollTop = 0;
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('.verso');
  const f = b && fragmentos.get(b.dataset.id!);
  if (f) abrir(f);
});
dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
$('[data-cerrar]').addEventListener('click', () => dialogo.close());
$('[data-ir-salir]').addEventListener('click', () => dialogo.close());
async function copiar(texto: string, listo: string) {
  try { await navigator.clipboard.writeText(texto); aviso.textContent = listo; } catch { aviso.textContent = 'El navegador no dejó copiar.'; }
}
$('[data-copiar]').addEventListener('click', () => abierto && copiar(`«${abierto.texto}»\nPublicado en Bluesky el ${fechaDia(abierto.publicado)}: ${abierto.fuente}\nEn «La última vez que alguien dijo», de Martín Maguna: ${location.origin}${location.pathname}`, 'Copiado.'));
$('[data-compartir]').addEventListener('click', () => abierto && copiar(`${location.origin}${location.pathname}?verso=${abierto.id}`, 'Enlace copiado.'));
$('[data-senalar]').addEventListener('click', async () => {
  if (!abierto) return;
  const { id } = abierto;
  try {
    await senalar(id);
    document.querySelectorAll(`.verso[data-id="${id}"]`).forEach((n) => (n.closest('li') ?? n).remove());
    aviso.textContent = 'Gracias. El verso queda para revisar.';
  } catch { aviso.textContent = 'No se pudo enviar. Probá de nuevo en un rato.'; }
});

// ---------- Pestañas ----------
const pestanas = [...document.querySelectorAll<HTMLButtonElement>('[data-vista]')];
function ver(id: string, foco = false) {
  for (const p of pestanas) {
    const si = p.dataset.vista === id;
    p.setAttribute('aria-selected', String(si));
    p.tabIndex = si ? 0 : -1;
    document.getElementById('vista-' + p.dataset.vista)!.hidden = !si;
    if (si && foco) { p.focus({ preventScroll: true }); $('#lectura').scrollIntoView(); }
  }
  if (id === 'sedimentos' && datos && (!lectura.empezo || foco)) cargar(true);
  if (id === 'deriva' && !deriva.children.length) derivar();
  else history.replaceState(null, '', id === 'poema' ? location.pathname + location.search : '#' + id);
}
pestanas.forEach((p, i) => {
  p.addEventListener('click', () => ver(p.dataset.vista!));
  p.addEventListener('keydown', (e) => {
    const n = pestanas.length, j = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    pestanas[j].focus();
    ver(pestanas[j].dataset.vista!);
  });
});

// ---------- En marcha ----------
async function refrescar() {
  try { datos = await presente(); } catch (e) { console.warn(e); if (datos) return; }
  decirEstado();
  encender();
  actualizarPoema();
  if (!datos) armarPoema();
  armarSilencio();
  armarLexico();
  avisarNuevas();
}
await refrescar();

const compartido = new URLSearchParams(location.search).get('verso');
/** #sedimentos abre esa forma de leer; #deriva-123 repite la composición 123 */
async function seguirEnlace() {
  const [, vista, semilla] = /^#(poema|sedimentos|deriva|silencio|lexico)(?:-(\d{1,6}))?$/.exec(location.hash) ?? [];
  if (!vista) return;
  if (vista === 'deriva' && semilla) await derivar(Number(semilla));
  ver(vista);
  if (semilla) history.replaceState(null, '', `#deriva-${semilla}`);
}
await seguirEnlace();
addEventListener('hashchange', seguirEnlace);
if (compartido && datos) {
  try {
    const [f] = (await archivo({ verso: compartido })).fragmentos;
    if (f) abrir(f); else $('[data-estado]').textContent += ' Ese verso ya no está en el archivo.';
  } catch (e) { console.warn(e); }
}
// Los datos cambian cada media hora: alcanza con preguntar cada cinco minutos, y solo con la pestaña a la vista
let ultimo = Date.now();
const turno = () => { if (!document.hidden && Date.now() - ultimo > 29e4) { ultimo = Date.now(); refrescar(); } };
setInterval(turno, 3e5);
document.addEventListener('visibilitychange', turno);
export {};
