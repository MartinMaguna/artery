/** «Contrapikado» · mapa: une el globo, la barra de tiempo, la ficha de cada película y la lista del año. */
import type { Archivo, Pelicula, Registro } from '../../lib/peliculas';
import { crearGlobo, repartir, type Punto } from './globo';

const $ = <T extends HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
const raiz = document.querySelector<HTMLElement>('[data-mapa]')!;
const caja = $('[data-globo]'), rotulo = $('[data-rotulo]'), barra = $<HTMLInputElement>('[data-anio]'), columnas = $('[data-columnas]');
const ficha = $('[data-ficha]'), cuerpo = $('[data-ficha-cuerpo]'), lista = $('[data-lista]'), aviso = $('[data-aviso]');
const cuantas = (n: number) => (n === 0 ? 'Ninguna película' : n === 1 ? '1 película' : `${n} películas`);

function crear<K extends keyof HTMLElementTagNameMap>(tipo: K, texto?: string, clase?: string) {
  const e = document.createElement(tipo);
  if (texto) e.textContent = texto;
  if (clase) e.className = clase;
  return e;
}
function vinculo(texto: string, url: string) {
  const a = crear('a', texto);
  a.href = url;
  a.rel = 'noopener';
  return a;
}

async function textura(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar el mapa (${r.status})`);
  return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' });
}
async function datos(url: string): Promise<Archivo> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudieron cargar las películas (${r.status})`);
  return r.json();
}

async function iniciar() {
  const [{ paises, peliculas }, imagen] = await Promise.all([datos(raiz.dataset.peliculas!), textura(raiz.dataset.textura!).catch(() => null)]);
  const globo = imagen && crearGlobo(caja, imagen);
  if (!globo) caja.append(crear('p', 'Este navegador no puede dibujar el globo. Las películas de cada año están en la lista de abajo.', 'mapa__falta'));

  const porAnio = new Map<number, number[]>();
  peliculas.forEach((p, i) => { if (p.anio) porAnio.set(p.anio, [...(porAnio.get(p.anio) ?? []), i]); });
  const min = +barra.min, max = +barra.max;
  let anio = +barra.value, elegida = -1, pais = -1, puntos: Punto[] = [], volverA: HTMLElement | null = null;

  const barras = new Map([...columnas.children].map((c) => [+(c as HTMLElement).dataset.a!, c]));
  const nombre = (i: number) => paises[i].nombre;
  const delPais = (k: number) => (porAnio.get(anio) ?? []).filter((i) => peliculas[i].paises.includes(k));

  function ponerAnio(nuevo: number) {
    anio = Math.max(min, Math.min(max, nuevo));
    const suyas = porAnio.get(anio) ?? [];
    barra.value = String(anio);
    barra.setAttribute('aria-valuetext', `${anio}, ${cuantas(suyas.length).toLowerCase()}`);
    raiz.style.setProperty('--p', String((anio - min) / (max - min)));
    $('[data-ver-anio]').textContent = String(anio);
    $('[data-cuantas]').textContent = cuantas(suyas.length);
    columnas.querySelector('.actual')?.classList.remove('actual');
    barras.get(anio)?.classList.add('actual');
    $<HTMLButtonElement>('[data-antes]').disabled = !vecino(-1);
    $<HTMLButtonElement>('[data-despues]').disabled = !vecino(1);
    cerrar(false);

    puntos = [];
    paises.forEach((p, k) => {
      const f = delPais(k);
      f.forEach((pelicula, i) => puntos.push({ pelicula, pais: k, ...repartir(p.lon, p.lat, i, f.length) }));
    });
    globo?.mostrar(puntos);
    rotulo.hidden = true;
    listar(suyas);
  }
  /** Año más cercano con películas, hacia atrás o hacia adelante */
  function vecino(paso: number) {
    for (let a = anio + paso; a >= min && a <= max; a += paso) if (porAnio.has(a)) return a;
    return 0;
  }

  function listar(suyas: number[]) {
    $('[data-lista-titulo]').textContent = `${cuantas(suyas.length)} de ${anio} en una lista`;
    lista.replaceChildren(...suyas.map((i) => {
      const p = peliculas[i], li = crear('li'), b = crear('button');
      b.type = 'button';
      b.append(crear('span', p.titulo), crear('small', p.paises.map(nombre).join(', ') || 'Sin país en la fuente'));
      b.addEventListener('click', () => abrir(i, p.paises[0] ?? -1, b));
      li.append(b);
      return li;
    }));
  }

  function abrir(i: number, enPais: number, desde: HTMLElement | null) {
    if (elegida < 0) volverA = desde;
    elegida = i;
    pais = enPais;
    llenar(peliculas[i]);
    const vecinas = pais >= 0 ? delPais(pais) : [];
    $('[data-pie]').hidden = vecinas.length < 2;
    $('[data-orden]').textContent = pais >= 0 ? `${vecinas.indexOf(i) + 1} de ${vecinas.length} · ${nombre(pais)} ${anio}` : '';
    ficha.hidden = false;
    raiz.classList.add('con-ficha');
    ficha.scrollTop = 0;
    globo?.elegir(i);
    const punto = puntos.find((p) => p.pelicula === i && p.pais === pais);
    if (punto && globo) {
      const q = globo.enPantalla(punto.v);
      // Solo gira si el punto está atrás, muy al borde o fuera del recuadro
      if (q.z < 0.45 || q.x < 40 || q.y < 40 || q.x > caja.clientWidth - 40 || q.y > caja.clientHeight - 40) globo.mirar(paises[pais].lon, paises[pais].lat);
    }
    rotulo.hidden = true;
    // En el celular la ficha tapa la mitad de abajo: se sube la página para que el globo quede a la vista
    const abajo = getComputedStyle(ficha).position === 'fixed';
    $('[data-ficha-titulo]').focus({ preventScroll: abajo });
    if (abajo) caja.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function cerrar(devolver = true) {
    if (elegida < 0) return;
    elegida = -1;
    ficha.hidden = true;
    raiz.classList.remove('con-ficha');
    globo?.elegir(-1);
    if (devolver) (volverA ?? barra).focus({ preventScroll: !volverA });
    volverA = null;
  }
  function pasar(paso: number) {
    const v = delPais(pais);
    abrir(v[(v.indexOf(elegida) + paso + v.length) % v.length], pais, null);
  }

  function llenar(p: Pelicula) {
    $('[data-ficha-titulo]').textContent = p.titulo;
    const dl = crear('dl');
    const dato = (t: string, ...v: (Node | string | undefined)[]) => {
      const hay = v.filter(Boolean) as (Node | string)[];
      if (!hay.length) return;
      const dd = crear('dd');
      dd.append(...hay);
      dl.append(crear('dt', t), dd);
    };
    dato('Dirección', p.direccion);
    const de = p.anioDe;
    dato('Año', p.anioFuente ?? (p.anio ? String(p.anio) : undefined), de && ' ', de && (de.enlace ? vinculo(`Fuente del año: ${de.fuente}`, de.enlace) : `(${de.fuente})`));
    dato(p.paises.length > 1 ? 'Países' : 'País', p.paises.map(nombre).join(', '));
    dato('Género', p.genero);
    dato('Duración', p.duracion && `${p.duracion} min`);
    dato('Formato', p.formato);
    dato(p.temasInferidos ? 'Temas (deducidos del catálogo)' : 'Temas', p.temas.join(' · '));
    dato('Premios', p.premios, p.enlacePremio && ' ', p.enlacePremio && vinculo('Fuente del premio', p.enlacePremio));
    dato(p.registros.length > 1 ? 'Festivales' : 'Festival', ...p.registros.map(registro));
    cuerpo.replaceChildren(dl);

    const c = p.correccion;
    const sobre = crear('details'), detalle = [
      p.anioDe && (p.anioDe.original ? `Un registro del archivo dice ${p.anioDe.original}. El año se contrastó con otra fuente.` : 'El archivo del festival no traía el año. Se buscó en otra fuente.'),
      p.estado, p.derechos && `Derechos: ${p.derechos.toLowerCase()}`,
      ...new Set(p.registros.flatMap((r) => [r.metodo, r.nota])),
    ].filter(Boolean) as string[];
    if (detalle.length || c) {
      const ul = crear('ul');
      if (c) {
        const li = crear('li', `Se corrigió ${c.que}: el archivo original tenía un error. `);
        li.append(c.enlace ? vinculo(`Fuente: ${c.fuente}`, c.enlace) : c.fuente);
        ul.append(li);
      }
      ul.append(...detalle.map((t) => crear('li', t)));
      sobre.append(crear('summary', 'Sobre estos datos'), ul);
      cuerpo.append(sobre);
    }
  }
  function registro(r: Registro) {
    const s = crear('span', undefined, 'registro');
    const cuando = [r.edicion && `edición ${r.edicion}`, r.anio].filter(Boolean).join(', ');
    s.append([r.festival, cuando, r.seccion].filter(Boolean).join(' · '));
    if (r.enlace) s.append(' ', vinculo(r.pagina ? `Ver la fuente (página ${r.pagina})` : 'Ver la fuente', r.enlace));
    return s;
  }

  // Barra de tiempo
  barra.addEventListener('input', () => ponerAnio(+barra.value));
  $('[data-antes]').addEventListener('click', () => ponerAnio(vecino(-1) || anio));
  $('[data-despues]').addEventListener('click', () => ponerAnio(vecino(1) || anio));
  // Ficha
  $('[data-cerrar]').addEventListener('click', () => cerrar());
  $('[data-anterior]').addEventListener('click', () => pasar(-1));
  $('[data-siguiente-pelicula]').addEventListener('click', () => pasar(1));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });

  if (globo) {
    const acercar = (f: number) => {
      const z = globo.acercar(f);
      $<HTMLButtonElement>('[data-mas]').disabled = z >= 5;
      $<HTMLButtonElement>('[data-menos]').disabled = z <= 1;
    };
    $('[data-mas]').addEventListener('click', () => acercar(1.5));
    $('[data-menos]').addEventListener('click', () => acercar(1 / 1.5));
    $('[data-zoom]').hidden = false;

    const dedos = new Map<number, { x: number; y: number }>();
    let recorrido = 0, abertura = 0;
    const lugar = (e: PointerEvent) => { const r = caja.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const separacion = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    caja.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      dedos.set(e.pointerId, lugar(e));
      if (dedos.size === 1) recorrido = 0;
      if (dedos.size === 2) { abertura = separacion(); recorrido = 99; }
      caja.setPointerCapture(e.pointerId);
    });
    caja.addEventListener('pointermove', (e) => {
      const q = lugar(e), antes = dedos.get(e.pointerId);
      if (!antes) { apuntar(e.pointerType === 'mouse' ? q : null); return; }
      dedos.set(e.pointerId, q);
      if (dedos.size === 2) { const s = separacion(); acercar(s / abertura); abertura = s; return; }
      recorrido += Math.hypot(q.x - antes.x, q.y - antes.y);
      if (recorrido > 6) { globo.girar(q.x - antes.x, q.y - antes.y); apuntar(null); caja.classList.add('girando'); }
    });
    const soltar = (e: PointerEvent) => {
      const q = dedos.get(e.pointerId);
      dedos.delete(e.pointerId);
      caja.classList.remove('girando');
      if (!q || e.type !== 'pointerup' || recorrido > 6) return;
      const p = globo.en(q.x, q.y, e.pointerType === 'mouse' ? 12 : 26);
      if (p) abrir(p.pelicula, p.pais, null);
    };
    caja.addEventListener('pointerup', soltar);
    caja.addEventListener('pointercancel', soltar);
    caja.addEventListener('pointerleave', () => apuntar(null));
    // Pellizco del panel táctil o Ctrl + rueda; la rueda sola sigue moviendo la página
    caja.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); acercar(Math.exp(-e.deltaY * 0.01)); } }, { passive: false });

    function apuntar(q: { x: number; y: number } | null) {
      const p = q && globo!.en(q.x, q.y, 12);
      globo!.apuntar(p ? p.pelicula : -1);
      caja.classList.toggle('sobre-punto', Boolean(p));
      rotulo.hidden = !p;
      if (!p) return;
      globo!.quieto(); // que el punto no se escape del cursor
      rotulo.replaceChildren(crear('strong', peliculas[p.pelicula].titulo), crear('span', nombre(p.pais)));
      const s = globo!.enPantalla(p.v);
      rotulo.style.left = `${Math.max(90, Math.min(caja.clientWidth - 90, s.x))}px`;
      rotulo.style.top = `${s.y}px`;
      rotulo.classList.toggle('abajo', s.y < 90);
    }
  }

  ponerAnio(anio);
  raiz.classList.add('lista');
}

iniciar().catch((e) => {
  console.error(e);
  aviso.hidden = false;
});
