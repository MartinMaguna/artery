/** «Chispa de mar»: controles, versos y ajustes de la página. */
import { crearChispa } from './obra';
import { Camara } from './camara';
import { INICIALES, leer, type Especie, type Valores } from './valores';
import type { Suceso } from './vida';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const obra = $('[data-chispa]'), nodo = $('#chispa-obra'), titulo = $('[data-titulo]'), mesa = $('[data-mesa]'), entrar = $<HTMLButtonElement>('[data-entrar]');
const verso = $('[data-verso]'), aviso = $('[data-aviso]'), ajustes = $<HTMLFormElement>('[data-ajustes]'), archivo = $<HTMLInputElement>('[data-archivo]');
const bCamara = $<HTMLButtonElement>('[data-camara]'), bPoema = $('[data-poema]'), bCalma = $('[data-calma]'), bPanel = $('[data-panel]'), bCompleta = $<HTMLButtonElement>('[data-completa]');

/** Qué verso trae cada acontecimiento. Los que no dependen de nada pasan solos, de tanto en tanto. */
const VERSOS: Record<Suceso | 'presencia', string> = {
  presencia: 'Mi cuerpo diafanizado.',
  dispersion: 'Chispa de mar, noctilucas.',
  actividad: 'Danza lunática,\nplenilunio.',
  quietud: 'Criaturas abisales, anfibias,\nbailan en un bosque bioluminiscente.',
  alebrije: 'Hongos, medusas y alebrijes\nocultan sus tejidos blandos,\nmenean sus huesos,\nsus cartílagos.',
  mariposa: 'Mariposas diafanizadas,\nplantas, músicos y poetas.',
};
const SUELTOS = ['El bosque bioluminiscente.', 'Las plantas esqueletizadas.', 'Mariposas, hongos, medusas y alebrijes', 'Chispa de mar,\nnoctilucas.'];

const chispa = crearChispa(nodo);
if (chispa) iniciar(chispa); else $('.filete').insertAdjacentHTML('afterend', '<p>Este navegador no puede dibujar la obra. El poema está completo más abajo.</p>');

function iniciar(obraViva: NonNullable<ReturnType<typeof crearChispa>>) {
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const camara = new Camara();
  let dentro = false, versos = true, calma = reducido, abriendo = false;
  let valores: Valores = structuredClone(INICIALES);
  // Para probar y para capturas: window.Chispa
  (window as unknown as { Chispa: unknown }).Chispa = { obra: obraViva, camara };
  $('[data-entrada]').hidden = false;
  obraViva.sereno(calma);
  bCalma.setAttribute('aria-pressed', String(calma));
  if (!document.fullscreenEnabled) bCompleta.hidden = true;

  // ---------- La barra se va sola ----------
  let espera = 0;
  const asomar = (ms = 4000) => {
    delete obra.dataset.oculta;
    clearTimeout(espera);
    if (dentro) espera = window.setTimeout(() => { if (ajustes.hidden && !abriendo) { obra.dataset.oculta = ''; aviso.textContent = ''; } }, ms);
  };
  const decir = (texto: string) => { aviso.textContent = texto; asomar(7000); };

  // ---------- Versos ----------
  let ultimoVerso = -Infinity, suelto = 0, apaga = 0;
  const recientes = new Map<string, number>();
  function recitar(texto: string) {
    const ahora = performance.now();
    if (!dentro || !versos || ahora - ultimoVerso < 16000 || ahora - (recientes.get(texto) ?? -Infinity) < 75000) return;
    ultimoVerso = ahora;
    recientes.set(texto, ahora);
    verso.textContent = texto;
    verso.toggleAttribute('data-derecha', Math.random() < 0.5);
    verso.toggleAttribute('data-visible', true);
    clearTimeout(apaga);
    apaga = window.setTimeout(callar, 7500);
  }
  const callar = () => verso.toggleAttribute('data-visible', false);
  obraViva.alSuceder = (s) => recitar(VERSOS[s]);
  setInterval(() => { if (dentro && !document.hidden && performance.now() - ultimoVerso > 34000) recitar(SUELTOS[suelto++ % SUELTOS.length]); }, 3000);

  // ---------- Entrar y salir ----------
  /** Mientras la obra ocupa la pantalla, el resto de la página no recibe el foco */
  const aislar = (si: boolean) => {
    for (let n: Element | null = obra; n && n !== document.body; n = n.parentElement)
      for (const h of n.parentElement!.children) if (h !== n && h instanceof HTMLElement && !/^(SCRIPT|STYLE)$/.test(h.tagName)) h.inert = si;
    document.documentElement.style.overflow = si ? 'hidden' : '';
  };
  function abrir() {
    dentro = true;
    obra.dataset.dentro = '';
    aislar(true);
    titulo.hidden = true;
    mesa.hidden = false;
    obraViva.control.correr(true);
    ultimoVerso = performance.now() - 11000;
    decir(matchMedia('(pointer: coarse)').matches ? 'Deslizá el dedo para mover el agua. Tocá abajo para volver a ver los controles.' : 'Mové el cursor para agitar el agua. Los controles vuelven al acercarte al borde de abajo.');
    bCamara.focus({ preventScroll: true });
  }
  function salir() {
    apagar();
    dentro = false;
    delete obra.dataset.dentro;
    aislar(false);
    clearTimeout(espera);
    asomar();
    panel(false);
    callar();
    if (document.fullscreenElement) document.exitFullscreen();
    mesa.hidden = true;
    titulo.hidden = false;
    obraViva.soltar();
    if (reducido) obraViva.control.correr(false);
    entrar.focus({ preventScroll: true });
  }
  entrar.addEventListener('click', abrir);
  $('[data-salir]').addEventListener('click', salir);

  // ---------- Cámara ----------
  const MOTIVOS: Record<string, string> = {
    NotAllowedError: 'Sin permiso para usar la cámara. La obra sigue igual: movela con el cursor o el dedo.',
    NotFoundError: 'No se encontró una cámara. La obra sigue igual: movela con el cursor o el dedo.',
    NotReadableError: 'Otro programa está usando la cámara. Cerralo y volvé a intentar.',
    NotSupportedError: 'Este navegador no permite usar la cámara acá.',
  };
  function pintarCamara() {
    bCamara.setAttribute('aria-pressed', String(camara.activa));
    bCamara.textContent = abriendo ? 'Cancelar cámara' : camara.activa ? 'Apagar cámara' : 'Usar mi cámara';
  }
  function apagar(texto?: string) {
    camara.cerrar();
    abriendo = false;
    obraViva.persona(null);
    pintarCamara();
    if (texto) decir(texto);
  }
  async function alternarCamara() {
    if (camara.activa || abriendo) { apagar('Cámara apagada.'); return; }
    abriendo = true;
    pintarCamara();
    decir('Esperando la cámara. La imagen no sale de tu equipo.');
    try {
      const p = await camara.abrir();
      if (!p) return;
      obraViva.persona(p);
      decir('Buscando tu silueta. La primera vez puede tardar unos segundos.');
    } catch (e) {
      abriendo = false;
      camara.cerrar();
      pintarCamara();
      decir(MOTIVOS[(e as DOMException).name] ?? 'No se pudo abrir la cámara.');
    }
  }
  camara.alVer = () => { abriendo = false; pintarCamara(); decir('Ya estás en el agua. Movete, o quedate quieto un momento.'); };
  camara.alCortarse = (m) => apagar(m);
  bCamara.addEventListener('click', alternarCamara);
  window.addEventListener('pagehide', () => apagar());

  // ---------- Otros controles ----------
  function alternarPoema() { versos = !versos; bPoema.setAttribute('aria-pressed', String(versos)); if (!versos) callar(); asomar(); }
  function alternarCalma() { calma = !calma; obraViva.sereno(calma); bCalma.setAttribute('aria-pressed', String(calma)); asomar(); }
  function panel(si: boolean) { ajustes.hidden = !si; bPanel.setAttribute('aria-expanded', String(si)); asomar(); }
  function completa() { document.fullscreenElement ? document.exitFullscreen() : obra.requestFullscreen().catch(() => decir('Este navegador no permite pantalla completa.')); asomar(); }
  bPoema.addEventListener('click', alternarPoema);
  bCalma.addEventListener('click', alternarCalma);
  bPanel.addEventListener('click', () => panel(ajustes.hidden));
  bCompleta.addEventListener('click', completa);
  document.addEventListener('fullscreenchange', () => bCompleta.setAttribute('aria-pressed', String(!!document.fullscreenElement)));

  // ---------- Ajustes ----------
  const campos = [...ajustes.querySelectorAll<HTMLInputElement>('input[type="range"]')];
  const pintarAjustes = () => campos.forEach((c) => { const [a, b] = c.name.split('.'); c.value = String(b ? valores.species[b as Especie] : valores[a as Exclude<keyof Valores, 'species'>]); });
  ajustes.addEventListener('submit', (e) => e.preventDefault());
  ajustes.addEventListener('input', (e) => {
    const c = e.target as HTMLInputElement;
    if (c.type !== 'range') return;
    const [a, b] = c.name.split('.');
    if (b) valores.species[b as Especie] = Number(c.value); else valores[a as Exclude<keyof Valores, 'species'>] = Number(c.value);
    obraViva.ajustar(valores);
  });
  const poner = (v: Valores, texto: string) => { valores = v; pintarAjustes(); obraViva.ajustar(v); decir(texto); };
  $('[data-restablecer]').addEventListener('click', () => poner(structuredClone(INICIALES), 'Valores restablecidos.'));
  $('[data-exportar]').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(valores, null, 2)], { type: 'application/json' }));
    a.download = 'chispa-de-mar.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    decir('Configuración exportada.');
  });
  $('[data-importar]').addEventListener('click', () => archivo.click());
  archivo.addEventListener('change', async () => {
    const f = archivo.files?.[0];
    archivo.value = '';
    if (!f) return;
    try { poner(leer(JSON.parse(await f.text())), 'Configuración importada.'); } catch { decir('Ese archivo no es una configuración de la obra.'); }
  });

  // ---------- Cursor, dedo y teclado ----------
  let tx = 0.5, ty = 0.5;
  nodo.addEventListener('pointermove', (e) => {
    const r = nodo.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height;
    obraViva.tocar(tx, ty);
    if (dentro && ty < 0.2 && e.pointerType !== 'touch') asomar();
  });
  nodo.addEventListener('pointerdown', (e) => {
    const r = nodo.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height;
    obraViva.soltar(); obraViva.tocar(tx, ty);
    if (dentro && ty < 0.25) asomar();
  });
  nodo.addEventListener('pointerleave', () => obraViva.soltar());
  mesa.addEventListener('pointermove', () => asomar());
  mesa.addEventListener('focusin', () => asomar());

  const ATAJOS: Record<string, () => void> = { c: alternarCamara, p: alternarPoema, m: alternarCalma, a: () => panel(ajustes.hidden), f: completa };
  document.addEventListener('keydown', (e) => {
    if (!dentro || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { e.preventDefault(); if (!ajustes.hidden) { panel(false); bPanel.focus(); } else salir(); return; }
    asomar();
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    const paso: Record<string, [number, number]> = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.07], ArrowDown: [0, -0.07] };
    if (paso[e.key]) {
      e.preventDefault();
      tx = Math.max(0.03, Math.min(0.97, tx + paso[e.key][0])); ty = Math.max(0.05, Math.min(0.95, ty + paso[e.key][1]));
      obraViva.tocar(tx, ty);
      obraViva.campo.sumar(tx, ty, 0.4); // cada paso empuja el agua como un gesto corto
    } else if (!e.repeat) ATAJOS[e.key.toLowerCase()]?.();
  });
}
