/**
 * Piezas con página hecha a medida (src/pages/<sección>/<pieza>.astro) y obra p5 en su tarjeta.
 * Obra nueva → sumarla acá; la página automática de la pieza deja de generarse.
 */
export const OBRAS_PROPIAS: Record<string, { contenedor: string; script: string }> = {
  fungarium: { contenedor: 'fungarium-tarjeta', script: '/js/obras/fungarium.js' },
  contrapikado: { contenedor: 'contrapikado-tarjeta', script: '/js/obras/contrapikado.js' },
};
