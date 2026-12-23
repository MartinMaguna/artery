/** Interfaz de «Poesía sin Tierra»: elegir un estado y escuchar la lectura de su voz poética. */
import { crearMapa, type Estado } from './mapa';

interface Voz { titulo: string; autor: string; audio: string }
interface Territorio extends Estado { id: string; nombre: string; poeta: string; escrito: boolean; voces: Voz[] }

const { datos, alto } = JSON.parse(document.querySelector('#territorios')!.textContent!) as { datos: Territorio[]; alto: number };
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const atlas = $('[data-atlas]');
const svg = $<SVGSVGElement>('[data-svg]');
const lista = $<HTMLSelectElement>('[data-lista]');
const aviso = $('[data-aviso]');
const rotulo = $('[data-rotulo]');
const contorno = $('[data-contorno]');
const boton = $<HTMLButtonElement>('[data-boton]');
const silencio = $<HTMLButtonElement>('[data-silencio]');
const detalle = $('[data-detalle]');
const onda = $<HTMLCanvasElement>('[data-onda]');

// ---------- Mapa ----------
let mapa: ReturnType<typeof crearMapa> = null;
try { mapa = crearMapa($('[data-obra]'), svg, datos, alto); } catch (e) { console.warn('Mapa sin WebGL', e); }
if (!mapa) atlas.classList.add('sin-obra');

const CHICOS = ['DF', 'SE', 'AL', 'RN', 'PB', 'ES', 'RJ'];
let elegido = -1;
/** Nombre del estado que está bajo el puntero */
function senalar(i: number) {
  const t = datos[i];
  rotulo.hidden = !t || i === elegido;
  if (rotulo.hidden) return;
  rotulo.textContent = t.nombre;
  rotulo.style.left = `${t.x / 10}%`;
  rotulo.style.top = `${(t.y / alto) * 100}%`;
}
/** Estado bajo el puntero. Los chicos (DF, SE, AL…) se toman también tocando cerca. */
function bajo(e: MouseEvent) {
  const caja = svg.getBoundingClientRect();
  const x = ((e.clientX - caja.left) / caja.width) * 1000, y = ((e.clientY - caja.top) / caja.height) * alto;
  let mejor = -1, menor = 22000 / caja.width; // 22 px de pantalla
  datos.forEach((t, i) => {
    if (!CHICOS.includes(t.uf)) return;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d < menor) { menor = d; mejor = i; }
  });
  const directo = (e.target as Element).closest?.<SVGElement>('[data-i]')?.dataset.i;
  const dentro = directo === undefined ? -1 : Number(directo);
  // Un estado chico tocado de lleno manda sobre el vecino cercano
  return dentro >= 0 && (mejor < 0 || CHICOS.includes(datos[dentro].uf)) ? dentro : mejor;
}
svg.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  const i = bajo(e);
  mapa?.apuntar(i);
  senalar(i);
});
svg.addEventListener('pointerleave', () => { mapa?.apuntar(-1); senalar(-1); });
svg.addEventListener('click', (e) => { const i = bajo(e); if (i >= 0) elegir(i); });
lista.addEventListener('change', () => { if (lista.value) elegir(Number(lista.value)); });
document.querySelectorAll<HTMLElement>('[data-ir]').forEach((b) => b.addEventListener('click', () => elegir(Number(b.dataset.ir))));

// ---------- Lectura ----------
const lectura = new Audio();
lectura.preload = 'none';
let oido: AnalyserNode | null = null; // para dibujar la onda y mover el mapa
let ctx: AudioContext | null = null;
let recitando = false;
let cual = 0; // qué lectura suena, si el estado tiene varias
let turno = 0; // descarta lo que quedó de una elección anterior
let entrada = 0; // respiro entre dos lecturas

/** El contexto se crea dentro del gesto (lo piden los navegadores) */
function preparar() {
  if (!ctx) {
    ctx = new AudioContext();
    oido = ctx.createAnalyser();
    oido.fftSize = 1024;
    ctx.createMediaElementSource(lectura).connect(oido).connect(ctx.destination);
  }
  ctx.resume();
}
function pintar() {
  const t = datos[elegido], v = t?.voces[cual];
  boton.disabled = !v;
  boton.classList.toggle('sonando', recitando);
  boton.setAttribute('aria-label', recitando ? 'Pausar la lectura' : 'Reproducir la lectura');
  if (t) {
    detalle.textContent = v
      ? `«${v.titulo}», ${v.autor}`
      : `${t.poeta}. ${t.escrito ? 'Sin lectura grabada todavía; el poema está en la ficha.' : 'Sin lectura todavía: falta la autorización.'}`;
  }
  animar();
}
async function recitar() {
  clearTimeout(entrada);
  const v = datos[elegido]?.voces[cual];
  if (!v) return;
  const este = turno;
  try {
    preparar();
    if (!lectura.src.endsWith(encodeURI(v.audio))) lectura.src = v.audio;
    await lectura.play();
    if (este !== turno) return;
    recitando = true;
    pintar();
  } catch (e) {
    if (este !== turno || (e as Error).name === 'AbortError') return; // se pausó antes de que arrancara
    console.error(e);
    detalle.textContent = 'No se pudo reproducir la lectura. Probá de nuevo.';
  }
}
function callar() {
  clearTimeout(entrada);
  recitando = false;
  lectura.pause();
  pintar();
}
/** Al terminar un poema: si el estado tiene otro, entra después de un respiro */
lectura.addEventListener('ended', () => {
  recitando = false;
  cual = (cual + 1) % datos[elegido].voces.length;
  pintar();
  if (cual > 0) entrada = window.setTimeout(recitar, 2500);
});
boton.addEventListener('click', () => (recitando ? callar() : recitar()));
silencio.addEventListener('click', () => {
  lectura.muted = !lectura.muted;
  silencio.setAttribute('aria-pressed', String(lectura.muted));
});
// Al salir de la pestaña la lectura se detiene y al volver sigue
let seguir = false;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    seguir = recitando;
    if (recitando) callar();
    clearTimeout(entrada);
  } else if (seguir) { seguir = false; recitar(); }
});

// ---------- Elegir ----------
function mostrar(i: number) {
  elegido = i;
  cual = 0;
  const t = datos[i];
  mapa?.elegir(i);
  contorno.setAttribute('d', t.d);
  rotulo.hidden = true;
  lista.value = String(i);
  $('[data-nombre]').textContent = t.nombre;
  $('[data-ir-ficha]').hidden = false;
  document.querySelectorAll<HTMLElement>('[data-ficha]').forEach((f) => f.classList.toggle('ficha--activa', f.dataset.ficha === String(i)));
  pintar();
}
function elegir(i: number) {
  if (i === elegido && recitando) return;
  turno++;
  clearTimeout(entrada);
  recitando = false;
  lectura.pause();
  lectura.removeAttribute('src');
  mostrar(i);
  history.replaceState(null, '', `#${datos[i].id}`);
  aviso.textContent = `${datos[i].nombre}. ${detalle.textContent}`;
  recitar();
}

// ---------- Onda ----------
const BARRAS = 64;
const reposo = (i: number) => 0.05 + 0.55 * Math.abs(Math.sin(i * 1.7 + 0.4) * Math.sin(i * 0.21 + 0.4)) * Math.sin((i / BARRAS) * Math.PI);
const alturas = Array.from({ length: BARRAS }, (_, i) => reposo(i));
const espectro = new Uint8Array(512);
function dibujar() {
  const d = Math.min(2, devicePixelRatio || 1), w = onda.clientWidth, a = onda.clientHeight;
  if (!w) return;
  if (onda.width !== Math.round(w * d)) { onda.width = Math.round(w * d); onda.height = Math.round(a * d); }
  const x = onda.getContext('2d')!;
  x.setTransform(d, 0, 0, d, 0, 0);
  x.clearRect(0, 0, w, a);
  x.fillStyle = elegido >= 0 && boton.disabled ? '#b5b5b3' : '#333';
  const n = Math.min(BARRAS, Math.floor(w / 4)), paso = w / n;
  for (let i = 0; i < n; i++) {
    const v = Math.max(2, alturas[Math.floor((i / n) * BARRAS)] * a);
    x.fillRect(i * paso, (a - v) / 2, 2, v);
  }
}
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cuadro = 0;
function animar() { if (!cuadro) cuadro = requestAnimationFrame(paso); }
function paso() {
  cuadro = 0;
  let quieta = true;
  if (!quieto) {
    const suena = recitando && oido;
    if (suena) oido!.getByteFrequencyData(espectro);
    let energia = 0;
    for (let i = 0; i < BARRAS; i++) {
      // Del centro hacia los lados: graves en el medio
      const k = Math.abs(i - BARRAS / 2) / (BARRAS / 2);
      const meta = suena ? 0.05 + (espectro[Math.floor(2 + k ** 1.7 * 110)] / 255) ** 1.4 * (0.75 + 0.25 * Math.sin(i * 1.9)) : reposo(i);
      energia += meta / BARRAS;
      if (Math.abs(meta - alturas[i]) > 0.004) quieta = false;
      alturas[i] += (meta - alturas[i]) * 0.35;
    }
    mapa?.voz(suena ? Math.min(1, energia * 2.4) : 0);
  }
  dibujar();
  if (!document.hidden && !quieto && (recitando || !quieta)) animar();
}
window.addEventListener('resize', dibujar);

// Enlace directo a un estado (…/#pa): se muestra y espera el botón para sonar
const inicial = datos.findIndex((t) => `#${t.id}` === location.hash);
if (inicial >= 0) mostrar(inicial); else dibujar();
