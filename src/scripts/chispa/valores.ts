/** Valores del panel de experimentación: todos van de 0 a 1 salvo las especies (0 a 2, veces la cantidad normal). */
export const ESPECIES_AJUSTE = { fish: 'Peces', jellyfish: 'Medusas', noctiluca: 'Noctilucas', mushroom: 'Hongos', plants: 'Corales y plantas', butterfly: 'Mariposas', alebrije: 'Alebrijes' } as const;
export type Especie = keyof typeof ESPECIES_AJUSTE;
export interface Valores {
  transparency: number;
  trailPersistence: number;
  bioluminescence: number;
  chromaticDispersion: number;
  organismDensity: number;
  organismSpeed: number;
  bodyInfluence: number;
  renderQuality: number;
  species: Record<Especie, number>;
}
export const INICIALES: Valores = {
  transparency: 0.62,
  trailPersistence: 0.76,
  bioluminescence: 0.65,
  chromaticDispersion: 0.55,
  organismDensity: 0.45,
  organismSpeed: 0.25,
  bodyInfluence: 0.6,
  renderQuality: 0.75,
  species: { fish: 1, jellyfish: 1, noctiluca: 1, mushroom: 1, plants: 1, butterfly: 1, alebrije: 1 },
};
const tope = (v: unknown, si: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : si);
/** Lee una configuración importada: ignora lo que no conoce y corrige lo que se pasa de rango. */
export function leer(json: unknown): Valores {
  if (typeof json !== 'object' || !json || Array.isArray(json)) throw new Error('No es una configuración');
  const o = json as Record<string, unknown>, esp = (o.species ?? {}) as Record<string, unknown>;
  const nuevo = structuredClone(INICIALES);
  let conocidos = 0;
  for (const k of Object.keys(INICIALES) as (keyof Valores)[]) {
    if (k === 'species' || !(k in o)) continue;
    nuevo[k] = tope(o[k], INICIALES[k], 1);
    conocidos++;
  }
  for (const k of Object.keys(nuevo.species) as Especie[]) if (k in esp) { nuevo.species[k] = tope(esp[k], 1, 2); conocidos++; }
  if (!conocidos) throw new Error('No tiene valores de esta obra');
  return nuevo;
}
