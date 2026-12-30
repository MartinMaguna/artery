/** Conexión con Bluesky: Jetstream (flujo de publicaciones), búsqueda y comprobación de vigencia. */
import { CONFIG } from './config.mjs';

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Lee el flujo desde `cursor` (µs) hasta alcanzar el presente o agotar `limite` ms. Llama a `alRecibir(texto)` por evento.
 * Devuelve { primero, ultimo, alDia, eventos }. Si un servidor falla, prueba el siguiente con espera creciente y azarosa.
 */
export async function leerFlujo({ cursor, limite, servidor = 0, alRecibir, servidores = CONFIG.servidores, Conexion = WebSocket }) {
  const fin = Date.now() + limite;
  let desde = cursor, primero = null, ultimo = null, eventos = 0, alDia = false, intento = 0, s = servidor;
  while (!alDia && Date.now() < fin && intento < 6) {
    const url = `${servidores[s % servidores.length]}/subscribe?wantedCollections=app.bsky.feed.post${desde ? `&cursor=${desde}` : ''}`;
    const antes = eventos;
    await new Promise((listo) => {
      const ws = new Conexion(url);
      const cerrar = () => { clearTimeout(tope); clearInterval(quieto); try { ws.close(); } catch { /* ya cerrada */ } listo(); };
      const tope = setTimeout(cerrar, Math.max(0, fin - Date.now()));
      let visto = Date.now();
      const quieto = setInterval(() => { if (Date.now() - visto > 8000) cerrar(); }, 1000); // conectado pero mudo
      ws.onerror = cerrar;
      ws.onclose = cerrar;
      ws.onmessage = ({ data }) => {
        if (alDia || typeof data !== 'string' || data.length > 200_000) return;
        visto = Date.now();
        const m = /"time_us":(\d{16})/.exec(data);
        if (!m) return;
        const us = Number(m[1]);
        primero ??= us;
        if (!ultimo || us > ultimo) ultimo = us;
        eventos++;
        alRecibir(data);
        if (us / 1000 > Date.now() - 1500) { alDia = true; cerrar(); }
      };
    });
    if (alDia) break;
    if (ultimo) desde = ultimo;
    if (eventos === antes) { s++; intento++; await espera(Math.min(4000, 250 * 2 ** intento) * (0.5 + Math.random() / 2)); }
  }
  return { primero, ultimo, alDia, eventos, servidor: s % servidores.length };
}

async function pedir(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(6000) });
      if (r.ok) return await r.json();
      if (r.status < 500 && r.status !== 429) throw Object.assign(new Error(`HTTP ${r.status}`), { definitivo: true });
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (e.definitivo || i >= 2) throw e;
      await espera(400 * 2 ** i * (0.5 + Math.random()));
    }
  }
}

const comoPublicacion = (p) => ({ uri: p.uri, cid: p.cid, texto: p.record?.text ?? '', creada: p.record?.createdAt, langs: p.record?.langs, labels: [...(p.labels ?? []), ...(p.author?.labels ?? [])] });

/**
 * Estado actual de hasta 25 publicaciones, visto sin iniciar sesión. Las que no vuelven ya no están disponibles.
 * Si la consulta falla, lanza: un fallo de red no es un borrado.
 */
export async function consultar(uris) {
  const { posts } = await pedir(`${CONFIG.consulta}/xrpc/app.bsky.feed.getPosts?${uris.map((u) => 'uris=' + encodeURIComponent(u)).join('&')}`);
  return new Map((posts ?? []).filter((p) => typeof p.uri === 'string').map((p) => [p.uri, comoPublicacion(p)]));
}

export async function buscar(termino, cantidad = 25) {
  const { posts } = await pedir(`${CONFIG.busqueda}/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(termino)}&lang=es&sort=latest&limit=${cantidad}`);
  return (posts ?? []).map(comoPublicacion);
}
