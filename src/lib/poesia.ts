import type { CollectionEntry } from 'astro:content';

type Obra = CollectionEntry<'poesia'>;

/** Una obra de Poesía tiene ficha propia (/poesia/<archivo>/) si está publicada y su archivo tiene texto. */
export const tieneFicha = (obra: Obra) => obra.data.estado === 'publicado' && Boolean(obra.body?.trim());

/** Adónde lleva la tarjeta: la obra (enlace) o, si no hay, su ficha. Sin ninguna de las dos, «Próximamente». */
export const urlObra = (obra: Obra) =>
  obra.data.estado !== 'publicado' ? undefined : (obra.data.enlace ?? (tieneFicha(obra) ? `/poesia/${obra.id}/` : undefined));
