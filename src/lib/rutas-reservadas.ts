// Carpetas que ya existen en el sitio: una sección nueva del gestor no puede llamarse igual.
export const RESERVADAS = ['ensayos', 'poesia', 'posdata', 'pulso', 'admin', 'asset', 'js', 'laboratorio', 'pages', '_astro'];

export function comprobarSeccion(id: string) {
  if (RESERVADAS.includes(id)) {
    throw new Error(
      `La sección "${id}" choca con una ruta del sitio. Si tiene página propia, completá su campo "ruta"; si no, cambiale el nombre de archivo.`,
    );
  }
}
