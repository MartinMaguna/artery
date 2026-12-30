/** Jardín Insular: la regla del poema (una línea por cifra de la fecha) y la energía del jardín. Sin dependencias del navegador. */

/** Fechas como AAAA-MM-DD, siempre en hora de Uruguay: la misma regla para todo el mundo. */
export const hoy = (ahora = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Montevideo' }).format(ahora);

const DIA = 86_400_000;
const aMs = (f: string) => Date.parse(`${f}T00:00:00Z`);
export const sumarDias = (f: string, n: number) => new Date(aMs(f) + n * DIA).toISOString().slice(0, 10);

/** 2026-12-30 → 30-12-2026 */
export const comoSeLee = (f: string) => f.split('-').reverse().join('-');

/** 2026-12-30 → [3, 0, 1, 2, 2, 0, 2, 6]: cuántas palabras lleva cada línea */
export const medida = (f: string) => [...comoSeLee(f)].filter((c) => c !== '-').map(Number);

/** Palabras de un verso: grupos separados por espacios que tengan al menos una letra o un número */
export const palabras = (verso: string) => verso.trim().split(/\s+/).filter((p) => /[\p{L}\p{N}]/u.test(p)).length;

export type Poema = { fecha: string; versos: string[] };

export const cumple = (p: Poema) => {
  const m = medida(p.fecha);
  return p.versos.length === m.length && m.every((n, i) => palabras(p.versos[i]) === n);
};

/**
 * Energía de 0 (marchito) a 1 (espléndido). Cada poema acerca el jardín a su plenitud; cada día sin poema le quita una cuarta parte.
 * El día en curso no resta: todavía hay tiempo de escribir.
 */
export function energia(poemas: Poema[], dia: string) {
  const fechas = new Set(poemas.map((p) => p.fecha));
  let e = 0;
  if (!fechas.size) return e;
  for (let f = [...fechas].sort()[0]; f <= dia; f = sumarDias(f, 1)) {
    if (fechas.has(f)) e += (1 - e) * 0.35;
    else if (f !== dia) e *= 0.75;
  }
  return e;
}

export function estadoDelJardin(e: number) {
  if (e < 0.08) return { nombre: 'Marchito', texto: 'Los tallos están doblados y las hojas, secas.' };
  if (e < 0.33) return { nombre: 'Sediento', texto: 'Queda poco verde y las hojas cuelgan.' };
  if (e < 0.55) return { nombre: 'Con brotes', texto: 'Los tallos empiezan a levantarse y asoma el verde.' };
  if (e < 0.8) return { nombre: 'Verde', texto: 'Las plantas están erguidas y se abren las primeras flores.' };
  if (e < 0.92) return { nombre: 'Frondoso', texto: 'Las ramas están llenas y hay flores abiertas.' };
  return { nombre: 'Espléndido', texto: 'Todo está verde, abierto y en flor.' };
}
