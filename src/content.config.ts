// Colecciones de contenido de ARTERIA.
// Todo lo editorial vive en src/content/ y se edita desde el CMS (public/admin/config.yml).
// Si cambia un campo acá, cambiarlo también en config.yml.
// Los esquemas validan cada archivo en el build: si falta un campo obligatorio
// (por ejemplo, el texto alternativo de una imagen), el build falla y avisa.
import { defineCollection, reference } from 'astro:content';
import { nombresObrasPortada } from './lib/portadas';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** El CMS puede guardar un campo opcional vacío como "" o null: se trata como ausente. */
const vacioAusente = (v: unknown) => (v === '' || v === null ? undefined : v);
const opcional = <T extends z.ZodTypeAny>(esquema: T) => z.preprocess(vacioAusente, esquema.optional());
const lista = <T extends z.ZodTypeAny>(item: T) => z.preprocess((v) => v ?? [], z.array(item));

/** borrador: no se ve. publicado: se ve y tiene su página. proximamente: solo la tarjeta, sin enlace ni página. */
const estado = z.enum(['borrador', 'publicado', 'proximamente']).default('publicado');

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
    /** texto de la tarjeta y descripción para buscadores (obligatorio salvo en «próximamente») */
    resumen: opcional(z.string().min(40)),
    /** imagen de la tarjeta, si no hay obra p5 (visual) */
    imagen: opcional(z.string()),
    alt: opcional(z.string()),
    fecha: opcional(z.coerce.date()),
    autoria: opcional(z.string()),
    /** subtítulo, debajo del título de la página */
    bajada: opcional(z.string()),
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
  })
  .refine((e) => e.estado === 'proximamente' || !!e.resumen, { message: 'El ensayo necesita un resumen (mínimo 40 caracteres).', path: ['resumen'] })
  .refine((e) => !e.imagen || (e.alt ?? '').trim().length > 0, { message: 'La imagen necesita su texto alternativo (alt).', path: ['alt'] }),
});

const poesia = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/poesia' }),
  schema: z.object({
    titulo: z.string(),
    resumen: opcional(z.string()),
    tipo: z.enum(['texto', 'interactiva', 'participativa']).default('interactiva'),
    /** URL de la obra. Vacío = la tarjeta se muestra como «Próximamente», sin enlace. */
    enlace: opcional(z.string()),
    imagen: z.string(),
    alt: z.string().min(5),
    orden: z.number().default(100),
    estado,
    /** Texto del botón de la tarjeta (por defecto «Entrar») */
    accion: opcional(z.string()),
    /*
     * Ficha de catálogo: si el archivo tiene texto (cuerpo), la obra tiene su página en /poesia/<archivo>/.
     * Estos campos son los de esa ficha; bajada, autoría y situación también se ven en la tarjeta.
     */
    bajada: opcional(z.string()),
    autoria: opcional(z.string()),
    /** Etapa de la obra, por ejemplo «Obra en desarrollo» */
    situacion: opcional(z.string()),
    epigrafe: opcional(z.string()),
    ficha: lista(z.object({ etiqueta: z.string(), valor: z.string() })),
    proxima_etapa_titulo: opcional(z.string()),
    proxima_etapa: opcional(z.string()),
    referencias: lista(z.string()),
    referencias_nota: opcional(z.string()),
  }),
});

/**
 * Obras interactivas con audio y visuales (Poéticas Transfronterizas, Poesía sin Tierra…).
 * Cada archivo genera /poesia/<ruta-del-archivo>/. El «motor» es el script de public/js/obras/
 * que dibuja la obra a partir de estos datos.
 */
const obras = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/obras' }),
  schema: z.object({
    titulo: z.string(),
    /** Nombre de la serie a la que pertenece (agrupa y ordena los poemas) */
    serie: opcional(z.string()),
    orden: z.number().default(100),
    estado,
    resumen: z.string().min(40),
    /** Ficha técnica: autoría, origen, año, lectura, visuales… */
    ficha: lista(z.object({ etiqueta: z.string(), valor: z.string() })),
    motor: z.enum(['video-intervenido', 'hydra-imagen']),
    audio: opcional(z.string()),
    audio_en_bucle: z.boolean().default(false),
    videos: lista(z.string()),
    /** bucle: un video que se repite · secuencia: uno tras otro al azar · intervalo: cambia cada N segundos */
    modo_video: z.enum(['bucle', 'secuencia', 'intervalo']).default('bucle'),
    intervalo_segundos: z.number().default(10),
    imagen: opcional(z.string()),
    /** Qué se ve y se escucha, para quien no puede verlo u oírlo */
    descripcion: z.string().min(20),
    /** Texto del poema tal como se escucha */
    transcripcion: opcional(z.string()),
    /** Código de idioma de la transcripción (es, pt…) */
    idioma: z.string().default('es'),
    traduccion: opcional(z.string()),
  }),
});

const paginas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/paginas' }),
  schema: z.object({
    titulo: z.string(),
    descripcion: z.string().min(40),
    /** Poesía sin Tierra: frase debajo del nombre del estado */
    bajada: opcional(z.string()),
    /** Pulso: nombre y bio de quien hace ARTERIA */
    nombre: opcional(z.string()),
    bio: opcional(z.string()),
  }),
});

/** Secciones del sitio: arman el menú y el recorrido de la página de inicio, en este orden. */
const secciones = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/secciones' }),
  schema: z
    .object({
      titulo: z.string(),
      /** Título con estilo propio en los encabezados ; el menú y los lectores de pantalla usan «titulo» */
      titulo_visual: opcional(z.string()),
      /** Texto de portada: se ve en el inicio y arriba de la página de la sección. Vacío = no se muestra nada */
      resumen: opcional(z.string().min(20)),
      orden: z.number().default(100),
      en_menu: z.boolean().default(true),
      en_inicio: z.boolean().default(true),
      /** Para las secciones con páginas propias (Ensayos, Poesía, Posdata, Pulso). Vacío = página automática con sus piezas. */
      ruta: opcional(z.string().regex(/^\/.*\/$/, 'La ruta empieza y termina con /, por ejemplo /ensayos/')),
      imagen: opcional(z.string()),
      alt: opcional(z.string()),
      /** Obra p5 a pantalla completa arriba de la página (ver src/lib/portadas.ts) */
      portada: opcional(z.enum(nombresObrasPortada)),
      /** Qué se ve en la obra de portada, para lectores de pantalla */
      portada_descripcion: opcional(z.string()),
      estado,
    })
    .refine((s) => !s.imagen || (s.alt ?? '').trim().length > 0, {
      message: 'La imagen de la sección necesita su texto alternativo (alt).',
    })
    .refine((s) => !s.portada || (s.portada_descripcion ?? '').trim().length >= 20, {
      message: 'La obra de portada necesita su descripción (al menos 20 caracteres).',
    }),
});

/** Piezas de las secciones creadas desde el gestor (por ejemplo, Música). */
const piezas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/piezas' }),
  schema: z
    .object({
      titulo: z.string(),
      seccion: reference('secciones'),
      /** Artista (opcional): la pieza entra en su lista de reproducción */
      artista: opcional(reference('artistas')),
      /** Álbum (opcional): agrupa los temas en la página del artista */
      album: opcional(reference('albumes')),
      /** Obligatorio salvo en «próximamente» */
      resumen: opcional(z.string().min(20)),
      fecha: opcional(z.coerce.date()),
      orden: z.number().default(100),
      imagen: opcional(z.string()),
      alt: opcional(z.string()),
      /** Archivo de audio (en public/) */
      audio: opcional(z.string()),
      /** Duración del audio, por ejemplo 4:04 (se ve en la lista de temas) */
      duracion: opcional(z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, 'Escribí la duración como 4:04')),
      /** Archivo de video (en public/) */
      video: opcional(z.string()),
      /** Transcripción o letra del audio o video */
      transcripcion: opcional(z.string()),
      /** Enlace externo (Bandcamp, YouTube, otro sitio) */
      enlace: opcional(z.string().url()),
      enlace_texto: opcional(z.string()),
      /** Contrapikado: fotogramas que la obra interviene. Solo de dominio público o con autorización. */
      fotogramas: lista(z.object({ imagen: z.string(), alt: z.string().min(10), pelicula: z.string(), credito: z.string(), enlace: opcional(z.string().url()) })),
      estado,
    })
    .refine((p) => p.estado === 'proximamente' || !!p.resumen, { message: 'La pieza necesita un resumen (mínimo 20 caracteres).', path: ['resumen'] })
    .refine((p) => !p.imagen || (p.alt ?? '').trim().length > 0, {
      message: 'La imagen de la pieza necesita su texto alternativo (alt).',
    }),
});

/** Artistas de una sección (por ejemplo, Música): cada uno tiene su página con la lista de reproducción. */
const artistas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/artistas' }),
  schema: z
    .object({
      nombre: z.string(),
      seccion: reference('secciones'),
      /** Texto breve sobre el artista */
      bio: opcional(z.string()),
      imagen: opcional(z.string()),
      alt: opcional(z.string()),
      orden: z.number().default(100),
      estado,
    })
    .refine((a) => !a.imagen || (a.alt ?? '').trim().length > 0, {
      message: 'La imagen del artista necesita su texto alternativo (alt).',
    }),
});

/** Álbumes de un artista. Sus temas son las piezas que lo eligen; sin temas se muestra como «Próximamente». */
const albumes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/albumes' }),
  schema: z
    .object({
      titulo: z.string(),
      artista: reference('artistas'),
      descripcion: opcional(z.string()),
      imagen: opcional(z.string()),
      alt: opcional(z.string()),
      enlace: opcional(z.string()),
      enlace_texto: opcional(z.string()),
      orden: z.number().default(100),
      estado,
    })
    .refine((a) => !a.imagen || (a.alt ?? '').trim().length > 0, {
      message: 'La imagen del álbum necesita su texto alternativo (alt).',
    }),
});

/** «Poesía sin Tierra»: un territorio por estado de Brasil, con su voz poética. Suenan solo lecturas grabadas. */
const territorios = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/territorios' }),
  schema: z.object({
    nombre: z.string(),
    /** Sigla del estado: lo une con el mapa */
    uf: z.string().regex(/^[A-Z]{2}$/),
    region: z.string(),
    orden: z.number().default(100),
    estado,
    poeta: z.string(),
    /** A: vínculo directo con el MST · B: cultural o político · C: afinidad, provisional */
    vinculo: z.enum(['A', 'B', 'C']),
    vinculo_texto: z.string(),
    obra: opcional(z.string()),
    fuentes_poesia: lista(z.string().url()),
    /** Obras de ARTERIA con la lectura del poema: suena su audio */
    lecturas: lista(reference('obras')),
    /** Versos: solo de dominio público o con autorización */
    versos_titulo: opcional(z.string()),
    versos: opcional(z.string()),
    versos_credito: opcional(z.string()),
    versos_enlace: opcional(z.string().url()),
    /** Lectura grabada de los versos. Sin ella, el poema se lee en la ficha. */
    versos_audio: opcional(z.string()),
  })
  .refine((t) => !t.versos || !!t.versos_credito, { message: 'Los versos necesitan su crédito (edición y permiso o dominio público).', path: ['versos_credito'] }),
});

/** «Intersticios»: una palabra por archivo. El mapa se calcula aparte con scripts/intersticios.mjs (ver docs/intersticios.md). */
const corpus = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/corpus' }),
  schema: z
    .object({
      /** Identidad de la palabra: no cambia nunca */
      id: z.string().regex(/^intersticios-\d{4}$/),
      /** Tal como la escribió el autor */
      palabra_original: z.string().min(1),
      /** Forma corregida, si el autor la aprueba. Vacío = se ve la original. */
      palabra: opcional(z.string()),
      orden: z.number(),
      estado: z.enum(['publicada', 'retirada']).default('publicada'),
      definicion: opcional(z.string()),
      definicion_estado: z.enum(['pendiente', 'borrador', 'aprobada']).default('pendiente'),
      definicion_fuente: opcional(z.string()),
      fragmento: opcional(z.string()),
      fragmento_estado: z.enum(['pendiente', 'borrador', 'aprobado']).default('pendiente'),
      fragmento_autoria: opcional(z.string()),
      fragmento_referencia: opcional(z.string()),
    })
    .refine((p) => p.definicion_estado !== 'aprobada' || (!!p.definicion && !!p.definicion_fuente), { message: 'Una definición aprobada necesita su texto y su fuente.', path: ['definicion'] })
    .refine((p) => p.fragmento_estado !== 'aprobado' || (!!p.fragmento && !!p.fragmento_autoria), { message: 'Un fragmento aprobado necesita su texto y su autoría.', path: ['fragmento'] }),
});

export const collections = { ensayos, poesia, obras, paginas, secciones, piezas, artistas, albumes, territorios, corpus };
