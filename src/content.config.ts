// Colecciones de contenido de ARTERIA.
// Todo lo editorial vive en src/content/ y se edita desde el CMS (public/admin/config.yml).
// Si cambia un campo acá, cambiarlo también en config.yml.
// Los esquemas validan cada archivo en el build: si falta un campo obligatorio
// (por ejemplo, el texto alternativo de una imagen), el build falla y avisa.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** El CMS puede guardar un campo opcional vacío como "" o null: se trata como ausente. */
const vacioAusente = (v: unknown) => (v === '' || v === null ? undefined : v);
const opcional = <T extends z.ZodTypeAny>(esquema: T) => z.preprocess(vacioAusente, esquema.optional());
const lista = <T extends z.ZodTypeAny>(item: T) => z.preprocess((v) => v ?? [], z.array(item));

const estado = z.enum(['borrador', 'publicado']).default('publicado');

/** Obra p5 asociada a una pieza: se monta en el contenedor con ese id. */
const visual = z.object({
  /** id del contenedor que busca el sketch */
  contenedor: z.string(),
  /** sketch de la portada a pantalla completa de la pieza (en public/) */
  sketch: opcional(z.string()),
  /** descripción textual de lo que muestra la obra (para lectores de pantalla) */
  descripcion: z.string().min(10),
});

const hito = z
  .object({
    fecha: z.string(),
    titulo: z.string(),
    subtitulo: opcional(z.string()),
    texto: opcional(z.string()),
    imagen: opcional(z.string()),
    alt: opcional(z.string()),
  })
  .refine((h) => !h.imagen || (h.alt ?? '').trim().length > 0, {
    message: 'Cada imagen de la línea de tiempo necesita su texto alternativo (alt).',
  });

const ensayos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/ensayos' }),
  schema: z.object({
    titulo: z.string(),
    /** texto de la tarjeta y descripción para buscadores */
    resumen: z.string().min(40),
    fecha: opcional(z.coerce.date()),
    autoria: opcional(z.string()),
    orden: z.number().default(100),
    estado,
    visual: opcional(visual),
    linea_tiempo: opcional(
      z.object({
        titulo: z.string().default('Línea de tiempo'),
        hitos: lista(hito),
      }),
    ),
    categorias: opcional(z.array(z.object({ nombre: z.string(), descripcion: z.string() }))),
    referencias: lista(z.string()),
  }),
});

const poesia = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/poesia' }),
  schema: z.object({
    titulo: z.string(),
    resumen: opcional(z.string()),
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
    versos: opcional(z.array(z.string())),
    verso_final: opcional(z.string()),
  }),
});

export const collections = { ensayos, poesia, paginas };
