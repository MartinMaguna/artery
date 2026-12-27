#!/usr/bin/env node
/**
 * «Intersticios»: importa el corpus y calcula sus cartografías. Se corre a mano, en la computadora de quien edita:
 * no forma parte de la compilación del sitio. Ver docs/intersticios.md.
 *
 *   node scripts/intersticios.mjs importar <archivo.md>              muestra qué haría (no escribe)
 *   node scripts/intersticios.mjs importar <archivo.md> --escribir   crea las palabras que faltan
 *   node scripts/intersticios.mjs cartografiar                       calcula vectores, vecinas y coordenadas
 *   node scripts/intersticios.mjs revisar                            cobertura y posibles repetidas
 *
 * «cartografiar» necesita dos librerías que no son del sitio (van aparte para no hacer más pesada la compilación):
 *   npm install --prefix <carpeta> @huggingface/transformers umap-js
 *   HERRAMIENTAS=<carpeta> node scripts/intersticios.mjs cartografiar
 * La primera vez baja el modelo (unos 160 MB) de huggingface.co a esa carpeta; después trabaja sin conexión.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

// Las tres rutas se pueden cambiar para hacer pruebas sin tocar el corpus publicado
const CORPUS = process.env.CORPUS ?? 'src/content/corpus';
const MAPA = process.env.MAPA ?? 'public/visuales/intersticios/mapa.json';
const VECTORES = process.env.VECTORES ?? 'datos/intersticios_vectores.json';
const MODELO = { id: 'jinaai/jina-embeddings-v2-base-es', revision: '8e2d780d8fd38f81ca9123ee28e4c5a968aaf21e', precision: 'q8', licencia: 'Apache-2.0' };
const SEMILLA = 42, VECINAS = 8, LEJANAS = 4;
const MINIMO = 12; // con menos entradas no se dibuja un mapa: «Cartografía en formación»
const MINIMO_UMAP = 30; // entre 12 y 29 se usa PCA

export const clave = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const nombreArchivo = (s) => clave(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- Corpus: un archivo por palabra, con campos simples ----------
function leer() {
  if (!fs.existsSync(CORPUS)) return [];
  return fs.readdirSync(CORPUS).filter((f) => f.endsWith('.md')).map((archivo) => {
    const texto = fs.readFileSync(path.join(CORPUS, archivo), 'utf8').replace(/\r\n/g, '\n');
    const cabeza = /^---\n([\s\S]*?)\n---/.exec(texto)?.[1] ?? '';
    return { archivo, ...campos(cabeza, archivo) };
  }).sort((a, b) => a.orden - b.orden);
}
/** Lee el YAML con la misma librería que usa Astro */
function campos(yaml, archivo) {
  const req = createRequire(import.meta.url);
  for (const nombre of ['js-yaml', 'yaml']) {
    try { const l = req(nombre); return (l.load ?? l.parse)(yaml) ?? {}; } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw new Error(`${archivo}: ${e.message}`); }
  }
  throw new Error('No se encontró una librería de YAML: corré npm install.');
}

function importar(origen, escribir) {
  const md = fs.readFileSync(origen, 'utf8').replace(/\r\n/g, '\n').normalize('NFC');
  const tramo = md.split('<!-- corpus:start -->')[1]?.split('<!-- corpus:end -->')[0];
  if (!tramo) throw new Error('El archivo no tiene las marcas <!-- corpus:start --> y <!-- corpus:end -->.');
  const palabras = tramo.split('\n').map((s) => s.trim()).filter((s) => s && !s.startsWith('```'));
  const hay = leer();
  const originales = new Map(hay.map((e) => [e.palabra_original, e]));
  const claves = new Map(hay.map((e) => [clave(e.palabra_original), e]));
  let numero = Math.max(0, ...hay.map((e) => +/\d+$/.exec(e.id)[0]));
  let orden = Math.max(0, ...hay.map((e) => e.orden));
  const altas = [], conflictos = [];
  let iguales = 0;
  for (const p of palabras) {
    if (originales.has(p)) { iguales++; continue; }
    if (claves.has(clave(p))) { conflictos.push(`${p} se parece a ${claves.get(clave(p)).palabra_original}: decidilo a mano`); continue; }
    const e = { id: `intersticios-${String(++numero).padStart(4, '0')}`, palabra_original: p, orden: ++orden };
    altas.push(e); originales.set(p, e); claves.set(clave(p), e);
  }
  console.log(`En el archivo: ${palabras.length}. Ya estaban: ${iguales}. Altas: ${altas.length}. Conflictos: ${conflictos.length}.`);
  conflictos.forEach((c) => console.log('  !', c));
  if (!escribir) return console.log('Simulación: no se escribió nada. Para crear las altas, agregá --escribir.');
  fs.mkdirSync(CORPUS, { recursive: true });
  for (const e of altas) {
    const archivo = path.join(CORPUS, `${nombreArchivo(e.palabra_original)}.md`);
    if (fs.existsSync(archivo)) throw new Error(`Ya existe ${archivo}`);
    fs.writeFileSync(archivo, `---\nid: ${e.id}\npalabra_original: ${e.palabra_original}\norden: ${e.orden}\nestado: publicada\ndefinicion_estado: pendiente\nfragmento_estado: pendiente\n---\n`);
  }
  console.log(`Escritas ${altas.length} palabras en ${CORPUS}.`);
}

// ---------- Texto que se le da al modelo en cada cartografía ----------
const palabraDe = (e) => (e.palabra || e.palabra_original).normalize('NFC');
const MODOS = {
  palabra: (e) => palabraDe(e).toLowerCase(),
  definicion: (e) => (e.definicion_estado === 'aprobada' && e.definicion ? `${palabraDe(e)}: ${e.definicion}` : null),
  poema: (e) => (e.fragmento_estado === 'aprobado' && e.fragmento ? `${palabraDe(e)}: ${e.fragmento}` : null),
};
const huella = (t) => crypto.createHash('sha256').update(`${MODELO.id}@${MODELO.revision}/${MODELO.precision}\n${t}`).digest('hex').slice(0, 20);

// ---------- Cuentas ----------
const punto = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function sorteo(semilla) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let x = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
/** Tres componentes principales, por iteración de potencias */
function pca(V) {
  const d = V[0].length, media = new Float64Array(d);
  V.forEach((v) => v.forEach((x, i) => { media[i] += x / V.length; }));
  const X = V.map((v) => Float64Array.from(v, (x, i) => x - media[i])), r = sorteo(SEMILLA), ejes = [];
  for (let c = 0; c < 3; c++) {
    let e = Float64Array.from({ length: d }, () => r() - 0.5);
    for (let it = 0; it < 300; it++) {
      const n = new Float64Array(d);
      for (const x of X) { const s = punto(x, e); for (let i = 0; i < d; i++) n[i] += s * x[i]; }
      for (const a of ejes) { const s = punto(n, a); for (let i = 0; i < d; i++) n[i] -= s * a[i]; }
      const l = Math.sqrt(punto(n, n)) || 1;
      e = n.map((x) => x / l);
    }
    ejes.push(e);
  }
  return X.map((x) => ejes.map((e) => punto(x, e)));
}
/** Centra y escala todo el mapa junto: nunca mueve una palabra por separado */
function escalar(P) {
  const m = [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
  const Q = P.map((p) => p.map((x, k) => x - m[k]));
  const radio = Math.sqrt(Q.reduce((s, p) => s + punto(p, p), 0) / Q.length) || 1;
  return Q.map((p) => p.map((x) => x / radio));
}
/** Parte de las vecinas de verdad que siguen siendo vecinas en el mapa de tres dimensiones (0 a 1) */
function conserva(orden, P, k = 8) {
  let s = 0;
  P.forEach((p, i) => {
    const cerca = P.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).filter((x) => x[1] !== i).sort((a, b) => a[0] - b[0]).slice(0, k).map((x) => x[1]);
    s += orden[i].slice(0, k).filter((j) => cerca.includes(j)).length / k;
  });
  return s / P.length;
}
/** Giro (y reflejo) que acerca el mapa nuevo al anterior, con las palabras en común. Por refinamiento de ejes. */
function alinear(P, ids, antes) {
  const pares = ids.map((id, i) => [i, antes.get(id)]).filter((x) => x[1]);
  if (pares.length < 10) return { P, comunes: pares.length };
  const M = [0, 1, 2].map((a) => [0, 1, 2].map((b) => pares.reduce((s, [i, q]) => s + q[a] * P[i][b], 0)));
  let mejor = null;
  // Punto de partida: las 48 maneras de permutar y reflejar los ejes; después, giros chicos mientras mejoren
  const perm = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const traza = (R) => R.reduce((s, f, a) => s + f.reduce((z, v, b) => z + v * M[a][b], 0), 0);
  for (const p of perm) for (let g = 0; g < 8; g++) {
    let R = p.map((c, a) => [0, 1, 2].map((b) => (b === c ? (g >> a & 1 ? -1 : 1) : 0))), v = traza(R);
    for (let paso = 0.5; paso > 1e-4; paso *= 0.7) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) for (const an of [paso, -paso]) {
      const c = Math.cos(an), s = Math.sin(an), N = R.map((f) => f.slice());
      for (let k = 0; k < 3; k++) { N[a][k] = c * R[a][k] - s * R[b][k]; N[b][k] = s * R[a][k] + c * R[b][k]; }
      const w = traza(N);
      if (w > v) { v = w; R = N; }
    }
    if (!mejor || v > mejor.v) mejor = { v, R };
  }
  return { P: P.map((q) => mejor.R.map((f) => punto(f, q))), comunes: pares.length };
}

async function cartografiar() {
  const base = process.env.HERRAMIENTAS;
  if (!base) throw new Error('Falta HERRAMIENTAS=<carpeta con @huggingface/transformers y umap-js>. Ver la cabecera de este archivo.');
  const req = createRequire(path.resolve(base, 'package.json'));
  const corpus = leer().filter((e) => e.estado === 'publicada');
  const guardados = fs.existsSync(VECTORES) ? JSON.parse(fs.readFileSync(VECTORES, 'utf8')) : { vectores: {} };
  const anterior = fs.existsSync(MAPA) ? JSON.parse(fs.readFileSync(MAPA, 'utf8')) : null;
  const usados = {};
  let extraer = null, nuevos = 0;

  async function vector(t) {
    const h = huella(t);
    if (!guardados.vectores[h]) {
      if (!extraer) {
        const { pipeline, env } = await import(pathToFileURL(req.resolve('@huggingface/transformers')).href);
        env.cacheDir = path.resolve(base, 'modelos');
        extraer = await pipeline('feature-extraction', MODELO.id, { dtype: MODELO.precision, revision: MODELO.revision });
      }
      const s = await extraer(t, { pooling: 'mean', normalize: true });
      guardados.vectores[h] = Buffer.from(Float32Array.from(s.data).buffer).toString('base64');
      nuevos++;
    }
    usados[h] = guardados.vectores[h];
    const b = Buffer.from(usados[h], 'base64');
    return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  }

  const modos = {};
  for (const [modo, texto] of Object.entries(MODOS)) {
    const entradas = corpus.map((e) => ({ e, t: texto(e) })).filter((x) => x.t);
    const cobertura = { conTexto: entradas.length, total: corpus.length };
    if (entradas.length < MINIMO) { modos[modo] = { estado: 'en-formacion', cobertura, nodos: [] }; continue; }
    const V = [];
    for (const x of entradas) V.push(await vector(x.t));
    // Vecinas por similitud coseno en el espacio completo (los vectores ya tienen largo 1)
    const S = V.map((v) => V.map((w) => punto(v, w)));
    const orden = S.map((f, i) => f.map((s, j) => [s, j]).filter((x) => x[1] !== i).sort((a, b) => b[0] - a[0]).map((x) => x[1]));
    let P, proyeccion;
    if (entradas.length >= MINIMO_UMAP) {
      const { UMAP } = req('umap-js');
      const cerca = Math.min(12, Math.max(6, Math.round(Math.sqrt(entradas.length))));
      const u = new UMAP({ nComponents: 3, nNeighbors: cerca, minDist: 0.45, spread: 1.6, nEpochs: 800, random: sorteo(SEMILLA), distanceFn: (a, b) => 1 - punto(a, b) });
      P = u.fit(V.map((v) => Array.from(v)));
      proyeccion = { metodo: 'UMAP', dimensiones: 3, semilla: SEMILLA, vecinas: cerca, distancia_minima: 0.45 };
    } else {
      P = pca(V);
      proyeccion = { metodo: 'PCA', dimensiones: 3, semilla: SEMILLA };
    }
    P = escalar(P);
    const ids = entradas.map((x) => x.e.id);
    // El modo Palabra se orienta según la versión anterior; los otros dos, según Palabra
    const guia = modo === 'palabra' ? anterior?.modos?.palabra : modos.palabra;
    const a = alinear(P, ids, new Map((guia?.nodos ?? []).map((n) => [n.id, n.pos])));
    P = a.P;
    proyeccion.conserva_vecinas = +conserva(orden, P).toFixed(3);
    proyeccion.conserva_vecinas_pca = +conserva(orden, escalar(pca(V))).toFixed(3);
    proyeccion.palabras_en_comun_con_la_guia = a.comunes;
    modos[modo] = {
      estado: 'lista', cobertura, proyeccion,
      nodos: entradas.map((x, i) => ({
        id: x.e.id, palabra: palabraDe(x.e), pos: P[i].map((v) => +v.toFixed(4)),
        vecinas: orden[i].slice(0, VECINAS).map((j) => [ids[j], +S[i][j].toFixed(3)]),
        lejanas: orden[i].slice(-LEJANAS).reverse().map((j) => [ids[j], +S[i][j].toFixed(3)]),
      })),
    };
    console.log(modo, `${entradas.length} palabras`, proyeccion);
  }
  const contenido = JSON.stringify(modos);
  const version = `v${crypto.createHash('sha256').update(contenido).digest('hex').slice(0, 8)}`;
  const mapa = { version, corpus: corpus.length, meta: 1000, modelo: MODELO, modos };
  // Se comprueba antes de escribir: si algo falla, queda la última versión buena
  const ids = new Set(corpus.map((e) => e.id));
  for (const m of Object.values(modos)) for (const n of m.nodos) {
    if (!ids.has(n.id) || n.pos.some((v) => !Number.isFinite(v)) || n.vecinas.some(([v]) => v === n.id || !ids.has(v))) throw new Error(`Mapa inválido en ${n.id}`);
  }
  fs.mkdirSync(path.dirname(MAPA), { recursive: true });
  fs.writeFileSync(MAPA, `${JSON.stringify(mapa)}\n`);
  fs.writeFileSync(VECTORES, `${JSON.stringify({ nota: 'Vectores ya calculados, por huella del texto. Los usa scripts/intersticios.mjs para no repetir cuentas.', modelo: MODELO, vectores: usados }, null, 1)}\n`);
  console.log(`Escrito ${MAPA} (${version}). Vectores nuevos: ${nuevos}.`);
}

function revisar() {
  const corpus = leer();
  const n = (f) => corpus.filter(f).length;
  console.log(`Palabras: ${corpus.length} de 1000. Publicadas: ${n((e) => e.estado === 'publicada')}.`);
  console.log(`Definiciones aprobadas: ${n((e) => MODOS.definicion(e))}. En borrador: ${n((e) => e.definicion_estado === 'borrador')}.`);
  console.log(`Fragmentos aprobados: ${n((e) => MODOS.poema(e))}. En borrador: ${n((e) => e.fragmento_estado === 'borrador')}.`);
  for (const campo of ['id', 'palabra']) {
    const vistos = new Map();
    for (const e of corpus) { const k = campo === 'id' ? e.id : clave(palabraDe(e)); if (vistos.has(k)) console.log(`  ! ${campo} repetido: ${vistos.get(k)} y ${e.archivo}`); vistos.set(k, e.archivo); }
  }
  if (fs.existsSync(MAPA)) {
    const enMapa = new Map(JSON.parse(fs.readFileSync(MAPA, 'utf8')).modos.palabra.nodos.map((x) => [x.id, x.palabra]));
    const falta = corpus.filter((e) => e.estado === 'publicada' && enMapa.get(e.id) !== palabraDe(e));
    console.log(falta.length ? `Faltan en el mapa o cambiaron (corré «cartografiar»): ${falta.map(palabraDe).join(', ')}` : 'El mapa está al día.');
  }
}

const [orden, ...resto] = process.argv.slice(2);
if (orden === 'importar') importar(resto[0], resto.includes('--escribir'));
else if (orden === 'cartografiar') await cartografiar();
else if (orden === 'revisar') revisar();
else console.log('Usos: importar <archivo.md> [--escribir] · cartografiar · revisar');
