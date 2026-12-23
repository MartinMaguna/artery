import type { CollectionEntry } from 'astro:content';

type Territorio = CollectionEntry<'territorios'>['data'];

/** El patrón de un territorio como código de Strudel, para leerlo o abrirlo en su editor. */
export function codigoStrudel(t: Territorio) {
  const { patron: p } = t;
  const capas = [
    `s("${p.grave}").gain(.26)`,
    p.caja && `s("${p.caja}").gain(.16)`,
    p.metal && `s("${p.metal}").gain(.09)`,
    p.bajo && `note("${p.bajo}").s("sine").gain(.09)`,
    p.melodia && `note("${p.melodia}").s("triangle").gain(.065)`,
  ].filter(Boolean);
  return `// ${t.nombre} · ${t.genero}\n// Boceto original de ARTERIA, no es una transcripción\nsetcps(${t.bpm} / 60 / ${parseInt(t.compas)})\nstack(\n  ${capas.join(',\n  ')}\n)`;
}

/** Dirección que abre el código en strudel.cc */
export const enlaceStrudel = (codigo: string) => `https://strudel.cc/#${encodeURIComponent(Buffer.from(codigo, 'utf8').toString('base64'))}`;
