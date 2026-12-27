/**
 * Películas del mapa de «Contrapikado». Lee datos/contrapikado_peliculas.csv al compilar: para actualizar el mapa
 * alcanza con reemplazar ese archivo (mismas columnas). Ver docs/contrapikado.md.
 *
 * Los años que ese archivo no trae, o trae repetidos y distintos, están en datos/contrapikado_anios.csv, cada uno con su fuente.
 * Los errores comprobados de título, dirección o país están en datos/contrapikado_correcciones.csv, también con su fuente.
 * Fuera de eso no agrega ni corrige datos: une los registros de una misma obra, ordena los nombres de país
 * y deja vacío lo que la fuente no dice.
 */
import texto from '../../datos/contrapikado_peliculas.csv?raw';
import textoAnios from '../../datos/contrapikado_anios.csv?raw';
import textoCorrecciones from '../../datos/contrapikado_correcciones.csv?raw';
import centros from './centros-paises.json';

/** Nombre → número ISO 3166 (o coordenadas, si el lugar no está en Natural Earth) */
const PAISES: Record<string, string | [number, number]> = {
  Afganistán: '004', Albania: '008', Alemania: '276', Angola: '024', 'Arabia Saudita': '682', Argelia: '012', Argentina: '032', Armenia: '051',
  Australia: '036', Austria: '040', Bangladesh: '050', Bélgica: '056', Bolivia: '068', 'Bosnia y Herzegovina': '070', Brasil: '076',
  Bulgaria: '100', 'Burkina Faso': '854', Burundi: '108', 'Cabo Verde': '132', Camboya: '116', Camerún: '120', Canadá: '124', Catar: '634',
  Chad: '148', Chile: '152', China: '156', Colombia: '170', 'Corea del Sur': '410', 'Costa Rica': '188', Croacia: '191', Cuba: '192',
  Dinamarca: '208', Ecuador: '218', Egipto: '818', 'El Salvador': '222', 'Emiratos Árabes Unidos': '784', Eslovaquia: '703', Eslovenia: '705',
  España: '724', 'Estados Unidos': '840', Estonia: '233', Etiopía: '231', Filipinas: '608', Finlandia: '246', Francia: '250', Georgia: '268',
  Grecia: '300', Guatemala: '320', Guinea: '324', Haití: '332', 'Hong Kong': '344', Hungría: '348', India: '356', Irak: '368', Irán: '364',
  Irlanda: '372', Islandia: '352', Israel: '376', Italia: '380', Japón: '392', Jordania: '400', Kirguistán: '417', Kosovo: 'XK',
  Kurdistán: [44, 36.6], Kuwait: '414', Laos: '418', Letonia: '428', Líbano: '422', Liberia: '430', Lituania: '440', Luxemburgo: '442',
  'Macedonia del Norte': '807', Madagascar: '450', Malasia: '458', Malí: '466', Marruecos: '504', México: '484', Mozambique: '508',
  Myanmar: '104', Nicaragua: '558', Níger: '562', Nigeria: '566', Noruega: '578', 'Nueva Zelanda': '554', 'Países Bajos': '528',
  Pakistán: '586', Palestina: '275', Panamá: '591', Paraguay: '600', Perú: '604', Polonia: '616', Portugal: '620', 'Puerto Rico': '630',
  'Reino Unido': '826', 'República Checa': '203', 'República Democrática del Congo': '180', 'República Dominicana': '214', Rumania: '642',
  Rusia: '643', 'Sahara Occidental': '732', Senegal: '686', Serbia: '688', Singapur: '702', Siria: '760', Sudáfrica: '710', Sudán: '729',
  Suecia: '752', Suiza: '756', Tailandia: '764', Túnez: '788', Turquía: '792', Ucrania: '804', Uruguay: '858', Venezuela: '862', Yemen: '887',
};
/** Cómo aparecen en las fuentes → cómo se muestran. «Macedonia del Sur» no existe: es un error de la fuente. */
const VARIANTES: Record<string, string> = {
  EEUU: 'Estados Unidos', 'EE.UU.': 'Estados Unidos', 'EE. UU.': 'Estados Unidos', USA: 'Estados Unidos', 'United Kingdom': 'Reino Unido',
  Inglaterra: 'Reino Unido', Holanda: 'Países Bajos', Switzerland: 'Suiza', Belgium: 'Bélgica', Belgica: 'Bélgica', Germany: 'Alemania',
  'República Federal de Alemania': 'Alemania', Chi: 'Chile', Arg: 'Argentina', Qatar: 'Catar', Iraq: 'Irak', Rumanía: 'Rumania',
  'Arabia Saudí': 'Arabia Saudita', Lïbano: 'Líbano', Cánada: 'Canadá', colombia: 'Colombia', Macedonia: 'Macedonia del Norte',
  'Macedonia del Sur': 'Macedonia del Norte', Congo: 'República Democrática del Congo', Bosnia: 'Bosnia y Herzegovina',
};

export interface Registro { festival: string; edicion?: string; anio?: string; seccion?: string; enlace?: string; pagina?: string; metodo?: string; nota?: string }
export interface Pelicula {
  titulo: string; direccion?: string;
  /** Año en el mapa (null = la fuente no lo dice) y, si es distinto, como lo escribe la fuente */
  anio: number | null; anioFuente?: string;
  /** De dónde sale el año cuando no es del archivo original */
  anioDe?: { fuente: string; enlace?: string; original?: string };
  /** Qué se corrigió del archivo original, y con qué fuente */
  correccion?: { que: string; fuente: string; enlace?: string };
  paises: number[]; genero?: string; duracion?: string; formato?: string;
  temas: string[]; temasInferidos?: boolean;
  premios?: string; enlacePremio?: string;
  registros: Registro[]; estado?: string; derechos?: string;
}
export interface Archivo { paises: { nombre: string; lon: number; lat: number }[]; peliculas: Pelicula[] }

type Fila = Record<string, string>;

function leerCsv(t: string): Fila[] {
  const filas: string[][] = [];
  let fila: string[] = [], celda = '', entre = false;
  for (let i = t.charCodeAt(0) === 0xfeff ? 1 : 0; i < t.length; i++) {
    const c = t[i];
    if (entre) {
      if (c !== '"') celda += c;
      else if (t[i + 1] === '"') { celda += '"'; i++; } else entre = false;
    } else if (c === '"') entre = true;
    else if (c === ',') { fila.push(celda); celda = ''; }
    else if (c === '\n') { fila.push(celda); filas.push(fila); fila = []; celda = ''; }
    else if (c !== '\r') celda += c;
  }
  if (celda || fila.length) filas.push([...fila, celda]);
  const [cabeza, ...resto] = filas;
  return resto.filter((f) => f.length > 1).map((f) => Object.fromEntries(cabeza.map((k, i) => [k, (f[i] ?? '').trim()])));
}

const nombres = Object.keys(PAISES);
function leerPaises(t: string, titulo: string): number[] {
  return [...new Set(t
    .replace(/Bosnia\s*[-/y]\s*Herzegovina/gi, 'Bosnia')
    .replace('Francia Dinamarca', 'Francia, Dinamarca')
    .replace(/en coproducción con/g, ',')
    .split(/[-–/,|;&]|\sy\s/).map((p) => p.trim()).filter(Boolean)
    .map((p) => {
      const i = nombres.indexOf(VARIANTES[p] ?? p);
      if (i < 0) throw new Error(`contrapikado_peliculas.csv: país desconocido «${p}» en «${titulo}». Sumarlo en src/lib/peliculas.ts.`);
      return i;
    }))];
}

const clave = (t: string) => t.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
const gritado = (t: string) => t === t.toUpperCase() || t === t.toLowerCase();
/** «PELÍCULAS DEL FESTIVAL» y «largometrajes» → solo la inicial en mayúscula */
const oracion = (t: string) => (gritado(t) ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : t);
const enlace = (t: string) => (/^https?:\/\//.test(t) ? t : undefined);

/** Pone el año investigado solo si el archivo sigue diciendo lo mismo que cuando se investigó: si se corrige allá, vale lo de allá */
function completar(filas: Fila[]): Fila[] {
  const anios = new Map(leerCsv(textoAnios).map((a) => [a.obra_id_provisional, a]));
  return filas.map((f) => {
    const a = anios.get(f.obra_id_provisional);
    if (!a || f.anio !== a.anio_original) return f;
    return { ...f, anio: a.anio, direccion: f.direccion || a.direccion, paises: f.paises || a.paises, anioDe: a.fuente, anioEnlace: a.fuente_url, anioOriginal: a.anio_original };
  });
}

/** Corrige un registro solo mientras el archivo tenga el mismo error que cuando se revisó */
function corregir(filas: Fila[]): Fila[] {
  const errores = new Map(leerCsv(textoCorrecciones).map((c) => [c.obra_id_provisional, c]));
  return filas.map((f) => {
    const c = errores.get(f.obra_id_provisional);
    if (!c || f.titulo !== c.titulo_original || f.direccion !== c.direccion_original) return f;
    const que = [c.titulo && 'el título', c.direccion && 'la dirección', c.paises && 'los países'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1');
    return { ...f, titulo: c.titulo || f.titulo, direccion: c.direccion || f.direccion, paises: c.paises || f.paises, corregido: que, correccionDe: c.fuente, correccionEnlace: c.fuente_url };
  });
}

function agrupar(filas: Fila[]): Fila[][] {
  const obras = new Map<string, Fila[]>();
  for (const f of filas) obras.set(f.obra_id_provisional, [...(obras.get(f.obra_id_provisional) ?? []), f]);
  // La misma película con dos identificadores: se une solo si los años no se contradicen
  const vistas = new Map<string, Fila[]>();
  const salida: Fila[][] = [];
  for (const grupo of obras.values()) {
    const k = clave(grupo[0].titulo) + clave(grupo[0].direccion).slice(0, 8);
    const otra = grupo[0].direccion ? vistas.get(k) : undefined;
    const anios = new Set([...(otra ?? []), ...grupo].map((f) => f.anio).filter(Boolean));
    if (otra && anios.size < 2) otra.push(...grupo);
    else { vistas.set(k, grupo); salida.push(grupo); }
  }
  return salida;
}

export function leerPeliculas(): Archivo {
  const peliculas = agrupar(completar(corregir(leerCsv(texto)))).map((g): Pelicula => {
    const primero = (campo: string) => g.map((f) => f[campo]).find(Boolean) || undefined;
    const varios = (campo: string) => [...new Set(g.flatMap((f) => f[campo].split('|')).map((t) => t.trim().replace(/\.$/, '')).filter(Boolean))];
    const anio = primero('anio');
    // Si otro registro de la misma obra ya traía el año, no hace falta citar la investigación
    const de = g.find((f) => f.anioDe && (f.anioOriginal || g.every((o) => o.anioDe)));
    const c = g.find((f) => f.corregido);
    const numero = anio && /^\d{4}/.test(anio) ? parseInt(anio, 10) : null;
    return {
      titulo: (g.find((f) => !gritado(f.titulo)) ?? g.find((f) => f.titulo !== f.titulo.toUpperCase()) ?? g[0]).titulo,
      direccion: primero('direccion'),
      anio: numero,
      anioFuente: anio && String(numero) !== anio ? anio : undefined,
      anioDe: de && { fuente: de.anioDe, enlace: enlace(de.anioEnlace), original: de.anioOriginal || undefined },
      correccion: c && { que: c.corregido, fuente: c.correccionDe, enlace: enlace(c.correccionEnlace) },
      paises: [...new Set(g.flatMap((f) => leerPaises(f.paises, f.titulo)))],
      genero: primero('genero'),
      duracion: primero('duracion_min')?.replace('.', ','),
      formato: primero('formato'),
      temas: varios('temas'),
      temasInferidos: g.some((f) => f.temas && /inferidas/.test(f.metodo)) || undefined,
      premios: varios('premios').join(' · ') || undefined,
      enlacePremio: enlace(primero('fuente_premio') ?? ''),
      registros: g.map((f) => ({
        festival: f.festival, edicion: f.edicion || undefined, anio: f.anio_festival || undefined, seccion: f.seccion ? oracion(f.seccion) : undefined,
        enlace: enlace(f.fuente_url), pagina: f.pagina_catalogo || undefined, metodo: f.metodo || undefined, nota: f.nota || undefined,
      })),
      estado: primero('estado_verificacion'),
      derechos: primero('estado_derechos'),
    };
  });
  peliculas.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
  const paises = nombres.map((nombre) => {
    const lugar = PAISES[nombre];
    const [lon, lat] = typeof lugar === 'string' ? (centros as unknown as Record<string, [number, number]>)[lugar] ?? [] : lugar;
    if (lon === undefined) throw new Error(`Falta el centro de ${nombre} (${lugar}) en centros-paises.json`);
    return { nombre, lon, lat };
  });
  return { paises, peliculas };
}
