/** Datos del mapa de Contrapikado, generados al compilar desde datos/contrapikado_peliculas.csv */
import { leerPeliculas } from '../../../lib/peliculas';
export const GET = () => new Response(JSON.stringify(leerPeliculas()), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
