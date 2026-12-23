/**
 * Cartografías mutantes · parámetros de la obra. Para cambiar cómo se ve, empezar por acá.
 * Las medidas «de mapa» son fracciones del alto del mapa (1 = de México a Tierra del Fuego).
 */
export const CONFIG = {
  /** Duración del ciclo completo, en segundos, después de la entrada. Se reparte en partes iguales entre los cuatro estados. */
  ciclo: 36,
  /**
   * Entrada, más rápida que el resto: [segundo, fase]. La red aparece y enseguida se vuelve retícula; la retícula
   * se sostiene unos segundos y pasa al atlas. Así se ven las dos imágenes antes de empezar a bajar.
   * Fases: 0,5 topografía · 1,5 red · 2,5 retícula · 3,5 atlas.
   */
  entrada: [[0, 1.6], [0.7, 1.7], [2.2, 2.36], [4.6, 2.62], [6.2, 3.35]],
  /** Con movimiento reducido se ve quieto este segundo de la entrada: la retícula */
  quieta: 3.4,
  /** Parte de cada estado que se va en transformarse en el siguiente (0,1 = corte rápido, 0,8 = siempre mutando) */
  transicion: 0.44,
  /** Cambia el azar de la obra: otra semilla, otra red y otro atlas */
  semilla: 1914,

  color: {
    fondo: '#000000',
    trazo: '#f5f5f5',
    /** Acento cobrizo, solo en la red orgánica */
    acento: '#a65f49',
  },

  /** Cantidades en escritorio y en pantallas de menos de 992 px */
  densidad: {
    nodos: { grande: 2300, chica: 1100 },
    particulas: { grande: 5200, chica: 2000 },
    /** Recorridos que salen de cada centro de la red */
    recorridos: { grande: 26, chica: 14 },
    centros: 10,
  },

  /** Estado 1 · Topografías de lo invisible. `curvas`: tope; en pantallas chicas se dibujan menos para que no se empasten */
  topografia: { curvas: 54, escala: 2.6, velocidad: 0.028, respiracion: 0.16 },
  /** Estado 2 · Anatomía de un continente */
  red: { deriva: 0.006, curvatura: 0.16, tamano: 2.1 },
  /** Estado 3 · Territorios computacionales. `paso`: separación de la retícula */
  reticula: { paso: 1 / 72, extension: 0.22 },
  /** Estado 4 · Atlas de discontinuidades. `celda`: lado de la celda mayor; `vacios`: proporción de celdas vacías; `semilla`: otro reparto */
  atlas: { celda: 1 / 13, vacios: 0.17, semilla: 4 },

  /** Intensidad de cada capa en cada estado: [topografía, red, retícula, atlas] */
  intensidad: {
    costa: [0.34, 0.32, 0.85, 0.6],
    particulas: [0.0, 0.95, 0.42, 0.08],
    aristas: [0.0, 0.42, 0.1, 0.0],
    filamentos: [0.0, 0.8, 0.5, 0.0],
    trayectorias: [0.0, 0.0, 0.5, 0.0],
  },
} as const;

/**
 * Preparación para una obra alimentada por datos.
 *
 * Una capa de datos responde, para cada lugar, un valor entre 0 (mínimo) y 1 (máximo), o null si no hay dato.
 * Un vínculo la conecta con un parámetro visual:
 *   - densidad: más o menos partículas y nodos (por ejemplo, densidad de población)
 *   - conexion: qué lugares atraen los recorridos de la red (por ejemplo, flujos migratorios)
 *   - relieve: altura del campo topográfico (por ejemplo, elevación)
 *   - fragmentacion: cuánto se vacía el atlas (por ejemplo, falta de datos abiertos)
 *
 * Hoy no hay ninguna: todo lo que se ve dentro del contorno es procedural y no representa mediciones.
 */
export type Parametro = 'densidad' | 'conexion' | 'relieve' | 'fragmentacion';
export interface CapaDeDatos {
  nombre: string;
  /** Quién publica los datos y con qué licencia: se muestra o se documenta siempre */
  fuente: string;
  licencia: string;
  valor(lon: number, lat: number): number | null;
}
export interface Vinculo { capa: CapaDeDatos; parametro: Parametro }

export const VINCULOS: Vinculo[] = [];

/** Valor de un parámetro en un lugar; 0,5 es neutro (sin datos vinculados). */
export function valorDe(parametro: Parametro, lon: number, lat: number, vinculos = VINCULOS): number {
  const v = vinculos.find((x) => x.parametro === parametro)?.capa.valor(lon, lat);
  return v === undefined || v === null ? 0.5 : Math.min(1, Math.max(0, v));
}
