/**
 * Piezas con página hecha a medida (src/pages/<sección>/<pieza>.astro) y obra (p5 o canvas) en su tarjeta.
 * Obra nueva → sumarla acá; la página automática de la pieza deja de generarse.
 */
export const OBRAS_PROPIAS: Record<string, { contenedor: string; script?: string }> = {
  fungarium: { contenedor: 'fungarium-tarjeta', script: '/js/obras/fungarium.js' },
  'chispa-de-mar': { contenedor: 'chispa-tarjeta' }, // la pone en marcha src/components/ChispaTarjeta.astro
  contrapikado: { contenedor: 'contrapikado-tarjeta', script: '/js/obras/contrapikado.js' },
  intersticios: { contenedor: 'intersticios-tarjeta', script: '/js/obras/intersticios.js' },
  'jardin-insular': { contenedor: 'jardin-tarjeta' }, // la tarjeta lleva su imagen; la obra corre en la página
  ritornelo: { contenedor: 'ritornelo-tarjeta', script: '/js/obras/ritornelo.js' },
  'la-ultima-vez-que-alguien-dijo': { contenedor: 'ultima-vez-tarjeta' }, // la tarjeta lleva su imagen; la obra vive en su página
};
