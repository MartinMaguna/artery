// Secciones del sitio (colección "secciones"): menú, inicio y páginas automáticas.
import { getCollection, type CollectionEntry } from 'astro:content';

export type Seccion = CollectionEntry<'secciones'>;

export async function obtenerSecciones() {
  return (await getCollection('secciones', ({ data }) => data.estado === 'publicado')).sort(
    (a, b) => a.data.orden - b.data.orden || a.data.titulo.localeCompare(b.data.titulo),
  );
}

/** Dirección de la sección: su página propia o la automática /<archivo>/ */
export const urlSeccion = (s: Seccion) => s.data.ruta ?? `/${s.id}/`;

/** 1 → "01" */
export const numero = (n: number) => String(n).padStart(2, '0');
