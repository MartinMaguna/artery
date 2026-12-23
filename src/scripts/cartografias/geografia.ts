/**
 * Cartografías mutantes · procesamiento geográfico.
 * Lee la geometría real (Natural Earth 1:50m, ver scripts/geografia-latam.mjs), la proyecta y calcula lo que
 * comparten los cuatro estados: contorno, distancia a la costa y datos por lugar.
 */
import { geoAzimuthalEqualArea, geoPath } from 'd3-geo';
import type { Feature, MultiPolygon } from 'geojson';
import { valorDe } from './config';

export type Punto = [number, number];

export interface Geografia {
  /** Ancho del mapa si el alto es 1 */
  aspecto: number;
  /** Aire alrededor del mapa en las texturas */
  margen: number;
  /** Costas proyectadas */
  costas: Punto[][];
  /** Distancia a la costa: positiva en tierra, negativa en el mar */
  distancia: { ancho: number; alto: number; valores: Float32Array };
  distanciaEn(x: number, y: number): number;
  aLonLat(x: number, y: number): Punto;
  /** relieve, fragmentación por lugar (0–255, 128 = neutro) */
  datos: { lado: number; valores: Uint8Array };
}

const MARGEN = 0.06;

export async function cargarGeografia(url: string): Promise<Feature<MultiPolygon>> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se pudo cargar la geometría (${r.status})`);
  return r.json();
}

/** Costas proyectadas: es rápido, alcanza para mostrar el contorno mientras se calcula el resto */
export function proyectar(tierra: Feature<MultiPolygon>) {
  // Equivalente (conserva las áreas) y centrada en la región: ningún territorio se agranda respecto de otro
  const proyeccion = geoAzimuthalEqualArea().rotate([76, 12]).precision(0).scale(1).translate([0, 0]);
  const [[x0, y0], [x1, y1]] = geoPath(proyeccion).bounds(tierra);
  const escala = 1 / (y1 - y0);
  proyeccion.scale(escala).translate([-x0 * escala, -y0 * escala]);
  const aspecto = (x1 - x0) * escala;

  const costas = tierra.geometry.coordinates.flat().map((anillo) => anillo.map((c) => proyeccion(c as Punto) as Punto));
  return { aspecto, costas, proyeccion };
}

export function prepararGeografia({ aspecto, costas, proyeccion }: ReturnType<typeof proyectar>, resolucion: number): Geografia {

  // El contorno pintado una vez da, para cada punto, la distancia a la costa
  const alto = resolucion;
  const pasos = alto / (1 + 2 * MARGEN);
  const ancho = Math.ceil((aspecto + 2 * MARGEN) * pasos);
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const c = lienzo.getContext('2d', { willReadFrequently: true })!;
  c.setTransform(pasos, 0, 0, pasos, MARGEN * pasos, MARGEN * pasos);
  c.beginPath();
  for (const anillo of costas) {
    anillo.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
  }
  c.fill('evenodd');
  const valores = distancias(c.getImageData(0, 0, ancho, alto).data, ancho, alto, 1 / pasos);

  const distanciaEn = (x: number, y: number) => {
    const i = Math.round((x + MARGEN) * pasos - 0.5);
    const j = Math.round((y + MARGEN) * pasos - 0.5);
    return i < 0 || j < 0 || i >= ancho || j >= alto ? -1 : valores[j * ancho + i];
  };
  const aLonLat = (x: number, y: number) => proyeccion.invert!([x, y]) as Punto;

  const lado = 96;
  const datos = new Uint8Array(lado * lado * 2);
  for (let j = 0; j < lado; j++) {
    for (let i = 0; i < lado; i++) {
      const [lon, lat] = aLonLat(((i + 0.5) / lado) * (aspecto + 2 * MARGEN) - MARGEN, ((j + 0.5) / lado) * (1 + 2 * MARGEN) - MARGEN);
      datos[(j * lado + i) * 2] = Math.round(valorDe('relieve', lon, lat) * 255);
      datos[(j * lado + i) * 2 + 1] = Math.round(valorDe('fragmentacion', lon, lat) * 255);
    }
  }
  return { aspecto, margen: MARGEN, costas, distancia: { ancho, alto, valores }, distanciaEn, aLonLat, datos: { lado, valores: datos } };
}

/** Transformada exacta de distancia (Felzenszwalb y Huttenlocher), con el borde suavizado del canvas */
function distancias(rgba: Uint8ClampedArray, ancho: number, alto: number, unidad: number) {
  const n = ancho * alto;
  const LEJOS = 1e10;
  const afuera = new Float64Array(n);
  const adentro = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = rgba[i * 4 + 3] / 255;
    afuera[i] = a === 1 ? 0 : a === 0 ? LEJOS : Math.max(0, 0.5 - a) ** 2;
    adentro[i] = a === 1 ? LEJOS : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2;
  }
  const lado = Math.max(ancho, alto);
  const f = new Float64Array(lado);
  const z = new Float64Array(lado + 1);
  const v = new Uint32Array(lado);
  const recorrer = (g: Float64Array, desde: number, salto: number, largo: number) => {
    v[0] = 0;
    z[0] = -LEJOS;
    z[1] = LEJOS;
    f[0] = g[desde];
    for (let q = 1, k = 0, s = 0; q < largo; q++) {
      f[q] = g[desde + q * salto];
      do {
        const r = v[k];
        s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = LEJOS;
    }
    for (let q = 0, k = 0; q < largo; q++) {
      while (z[k + 1] < q) k++;
      const r = v[k];
      g[desde + q * salto] = f[r] + (q - r) ** 2;
    }
  };
  for (const g of [afuera, adentro]) {
    for (let x = 0; x < ancho; x++) recorrer(g, x, ancho, alto);
    for (let y = 0; y < alto; y++) recorrer(g, y * ancho, 1, ancho);
  }
  const d = new Float32Array(n);
  for (let i = 0; i < n; i++) d[i] = (Math.sqrt(adentro[i]) - Math.sqrt(afuera[i])) * unidad;
  return d;
}
