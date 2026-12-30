/**
 * La escucha en una máquina propia (o en un servicio con proceso persistente), con los datos en la carpeta .escucha/.
 *   node escucha/local.mjs                una tanda y termina
 *   node escucha/local.mjs --seguir       una tanda cada CONFIG.cadencia minutos, sin parar
 *   node escucha/local.mjs --servir 4321  además sirve dist/ y /api/poesia en ese puerto (el panel no: usa la sesión de Google)
 *   opciones: --horas 6 (la primera vez, desde cuándo) · --semilla 102 (familias a buscar) · --limite 40 (segundos)
 */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { enCarpeta } from './almacen.mjs';
import { responder, senalar } from './consultas.mjs';
import { CONFIG } from './config.mjs';
import { tanda } from './tanda.mjs';

const arg = (n, omision) => { const i = process.argv.indexOf('--' + n); return i < 0 ? omision : process.argv[i + 1]; };
const almacen = enCarpeta(process.env.ESCUCHA_CARPETA ?? '.escucha');
const una = () => tanda(almacen, { limite: arg('limite', 25) * 1000, atras: arg('horas', 1) * 36e5, familiasPorTanda: +arg('semilla', CONFIG.familiasPorTanda), registrar: console.warn }).then((r) => console.log(new Date().toISOString(), JSON.stringify(r)), console.error);

if (process.argv.includes('--servir')) {
  const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
  createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/poesia/')) {
      const que = url.pathname.split('/')[3];
      let r;
      if (que === 'senalar' && req.method === 'POST') { let c = ''; for await (const t of req) c += t; r = await senalar(almacen, JSON.parse(c).id); } else r = await responder(almacen, que, url.searchParams);
      res.writeHead(r[0], { 'content-type': 'application/json; charset=utf-8' }).end(JSON.stringify(r[1]));
      return;
    }
    let f = join('dist', normalize(decodeURIComponent(url.pathname)));
    try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); res.writeHead(200, { 'content-type': TIPOS[extname(f)] ?? 'application/octet-stream' }).end(await readFile(f)); } catch { res.writeHead(404).end('No existe'); }
  }).listen(+arg('servir', 4321), () => console.log('http://localhost:' + arg('servir', 4321)));
}
if (!process.argv.includes('--solo-servir')) {
  await una();
  if (process.argv.includes('--seguir')) setInterval(una, CONFIG.cadencia * 6e4);
  else if (!process.argv.includes('--servir')) process.exit();
}
