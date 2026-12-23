/*
 * Genera src/data/brasil-estados.json: los 26 estados y el Distrito Federal como trazos SVG,
 * para «Poesía sin Tierra» (/poesia/poesia-sin-tierra/).
 *
 * Fuente: IBGE, Malhas territoriais (API v3, calidad mínima). El IBGE permite el uso citando la fuente.
 * Se corre a mano, solo si hay que rehacer el archivo:  node scripts/geografia-brasil.mjs
 * Proyección: Mercator, ancho 1000. Quedan afuera, por lejanía, las islas oceánicas (Noronha, Trindade).
 */
import fs from 'node:fs';

const URL_IBGE = 'https://servicodados.ibge.gov.br/api/v3/malhas/paises/BR?intrarregiao=UF&formato=application/vnd.geo+json&qualidade=minima';
const UF = { 11: 'RO', 12: 'AC', 13: 'AM', 14: 'RR', 15: 'PA', 16: 'AP', 17: 'TO', 21: 'MA', 22: 'PI', 23: 'CE', 24: 'RN', 25: 'PB', 26: 'PE', 27: 'AL', 28: 'SE', 29: 'BA', 31: 'MG', 32: 'ES', 33: 'RJ', 35: 'SP', 41: 'PR', 42: 'SC', 43: 'RS', 50: 'MS', 51: 'MT', 52: 'GO', 53: 'DF' };
const { features } = await (await fetch(URL_IBGE)).json();

const mercator = ([lon, lat]) => [(lon * Math.PI) / 180, -Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))];
const estados = features.map((f) => ({
  uf: UF[f.properties.codarea],
  poligonos: (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .filter((p) => p[0][0][0] < -34)
    .map((p) => p.map((anillo) => anillo.map(mercator))),
}));
const todos = estados.flatMap((e) => e.poligonos.flat(2));
const min = [0, 1].map((k) => Math.min(...todos.map((p) => p[k])));
const max = [0, 1].map((k) => Math.max(...todos.map((p) => p[k])));
const MARGEN = 6;
const escala = (1000 - 2 * MARGEN) / (max[0] - min[0]);
const punto = (p) => p.map((v, k) => +((v - min[k]) * escala + MARGEN).toFixed(1));

/** Área y centro de un anillo */
function centro(a) {
  let s = 0, x = 0, y = 0;
  for (let i = 0; i < a.length - 1; i++) {
    const c = a[i][0] * a[i + 1][1] - a[i + 1][0] * a[i][1];
    s += c; x += (a[i][0] + a[i + 1][0]) * c; y += (a[i][1] + a[i + 1][1]) * c;
  }
  return { area: Math.abs(s / 2), x: +(x / (3 * s)).toFixed(1), y: +(y / (3 * s)).toFixed(1) };
}
const salida = {
  fuente: 'IBGE, Malhas territoriais (API v3)',
  ancho: 1000,
  alto: Math.ceil((max[1] - min[1]) * escala + 2 * MARGEN),
  estados: Object.fromEntries(estados.sort((a, b) => a.uf.localeCompare(b.uf)).map(({ uf, poligonos }) => {
    const anillos = poligonos.map((p) => p.map((a) => a.map(punto)));
    const { x, y } = anillos.map((p) => centro(p[0])).sort((a, b) => b.area - a.area)[0];
    return [uf, { d: anillos.flat().map((a) => 'M' + a.slice(0, -1).map((p) => p.join(' ')).join('L') + 'Z').join(''), x, y }];
  })),
};
fs.writeFileSync('src/data/brasil-estados.json', JSON.stringify(salida));
console.log(Object.keys(salida.estados).length, 'territorios,', salida.alto, 'de alto,', (JSON.stringify(salida).length / 1024).toFixed(0), 'KB');
