/**
 * Moderación: solo la cuenta de Google que ya modera el Acróstico (mismo UID que firestore.rules).
 * Se comprueba la firma de la sesión de Firebase con las claves públicas de Google; no hace falta ningún secreto.
 */
import { createPublicKey, verify } from 'node:crypto';
import { fragmentoPublico } from './consultas.mjs';
import { fechaDeRkey, diaDe, huellaAutor, partirUri } from './registro.mjs';

const PROYECTO = 'arteria-62901';
const MODERAN = ['N92BtrSvsVSPpk5IFl9GK1JZYOS2'];
const CLAVES = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
let guardadas = null, hasta = 0;

async function clavesDeGoogle() {
  if (guardadas && Date.now() < hasta) return guardadas;
  const r = await fetch(CLAVES, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('Claves de Google: ' + r.status);
  guardadas = (await r.json()).keys;
  hasta = Date.now() + 36e5;
  return guardadas;
}

export async function esModeradora(cabecera, { claves = clavesDeGoogle, ahora = Date.now() } = {}) {
  try {
    const [cab, cuerpo, firma, extra] = (/^Bearer (.+)$/.exec(cabecera ?? '')?.[1] ?? '').split('.');
    if (!firma || extra !== undefined) return false;
    const leer = (s) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));
    const { alg, kid } = leer(cab), d = leer(cuerpo);
    if (alg !== 'RS256') return false;
    const jwk = (await claves()).find((k) => k.kid === kid);
    if (!jwk || !verify('RSA-SHA256', Buffer.from(`${cab}.${cuerpo}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(firma, 'base64url'))) return false;
    const s = ahora / 1000;
    return d.aud === PROYECTO && d.iss === `https://securetoken.google.com/${PROYECTO}` && d.exp > s && d.iat <= s + 60 && MODERAN.includes(d.sub);
  } catch (e) { console.warn('Sesión no válida:', e.message); return false; }
}

const buscar = async (almacen, id) => ((await almacen.leer('dia/' + diaDe(fechaDeRkey(id.slice(0, 13)) ?? 0))) ?? []).find((f) => f.id === id);

/** GET: señalados, retirados y últimos versos. POST {accion, id}: retirar | restituir | mantener | excluir-cuenta */
export async function panel(almacen, metodo, cuerpo) {
  const m = { retirados: {}, revisados: {}, autores: {}, ...(await almacen.leer('moderacion')) };
  if (metodo === 'POST') {
    const { accion, id } = cuerpo ?? {};
    if (typeof id !== 'string' || !/^[2-7a-z]{13}-[0-9a-f]{4}$/.test(id)) return [400, { error: 'Verso no válido' }];
    const f = await buscar(almacen, id);
    if (accion === 'retirar') m.retirados[id] = Date.now();
    else if (accion === 'restituir') delete m.retirados[id];
    else if (accion === 'excluir-cuenta' && f) { m.retirados[id] = Date.now(); m.autores[huellaAutor(partirUri(f.uri).did)] = Date.now(); }
    else if (accion !== 'mantener') return [400, { error: 'Acción desconocida' }];
    m.revisados[id] = Date.now();
    await almacen.escribir('moderacion', m); // vale desde ya en la lectura; la tanda siguiente lo asienta en el archivo
    await almacen.borrar('senal/' + id);
    return [200, { listo: true }];
  }
  if (metodo !== 'GET') return [405, { error: 'Método no admitido' }];
  const p = await almacen.leer('publico'), dias = Object.keys(p?.dias ?? {}).sort().reverse().slice(0, 3);
  const traer = async (ids) => (await Promise.all(ids.map((id) => buscar(almacen, id)))).filter(Boolean).map(fragmentoPublico);
  return [200, {
    senalados: await traer((await almacen.listar('senal/')).slice(0, 60).map((k) => k.slice(6))),
    retirados: await traer(Object.entries(m.retirados).sort((a, b) => b[1] - a[1]).slice(0, 60).map(([id]) => id)),
    ultimos: (await Promise.all(dias.map((d) => almacen.leer('dia/' + d)))).flat().filter((f) => f && !f.s && !m.retirados[f.id]).sort((a, b) => b.t - a.t).slice(0, 80).map(fragmentoPublico),
  }];
}
