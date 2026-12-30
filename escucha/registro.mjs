/**
 * Registro de la obra: altas, bajas y proyección del presente. No sabe de red.
 * El índice se escribe una sola vez, al final de la tanda, junto con el cursor: si algo se corta antes, la tanda
 * siguiente repite el mismo tramo y vuelve a escribir lo mismo (las altas son idempotentes).
 */
import { createHash } from 'node:crypto';
import { FAMILIAS, VERSION } from './morfologia.mjs';
import { fragmentos } from './texto.mjs';
import { motivo, nombraAAlguien, etiquetaExcluye } from './moderacion.mjs';
import { CONFIG } from './config.mjs';

export const DIA = 864e5;
const B32 = '234567abcdefghijklmnopqrstuvwxyz';
/** Momento en que la red registró la publicación: está en su identificador (TID). null si no es un TID. */
export function fechaDeRkey(rkey) {
  if (!/^[2-7a-z]{13}$/.test(rkey)) return null;
  let n = 0n;
  for (const c of rkey) n = n * 32n + BigInt(B32.indexOf(c));
  return Number(n >> 10n) / 1000;
}
export const diaDe = (ms) => new Date(ms).toISOString().slice(0, 10);
export const partirUri = (uri) => { const [, , did, , rkey] = uri.split('/'); return { did, rkey }; };
const huella = (s, n = 4) => createHash('sha256').update(s).digest('hex').slice(0, n);
/** Identificador estable y público del fragmento */
export const idFragmento = (uri, a, b) => `${partirUri(uri).rkey}-${huella(`${uri}|${a}|${b}`)}`;
export const huellaAutor = (did) => huella(did, 16);

export const indiceVacio = (ahora) => ({
  v: 1, inicio: ahora, cursor: null, servidor: 0, ultimaTanda: null, ultimaCaptura: null,
  metricas: { publicaciones: 0, espanol: 0, coincidentes: 0, ocurrencias: 0, fragmentos: 0, noElegibles: 0, retirados: 0, segundos: 0 },
  historico: { coincidentes: 0, fragmentos: 0, familias: 0 },
  huecos: [], tandas: [], semilla: 0, revision: null,
  familias: {}, dias: {}, autoresFuera: [],
});
const familiaVacia = () => ({ vivo: 0, busqueda: 0, niveles: { e: 0, f: 0, d: 0 }, formas: {}, meses: {}, primera: null, vigente: null });
const POSICION = new Map(FAMILIAS.map((f, i) => [f.id, i]));

export class Registro {
  static async abrir(almacen, ahora = Date.now()) {
    const r = new Registro();
    r.almacen = almacen;
    r.indice = (await almacen.leer('indice')) ?? indiceVacio(ahora);
    r.moderacion = (await almacen.leer('moderacion')) ?? { retirados: {}, autores: {} };
    r.dias = new Map();
    r.tocados = new Set();
    r.porRehacer = new Set();
    r.nuevos = 0;
    // clave de publicación → día; y publicaciones por cuenta
    r.claves = new Map();
    r.cuentas = new Map();
    for (const [dia, d] of Object.entries(r.indice.dias)) for (const c of d.claves) r.anotar(c, dia);
    return r;
  }
  anotar(c, dia) {
    this.claves.set(c, dia);
    const did = c.slice(14);
    if (!this.cuentas.has(did)) this.cuentas.set(did, new Set());
    this.cuentas.get(did).add(c);
  }
  static clave(uri) { const { did, rkey } = partirUri(uri); return `${rkey} ${did}`; }
  tiene(uri) { return this.claves.has(Registro.clave(uri)); }

  async dia(d) {
    if (!this.dias.has(d)) this.dias.set(d, (await this.almacen.leer('dia/' + d)) ?? []);
    return this.dias.get(d);
  }
  /** Trae varios días a la vez: de a uno, contra Netlify, no entra en los 30 segundos de la función. */
  async traer(dias) { await enParalelo([...new Set(dias)].filter((d) => d && !this.dias.has(d)), (d) => this.dia(d)); }
  familia(id) { return (this.indice.familias[id] ??= familiaVacia()); }

  /** Motivo por el que una publicación no entra, o null. `labels` = etiquetas de la publicación y de la cuenta. */
  excluida({ uri, texto, creada, labels }, ahora = Date.now()) {
    const { did, rkey } = partirUri(uri), fecha = fechaDeRkey(rkey);
    if (!fecha || fecha > ahora + 10 * 6e4) return 'fecha no válida';
    // Publicaciones importadas de otra red con la fecha cambiada: no se sabe cuándo se dijo
    if (Math.abs(Date.parse(creada) - fecha) > DIA || Number.isNaN(Date.parse(creada))) return 'fecha no válida';
    if (this.indice.autoresFuera.includes(huellaAutor(did)) || this.moderacion.autores[huellaAutor(did)]) return 'cuenta excluida';
    if (etiquetaExcluye(labels)) return 'etiqueta';
    return motivo(texto);
  }

  /** Suma los fragmentos de una publicación ya comprobada. Devuelve cuántos entraron. */
  async alta({ uri, cid, texto, origen, capturada }) {
    if (this.tiene(uri)) return 0;
    const { did, rkey } = partirUri(uri), fecha = fechaDeRkey(rkey), dia = diaDe(fecha), lista = await this.dia(dia);
    const suyos = lista.filter((f) => f.uri.split('/')[2] === did);
    if (new Set(suyos.map((f) => f.uri)).size >= CONFIG.porAutorDia && !suyos.some((f) => f.uri === uri)) return 0;
    const hallados = fragmentos(texto).filter((f) => !nombraAAlguien(f.texto) && !suyos.some((s) => s.uri !== uri && s.x === f.texto));
    if (!hallados.length) return 0;
    // Un corte a mitad de una tanda pudo dejar el día escrito y el índice no
    for (let i = lista.length - 1; i >= 0; i--) if (lista[i].uri === uri) lista.splice(i, 1);
    const clave = Registro.clave(uri);
    let entraron = 0;
    for (const f of hallados) {
      const id = idFragmento(uri, f.a, f.b);
      const item = { id, uri, cid, t: fecha, c: capturada, o: origen, x: f.texto, p: [f.a, f.b], v: VERSION, h: f.halladas.map((h) => ({ f: h.familia, n: h.nivel, w: h.forma, r: h.regla, i: h.inicio, l: h.fin - h.inicio })) };
      if (this.moderacion.retirados[id]) item.s = 'retirado';
      lista.push(item);
      entraron++;
      if (!item.s) this.contar(item, 1);
    }
    lista.sort((a, b) => b.t - a.t || (a.id < b.id ? 1 : -1));
    const d = (this.indice.dias[dia] ??= { n: 0, claves: [], fams: [] });
    d.claves.push(clave);
    this.anotar(clave, dia);
    this.tocados.add(dia);
    this.nuevos += entraron;
    return entraron;
  }

  contar(item, signo) {
    const mes = diaDe(item.t).slice(0, 7);
    for (const h of item.h) {
      const f = this.familia(h.f);
      f[item.o] += signo;
      f.niveles[h.n] += signo;
      const forma = h.w.toLowerCase();
      f.formas[forma] = (f.formas[forma] ?? 0) + signo;
      if (f.formas[forma] <= 0) delete f.formas[forma];
      f.meses[mes] = (f.meses[mes] ?? 0) + signo;
      if (f.meses[mes] <= 0) delete f.meses[mes];
      if (signo > 0) {
        if (!f.primera || item.t < f.primera) f.primera = item.t;
        // Gana la publicación más reciente, venga de donde venga; a igual fecha, el identificador mayor
        const v = f.vigente;
        if (!v || item.t > v.t || (item.t === v.t && item.id > v.id)) f.vigente = item;
      } else if (f.vigente?.id === item.id) { f.vigente = null; this.porRehacer.add(h.f); }
    }
  }

  /** Retira una publicación (borrada, editada, restringida). Con `conservar`, deja la constancia del retiro sin el texto. */
  async baja(uri) {
    const clave = Registro.clave(uri), dia = this.claves.get(clave);
    if (!dia) return 0;
    const lista = await this.dia(dia), fuera = lista.filter((f) => f.uri === uri);
    fuera.filter((f) => !f.s).forEach((f) => this.contar(f, -1));
    this.dias.set(dia, lista.filter((f) => f.uri !== uri));
    this.indice.dias[dia].claves = this.indice.dias[dia].claves.filter((c) => c !== clave);
    this.claves.delete(clave);
    this.cuentas.get(clave.slice(14))?.delete(clave);
    this.tocados.add(dia);
    this.indice.metricas.retirados += fuera.length;
    return fuera.length;
  }
  async bajaCuenta(did) {
    let n = 0;
    for (const c of [...(this.cuentas.get(did) ?? [])]) n += await this.baja(`at://${did}/app.bsky.feed.post/${c.slice(0, 13)}`);
    return n;
  }
  /** La persona publicó #fueradelpoema: sale todo lo suyo y no vuelve a entrar. Se guarda solo una huella de su cuenta. */
  async excluirCuenta(did) {
    const h = huellaAutor(did);
    if (!this.indice.autoresFuera.includes(h)) this.indice.autoresFuera.push(h);
    return this.bajaCuenta(did);
  }

  /** Aplica lo decidido en el panel: retirar o restituir fragmentos, excluir cuentas. */
  async aplicarModeracion() {
    for (const [dia, d] of Object.entries(this.indice.dias)) {
      if (!d.claves.length) continue;
      const ids = [...Object.keys(this.moderacion.retirados)].filter((id) => diaDe(fechaDeRkey(id.slice(0, 13)) ?? 0) === dia);
      if (!ids.length && !d.conRetiros) continue;
      let cambio = false;
      for (const f of await this.dia(dia)) {
        const debe = !!this.moderacion.retirados[f.id];
        if (debe && !f.s) { this.contar(f, -1); f.s = 'retirado'; cambio = true; } else if (!debe && f.s === 'retirado') { delete f.s; this.contar(f, 1); cambio = true; }
      }
      if (cambio) this.tocados.add(dia);
    }
    for (const did of [...this.cuentas.keys()]) if (this.cuentas.get(did).size && this.moderacion.autores[huellaAutor(did)]) await this.bajaCuenta(did);
  }

  /** Vuelve a elegir el verso vigente de las familias que perdieron el suyo. */
  async rehacerVigentes() {
    const dias = Object.keys(this.indice.dias).sort().reverse();
    for (const id of this.porRehacer) {
      const f = this.familia(id), p = POSICION.get(id);
      f.vigente = null;
      for (const dia of dias) {
        const d = this.indice.dias[dia];
        if (!this.tocados.has(dia) && !d.fams.includes(p)) continue;
        const v = (await this.dia(dia)).find((x) => !x.s && x.h.some((h) => h.f === id));
        if (v) { f.vigente = v; break; }
      }
    }
    this.porRehacer.clear();
  }

  async guardar(ahora = Date.now()) {
    await this.aplicarModeracion();
    await this.rehacerVigentes();
    await enParalelo([...this.tocados], async (dia) => {
      const lista = await this.dia(dia), ver = lista.filter((f) => !f.s), d = this.indice.dias[dia];
      if (!lista.length) { await this.almacen.borrar('dia/' + dia); delete this.indice.dias[dia]; return; }
      d.n = ver.length;
      d.conRetiros = ver.length < lista.length || undefined;
      d.fams = [...new Set(ver.flatMap((f) => f.h.map((h) => POSICION.get(h.f))))].sort((a, b) => a - b);
      await this.almacen.escribir('dia/' + dia, lista);
    });
    const i = this.indice;
    if (this.nuevos) { i.ultimaCaptura = ahora; }
    i.tandas = [...i.tandas, [ahora, this.nuevos]].filter(([t]) => t > ahora - 3 * DIA);
    i.huecos = i.huecos.slice(-200);
    await this.almacen.escribir('indice', i); // el cursor avanza recién acá
    await this.almacen.escribir('publico', proyectar(i));
    this.tocados.clear();
    this.nuevos = 0;
  }
}

/** Hace `tarea` con cada elemento, hasta doce a la vez. */
export async function enParalelo(lista, tarea, ancho = 12) {
  let k = 0;
  await Promise.all(Array.from({ length: Math.min(ancho, lista.length) }, async () => { while (k < lista.length) await tarea(lista[k++]); }));
}

/** Lo que puede leer cualquiera, sin claves de cuentas. */
export function proyectar(i) {
  return {
    diccionario: VERSION, inicio: i.inicio, actualizado: i.ultimaTanda, ultimaCaptura: i.ultimaCaptura, metricas: i.metricas, historico: i.historico,
    huecos: i.huecos, tandas: i.tandas, caduca: i.caduca,
    dias: Object.fromEntries(Object.entries(i.dias).filter(([, d]) => d.n).map(([dia, d]) => [dia, [d.n, d.fams]])),
    familias: Object.fromEntries(Object.entries(i.familias).map(([id, f]) => [id, f])),
  };
}
