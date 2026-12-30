/** Lectura de una publicación: idioma, coincidencias y recorte del verso. Sin red y sin modelos: todo es comprobable. */
import { DICCIONARIO, clave } from './morfologia.mjs';
import { CONFIG } from './config.mjs';

const PALABRA = /[\p{L}\p{M}]+(?:[’'][\p{L}\p{M}]+)*/gu;
const AJENO = /https?:\/\/\S+|www\.\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|uy|ar|es|mx|cl|co|pe|ly|social|info|gob|edu|tv|me|io)\b(?:\/\S*)?|[@#＠＃][\p{L}\p{N}_.\-·]+|\S+@\S+\.\S+/giu;

// Palabras funcionales por idioma, solo las que distinguen (la ñ y las tildes cuentan)
const L = (s) => new Set(s.split(' '));
const MARCAS = {
  es: L('el los las una unos unas y del al pero muy más también está están qué cómo cuando porque hay esto ese esa eso estos con sin por para como su sus se lo le les nos mi ya es son fue ser hasta desde donde quien nada todo hoy así aquí ahí entre sobre cada otra otro ni o que de la en un no si me te'),
  pt: L('não uma umas uns você vocês são está também mas muito isso isto esse essa com sem por para como seu sua seus suas os as ao aos à às do da dos das no na nos nas pelo pela em um é foi ser até quem tudo hoje aqui já mais ou e que de o a se me te eu ele ela meu minha'),
  it: L('il lo gli le una uno e ma molto più anche è sono che di del della dei delle nel nella con senza per come suo sua non si mi ti questo questa quello perché ho hai ha cosa tutto oggi qui già da la in un'),
  ca: L('el els les una uns i però molt més també és són que de del dels amb sense per com seu seva no es em et això aquest aquesta quan perquè hi ha tot avui aquí ja la en un al als'),
  gl: L('o os as unha uns e pero moi máis tamén é son que de do da dos das no na nos nas con sen por para como seu súa non se me te isto ese esa cando porque hai todo hoxe aquí xa a en un ao'),
  fr: L('le les une des et mais très plus aussi est sont que de du avec sans pour par comme son sa ses ne pas se me te ce cette quand parce tout ici déjà la en un au aux je il elle'),
  en: L('the a and but very more also is are that of with without for by as his her not this these when because all here already in an to it you i'),
};

/** ¿Está en español? Con la marca «es» alcanza con que ningún otro idioma gane; sin ella hace falta más evidencia. */
export function esEspanol(texto, langs) {
  const palabras = (texto.replace(AJENO, ' ').toLowerCase().normalize('NFC').match(PALABRA) ?? []);
  const cuenta = {};
  for (const [id, set] of Object.entries(MARCAS)) cuenta[id] = palabras.reduce((n, p) => n + (set.has(p) ? 1 : 0), 0);
  const otros = Math.max(...Object.entries(cuenta).filter(([id]) => id !== 'es').map(([, n]) => n));
  const declarado = (langs ?? []).some((l) => /^es\b/i.test(l));
  if (/[ãõ]|ç|\b(não|você|uma)\b/i.test(texto) && !/ñ|¿|¡/.test(texto)) return false;
  return declarado ? cuenta.es >= otros && (cuenta.es > 0 || palabras.length < 5) : !langs?.length && cuenta.es >= 4 && cuenta.es > otros;
}

/** Coincidencias de palabra completa. Posiciones respecto del texto original. No mira URL, menciones ni hashtags. */
export function coincidencias(texto, niveles = CONFIG.niveles) {
  const tapado = texto.replace(AJENO, (s) => ' '.repeat(s.length));
  const lista = [];
  for (const m of tapado.matchAll(PALABRA)) {
    const palabra = m[0], x = DICCIONARIO.get(clave(palabra));
    if (!x || !niveles.includes(x.nivel)) continue;
    // Pegada a una cifra o a un guion bajo es parte de otra cosa (un usuario, un código)
    if (/[\p{N}_]/u.test(tapado[m.index - 1] ?? '') || /[\p{N}_]/u.test(tapado[m.index + palabra.length] ?? '')) continue;
    if (x.tilde && palabra.normalize('NFC').toLowerCase() === clave(palabra)) continue;
    if (x.minuscula && /^\p{Lu}/u.test(palabra)) continue;
    lista.push({ familia: x.familia, nivel: x.nivel, forma: palabra, regla: x.regla, inicio: m.index, fin: m.index + palabra.length });
  }
  return lista;
}

/** Tramos continuos entre saltos de línea, enlaces, menciones y hashtags; después, oraciones. */
function oraciones(texto) {
  const cortes = [];
  for (const m of texto.matchAll(AJENO)) cortes.push([m.index, m.index + m[0].length]);
  for (const m of texto.matchAll(/\s*\n\s*/g)) cortes.push([m.index, m.index + m[0].length]);
  cortes.sort((a, b) => a[0] - b[0]);
  const tramos = [];
  let desde = 0;
  for (const [a, b] of [...cortes, [texto.length, texto.length]]) {
    if (a > desde) tramos.push([desde, a]);
    desde = Math.max(desde, b);
  }
  return tramos.map(([a, b]) => {
    const partes = [];
    let i = a;
    for (const m of texto.slice(a, b).matchAll(/(?:[.!?…]+["»”')\]]*)(?=\s|$)/g)) { const f = a + m.index + m[0].length; partes.push([i, f]); i = f; }
    if (i < b) partes.push([i, b]);
    return partes;
  });
}

const contar = (s) => (s.match(PALABRA) ?? []).length;
const COLGADAS = L('a al con de del desde el en entre hacia hasta la las lo los mi o para pero por que se sin sobre su sus tu un una unas unos y e ni como si le les');
/** Quita de las puntas blancos, emojis y signos sueltos; y al final, las palabras que quedaron esperando a la siguiente. */
function recortarPuntas(texto, a, b, fin) {
  a += /^(?:[\s\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D|•·*,;:→>)\]]|[-–—]+\s)*/u.exec(texto.slice(a, b))[0].length;
  for (;;) {
    b -= /(?:[\s\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D|•·*→\-–—,;:([¿¡])*$/u.exec(texto.slice(a, b))[0].length;
    const m = /(?:^|\s)[("«“]?([\p{L}\p{M}]+)$/u.exec(texto.slice(a, b));
    if (!m || !COLGADAS.has(m[1].toLowerCase()) || b - m[1].length < fin) return [a, b];
    b -= m[1].length;
  }
}
/** Un paréntesis o una comilla que se abre y no se cierra (o al revés) deja el verso rengo */
const rengo = (s) => (s.match(/\(/g) ?? []).length !== (s.match(/\)/g) ?? []).length || (s.match(/[«“]/g) ?? []).length !== (s.match(/[»”]/g) ?? []).length || (s.match(/"/g) ?? []).length % 2 === 1;

/**
 * Verso: tramo literal y continuo. La oración de la palabra, si tiene entre 5 y 20 palabras; si es más larga, una
 * ventana que prefiere empezar y terminar en una pausa; si es más corta, se suma la oración vecina del mismo renglón.
 */
export function recortar(texto, inicio, fin) {
  const { minimo, ideal, maximo } = CONFIG;
  for (const partes of oraciones(texto)) {
    const k = partes.findIndex(([a, b]) => inicio >= a && fin <= b);
    if (k < 0) continue;
    let [a, b] = partes[k];
    for (let d = 1; contar(texto.slice(a, b)) < ideal && d <= 2; d++) {
      const sig = partes[k + d], ant = partes[k - d];
      if (sig && contar(texto.slice(a, sig[1])) <= maximo) b = sig[1];
      else if (ant && contar(texto.slice(ant[0], b)) <= maximo) a = ant[0];
    }
    if (contar(texto.slice(a, b)) > maximo) {
      const ps = [...texto.slice(a, b).matchAll(PALABRA)].map((m) => [a + m.index, a + m.index + m[0].length]);
      const w = ps.findIndex(([x, y]) => inicio >= x && inicio < y);
      const pausa = (i) => /[,;:—–()«»“”"]/.test(texto.slice(ps[i][1], ps[i + 1]?.[0] ?? b)); // hay pausa después de la palabra i
      let mejor = null;
      for (let i = Math.max(0, w - maximo + 1); i <= w; i++) for (let j = Math.max(w, i + ideal - 1); j < Math.min(ps.length, i + maximo); j++) {
        const abre = i === 0 || pausa(i - 1), cierra = j === ps.length - 1 || pausa(j), n = j - i + 1;
        const colgada = !cierra && MARCAS.es.has(texto.slice(...ps[j]).toLowerCase());
        const puntos = (rengo(texto.slice(ps[i][0] - (/[(«“"¿¡]/.test(texto[ps[i][0] - 1] ?? '') ? 1 : 0), ps[j][1] + 1)) ? -7 : 0) + (abre ? 6 : 0) + (cierra ? 6 : 0) - (colgada ? 5 : 0) - Math.abs(n - 13) * 0.3 - Math.abs((i + j) / 2 - w) * 0.1;
        if (!mejor || puntos > mejor[0]) mejor = [puntos, i, j];
      }
      a = ps[mejor[1]][0];
      // Conserva la puntuación que sigue a la última palabra, salvo la que abre otra cosa
      const cola = /^[.!?…»”")]*/.exec(texto.slice(ps[mejor[2]][1], ps[mejor[2] + 1]?.[0] ?? b))[0];
      b = ps[mejor[2]][1] + cola.length;
      if (/[¿¡(«“"]/.test(texto[a - 1] ?? '')) a--;
    }
    [a, b] = recortarPuntas(texto, a, b, fin);
    return a <= inicio && b >= fin && contar(texto.slice(a, b)) >= minimo ? [a, b] : null;
  }
  return null;
}

/** Fragmentos de una publicación: uno por recorte distinto, cada uno con todas sus coincidencias. */
export function fragmentos(texto) {
  const lista = [], todas = coincidencias(texto);
  for (const c of todas) {
    if (lista.some((f) => c.inicio >= f.a && c.fin <= f.b)) continue;
    const r = recortar(texto, c.inicio, c.fin);
    if (r && !lista.some((f) => r[0] < f.b && r[1] > f.a)) lista.push({ a: r[0], b: r[1] });
  }
  return lista.map(({ a, b }) => ({
    a, b, texto: texto.slice(a, b),
    halladas: todas.filter((c) => c.inicio >= a && c.fin <= b).map((c) => ({ ...c, inicio: c.inicio - a, fin: c.fin - a })),
  }));
}
