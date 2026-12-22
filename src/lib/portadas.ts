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
