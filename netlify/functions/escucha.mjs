/** Escucha programada: una tanda cada media hora. Solo corre en producción (Netlify no la dispara en vistas previas). */
import { enNetlify } from '../../escucha/almacen.mjs';
import { tanda } from '../../escucha/tanda.mjs';

export default async () => {
  const almacen = await enNetlify();
  if (!almacen.produccion) return;
  console.log(JSON.stringify(await tanda(almacen, { limite: 16000, registrar: (s) => console.warn(s) })));
};

export const config = { schedule: '*/30 * * * *' };
