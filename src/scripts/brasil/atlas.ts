/** Interfaz de «Poesía sin Tierra»: elegir un estado, su música, sus versos y las ondas. */
import { crearMapa, type Estado } from './mapa';
import type { Musica, Sonido } from './sonido';

interface Voz { titulo: string; autor: string; audio?: string; texto?: string }
interface Territorio extends Estado { id: string; nombre: string; genero: string; poeta: string; musica: Musica; voces: Voz[] }

const { datos, alto } = JSON.parse(document.querySelector('#territorios')!.textContent!) as { datos: Territorio[]; alto: number };
const $ = <T extends Element = HTMLElement>(s: string, en: ParentNode = document) => en.querySelector<T>(s)!;
const atlas = $('[data-atlas]');
const svg = $<SVGSVGElement>('[data-svg]');
const lista = $<HTMLSelectElement>('[data-lista]');
const aviso = $('[data-aviso]');
const rotulo = $('[data-rotulo]');
const guia = $<SVGGElement>('[data-guia]');
const contorno = $('[data-contorno]');
const silencio = $<HTMLButtonElement>('[data-silencio]');
const pista = (id: string) => {
  const nodo = $(`[data-pista="${id}"]`);
  return {
    nodo, nombre: id === 'poesia' ? 'poesía' : 'música',
    boton: $<HTMLButtonElement>('[data-boton]', nodo), detalle: $('[data-detalle]', nodo),
    volumen: $<HTMLInputElement>('[data-volumen]', nodo), lienzo: $<HTMLCanvasElement>('[data-onda]', nodo),
  };
};
const poesia = pista('poesia');
const musica = pista('musica');

// ---------- Mapa ----------
let mapa: ReturnType<typeof crearMapa> = null;
try { mapa = crearMapa($('[data-obra]'), svg, datos, alto); } catch (e) { console.warn('Mapa sin WebGL', e); }
if (!mapa) atlas.classList.add('sin-obra');

let elegido = -1;
/** Etiqueta con línea guía hacia el estado */
function senalar(i: number) {
  const t = datos[i];
  rotulo.hidden = !t;
  guia.toggleAttribute('hidden', !t);
  if (!t) return;
  const x = Math.min(860, t.x + 110), y = Math.max(40, t.y - 150);
  rotulo.textContent = t.nombre;
  rotulo.style.left = `${x / 10}%`;
  rotulo.style.top = `${(y / alto) * 100}%`;
  const linea = $('line', guia), punto = $('circle', guia);
  for (const [k, v] of Object.entries({ x1: t.x, y1: t.y, x2: x, y2: y })) linea.setAttribute(k, String(v));
  punto.setAttribute('cx', String(t.x));
  punto.setAttribute('cy', String(t.y));
}
/** Estado bajo el puntero. Los chicos (DF, SE, AL) se toman también tocando cerca. */
function bajo(e: MouseEvent) {
  const caja = svg.getBoundingClientRect();
  const x = ((e.clientX - caja.left) / caja.width) * 1000, y = ((e.clientY - caja.top) / caja.height) * alto;
  const cerca = 22000 / caja.width; // 22 px de pantalla
  let mejor = -1, menor = cerca;
  datos.forEach((t, i) => {
    if (!['DF', 'SE', 'AL', 'RN', 'PB', 'ES', 'RJ'].includes(t.uf)) return;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < menor) { menor = d; mejor = i; }
  });
  const directo = (e.target as Element).closest?.<SVGElement>('[data-i]')?.dataset.i;
  const dentro = directo === undefined ? -1 : Number(directo);
  // Un estado chico tocado de lleno manda sobre el vecino cercano
  return dentro >= 0 && (mejor < 0 || ['DF', 'SE', 'AL', 'RN', 'PB', 'ES', 'RJ'].includes(datos[dentro].uf)) ? dentro : mejor;
}
svg.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const i = bajo(e);
  mapa?.apuntar(i);
  senalar(i >= 0 ? i : elegido);
});
svg.addEventListener('pointerleave', () => { mapa?.apuntar(-1); senalar(elegido); });
svg.addEventListener('click', (e) => { const i = bajo(e); if (i >= 0) elegir(i); });
lista.addEventListener('change', () => { if (lista.value) elegir(Number(lista.value)); });

// ---------- Sonido ----------
let sonido: Sonido | null = null;
let cargando: Promise<Sonido> | null = null;
let hayMusica = false;
let recitando = false;
let entrada = 0; // espera hasta que entra la voz
let turno = 0; // descarta lo que quedó de una elección anterior
let cual = 0; // qué lectura suena, si hay varias
const lectura = new Audio();
lectura.preload = 'none';
let sintetica: SpeechSynthesisUtterance[] = [];
let sinVoz = 0; // paso de los versos en pantalla cuando el navegador no tiene voz en portugués
const verso = $('[data-verso]');
let impulso = 0; // energía de la voz sintética, que no se puede medir

/** El contexto se crea dentro del gesto (lo piden los navegadores); Strudel se carga recién ahí. */
function preparar() {
  if (!cargando) {
    const ctx = new AudioContext();
    ctx.resume();
    cargando = import('./sonido').then(({ crearSonido }) => {
      sonido = crearSonido(ctx);
      ctx.createMediaElementSource(lectura).connect(sonido.voz);
      ajustar();
      return sonido;
    }).catch((e) => { cargando = null; throw e; });
  }
  sonido?.ctx.resume();
  return cargando;
}
function ajustar() {
  if (!sonido) return;
  const mudo = silencio.getAttribute('aria-pressed') === 'true';
  const t = sonido.ctx.currentTime;
  sonido.maestro.gain.setTargetAtTime(mudo ? 0 : 1, t, 0.05);
  sonido.musica.gain.setTargetAtTime((Number(musica.volumen.value) / 100) ** 1.5 * 0.95, t, 0.05);
  sonido.voz.gain.setTargetAtTime((Number(poesia.volumen.value) / 100) ** 1.5 * 1.2, t, 0.05);
}

function pintar() {
  for (const [p, si] of [[poesia, recitando], [musica, hayMusica]] as const) {
    p.nodo.classList.toggle('sonando', si);
    p.boton.setAttribute('aria-label', `${si ? 'Pausar' : 'Reproducir'} ${p.nombre}`);
  }
  mapa?.sonando(hayMusica || recitando);
  if (hayMusica || recitando) animar();
}

async function tocarMusica() {
  const este = turno;
  hayMusica = true;
  pintar();
  try {
    const s = await preparar();
    if (este !== turno || !hayMusica) return;
    await s.sonar(datos[elegido].musica);
  } catch (e) {
    console.error(e);
    if (este !== turno) return;
    hayMusica = false;
    pintar();
    musica.detalle.textContent = 'No se pudo iniciar el sonido. Probá de nuevo.';
  }
}
function pararMusica() {
  hayMusica = false;
  sonido?.callar();
  pintar();
}

// Voz: una grabación o, si no hay, la voz en portugués del navegador
const vozPortugues = () => {
  const v = speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith('pt'));
  return v.find((x) => /br/i.test(x.lang)) ?? v[0];
};
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // algunas las cargan recién al pedirlas

const vozDisponible = () => 'speechSynthesis' in window && Boolean(vozPortugues());

function contarVoz() {
  const t = datos[elegido];
  const v = t.voces[cual];
  poesia.boton.disabled = !v;
  poesia.volumen.disabled = !v || !v.audio;
  poesia.detalle.textContent = !v
    ? `${t.poeta}. Versos pendientes de autorización.`
    : `«${v.titulo}», ${v.autor}${v.audio ? '' : vozDisponible() ? ' · voz sintética' : ' · en pantalla'}`;
}
async function recitar() {
  clearTimeout(entrada);
  const v = datos[elegido].voces[cual];
  if (!v) return;
  const este = turno;
  contarVoz();
  if (v.audio) {
    try {
      const s = await preparar();
      if (este !== turno) return;
      if (!lectura.src.endsWith(encodeURI(v.audio))) lectura.src = v.audio;
      await lectura.play();
      if (este !== turno) { lectura.pause(); return; }
      recitando = true;
      s.recitando(true);
    } catch (e) {
      if (este !== turno || (e as Error).name === 'AbortError') return; // se pausó antes de que arrancara
      console.error(e);
      poesia.detalle.textContent = 'No se pudo reproducir la lectura. Probá de nuevo.';
    }
  } else {
    const versos = v.texto!.split('\n').filter((l) => l.trim());
    verso.hidden = false;
    if (!vozDisponible()) {
      // Sin voz: los versos aparecen de a uno, al ritmo de la música
      const { pulsos, bpm } = datos[elegido].musica;
      const compas = (pulsos * 60000) / bpm;
      const dura = Math.ceil(3600 / compas) * compas;
      const pasar = (i: number) => {
        if (i === versos.length) { terminoVoz(); return; }
        verso.textContent = versos[i];
        impulso = 1;
        sinVoz = window.setTimeout(pasar, dura, i + 1);
      };
      recitando = true;
      sonido?.recitando(true);
      pasar(0);
      pintar();
      return;
    }
    const voz = vozPortugues();
    speechSynthesis.cancel();
    sintetica = versos.map((l, i) => {
      const u = new SpeechSynthesisUtterance(l);
      u.voice = voz; u.lang = voz.lang; u.rate = 0.82; u.pitch = 0.95;
      u.volume = silencio.getAttribute('aria-pressed') === 'true' ? 0 : 1;
      u.onboundary = () => { impulso = 1; };
      u.onstart = () => { impulso = 1; verso.textContent = l; };
      if (i === versos.length - 1) u.onend = () => { if (este === turno && recitando) terminoVoz(); };
      return u;
    });
    recitando = true;
    sonido?.recitando(true);
    sintetica.forEach((u) => speechSynthesis.speak(u));
  }
  pintar();
}
function callarVoz() {
  clearTimeout(entrada);
  clearTimeout(sinVoz);
  verso.hidden = true;
  recitando = false;
  lectura.pause();
  if (sintetica.length) { sintetica = []; speechSynthesis.cancel(); }
  sonido?.recitando(false);
  pintar();
}
/** Al terminar un poema: si el territorio tiene otro, entra después de un respiro */
function terminoVoz() {
  callarVoz();
  const voces = datos[elegido].voces;
  if (voces.length > 1) {
    cual = (cual + 1) % voces.length;
    contarVoz();
    if (cual > 0 && hayMusica) entrada = window.setTimeout(recitar, 5000);
  }
}
lectura.addEventListener('ended', terminoVoz);

// ---------- Elegir ----------
function mostrar(i: number) {
  elegido = i;
  cual = 0;
  const t = datos[i];
  atlas.classList.add('con-estado');
  mapa?.elegir(i);
  contorno.setAttribute('d', t.d);
  senalar(i);
  lista.value = String(i);
  $('[data-nombre]').textContent = t.nombre;
  $('[data-bajada]').textContent = 'Voz y territorio';
  $('[data-ayuda]').hidden = true;
  $('[data-pistas]').hidden = false;
  musica.detalle.textContent = t.genero;
  contarVoz();
  document.querySelectorAll('[data-ficha]').forEach((f) => f.classList.toggle('ficha--activa', (f as HTMLElement).dataset.ficha === String(i)));
  dibujarOndas();
  window.dispatchEvent(new Event('resize')); // el panel cambió de alto: la obra vuelve a medir
}
function elegir(i: number) {
  if (i === elegido && (hayMusica || recitando)) return;
  turno++;
  callarVoz();
  mostrar(i);
  history.replaceState(null, '', `#${datos[i].id}`);
  lectura.removeAttribute('src');
  const t = datos[i];
  aviso.textContent = `${t.nombre}. Música: ${t.genero}. Poesía: ${t.poeta}${t.voces.length ? '.' : ', versos pendientes de autorización.'}`;
  tocarMusica();
  // Dos compases de introducción y entra la voz
  if (t.voces.length) {
    const compas = (t.musica.pulsos * 60) / t.musica.bpm;
    entrada = window.setTimeout(recitar, Math.max(3500, compas * 2000));
  }
}
musica.boton.addEventListener('click', () => (hayMusica ? pararMusica() : tocarMusica()));
poesia.boton.addEventListener('click', () => (recitando ? callarVoz() : recitar()));
musica.volumen.addEventListener('input', ajustar);
poesia.volumen.addEventListener('input', ajustar);
silencio.addEventListener('click', () => {
  const mudo = silencio.getAttribute('aria-pressed') !== 'true';
  silencio.setAttribute('aria-pressed', String(mudo));
  ajustar();
  if (mudo && sintetica.length) callarVoz(); // a la voz del navegador no se le puede bajar el volumen a mitad de camino
});

// Al salir de la pestaña todo se detiene y al volver sigue
let seguir = false;
document.addEventListener('visibilitychange', () => {
  if (!sonido) return;
  if (document.hidden) {
    seguir = recitando && verso.hidden;
    if (!verso.hidden) callarVoz();
    lectura.pause();
    clearTimeout(entrada);
    sonido.ctx.suspend();
  } else {
    sonido.ctx.resume();
    if (seguir) lectura.play();
    if (hayMusica || recitando) animar();
  }
});
window.addEventListener('pagehide', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); });

// ---------- Ondas ----------
const BARRAS = 48;
const reposo = (i: number, fase: number) => 0.06 + 0.5 * Math.abs(Math.sin(i * 1.7 + fase) * Math.sin(i * 0.21 + fase)) * Math.sin((i / BARRAS) * Math.PI);
const alturas = { poesia: Array.from({ length: BARRAS }, (_, i) => reposo(i, 0.4)), musica: Array.from({ length: BARRAS }, (_, i) => reposo(i, 2)) };
const espectro = new Uint8Array(512);
function ondas(p: typeof poesia, h: number[]) {
  const c = p.lienzo, d = Math.min(2, devicePixelRatio || 1);
  const w = c.clientWidth, a = c.clientHeight;
  if (!w) return;
  if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(a * d); }
  const x = c.getContext('2d')!;
  x.setTransform(d, 0, 0, d, 0, 0);
  x.clearRect(0, 0, w, a);
  x.fillStyle = p.boton.disabled ? '#5c5d62' : '#d9d9d9';
  const n = Math.min(BARRAS, Math.floor(w / 4)), paso = w / n;
  for (let i = 0; i < n; i++) {
    const v = Math.max(2, h[Math.floor((i / n) * BARRAS)] * a * 0.95);
    x.fillRect(i * paso, (a - v) / 2, 1.75, v);
  }
}
let cuadro = 0;
function animar() { if (!cuadro) cuadro = requestAnimationFrame(paso); }
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
function paso() {
  cuadro = 0;
  if (sonido) for (const g of sonido.sonaron()) mapa?.golpe(g.capa, g.fuerza);
  impulso *= 0.94;
  if (!quieto) {
    for (const [p, h, activa, oido, fase] of [
      [poesia, alturas.poesia, recitando, sonido?.oidoVoz, 0.4], [musica, alturas.musica, hayMusica, sonido?.oidoMusica, 2],
    ] as const) {
      if (activa && oido) oido.getByteFrequencyData(espectro);
      for (let i = 0; i < BARRAS; i++) {
        // Del centro hacia los lados: graves en el medio
        const k = Math.abs(i - BARRAS / 2) / (BARRAS / 2);
        let meta = reposo(i, fase);
        if (activa && p === poesia && !verso.hidden) meta = 0.08 + impulso * (0.3 + 0.7 * Math.abs(Math.sin(i * 2.1 + performance.now() / 90))) * (1 - k * 0.7);
        else if (activa && oido) meta = 0.05 + (espectro[Math.floor(2 + k ** 1.7 * 150)] / 255) ** 1.4 * (0.7 + 0.3 * Math.sin(i * 1.9));
        h[i] += (meta - h[i]) * 0.35;
      }
      ondas(p, h);
    }
  }
  if (!document.hidden && (hayMusica || recitando || Math.abs(alturas.musica[20] - reposo(20, 2)) > 0.01 || Math.abs(alturas.poesia[20] - reposo(20, 0.4)) > 0.01)) animar();
}
const dibujarOndas = () => { ondas(poesia, alturas.poesia); ondas(musica, alturas.musica); };
window.addEventListener('resize', dibujarOndas);

// Enlace directo a un territorio (…/#ba): se muestra y espera el botón para sonar
const inicial = datos.findIndex((t) => `#${t.id}` === location.hash);
if (inicial >= 0) { mostrar(inicial); dibujarOndas(); }
