/** «Intersticios»: controles de la página. La obra está en public/js/obras/intersticios.js. */
type Nodo = { id: string; palabra: string; vecinas: [string, number][]; lejanas: [string, number][] };
type Modo = { estado: 'lista' | 'en-formacion'; cobertura: { conTexto: number; total: number }; nodos: Nodo[] };
type Opciones = { deriva?: boolean; propia?: boolean; mismo?: boolean };
interface Obra {
  listo: Promise<{ modos: Record<string, Modo> }>;
  elegir(id: string, o?: Opciones): void;
  derivar(si: boolean): void;
  general(): void;
  cambiar(m: string): void;
  entrar(si: boolean): void;
  acercar(f: number): void;
  girar(x: number, y: number): void;
  alElegir: ((id: string | null, o: Opciones) => void) | null;
  alDerivar: ((si: boolean) => void) | null;
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const clave = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const GUARDADO = 'arteria-intersticios-itinerario';
const NOMBRES: Record<string, string> = { palabra: 'Palabra', definicion: 'Definición', poema: 'Poema' };
const FALTA: Record<string, string> = { definicion: 'su definición aprobada', poema: 'su fragmento poético aprobado' };

const inter = $('[data-inter]'), titulo = $('[data-titulo]'), mesa = $('[data-mesa]'), hoja = $('[data-hoja]'), estado = $('[data-estado]');
const derivar = $<HTMLButtonElement>('[data-derivar]'), volver = $<HTMLButtonElement>('[data-volver]'), entrar = $<HTMLButtonElement>('[data-entrar]');
const buscador = $<HTMLInputElement>('#buscar'), itinerario = $('[data-itinerario]');
const textos: Record<string, { definicion?: string; fuente?: string; fragmento?: string; autoria?: string; referencia?: string }> = JSON.parse($('#intersticios-textos').textContent || '{}');

let modos: Record<string, Modo> = {}, modo = 'palabra', actual: string | null = null;
let camino: string[] = []; // para «Volver»
let recorrido: string[] = []; // las palabras elegidas a propósito
const todas = new Map<string, Nodo>();
const nodoDe = (id: string) => modos[modo]?.nodos.find((n) => n.id === id);

function iniciar(obra: Obra) {
  obra.listo.then((datos) => {
    modos = datos.modos;
    Object.values(modos).forEach((m) => m.nodos.forEach((n) => todas.set(n.id, n)));
    try { recorrido = (JSON.parse(localStorage.getItem(GUARDADO) || '[]') as string[]).filter((id) => todas.has(id)); } catch { /* sin almacenamiento */ }
    pintarRecorrido();
  }).catch(() => {
    entrar.hidden = true;
    $('.inter__bajada').insertAdjacentHTML('afterend', '<p>No se pudo cargar el mapa. Abajo podés leer las palabras y sus relaciones.</p>');
  });

  function pintarRecorrido() {
    itinerario.hidden = recorrido.length === 0;
    $('[data-recorrido]').textContent = recorrido.map((id) => todas.get(id)!.palabra).join(' · ');
    try { localStorage.setItem(GUARDADO, JSON.stringify(recorrido)); } catch { /* sin almacenamiento */ }
  }

  const cobertura = () => {
    const { cobertura: c, estado: e } = modos[modo];
    if (modo === 'palabra') return `${c.conTexto} palabras. El corpus crece hasta llegar a mil.`;
    const cuantas = `${c.conTexto} de ${c.total} palabras tienen ${FALTA[modo]}.`;
    return e === 'lista' ? cuantas : `Cartografía en formación. ${cuantas} Mientras tanto, no hay mapa que mostrar.`;
  };

  function mostrar(id: string | null, { deriva, propia, mismo }: Opciones) {
    if (id && !mismo && actual && actual !== id) camino.push(actual);
    actual = id;
    volver.disabled = camino.length === 0;
    hoja.hidden = !id;
    if (!id) return;
    const n = todas.get(id)!, aca = nodoDe(id), t = textos[id] ?? {};
    $('[data-palabra]').textContent = n.palabra;
    const caja = $('[data-texto]');
    caja.replaceChildren();
    const parrafo = (s: string) => { const p = document.createElement('p'); p.textContent = s; caja.append(p); };
    if (modo === 'definicion' && t.definicion) parrafo(`${t.definicion}\n(${t.fuente})`);
    if (modo === 'poema' && t.fragmento) parrafo(`${t.fragmento}\n(${[t.autoria, t.referencia].filter(Boolean).join(', ')})`);
    if (!aca) parrafo(`Todavía no tiene ${FALTA[modo]}. Estas son sus vecinas en la cartografía Palabra.`);
    $('[data-cerca]').replaceChildren(...(aca ?? n).vecinas.slice(0, 6).map(([v]) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.textContent = todas.get(v)!.palabra;
      b.addEventListener('click', () => ir(v));
      li.append(b);
      return li;
    }));
    if (propia) {
      if (recorrido.at(-1) !== id) { recorrido.push(id); pintarRecorrido(); }
    }
    // A un lector de pantalla se le avisa lo que eligió la persona; la deriva no interrumpe
    if (!deriva) estado.textContent = `${n.palabra}. ${cobertura()}`;
  }

  /** Elegir desde los controles: pausa la deriva y deja el foco en la palabra */
  function ir(id: string) {
    obra.derivar(false);
    if (nodoDe(id)) obra.elegir(id, { propia: true });
    else mostrar(id, { propia: true });
    $('[data-palabra]').focus({ preventScroll: true });
  }

  obra.alElegir = mostrar;
  obra.alDerivar = (si) => { derivar.setAttribute('aria-pressed', String(si)); derivar.textContent = si ? 'Pausar' : 'Derivar'; };

  function abrir() {
    if (!Object.keys(modos).length) return;
    titulo.hidden = true;
    mesa.hidden = false;
    estado.textContent = cobertura();
    obra.entrar(true);
    inter.scrollIntoView({ block: 'end' });
    derivar.focus({ preventScroll: true });
  }
  function cerrar() {
    obra.entrar(false);
    camino = [];
    actual = null;
    hoja.hidden = mesa.hidden = true;
    titulo.hidden = false;
    entrar.focus({ preventScroll: true });
  }
  entrar.addEventListener('click', abrir);
  $('[data-salir]').addEventListener('click', cerrar);
  derivar.addEventListener('click', () => {
    if (!modos[modo].nodos.length) { estado.textContent = cobertura(); return; }
    obra.derivar(derivar.getAttribute('aria-pressed') !== 'true');
  });
  $('[data-general]').addEventListener('click', () => { obra.derivar(false); obra.general(); estado.textContent = cobertura(); });
  $('[data-mas]').addEventListener('click', () => obra.acercar(0.75));
  $('[data-menos]').addEventListener('click', () => obra.acercar(1.33));
  $('[data-lejos]').addEventListener('click', () => {
    const desde = actual && (nodoDe(actual) ?? todas.get(actual)), lista = modos[modo].nodos.length ? modos[modo].nodos : [...todas.values()];
    const destinos = desde ? desde.lejanas.map(([id]) => id) : lista.map((n) => n.id);
    ir(destinos[Math.floor(Math.random() * destinos.length)]);
  });
  volver.addEventListener('click', () => {
    const id = camino.pop();
    if (!id) return;
    obra.derivar(false);
    actual = null; // volver no suma otro paso al camino
    if (nodoDe(id)) obra.elegir(id, {}); else mostrar(id, {});
    if (volver.disabled) $('[data-palabra]').focus({ preventScroll: true });
  });

  function buscar() {
    const q = clave(buscador.value);
    if (!q) return false;
    const lista = [...todas.values()];
    const n = lista.find((x) => clave(x.palabra) === q) ?? lista.find((x) => clave(x.palabra).startsWith(q)) ?? lista.find((x) => clave(x.palabra).includes(q));
    if (!n) { estado.textContent = `«${buscador.value.trim()}» no está en el corpus.`; return false; }
    buscador.value = '';
    ir(n.id);
    return true;
  }
  $('[data-buscar]').addEventListener('submit', (e) => { e.preventDefault(); buscar(); });
  // Al elegir de la lista de sugerencias, va directo
  buscador.addEventListener('input', (e) => {
    if (!(e as InputEvent).inputType || (e as InputEvent).inputType === 'insertReplacementText') buscar();
  });

  document.querySelectorAll<HTMLInputElement>('[name="modo"]').forEach((r) => r.addEventListener('change', () => {
    modo = r.value;
    const antes = actual;
    obra.cambiar(modo);
    if (antes) mostrar(antes, { mismo: true, deriva: true }); // la palabra elegida se mantiene, tenga o no lugar en este mapa
    estado.textContent = `${NOMBRES[modo]}. ${cobertura()}`;
  }));

  inter.addEventListener('keydown', (e) => {
    if (mesa.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
    if ((e.target as HTMLElement).tagName === 'INPUT') return; // las flechas y los signos son del campo
    const giros: Record<string, [number, number]> = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    if (giros[e.key]) { obra.derivar(false); obra.girar(...giros[e.key]); }
    else if (e.key === '+' || e.key === '=') obra.acercar(0.8);
    else if (e.key === '-') obra.acercar(1.25);
    else return;
    e.preventDefault();
  });

  $('[data-borrar]').addEventListener('click', () => { recorrido = []; pintarRecorrido(); $('[data-aviso]').textContent = ''; });
  $('[data-copiar]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(recorrido.map((id) => todas.get(id)!.palabra).join('\n')); $('[data-aviso]').textContent = 'Copiado.'; }
    catch { $('[data-aviso]').textContent = 'No se pudo copiar. Seleccioná el texto a mano.'; }
  });
}

// La lista de texto se abre sola si se llega por un enlace a una palabra
const lista = $<HTMLDetailsElement>('[data-lista]');
const abrirLista = () => { if (/^#intersticios-\d+$/.test(location.hash)) { lista.open = true; document.getElementById(location.hash.slice(1))?.focus(); } };
window.addEventListener('hashchange', abrirLista);
abrirLista();
document.querySelector('.inter__entrar a')?.addEventListener('click', () => { lista.open = true; });

const obra = () => (window as unknown as { Intersticios?: Obra }).Intersticios;
if (obra()) iniciar(obra()!);
else window.addEventListener('DOMContentLoaded', () => { const o = obra(); if (o) iniciar(o); });
