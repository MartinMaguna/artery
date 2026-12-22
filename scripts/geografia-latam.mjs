/*
 * Genera public/asset/geo/america-latina-y-el-caribe.json, la geometría de «Cartografías mutantes» (/posdata/).
 *
 * Fuente: Natural Earth 1:50m (dominio público, https://www.naturalearthdata.com/), en la edición TopoJSON
 * del paquete world-atlas (licencia ISC). Se corre a mano, solo si hay que rehacer el archivo:
 *   node scripts/geografia-latam.mjs
 *
 * Une todos los territorios de la región en una sola superficie (sin fronteras internas) y no mueve ni
 * simplifica ningún vértice de la costa. Quedan afuera, por lejanía, Rapa Nui y Georgias del Sur.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { merge } from 'topojson-client';

const mundo = createRequire(import.meta.url)('world-atlas/countries-50m.json');
// Estados Unidos, Canadá, Bermudas y Georgias del Sur: dentro del recuadro, fuera de la región
const FUERA = new Set(['840', '124', '060', '239']);
const enRegion = ([lon, lat]) => lon > -118.5 && lon < -32 && lat > -56.6 && lat < 33 && !(lon < -93 && lat < 11);

const paises = mundo.objects.countries.geometries.filter((g) => !FUERA.has(g.id));
const tierra = merge(mundo, paises);
const partes = tierra.coordinates
  .filter((poligono) => enRegion(poligono[0][0]))
  .map((poligono) => poligono.map((anillo) => anillo.map(([lon, lat]) => [+lon.toFixed(3), +lat.toFixed(3)])))
  .sort((a, b) => b[0].length - a[0].length);

const salida = {
  type: 'Feature',
  properties: {
    nombre: 'América Latina y el Caribe',
    fuente: 'Natural Earth 1:50m, vía world-atlas 2',
    licencia: 'Dominio público',
  },
  geometry: { type: 'MultiPolygon', coordinates: partes },
};
fs.mkdirSync('public/asset/geo', { recursive: true });
const destino = 'public/asset/geo/america-latina-y-el-caribe.json';
fs.writeFileSync(destino, JSON.stringify(salida));
const puntos = partes.flat(2);
console.log(`${partes.length} islas y continentes, ${puntos.length} vértices, ${(fs.statSync(destino).size / 1024).toFixed(0)} KB`);
console.log('lon', Math.min(...puntos.map((p) => p[0])), Math.max(...puntos.map((p) => p[0])), 'lat', Math.min(...puntos.map((p) => p[1])), Math.max(...puntos.map((p) => p[1])));
