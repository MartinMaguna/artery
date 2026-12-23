/*
 * Genera public/asset/geo/mundo.webp, la textura del globo de «Contrapikado» (/visuales/contrapikado/), y
 * src/lib/centros-paises.json, el punto central de cada país (número ISO → [lon, lat]).
 *
 * Fuente: Natural Earth 1:50m (dominio público, https://www.naturalearthdata.com/), en la edición TopoJSON
 * del paquete world-atlas (licencia ISC). Se corre a mano, solo si hay que rehacer los archivos:
 *   node scripts/geografia-mundo.mjs
 *
 * La textura no es una foto: guarda distancias (proyección equirrectangular), para que los bordes sigan nítidos
 * al acercarse. Mitad de arriba = distancia a la costa (128 = costa, más = tierra).
 * Mitad de abajo = distancia a la frontera más cercana.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { feature, merge, mesh } from 'topojson-client';
import { geoArea, geoCentroid, geoEquirectangular, geoPath } from 'd3-geo';
import sharp from 'sharp';

const mundo = createRequire(import.meta.url)('world-atlas/countries-50m.json');
const ANCHO = 4096, ALTO = 2048, ALCANCE = 10;
const paises = mundo.objects.countries;
const trazo = geoPath(geoEquirectangular().scale(ANCHO / (2 * Math.PI)).translate([ANCHO / 2, ALTO / 2]).precision(0.05));

async function pintar(d, estilo) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}"><path d="${d}" ${estilo}/></svg>`;
  return sharp(Buffer.from(svg), { unlimited: true }).ensureAlpha().extractChannel(3).raw().toBuffer();
}

/** Transformada exacta de distancia (Felzenszwalb y Huttenlocher) */
function distancia(g) {
  const LEJOS = 1e10, f = new Float64Array(ANCHO), z = new Float64Array(ANCHO + 1), v = new Uint32Array(ANCHO);
  const recorrer = (desde, salto, largo) => {
    v[0] = 0; z[0] = -LEJOS; z[1] = LEJOS; f[0] = g[desde];
    for (let q = 1, k = 0, s = 0; q < largo; q++) {
      f[q] = g[desde + q * salto];
      do { const r = v[k]; s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2; } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = LEJOS;
    }
    for (let q = 0, k = 0; q < largo; q++) { while (z[k + 1] < q) k++; g[desde + q * salto] = f[v[k]] + (q - v[k]) ** 2; }
  };
  for (let x = 0; x < ANCHO; x++) recorrer(x, ANCHO, ALTO);
  for (let y = 0; y < ALTO; y++) recorrer(y * ANCHO, 1, ANCHO);
  return g;
}
const semilla = (a, dentro) => Float64Array.from(a, (p) => { const c = p / 255, k = dentro ? c : 1 - c; return k === 1 ? 0 : k === 0 ? 1e10 : Math.max(0, 0.5 - k) ** 2; });

const tierra = await pintar(trazo(merge(mundo, paises.geometries)), 'fill="#fff"');
const lineas = await pintar(trazo(mesh(mundo, paises, (a, b) => a !== b)), 'fill="none" stroke="#fff" stroke-width="1.4"');
const afuera = distancia(semilla(tierra, true)), adentro = distancia(semilla(tierra, false)), frontera = distancia(semilla(lineas, true));
const px = Buffer.alloc(ANCHO * ALTO * 2);
for (let i = 0; i < ANCHO * ALTO; i++) {
  const d = Math.sqrt(adentro[i]) - Math.sqrt(afuera[i]);
  px[i] = Math.round(128 + 127 * Math.max(-1, Math.min(1, d / ALCANCE)));
  px[ANCHO * ALTO + i] = Math.round(255 * Math.min(1, Math.sqrt(frontera[i]) / ALCANCE));
}
fs.mkdirSync('public/asset/geo', { recursive: true });
await sharp(px, { raw: { width: ANCHO, height: ALTO * 2, channels: 1 } }).webp({ quality: 85 }).toFile('public/asset/geo/mundo.webp');

// Centro de la parte más grande de cada país (así Francia queda en Europa y Estados Unidos fuera de Alaska)
const centros = {};
for (const p of feature(mundo, paises).features) {
  if (!p.id) { if (p.properties.name === 'Kosovo') p.id = 'XK'; else continue; }
  const partes = p.geometry.type === 'Polygon' ? [p.geometry.coordinates] : p.geometry.coordinates;
  const mayor = partes.map((coordinates) => ({ type: 'Polygon', coordinates })).sort((a, b) => geoArea(b) - geoArea(a))[0];
  if (centros[p.id]) continue;
  centros[p.id] = geoCentroid(mayor).map((n) => +n.toFixed(2));
}
fs.writeFileSync('src/lib/centros-paises.json', JSON.stringify(centros) + '\n');
console.log('mundo.webp', (fs.statSync('public/asset/geo/mundo.webp').size / 1024).toFixed(0), 'KB ·', Object.keys(centros).length, 'países');
for (const k of ['724', '840', '250', '858', '275', '732', 'XK', '344', '702', '630', '578']) console.log(k, centros[k]);
