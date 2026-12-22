/**
 * Cartografías mutantes · puntos y trazos compartidos.
 * Un mismo conjunto de puntos sobre el territorio sirve a los cuatro estados: el sombreador (transicion.ts)
 * los lleva de las curvas de nivel a la red, a la retícula y a las celdas.
 */
import { Delaunay } from 'd3-delaunay';
import { sorteo } from '../obra-gl';
import { CONFIG, valorDe } from './config';
import type { Geografia, Punto } from './geografia';

/** Tipos de trazo, iguales en el sombreador */
const ARISTA = 0, FILAMENTO = 1, COSTA = 2, TRAYECTORIA = 3;

export interface Trazos {
  /** x, y, semilla, tamaño, cobre, costa */
  puntos: Float32Array;
  /** px, py, qx, qy, s, semilla p, semilla q, tipo, alfa, cobre */
  lineas: Float32Array;
}

export function trazar(geo: Geografia, chica: boolean): Trazos {
  const azar = sorteo(CONFIG.semilla);
  const cual = <T,>(o: { grande: T; chica: T }) => (chica ? o.chica : o.grande);
  const entre = (a: number, b: number) => a + azar() * (b - a);
  const enTierra = (x: number, y: number, m = 0) => geo.distanciaEn(x, y) > m;
  const lineas: number[] = [];
  const puntos: number[] = [];
  const linea = (p: Punto, q: Punto, s0: number, s1: number, a: number, b: number, tipo: number, alfa: number, cobre: number) =>
    lineas.push(p[0], p[1], q[0], q[1], s0, a, b, tipo, alfa, cobre, p[0], p[1], q[0], q[1], s1, a, b, tipo, alfa, cobre);

  // ---------- Nodos: repartidos parejo en tierra (grilla sacudida) y sobre la costa ----------
  let area = 0;
  for (const v of geo.distancia.valores) if (v > 0) area++;
  area *= ((1 + 2 * geo.margen) / geo.distancia.alto) ** 2;
  const nodos: Punto[] = [];
  const paso = Math.sqrt(area / cual(CONFIG.densidad.nodos));
  for (let y = 0; y < 1; y += paso) {
    for (let x = 0; x < geo.aspecto; x += paso) {
      const p: Punto = [x + entre(-0.48, 0.48) * paso, y + entre(-0.48, 0.48) * paso];
      if (enTierra(...p, 0.002) && azar() < 0.5 + valorDe('densidad', ...geo.aLonLat(...p))) nodos.push(p);
    }
  }
  const interiores = nodos.length;
  for (const costa of geo.costas) {
    let falta = 0;
    for (let i = 1; i < costa.length; i++) {
      falta -= Math.hypot(costa[i][0] - costa[i - 1][0], costa[i][1] - costa[i - 1][1]);
      if (falta <= 0) { nodos.push(costa[i]); falta = paso * entre(0.35, 0.9); }
    }
  }
  const semillas = nodos.map(() => azar());

  // ---------- Red: triangulación de Delaunay sin las aristas que cruzan el mar ----------
  const { halfedges, triangles } = Delaunay.from(nodos);
  const vecinos: number[][] = nodos.map(() => []);
  const curva = (i: number, j: number) => (semillas[i] + semillas[j]) % 1;
  for (let e = 0; e < triangles.length; e++) {
    if (halfedges[e] > e) continue;
    const i = triangles[e], j = triangles[e % 3 === 2 ? e - 2 : e + 1];
    const p = nodos[i], q = nodos[j];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) > paso * 3.2) continue;
    if ([0.25, 0.5, 0.75].some((s) => !enTierra(p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, -0.004))) continue;
    vecinos[i].push(j);
    vecinos[j].push(i);
    const alfa = 0.25 + 0.75 * curva(i, j) ** 2;
    linea(p, q, 0, 0.5, semillas[i], semillas[j], ARISTA, alfa, azar() < 0.12 ? 1 : 0);
    linea(p, q, 0.5, 1, semillas[i], semillas[j], ARISTA, alfa, 0);
  }

  // ---------- Filamentos: recorridos por la red desde unos pocos centros; al compartir camino forman haces ----------
  const peso = nodos.map((p) => 0.35 + azar() * 1.9 * (1.5 - valorDe('conexion', ...geo.aLonLat(...p))));
  const centros: number[] = [];
  const separacion = nodos.map(() => Infinity);
  const candidato = (i: number) => vecinos[i].length > 3 && geo.distanciaEn(...nodos[i]) > 0.012;
  let ultimo = nodos.findIndex((_, i) => candidato(i));
  while (centros.length < CONFIG.densidad.centros && ultimo >= 0) {
    centros.push(ultimo);
    let mejor = -1, puntaje = 0;
    for (let i = 0; i < interiores; i++) {
      separacion[i] = Math.min(separacion[i], Math.hypot(nodos[i][0] - nodos[ultimo][0], nodos[i][1] - nodos[ultimo][1]));
      const s = separacion[i] * (0.6 + 0.8 * semillas[i]) * (0.5 + valorDe('conexion', ...geo.aLonLat(...nodos[i])));
      if (candidato(i) && s > puntaje) { puntaje = s; mejor = i; }
    }
    ultimo = mejor;
  }
  const uso = new Float32Array(nodos.length);
  const recorridos: number[][] = [];
  for (const centro of centros) {
    const previo = caminos(centro, nodos, vecinos, peso);
    const destinos = centros.filter((c) => c !== centro && previo[c] >= 0);
    for (let k = 0; destinos.length < cual(CONFIG.densidad.recorridos) && k < 400; k++) {
      const i = Math.floor(azar() * nodos.length);
      if (previo[i] >= 0 && Math.hypot(nodos[i][0] - nodos[centro][0], nodos[i][1] - nodos[centro][1]) < 0.34) destinos.push(i);
    }
    for (const destino of destinos) {
      const ids: number[] = [];
      for (let i = destino; i >= 0; i = previo[i]) { ids.push(i); uso[i]++; }
      if (ids.length > 3) recorridos.push(ids);
    }
  }
  {
    for (const ids of recorridos) {
      const camino = aflojar(repartir(suavizar(suavizar(ids.map((i) => nodos[i]))), 0.006));
      // Donde comparten camino muchos recorridos, el haz se abre y cada hebra se afina
      const carga = camino.map((_, i) => {
        const k = (i / (camino.length - 1)) * (ids.length - 1), a = Math.floor(k), b = Math.min(ids.length - 1, a + 1);
        return uso[ids[a]] + (uso[ids[b]] - uso[ids[a]]) * (k - a);
      });
      const cobre = azar() < 0.42 ? 1 : 0;
      for (let hebra = 0; hebra < (chica ? 2 : 4); hebra++) {
        const ancho = entre(-1, 1), onda = entre(1, 3), fase = entre(0, 6.28), sem = azar(), alfa = entre(0.35, 1);
        const corrido = camino.map(([x, y], i): Punto => {
          const a = camino[Math.max(0, i - 1)], b = camino[Math.min(camino.length - 1, i + 1)];
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = i / (camino.length - 1);
          const d = ancho * Math.min(1, 3 * Math.sin(Math.PI * s)) * (0.003 + 0.0021 * Math.sqrt(carga[i])) * (0.55 + 0.45 * Math.cos(onda * 6.28 * s + fase));
          return [x - ((b[1] - a[1]) / l) * d, y + ((b[0] - a[0]) / l) * d];
        });
        for (let i = 1; i < corrido.length; i++) linea(corrido[i - 1], corrido[i], 0, 1, sem, sem, FILAMENTO, alfa / (1 + carga[i] * 0.42), cobre);
      }
    }
  }

  // ---------- Costa: la geometría real, sin mover ----------
  for (const costa of geo.costas) for (let i = 1; i < costa.length; i++) linea(costa[i - 1], costa[i], 0, 1, 0, 0, COSTA, 1, 0.75);

  // ---------- Trayectorias: rectas que salen de la costa, círculos y corrientes que llegan desde el oeste ----------
  const todas = geo.costas.flat();
  for (let i = 0; i < (chica ? 34 : 70); i++) {
    const [x, y] = todas[Math.floor(azar() * todas.length)];
    const largo = entre(0.06, 0.55) * (azar() < 0.5 ? -1 : 1);
    const fin: Punto = azar() < 0.62 ? [x + largo, y] : [x, y + largo * 0.6];
    linea([x, y], fin, 0, 1, azar(), 0, TRAYECTORIA, entre(0.15, 0.9), 0);
    if (azar() < 0.5) puntos.push(fin[0], fin[1], 0.5, 1.4, 0, 2);
  }
  const abierta = (n: number, en: (s: number) => Punto, alfa: number, sem: number) => {
    for (let i = 0; i < n; i++) linea(en(i / n), en((i + 1) / n), i / n, (i + 1) / n, sem, 0, TRAYECTORIA, alfa, 0);
  };
  // semilla > 1: trazo punteado
  ([[0.74, 0.37, 0.4, 0.75, 0.2], [0.66, 0.52, 0.56, 0.5, 1.5], [0.9, 0.3, 0.17, 0.4, 0.6], [0.3, 0.12, 0.26, 0.3, 1.7]] as const).forEach(([x, y, r, alfa, sem]) =>
    abierta(220, (s) => [x + Math.cos(s * 6.2832 - 2) * r, y + Math.sin(s * 6.2832 - 2) * r], alfa, sem));
  const oeste = todas.filter(([x, y]) => y > 0.3 && enTierra(x + 0.02, y) && !enTierra(x - 0.02, y) && x < geo.aspecto * 0.75);
  for (let haz = 0; haz < 5 && oeste.length; haz++) {
    const llegada = oeste[Math.floor(((haz + azar()) / 5) * oeste.length)];
    const alto = entre(-0.22, 0.22), panza = entre(-0.16, 0.16);
    for (let i = 0; i < (chica ? 5 : 11); i++) {
      const k = i / 10 - 0.5;
      abierta(70, (s) => {
        const u = s * s * (3 - 2 * s);
        return [llegada[0] - 0.95 * s, llegada[1] + alto * u + Math.sin(s * 5) * panza * s + k * 0.14 * Math.sin(s * 2.6 + 0.2) * s];
      }, entre(0.1, 0.42), azar() < 0.25 ? 1.3 : azar());
    }
  }

  // ---------- Partículas: nodos de la red, costa y polvo suelto ----------
  const maximo = Math.max(1, ...uso);
  nodos.forEach(([x, y], i) => {
    const costa = i >= interiores ? 1 : 0;
    puntos.push(x, y, semillas[i], 0.7 + 1.1 * semillas[i] ** 4 + 1.9 * Math.sqrt(uso[i] / maximo), costa ? (azar() < 0.55 ? 1 : 0) : 0, costa);
  });
  for (let i = 0, k = 0; i < cual(CONFIG.densidad.particulas) && k < 2e5; k++) {
    let x = azar() * geo.aspecto, y = azar();
    if (azar() < 0.3) {
      // agrupadas alrededor de los centros
      const c = nodos[centros[Math.floor(azar() * centros.length)]], r = azar() ** 2 * 0.1, g = azar() * 6.2832;
      x = c[0] + Math.cos(g) * r;
      y = c[1] + Math.sin(g) * r;
    }
    const d = geo.distanciaEn(x, y);
    if (d < 0 || azar() > 0.45 + 0.55 * Math.exp(-d * 60) || azar() > 0.5 + valorDe('densidad', ...geo.aLonLat(x, y))) continue;
    puntos.push(x, y, azar(), 0.45 + 0.6 * azar() ** 3, d < 0.02 && azar() < 0.5 ? 1 : 0, 0);
    i++;
  }
  return { puntos: new Float32Array(puntos), lineas: new Float32Array(lineas) };
}

/** Dijkstra: para cada nodo, el anterior en el camino más corto desde `centro` (-1 si no hay) */
function caminos(centro: number, nodos: Punto[], vecinos: number[][], peso: number[]) {
  const costo = new Float64Array(nodos.length).fill(Infinity);
  const previo = new Int32Array(nodos.length).fill(-1);
  const monton: [number, number][] = [[0, centro]];
  costo[centro] = 0;
  while (monton.length) {
    const [c, i] = monton[0];
    const fin = monton.pop()!;
    if (monton.length) {
      let k = 0;
      for (;;) {
        let h = 2 * k + 1;
        if (h >= monton.length) break;
        if (h + 1 < monton.length && monton[h + 1][0] < monton[h][0]) h++;
        if (monton[h][0] >= fin[0]) break;
        monton[k] = monton[h];
        k = h;
      }
      monton[k] = fin;
    }
    if (c > costo[i]) continue;
    for (const j of vecinos[i]) {
      const n = c + Math.hypot(nodos[i][0] - nodos[j][0], nodos[i][1] - nodos[j][1]) * (peso[i] + peso[j]);
      if (n >= costo[j]) continue;
      costo[j] = n;
      previo[j] = i;
      let k = monton.length;
      monton.push([n, j]);
      while (k > 0 && monton[(k - 1) >> 1][0] > n) { monton[k] = monton[(k - 1) >> 1]; k = (k - 1) >> 1; }
      monton[k] = [n, j];
    }
  }
  return previo;
}

/** Chaikin: corta las esquinas y conserva los extremos */
function suavizar(p: Punto[]): Punto[] {
  const r: Punto[] = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]];
    r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  r.push(p[p.length - 1]);
  return r;
}

/** Promedia cada punto con sus vecinos: los recorridos se vuelven curvas largas */
function aflojar(p: Punto[]): Punto[] {
  for (let vuelta = 0; vuelta < 26; vuelta++) {
    p = p.map((q, i) => (i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q));
  }
  return p;
}

/** Puntos a distancia pareja */
function repartir(p: Punto[], paso: number): Punto[] {
  const r: Punto[] = [p[0]];
  let falta = paso;
  for (let i = 1; i < p.length; i++) {
    let [x, y] = p[i - 1];
    let l = Math.hypot(p[i][0] - x, p[i][1] - y);
    while (l >= falta) {
      x += ((p[i][0] - x) * falta) / l;
      y += ((p[i][1] - y) * falta) / l;
      r.push([x, y]);
      l -= falta;
      falta = paso;
    }
    falta -= l;
  }
  r.push(p[p.length - 1]);
  return r;
}
