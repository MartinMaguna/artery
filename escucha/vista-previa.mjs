/**
 * Solo para las vistas previas de Netlify (deploy previews y develop), que no disparan funciones programadas: al compilar
 * hace una tanda corta y deja los datos en el almacén de ese deploy. Así la vista previa se lee con versos reales y
 * producción no se toca. A los siete días deja de mostrarlos, porque ya nadie comprueba si siguen publicados.
 * Si algo falla, la vista previa sale igual, sin versos.
 */
import { enCarpeta } from './almacen.mjs';
import { tanda } from './tanda.mjs';

const CARPETA = '.netlify/blobs/deploy';
if (process.env.CONTEXT === 'production') process.exit();
try {
  const a = enCarpeta(CARPETA);
  const r = await tanda(a, { limite: 25000, atras: 2 * 36e5, familiasPorTanda: 102, registrar: console.warn });
  const caduca = Date.now() + 7 * 864e5;
  for (const k of ['indice', 'publico']) await a.escribir(k, { ...(await a.leer(k)), caduca });
  // Netlify toma la clave del nombre del archivo: sin extensión
  const { readdir, rename } = await import('node:fs/promises');
  for (const d of [CARPETA, CARPETA + '/dia']) for (const f of await readdir(d)) if (f.endsWith('.json')) await rename(`${d}/${f}`, `${d}/${f.slice(0, -5)}`);
  console.log('Escucha de vista previa:', JSON.stringify(r));
} catch (e) { console.warn('La vista previa sale sin versos:', e); }
process.exit();
