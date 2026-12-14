import { marked } from 'marked';

/**
 * Markdown en línea (cursivas, negritas, enlaces) para campos cortos del CMS:
 * subtítulos y textos de la línea de tiempo, referencias.
 * El contenido viene del repositorio (lo editan personas con acceso), no del público.
 */
export const enLinea = (texto?: string) => (texto ? (marked.parseInline(texto, { async: false }) as string) : '');

/** Markdown de bloque (párrafos) para textos más largos de un campo. */
export const enBloque = (texto?: string) => (texto ? (marked.parse(texto, { async: false }) as string) : '');
