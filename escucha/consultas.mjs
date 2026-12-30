/**
 * Lo que responde /api/poesia/…: solo lectura, con parámetros comprobados. Nunca devuelve la cuenta suelta ni más
 * publicación que el verso; la procedencia es el enlace a la fuente.
 */
import { FAMILIAS, VERSION } from './morfologia.mjs';
import { DIA, fechaDeRkey, diaDe, partirUri } from './registro.mjs';
import { CONFIG } from './config.mjs';

const IDS = new Map(FAMILIAS.map((f, i) => [f.id, i]));
const NIVEL = { e: 'exacta', f: 'flexiva', d: 'derivativa' };

export const fragmentoPublico = (f) => {
  const { did, rkey } = partirUri(f.uri);
  return {
    id: f.id, texto: f.x, publicado: f.t, capturado: f.c, origen: f.o,
    halladas: f.h.map((h) => ({ familia: h.f, forma: h.w, tipo: NIVEL[h.n], inicio: h.i, largo: h.l })),
    fuente: `https://bsky.app/profile/${did}/post/${rkey}`,
  };
};

export function estadoDe(p, ahora = Date.now()) {
  if (!p) return 'sin-datos';
  if (!p.actualizado) return 'iniciando';
  return ahora - p.actualizado > CONFIG.interrumpida * 6e4 ? 'interrumpida' : 'escuchando';
}

class Malo extends Error {}
const entero = (v, min, max, omision) => {
  if (v === null || v === '') return omision;
  if (!/^\d{1,14}$/.test(v) || +v < min || +v > max) throw new Malo('Número fuera de rango');
  return +v;
};
const uno = (v, opciones) => {
  if (v === null || v === '') return null;
  if (!opciones.includes(v)) throw new Malo('Valor no admitido');
  return v;
};
const fechaIso = (v) => {
  if (v === null || v === '') return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new Malo('Fecha no válida');
  return v;
};

/** Retiros decididos después de la última tanda: valen desde ya. */
async function ocultos(almacen) {
  const [m, senales] = await Promise.all([almacen.leer('moderacion'), almacen.listar('senal/')]);
  const suspendidos = senales.map((k) => k.slice(6)).filter((id) => !m?.revisados?.[id]).slice(0, CONFIG.suspendidosPorSenal);
  return new Set([...Object.keys(m?.retirados ?? {}), ...suspendidos]);
}

async function presente(almacen, ahora) {
  const [p, fuera] = await Promise.all([almacen.leer('publico'), ocultos(almacen)]);
  const vencida = p?.caduca && ahora > p.caduca; // vista previa vieja: nadie comprobó si esos textos siguen publicados
  return {
    estado: !CONFIG.activa || vencida ? 'interrumpida' : p?.caduca ? 'muestra' : estadoDe(p, ahora), diccionario: VERSION, actualizado: p?.actualizado ?? null, ultimaCaptura: p?.ultimaCaptura ?? null,
    inicio: p?.inicio ?? null, cadencia: CONFIG.cadencia, metricas: p?.metricas ?? null, historico: p?.historico ?? null, huecos: p?.huecos ?? [], tandas: p?.tandas ?? [],
    total: Object.values(p?.dias ?? {}).reduce((n, [c]) => n + c, 0), diaInicial: Object.keys(p?.dias ?? {}).sort()[0] ?? null,
    familias: FAMILIAS.map((f) => {
      const x = p?.familias?.[f.id], v = x?.vigente;
      return {
        id: f.id, etiqueta: f.etiqueta, vivo: x?.vivo ?? 0, busqueda: x?.busqueda ?? 0, niveles: x?.niveles ?? { e: 0, f: 0, d: 0 }, formas: x?.formas ?? {}, meses: x?.meses ?? {}, primera: x?.primera ?? null, ultima: v?.t ?? null,
        verso: v && !vencida && CONFIG.activa && !fuera.has(v.id) ? fragmentoPublico(v) : null,
      };
    }),
  };
}

/** Archivo paginado con cursor «fecha|id». `frontera` fija qué había al empezar a leer: lo capturado después no se cuela. */
async function archivo(almacen, q, ahora) {
  const limite = entero(q.get('limite'), 1, 60, 40), frontera = entero(q.get('frontera'), 0, 9e13, ahora);
  const orden = uno(q.get('orden'), ['desc', 'asc']) ?? 'desc', tipo = uno(q.get('tipo'), ['exacta', 'flexiva', 'derivativa']), origen = uno(q.get('origen'), ['vivo', 'busqueda']);
  const desde = fechaIso(q.get('desde')), hasta = fechaIso(q.get('hasta'));
  const pedidas = (q.get('familia') ?? '').split(',').filter(Boolean);
  if (pedidas.length > 102 || pedidas.some((f) => !IDS.has(f))) throw new Malo('Familia desconocida');
  const nivel = tipo && Object.keys(NIVEL).find((k) => NIVEL[k] === tipo);
  const verso = q.get('verso');
  if (verso && !/^[2-7a-z]{13}-[0-9a-f]{4}$/.test(verso)) throw new Malo('Verso no válido');
  let cursor = null;
  if (q.get('cursor')) {
    const m = /^(\d{12,14}(?:\.\d+)?)\|([2-7a-z]{13}-[0-9a-f]{4})$/.exec(q.get('cursor'));
    if (!m) throw new Malo('Cursor no válido');
    cursor = { t: +m[1], id: m[2] };
  }

  const [p, fuera] = await Promise.all([almacen.leer('publico'), ocultos(almacen)]);
  if (!p || !CONFIG.activa || (p.caduca && ahora > p.caduca)) return { fragmentos: [], cursor: null, fin: true, frontera };
  if (verso) {
    const f = ((await almacen.leer('dia/' + diaDe(fechaDeRkey(verso.slice(0, 13))))) ?? []).find((x) => x.id === verso && !x.s && !fuera.has(x.id));
    return { fragmentos: f ? [fragmentoPublico(f)] : [], cursor: null, fin: true, frontera };
  }

  const signo = orden === 'asc' ? 1 : -1;
  const comparar = (a, b) => signo * (a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const posiciones = pedidas.map((f) => IDS.get(f)), diaCursor = cursor && diaDe(cursor.t);
  const dias = Object.keys(p.dias).filter((d) => (!desde || d >= desde) && (!hasta || d <= hasta) && (!diaCursor || (signo < 0 ? d <= diaCursor : d >= diaCursor)) && (!posiciones.length || posiciones.some((x) => p.dias[d][1].includes(x)))).sort((a, b) => signo * (a < b ? -1 : 1));
  const salida = [];
  let leidos = 0, ultimoDia = null;
  // De a cuatro días en paralelo y con tope: una consulta no puede recorrer el archivo entero
  for (let i = 0; i < dias.length && salida.length <= limite && leidos < 40; i += 4) {
    const grupo = dias.slice(i, i + 4);
    leidos += grupo.length;
    ultimoDia = grupo.at(-1);
    for (const lista of await Promise.all(grupo.map((d) => almacen.leer('dia/' + d)))) {
      for (const f of [...(lista ?? [])].sort(comparar)) {
        if (f.s || fuera.has(f.id) || f.c > frontera || (cursor && comparar(f, cursor) <= 0) || (origen && f.o !== origen)) continue;
        if (!f.h.some((h) => (!pedidas.length || pedidas.includes(h.f)) && (!nivel || h.n === nivel))) continue;
        salida.push(f);
      }
    }
  }
  const pagina = salida.slice(0, limite), quedan = salida.length > limite || (ultimoDia !== null && ultimoDia !== dias.at(-1));
  // Si se llegó al tope de días sin llenar la página, el cursor queda en el borde del último día leído
  const borde = salida.length > limite ? pagina.at(-1) : { t: signo < 0 ? Date.parse(ultimoDia) : Date.parse(ultimoDia) + DIA - 1, id: signo < 0 ? '2222222222222-0000' : 'zzzzzzzzzzzzz-ffff' };
  return { fragmentos: pagina.map(fragmentoPublico), cursor: quedan ? `${borde.t}|${borde.id}` : null, fin: !quedan, frontera };
}

/** Responde un GET. Devuelve [código, cuerpo]. */
export async function responder(almacen, que, q, ahora = Date.now()) {
  try {
    if (que === 'presente') return [200, await presente(almacen, ahora)];
    if (que === 'archivo') return [200, await archivo(almacen, q, ahora)];
    if (que === 'estado') { const { familias, ...resto } = await presente(almacen, ahora); return [200, resto]; }
    return [404, { error: 'No existe' }];
  } catch (e) {
    if (e instanceof Malo) return [400, { error: e.message }];
    console.error(e);
    return [500, { error: 'No se pudo leer el archivo' }];
  }
}

/** Un visitante señala un verso. Queda oculto hasta que se revise (con tope, para que nadie pueda vaciar la obra). */
export async function senalar(almacen, id, ahora = Date.now()) {
  if (typeof id !== 'string' || !/^[2-7a-z]{13}-[0-9a-f]{4}$/.test(id)) return [400, { error: 'Verso no válido' }];
  const existe = ((await almacen.leer('dia/' + diaDe(fechaDeRkey(id.slice(0, 13))))) ?? []).some((f) => f.id === id);
  if (!existe) return [404, { error: 'Ese verso no está en el archivo' }];
  const m = await almacen.leer('moderacion');
  if (!m?.revisados?.[id] && !(await almacen.leer('senal/' + id))) {
    if ((await almacen.listar('senal/')).length >= 300) return [429, { error: 'Hay demasiados avisos sin revisar' }];
    await almacen.escribir('senal/' + id, { t: ahora });
  }
  return [200, { recibido: true }];
}
