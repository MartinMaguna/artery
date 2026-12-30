/**
 * Dónde se guarda. La escucha solo necesita leer y escribir documentos JSON con una clave:
 *   indice            cursor, huecos, métricas, conteos por familia y claves de cada fragmento (se escribe entero, al final)
 *   publico           lo que ve cualquiera sin buscar: versos vigentes, léxico y cobertura
 *   dia/AAAA-MM-DD    fragmentos publicados ese día
 *   moderacion        retiros y restituciones (solo la cuenta que modera)
 *   senal/<id>        avisos de visitantes sobre un verso, sin datos personales
 */
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/** Carpeta local: para probar y para correr la escucha en una máquina propia. */
export function enCarpeta(carpeta) {
  const archivo = (k) => join(carpeta, k + '.json');
  return {
    async leer(k) { try { return JSON.parse(await readFile(archivo(k), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } },
    async escribir(k, v) { const f = archivo(k); await mkdir(dirname(f), { recursive: true }); await writeFile(f + '.tmp', JSON.stringify(v)); await rename(f + '.tmp', f); },
    async borrar(k) { await rm(archivo(k), { force: true }); },
    async listar(prefijo) { try { return (await readdir(join(carpeta, prefijo))).filter((f) => f.endsWith('.json')).map((f) => prefijo + f.slice(0, -5)); } catch { return []; } },
  };
}

/** Netlify Blobs. En las vistas previas usa el almacén propio de ese deploy, para no tocar nunca el de producción. */
export async function enNetlify() {
  const { getStore, getDeployStore } = await import('@netlify/blobs');
  const produccion = (globalThis.Netlify?.context?.deploy?.context ?? process.env.CONTEXT) === 'production';
  const s = produccion ? getStore({ name: 'ultima-vez', consistency: 'strong' }) : getDeployStore();
  return {
    produccion,
    leer: (k) => s.get(k, { type: 'json' }),
    escribir: (k, v) => s.setJSON(k, v),
    borrar: (k) => s.delete(k),
    async listar(prefix) { return (await s.list({ prefix })).blobs.map((b) => b.key); },
  };
}

/** En memoria, para las pruebas. */
export function enMemoria() {
  const m = new Map();
  return {
    m,
    async leer(k) { return m.has(k) ? JSON.parse(m.get(k)) : null; },
    async escribir(k, v) { m.set(k, JSON.stringify(v)); },
    async borrar(k) { m.delete(k); },
    async listar(p) { return [...m.keys()].filter((k) => k.startsWith(p)); },
  };
}
