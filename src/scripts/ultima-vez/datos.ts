/** Datos de la obra: se piden a /api/poesia (netlify/functions/poesia.mjs). */
export interface Hallada { familia: string; forma: string; tipo: 'exacta' | 'flexiva' | 'derivativa'; inicio: number; largo: number }
export interface Fragmento { id: string; texto: string; publicado: number; capturado: number; origen: 'vivo' | 'busqueda'; halladas: Hallada[]; fuente: string }
export interface Familia { id: string; etiqueta: string; vivo: number; busqueda: number; niveles: Record<'e' | 'f' | 'd', number>; formas: Record<string, number>; meses: Record<string, number>; primera: number | null; ultima: number | null; verso: Fragmento | null }
export interface Metricas { publicaciones: number; espanol: number; coincidentes: number; ocurrencias: number; fragmentos: number; noElegibles: number; retirados: number; segundos: number }
export interface Presente {
  estado: 'sin-datos' | 'iniciando' | 'escuchando' | 'interrumpida' | 'muestra'; // muestra: vista previa de Netlify
  diccionario: string; actualizado: number | null; ultimaCaptura: number | null; inicio: number | null; cadencia: number;
  metricas: Metricas | null; historico: { coincidentes: number; fragmentos: number; familias: number } | null;
  huecos: [number, number][]; tandas: [number, number][]; total: number; diaInicial: string | null; familias: Familia[];
}
export interface Pagina { fragmentos: Fragmento[]; cursor: string | null; fin: boolean; frontera: number }

async function pedir<T>(ruta: string): Promise<T> {
  const r = await fetch('/api/poesia/' + ruta, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) throw new Error(`El archivo respondió ${r.status}`);
  return r.json();
}
export const presente = () => pedir<Presente>('presente');
export const archivo = (q: Record<string, string | number | null | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== null && v !== undefined && v !== '') p.set(k, String(v));
  return pedir<Pagina>('archivo?' + p);
};
export async function senalar(id: string) {
  const r = await fetch('/api/poesia/senalar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
  if (!r.ok) throw new Error(String(r.status));
}

const ZONA = 'America/Montevideo';
const conHora = new Intl.DateTimeFormat('es-UY', { dateStyle: 'long', timeStyle: 'short', timeZone: ZONA });
const soloDia = new Intl.DateTimeFormat('es-UY', { dateStyle: 'long', timeZone: ZONA });
export const fechaHora = (ms: number) => conHora.format(ms);
export const fechaDia = (ms: number) => soloDia.format(ms);
export const cifra = (n: number) => n.toLocaleString('es-UY');
const plural = (n: number, uno: string, varios: string) => `${cifra(n)} ${n === 1 ? uno : varios}`;
export { plural };
/** «hace 3 horas» */
export function hace(ms: number, ahora = Date.now()) {
  const m = Math.max(0, Math.round((ahora - ms) / 6e4));
  if (m < 1) return 'recién';
  if (m < 60) return `hace ${plural(m, 'minuto', 'minutos')}`;
  if (m < 60 * 36) return `hace ${plural(Math.round(m / 60), 'hora', 'horas')}`;
  if (m < 1440 * 60) return `hace ${plural(Math.round(m / 1440), 'día', 'días')}`;
  return `hace ${plural(Math.round(m / 43800), 'mes', 'meses')}`;
}
