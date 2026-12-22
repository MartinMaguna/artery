/**
 * «Cartografías mutantes» · portada de Posdata.
 * América Latina y el Caribe, desde su geometría real, en transformación continua entre cuatro sistemas de
 * representación: topografía, red orgánica, retícula y atlas. Guía en docs/cartografias-mutantes.md.
 */
import { montar } from '../obra-gl';
import { crearObra } from './capas';
import { CONFIG } from './config';
import { cargarGeografia, prepararGeografia, type Geografia } from './geografia';
import { trazar } from './red';

/** Monta la obra en `nodo`. `texto`: bloque que el mapa no debe tapar cuando están lado a lado. */
export async function montarCartografias(nodo: HTMLElement, texto: HTMLElement | null) {
  const chica = matchMedia('(max-width: 61.99rem)').matches;
  const geo = prepararGeografia(await cargarGeografia(nodo.dataset.geografia!), chica ? 640 : 1024);

  // El mapa entra completo: a la derecha del texto en escritorio, centrado en celular y tablet
  const encuadre = (ancho: number, alto: number) => {
    const caja = nodo.getBoundingClientRect();
    const otra = texto?.getBoundingClientRect();
    const alLado = !!otra && otra.top < caja.bottom - 40 && otra.left < caja.right;
    const izquierda = alLado ? Math.min(otra.right - caja.left, ancho * 0.5) : 0;
    const libre = ancho - izquierda;
    const h = Math.min(alto * 0.93, (libre * 0.94) / geo.aspecto);
    const w = h * geo.aspecto;
    return { x: alLado ? Math.max(izquierda, ancho - w - Math.max(ancho * 0.035, (libre - w) * 0.35)) : (ancho - w) / 2, y: (alto - h) / 2, alto: h, borde: izquierda };
  };

  const trazos = trazar(geo, chica);
  // Empieza con la topografía ya formada
  const control = montar(nodo, (gl) => crearObra(gl, geo, trazos, encuadre), { inicio: CONFIG.ciclo * 0.07, densidadMaxima: chica ? 2 : 1.75 });
  if (!control) dibujoQuieto(nodo, geo, encuadre);
  (window as unknown as { Cartografias?: unknown }).Cartografias = control;
  return control;
}

/** Sin WebGL 2: la misma geometría, dibujada una vez con líneas paralelas a la costa */
function dibujoQuieto(nodo: HTMLElement, geo: Geografia, encuadre: (w: number, h: number) => { x: number; y: number; alto: number }) {
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  nodo.append(lienzo);
  const dibujar = () => {
    const d = Math.min(2, window.devicePixelRatio || 1);
    const ancho = nodo.clientWidth, alto = nodo.clientHeight;
    const m = encuadre(ancho, alto);
    lienzo.width = ancho * d;
    lienzo.height = alto * d;
    const c = lienzo.getContext('2d')!;
    const imagen = c.createImageData(lienzo.width, lienzo.height);
    const px = 1 / (m.alto * d);
    for (let j = 0, k = 0; j < lienzo.height; j++) {
      for (let i = 0; i < lienzo.width; i++, k += 4) {
        const v = geo.distanciaEn((i / d - m.x) / m.alto, (j / d - m.y) / m.alto);
        const linea = v < -px ? 0 : Math.max(0, 1 - Math.abs(((v + 0.004) % 0.008) - 0.004) / (1.2 * px));
        imagen.data[k] = imagen.data[k + 1] = imagen.data[k + 2] = 245 * linea * (v < 0.002 ? 1 : 0.42);
        imagen.data[k + 3] = 255;
      }
    }
    c.putImageData(imagen, 0, 0);
  };
  new ResizeObserver(dibujar).observe(nodo);
}
