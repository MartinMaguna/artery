/**
 * Obras p5 que se pueden elegir como portada de una sección automática (gestor → Secciones → Obra de portada).
 * Cada obra vive en public/js/portadas/. Obra nueva → sumarla acá y en public/admin/config.yml.
 */
export const OBRAS_PORTADA = {
  'musica-partitura': '/js/portadas/musica-partitura.js',
  'musica-estocastica': '/js/portadas/musica-estocastica.js',
  'visuales-cordillera': '/js/portadas/visuales-cordillera.js',
  'visuales-cristal': '/js/portadas/visuales-cristal.js',
  'narrativa-combinatoria': '/js/portadas/narrativa-combinatoria.js',
} as const;

export type ObraPortada = keyof typeof OBRAS_PORTADA;
export const nombresObrasPortada = Object.keys(OBRAS_PORTADA) as [ObraPortada, ...ObraPortada[]];

/** Una portada: la usan la página de su sección y el recorrido del inicio (Recorrido.astro) */
export interface PortadaDeSeccion {
  /** id del contenedor que busca la obra */
  id: string;
  descripcion: string;
  /** Script p5 (en public/). Sin esto la monta un módulo (Cartografías). */
  sketch?: string;
  /** La obra ocupa todo el bloque y ella misma deja libre el lugar del título */
  completa?: boolean;
  /** Fondo blanco y texto negro (Pulso) */
  clara?: boolean;
  /** Atributos data-* del contenedor */
  datos?: Record<`data-${string}`, string>;
}

/** Portadas de las secciones con página propia */
export const PORTADAS: Record<'ensayos' | 'poesia' | 'posdata' | 'pulso', PortadaDeSeccion> = {
  ensayos: {
    id: 'sketchPortadaEnsayos',
    sketch: '/js/portadas/ensayos-franja.js',
    datos: { 'data-sin-velo': '' },
    descripcion: 'Una franja de papel blanco, de bordes rasgados, atraviesa el fondo negro. Encima, en letra de máquina de escribir, la palabra ENSAYOS escrita en clave: 3N54Y05.',
  },
  poesia: {
    id: 'sketchPortadaPoesia',
    sketch: '/js/portadas/poesia-pi.js',
    datos: { 'data-sin-velo': '' },
    descripcion: 'Lámina en blanco sobre negro: los decimales del número pi en veinte renglones. Entre las cifras aparecen palabras en inglés (day, data, sky, shadow, line, song) y en el centro, en grande, P0ES1A: poesía escrita con un cero y un uno.',
  },
  posdata: {
    id: 'cartografias',
    completa: true,
    datos: { 'data-geografia': '/asset/geo/america-latina-y-el-caribe.json' },
    descripcion: 'Obra generativa. El contorno real de América Latina y el Caribe, en blanco sobre negro, se transforma sin pausa: es una red de miles de puntos que enseguida se endereza en una retícula de líneas y circuitos; la retícula se parte en un mosaico de celdas con texturas de campo y de ciudad, algunas vacías; y el mosaico se disuelve en curvas de nivel que respiran. Después vuelve a empezar.',
  },
  // La misma obra de la portada del sitio, con los colores invertidos
  pulso: {
    id: 'portada-pulso',
    sketch: '/js/inicio-generativo.js',
    clara: true,
    datos: { 'data-invertida': '' },
    descripcion: 'Obra generativa: cientos de trazos negros finos avanzan sobre fondo blanco, como arterias; siguen un campo de ruido y se desvían hacia el puntero o el dedo, tejiendo una trama que se acumula con el tiempo.',
  },
};

/** Portada de cualquier sección, o undefined si no tiene obra */
export function portadaDe(s: { id: string; data: { portada?: ObraPortada; portada_descripcion?: string } }): PortadaDeSeccion | undefined {
  if (s.id in PORTADAS) return PORTADAS[s.id as keyof typeof PORTADAS];
  if (!s.data.portada) return undefined;
  return { id: `portada-${s.id}`, sketch: OBRAS_PORTADA[s.data.portada], descripcion: s.data.portada_descripcion!, datos: { 'data-portada': s.data.portada } };
}
