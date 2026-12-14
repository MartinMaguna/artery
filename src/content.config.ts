// Colecciones de contenido de ARTERIA.
// Todo lo editorial vive en src/content/ y se edita desde el CMS (Etapa 4).
// Los esquemas validan cada archivo en el build: si falta un campo obligatorio
// (por ejemplo, el texto alternativo de una imagen), el build falla y avisa.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const estado = z.enum(['borrador', 'publicado']).default('publicado');

/** Obra p5 asociada a una pieza: se monta en el contenedor con ese id. */
const visual = z.object({
  /** id del contenedor que busca el sketch */
  contenedor: z.string(),
  /** sketch de la portada a pantalla completa de la pieza (en public/) */
  sketch: z.string().optional(),
  /** descripción textual de lo que muestra la obra (para lectores de pantalla) */
  descripcion: z.string().min(10),
});

const ensayos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/ensayos' }),
  schema: z.object({
    titulo: z.string(),
    /** texto de la tarjeta y descripción para buscadores */
    resumen: z.string().min(40),
    fecha: z.coerce.date().optional(),
    autoria: z.string().optional(),
    orden: z.number().default(100),
    estado,
    visual: visual.optional(),
    linea_tiempo: z
      .object({
        titulo: z.string().default('Línea de tiempo'),
        hitos: z.array(
          z
            .object({
              fecha: z.string(),
              titulo: z.string(),
              subtitulo: z.string().optional(),
              texto: z.string().optional(),
              imagen: z.string().optional(),
              alt: z.string().optional(),
            })
            .refine((h) => !h.imagen || (h.alt !== undefined), {
              message: 'Cada imagen de la línea de tiempo necesita su texto alternativo (alt; vacío solo si es decorativa).',
            }),
        ),
      })
      .optional(),
    categorias: z
      .array(z.object({ nombre: z.string(), descripcion: z.string() }))
      .optional(),
    referencias: z.array(z.string()).default([]),
  }),
});

const poesia = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/poesia' }),
  schema: z.object({
    titulo: z.string(),
    resumen: z.string().optional(),
    tipo: z.enum(['texto', 'interactiva', 'participativa']).default('interactiva'),
    /** URL de la obra (las obras interactivas viven en public/poesia/) */
    enlace: z.string(),
    imagen: z.string(),
    alt: z.string().min(5),
    orden: z.number().default(100),
    estado,
  }),
});

const paginas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/paginas' }),
  schema: z.object({
    titulo: z.string(),
    descripcion: z.string().min(40),
    /** Pulso: versos entre los que se elige al azar */
    versos: z.array(z.string()).optional(),
    verso_final: z.string().optional(),
  }),
});

export const collections = { ensayos, poesia, paginas };
