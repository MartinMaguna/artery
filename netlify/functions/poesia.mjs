/** API de «La última vez que alguien dijo»: lectura pública, aviso de un verso y panel de moderación. Ver docs/ultima-vez.md. */
import { enNetlify } from '../../escucha/almacen.mjs';
import { responder, senalar } from '../../escucha/consultas.mjs';
import { panel, esModeradora } from '../../escucha/panel.mjs';

const json = (codigo, cuerpo, cache) => new Response(JSON.stringify(cuerpo), {
  status: codigo,
  headers: {
    'content-type': 'application/json; charset=utf-8', 'x-robots-tag': 'noindex',
    // El navegador siempre pregunta; la red de Netlify guarda la respuesta un minuto (un retiro tarda eso en verse)
    'cache-control': cache ? 'public, max-age=0, must-revalidate' : 'no-store',
    ...(cache && { 'netlify-cdn-cache-control': 'public, s-maxage=60', 'netlify-vary': 'query' }),
  },
});

export default async (req) => {
  const url = new URL(req.url), que = url.pathname.split('/').filter(Boolean)[2];
  const almacen = await enNetlify();
  if (que === 'panel') {
    if (!(await esModeradora(req.headers.get('authorization')))) return json(403, { error: 'Esta cuenta no modera la obra' });
    const cuerpo = req.method === 'POST' ? await req.json().catch(() => null) : null;
    return json(...(await panel(almacen, req.method, cuerpo)));
  }
  if (que === 'senalar') {
    if (req.method !== 'POST' || !(req.headers.get('content-type') ?? '').startsWith('application/json')) return json(405, { error: 'Método no admitido' });
    const cuerpo = await req.json().catch(() => null);
    return json(...(await senalar(almacen, cuerpo?.id)));
  }
  if (req.method !== 'GET') return json(405, { error: 'Método no admitido' });
  const [codigo, cuerpo] = await responder(almacen, que, url.searchParams);
  return json(codigo, cuerpo, codigo === 200);
};

export const config = { path: '/api/poesia/*', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
