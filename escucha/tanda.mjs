/**
 * Una tanda de escucha: retoma el flujo donde lo dejó la anterior, lo lee hasta el presente y guarda.
 * Entre tandas no se pierde nada: Jetstream conserva lo publicado y se le pide desde el último instante leído.
 * Si ese instante ya no está disponible, queda anotado un hueco (no es silencio: es escucha interrumpida).
 */
import { FAMILIAS } from './morfologia.mjs';
import { coincidencias, esEspanol } from './texto.mjs';
import { Registro, DIA, diaDe, fechaDeRkey, partirUri } from './registro.mjs';
import { buscar as buscarRed, consultar as consultarRed, leerFlujo } from './red.mjs';
import { CONFIG } from './config.mjs';

const SALIDA = new RegExp(`[#＃]${CONFIG.salida}(?![\\p{L}\\p{N}])`, 'iu');
const lotes = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));

/** Interpreta un evento crudo. null si no interesa. */
export function interpretar(dato) {
  const borrado = dato.includes('"operation":"delete"');
  if (!borrado && dato.includes('"kind":"commit"')) {
    // Casi todo el flujo está en otros idiomas: se descarta sin interpretarlo
    if (!/"langs":\[[^\]]*"es/i.test(dato) && /"langs":\["/.test(dato) && !dato.toLowerCase().includes(CONFIG.salida)) return { tipo: 'otro' };
  }
  let e;
  try { e = JSON.parse(dato); } catch { return null; }
  if (typeof e?.did !== 'string' || !/^did:[a-z]+:[\w.:%-]+$/i.test(e.did)) return null;
  if (e.kind === 'account') return { tipo: 'cuenta', did: e.did, activa: e.account?.active !== false, estado: e.account?.status };
  const c = e.commit;
  if (e.kind !== 'commit' || c?.collection !== 'app.bsky.feed.post' || typeof c.rkey !== 'string') return null;
  const uri = `at://${e.did}/app.bsky.feed.post/${c.rkey}`;
  if (c.operation === 'delete') return { tipo: 'borrado', uri };
  const r = c.record;
  if (typeof r?.text !== 'string' || r.text.length > 3000) return { tipo: 'otro' };
  return { tipo: c.operation === 'update' ? 'edicion' : 'alta', uri, did: e.did, texto: r.text, langs: Array.isArray(r.langs) ? r.langs : [], creada: r.createdAt };
}

export async function tanda(almacen, { limite = 18000, ahora = Date.now, leer = leerFlujo, consultar = consultarRed, buscar = buscarRed, familiasPorTanda = CONFIG.familiasPorTanda, atras = 0, pausa = 0, registrar = () => {} } = {}) {
  if (!CONFIG.activa) return { activa: false };
  const comienzo = ahora(), r = await Registro.abrir(almacen, comienzo), i = r.indice, m = i.metricas;
  // Netlify repite una función que se pasó de tiempo: si la tanda anterior alcanzó a guardar, no hay nada que rehacer
  if (pausa && i.ultimaTanda && comienzo - i.ultimaTanda < pausa) return { repetida: true };

  // 1. Flujo en vivo
  const candidatas = new Map(), bajas = new Set(), cuentasFuera = new Set(), salidas = new Set();
  const cursor = i.cursor ?? (comienzo - atras) * 1000;
  const f = await leer({
    cursor, limite, servidor: i.servidor,
    alRecibir(dato) {
      const e = interpretar(dato);
      if (!e) return;
      if (e.tipo === 'cuenta') { if (!e.activa && e.estado !== 'throttled') cuentasFuera.add(e.did); return; }
      if (e.tipo === 'borrado') { bajas.add(e.uri); candidatas.delete(e.uri); return; }
      if (e.tipo !== 'edicion') m.publicaciones++;
      if (e.tipo === 'otro') return;
      if (SALIDA.test(e.texto)) { salidas.add(e.did); return; }
      if (e.tipo === 'edicion') bajas.add(e.uri);
      if (!esEspanol(e.texto, e.langs)) return;
      if (e.tipo === 'alta') m.espanol++;
      const n = coincidencias(e.texto).length;
      if (n) candidatas.set(e.uri, { ...e, n });
    },
  });
  if (f.primero && i.cursor && f.primero - i.cursor > 120e6) i.huecos.push([Math.round(i.cursor / 1000), Math.round(f.primero / 1000)]);
  if (f.primero) m.segundos += Math.max(0, Math.round((f.ultimo - Math.max(f.primero, i.cursor ?? 0)) / 1e6));
  i.servidor = f.servidor ?? 0;

  // 2. Bajas antes que altas: borrados, ediciones, cuentas cerradas y personas que pidieron salir
  for (const uri of bajas) if (r.tiene(uri)) await r.baja(uri);
  for (const did of cuentasFuera) if (r.cuentas.has(did)) await r.bajaCuenta(did);
  for (const did of salidas) await r.excluirCuenta(did);

  // 3. Altas: se comprueba cada publicación en su estado actual y con las etiquetas de su cuenta
  let completas = true;
  const incorporar = async (p, origen) => {
    const cuenta = origen === 'vivo' ? m : i.historico;
    if (r.tiene(p.uri) || !coincidencias(p.texto).length || !esEspanol(p.texto, p.langs)) return 0;
    if (r.excluida(p, ahora())) { if (origen === 'vivo') m.noElegibles++; return 0; }
    const n = await r.alta({ ...p, origen, capturada: comienzo });
    if (n) { cuenta.coincidentes++; cuenta.fragmentos += n; if (origen === 'vivo') m.ocurrencias += coincidencias(p.texto).length; }
    return n;
  };
  for (const lote of lotes([...candidatas.keys()], 25)) {
    try {
      const estado = await consultar(lote);
      for (const uri of lote) { const p = estado.get(uri); if (p) await incorporar(p, 'vivo'); else m.noElegibles++; }
    } catch (e) { completas = false; registrar('No se pudo comprobar un lote: ' + e.message); break; }
  }
  // Sin comprobación no se muestra ni se da por leído: la tanda siguiente repite el tramo
  if (completas && f.ultimo) i.cursor = f.ultimo + 1;
  if (f.eventos) i.ultimaTanda = ahora();

  // 4. Búsqueda retrospectiva, de a pocas familias, una sola vez
  const hasta = Math.min(FAMILIAS.length, i.semilla + familiasPorTanda);
  if (i.semilla < hasta) {
    const pendientes = FAMILIAS.slice(i.semilla, hasta);
    const halladas = await Promise.all(pendientes.map(async (fam) => {
      try { return await buscar(fam.etiqueta, 25); } catch (e) { registrar(`Búsqueda de ${fam.etiqueta}: ${e.message}`); return null; }
    }));
    await r.traer(halladas.flatMap((posts) => (posts ?? []).map((p) => diaDe(fechaDeRkey(partirUri(p.uri).rkey) ?? 0))));
    for (const [k, posts] of halladas.entries()) {
      if (!posts) break; // se reintenta desde esta familia en la próxima tanda
      let n = 0;
      for (const p of posts) {
        if (n >= CONFIG.porFamilia) break;
        const t = fechaDeRkey(partirUri(p.uri).rkey) ?? 0;
        if (t < comienzo - CONFIG.diasAtras * DIA) continue;
        n += Math.min(1, await incorporar(p, 'busqueda'));
      }
      i.semilla = hasta - pendientes.length + k + 1;
      i.historico.familias = i.semilla;
    }
  }

  // 5. Vigencia: los versos del presente primero y después el archivo, por turnos
  if (ahora() - comienzo < limite + 4000) await revisar(r, consultar, registrar);

  await r.guardar(ahora());
  return { eventos: f.eventos, alDia: f.alDia, candidatas: candidatas.size, publicado: m.fragmentos, semilla: i.semilla, ms: ahora() - comienzo };
}

/** Vuelve a mirar fragmentos guardados: si la publicación ya no se ve sin iniciar sesión o cambió, se retira o se rehace. */
export async function revisar(r, consultar, registrar = () => {}, cantidad = CONFIG.revisarPorTanda) {
  const todas = [...r.claves.keys()].sort();
  if (!todas.length) return 0;
  const vigentes = Object.values(r.indice.familias).map((f) => f.vigente && Registro.clave(f.vigente.uri)).filter(Boolean);
  const desde = r.indice.revision ? todas.findIndex((c) => c > r.indice.revision) : 0;
  const turno = (desde < 0 ? todas : todas.slice(desde)).slice(0, cantidad);
  const lista = [...new Set([...(r.indice.tandas.length % 6 === 0 ? vigentes : []), ...turno])].filter((c) => r.claves.has(c));
  await r.traer(lista.map((c) => r.claves.get(c)));
  let retiradas = 0;
  for (const lote of lotes(lista.map((c) => `at://${c.slice(14)}/app.bsky.feed.post/${c.slice(0, 13)}`), 25)) {
    let estado;
    try { estado = await consultar(lote); } catch (e) { registrar('Revisión: ' + e.message); return retiradas; }
    for (const uri of lote) {
      const p = estado.get(uri);
      if (!p || r.excluida(p)) { retiradas += await r.baja(uri); continue; }
      const dia = await r.dia(r.claves.get(Registro.clave(uri))), guardados = dia.filter((x) => x.uri === uri);
      if (guardados.some((g) => p.texto.slice(...g.p) !== g.x)) {
        const { o: origen, c: capturada } = guardados[0];
        await r.baja(uri);
        await r.alta({ ...p, origen, capturada });
      }
    }
  }
  r.indice.revision = turno.length ? turno.at(-1) : null;
  return retiradas;
}
