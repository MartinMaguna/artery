/**
 * Familias léxicas: despliega escucha/lexico.json en un diccionario explícito de formas.
 * No trunca ni busca raíces: solo vale lo que está en el diccionario (escucha/diccionario.json, para revisar a ojo).
 */
import lexico from './lexico.json' with { type: 'json' };

export const VERSION = lexico.version;
const TILDES = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' };
/** Clave de comparación: minúsculas y sin tildes. La ñ se conserva. */
export const clave = (s) => s.normalize('NFC').toLowerCase().replace(/[áéíóúü]/g, (c) => TILDES[c]);
export const idFamilia = (etiqueta) => clave(etiqueta).replace(/ñ/g, 'n');

const plural = (p) => {
  if (/[aeiouéáó]$/.test(p)) return p + 's';
  if (/ía$/.test(p)) return p + 's';
  if (p.endsWith('z')) return p.slice(0, -1) + 'ces';
  const aguda = /([áéíóú])(n|s)$/.exec(p);
  return aguda ? p.slice(0, -2) + TILDES[aguda[1]] + aguda[2] + 'es' : p + 'es';
};

/** Conjugación completa, con voseo. `tonica` = raíz cuando lleva el acento (desuell-). */
export function conjugar(inf, tonica) {
  const raiz = inf.slice(0, -2), t = tonica ?? raiz, ar = inf.endsWith('ar');
  const suave = (r) => (ar ? r.replace(/z$/, 'c').replace(/c$/, (c) => (/z$/.test(r) ? c : 'qu')).replace(/g$/, 'gu') : r);
  const con = (r, fin) => fin.split(' ').map((f) => r + f);
  const futuro = con(inf, 'é ás á emos éis án ía ías íamos íais ían');
  const participio = con(raiz, ar ? 'ado ada ados adas' : 'ido ida idos idas');
  const formas = ar
    ? [inf, ...con(t, 'o as a an'), ...con(raiz, 'ás amos áis é aste ó asteis aron aba abas ábamos abais aban ara aras áramos arais aran ase ases ásemos aseis asen ad á ando').filter((f) => f !== raiz + 'é'),
        suave(raiz) + 'é', ...con(suave(t), 'e es en'), ...con(suave(raiz), 'emos éis és')]
    : [inf, ...con(t, 'o es e en a as an'), ...con(raiz, 'ís imos í iste ió isteis ieron ía ías íamos íais ían iera ieras iéramos ierais ieran iese ieses iésemos ieseis iesen id iendo amos áis')];
  // Pronombres pegados: metabolizarlo, desmembrándose
  const pron = 'se lo la los las me te nos'.split(' ');
  const gerundio = raiz + (ar ? 'ándo' : 'iéndo');
  return [...formas, ...futuro, ...participio, ...pron.flatMap((p) => [inf + p, gerundio + p])];
}

export function desplegar(regla) {
  const [tipo, base, extra] = regla.split(':');
  if (base === undefined) return [regla];
  if (tipo === 'a') return ['o', 'a', 'os', 'as'].map((f) => base + f);
  if (tipo === 'n') return [base, plural(base)];
  if (tipo === 'v') return conjugar(base, extra);
  if (tipo === 'm') return [base + 'mente'];
  throw new Error(`Regla desconocida: ${regla}`);
}

export const FAMILIAS = lexico.familias.map((f, i) => {
  const etiqueta = f.e, id = idFamilia(etiqueta), vistas = new Set([clave(etiqueta)]);
  const fuera = new Set((f.fuera ?? []).map(clave));
  const nivel = (reglas) => reglas.flatMap((regla) => desplegar(regla).map((forma) => ({ forma, regla }))).filter(({ forma }) => {
    const k = clave(forma);
    if (vistas.has(k) || fuera.has(k)) return false;
    vistas.add(k);
    return true;
  });
  return { id, etiqueta, posicion: i, flexivas: nivel(f.f), derivativas: nivel(f.d), dudosas: f.dudosas ?? [], tilde: (f.tilde ?? []).map(clave), minuscula: (f.minuscula ?? []).map(clave) };
});

/** clave → { familia, nivel: 'e'|'f'|'d', forma, regla }. Si una forma fuera de dos familias, manda la primera del vocabulario. */
export const DICCIONARIO = new Map();
for (const f of FAMILIAS) {
  const sumar = (forma, nivel, regla) => {
    const k = clave(forma);
    if (!DICCIONARIO.has(k)) DICCIONARIO.set(k, { familia: f.id, nivel, forma: forma.toLowerCase(), regla, tilde: f.tilde.includes(k), minuscula: f.minuscula.includes(k) });
  };
  sumar(f.etiqueta, 'e', 'original');
  f.flexivas.forEach((x) => sumar(x.forma, 'f', x.regla));
  f.derivativas.forEach((x) => sumar(x.forma, 'd', x.regla));
}

/** El diccionario completo, legible: lo escribe `npm run escucha:diccionario`. */
export const paraRevisar = () => ({
  version: VERSION,
  familias: FAMILIAS.map((f) => ({ id: f.id, etiqueta: f.etiqueta, flexivas: f.flexivas.map((x) => x.forma), derivativas: f.derivativas.map((x) => x.forma), dudosas: f.dudosas })),
});
