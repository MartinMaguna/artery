/**
 * Obras p5 que se pueden elegir como portada de una sección automática (gestor → Secciones → Obra de portada).
 * Cada obra vive en public/js/portadas/. Obra nueva → sumarla acá y en public/admin/config.yml.
 */
export const OBRAS_PORTADA = {
  'musica-partitura': '/js/portadas/musica-partitura.js',
  'musica-estocastica': '/js/portadas/musica-estocastica.js',
  'visuales-cordillera': '/js/portadas/visuales-cordillera.js',
  'visuales-cristal': '/js/portadas/visuales-cristal.js',
} as const;

export type ObraPortada = keyof typeof OBRAS_PORTADA;
export const nombresObrasPortada = Object.keys(OBRAS_PORTADA) as [ObraPortada, ...ObraPortada[]];

/** Una portada: la usan la página de su sección y el recorrido del inicio (Recorrido.astro) */
export interface PortadaDeSeccion {
  /** id del contenedor que busca la obra */
  id: string;
  descripcion: string;
  /** Script p5 (en public/). Sin esto la monta un módulo (Cartografías, Discos). */
  sketch?: string;
  /** La obra ocupa todo el bloque y ella misma deja libre el lugar del título */
  completa?: boolean;
  /** Atributos data-* del contenedor */
  datos?: Record<`data-${string}`, string>;
}

/** Portadas de las secciones con página propia */
export const PORTADAS: Record<'ensayos' | 'poesia' | 'posdata' | 'pulso', PortadaDeSeccion> = {
  ensayos: {
    id: 'sketchPortadaEnsayos',
    sketch: '/pages/sketch-portadasss-ensayos.js',
    descripcion: 'La palabra ENSAYOS codificada como 3N54Y05, en blanco sobre negro. Cada tanto, o al pasar el cursor, una franja blanca de bordes rasgados la atraviesa y la descifra.',
  },
  poesia: {
    id: 'sketchPortadaPoesia',
    sketch: '/pages/sketch-portada-poesia.js',
    descripcion: 'Letras de la palabra POESÍA aparecen y se desvanecen sobre fondo negro.',
  },
  posdata: {
    id: 'cartografias',
    completa: true,
    datos: { 'data-geografia': '/asset/geo/america-latina-y-el-caribe.json' },
    descripcion: 'Obra generativa. El contorno real de América Latina y el Caribe, en blanco sobre negro, se transforma sin pausa: es una red de miles de puntos que enseguida se endereza en una retícula de líneas y circuitos; la retícula se parte en un mosaico de celdas con texturas de campo y de ciudad, algunas vacías; y el mosaico se disuelve en curvas de nivel que respiran. Después vuelve a empezar.',
  },
  pulso: {
    id: 'portada-pulso',
    completa: true,
    descripcion: 'Composición abstracta en blanco y negro que late apenas, con el doble golpe de un corazón. Dos discos negros, uno grande y uno chico, sobre papel claro; los atraviesan velos plegados como humo, que son sombra sobre el papel y luz dentro de los discos. Alrededor hay contornos escalonados, rectas finas y pequeñas marcas rojas. Un tercer disco, enorme, asoma por el borde: sobre su negro está el título.',
  },
};

/** Portada de cualquier sección, o undefined si no tiene obra */
export function portadaDe(s: { id: string; data: { portada?: ObraPortada; portada_descripcion?: string } }): PortadaDeSeccion | undefined {
  if (s.id in PORTADAS) return PORTADAS[s.id as keyof typeof PORTADAS];
  if (!s.data.portada) return undefined;
  return { id: `portada-${s.id}`, sketch: OBRAS_PORTADA[s.data.portada], descripcion: s.data.portada_descripcion!, datos: { 'data-portada': s.data.portada } };
}
