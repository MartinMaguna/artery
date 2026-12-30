/**
 * Qué no entra. Criterio conservador: ante la duda, no se muestra. Mira la publicación entera, no solo el verso.
 * Lo que se escape lo retira la persona que modera (panel) o quien lo escribió (borrándolo o con #fueradelpoema).
 */
import { clave } from './morfologia.mjs';

/** Etiquetas de Bluesky (propias o del servicio de moderación) que dejan afuera una publicación o una cuenta */
const ETIQUETAS = new Set(['porn', 'sexual', 'nudity', 'sexual-figurative', 'graphic-media', 'gore', 'self-harm', 'sensitive', 'extremist', 'intolerant', 'threat', 'rude', 'illicit', 'security', 'unsafe-link', 'impersonation', 'misinformation', 'scam', 'engagement-farming', 'spam', 'rumor', 'misleading', 'inauthentic', 'bot']);
export const etiquetaExcluye = (labels) => (labels ?? []).some((l) => !l.neg && (l.val?.startsWith('!') || ETIQUETAS.has(l.val)));

const raices = (s) => s.trim().split(/\s+/).join('|');
/** Comienzos de palabra y palabras completas (sin tildes) */
const COMIENZOS = new RegExp(`(?<![\\p{L}])(?:${raices(`
  suicid violador violacion violaron pederast pedofil abusador asesin femicid feminicid ahorcar degoll decapit tortura
  desaparecid terroris masacr genocid extermin holocaust nazi porn follar follad culiar masturb onlyfans
  negrat moromierda judiad retrasad mogolic subnormal sudaca hijoput hijueput malparid gonorrea
`)})`, 'u');
const COMPLETAS = new RegExp(`(?<![\\p{L}])(?:${raices(`
  matar mataron maten matenlos cogerte mamada verga pene vagina orgasmo nudes tetas culo puta puto putas putos zorra zorras
  marica maricon maricones trolo travelo pelotudo pelotuda forro hdp
`)})(?![\\p{L}])`, 'u');
const PRIVADO = /(?:\+?\d[\s.-]?){7,}|\b[\w.+-]+@[\w-]+\.\w{2,}|\b(?:dni|cedula|pasaporte|cbu|iban)\b|\bcalle\s+[\p{L}\s]+\d{2,}/iu;
const PROMOCION = /\b(?:oferta|descuento|cupon|sorteo|envio gratis|compra(?:lo)? (?:ya|aqui)|link en (?:mi )?bio|suscribite|suscribete|horoscopo|% (?:off|dto))\b|\d\s?%\s?(?:off|dto)/iu;

/**
 * Nombre y apellido de alguien (dos palabras seguidas con mayúscula, que no abren la oración): sacado de contexto,
 * un verso no tiene por qué hablar de una persona concreta. También deja afuera titulares y nombres de lugares.
 */
export const nombraAAlguien = (verso) => /\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+/u.test(verso);

/** Motivo por el que una publicación no entra, o null */
export function motivo(texto) {
  const k = clave(texto);
  if (COMIENZOS.test(k) || COMPLETAS.test(k)) return 'lenguaje';
  if (PRIVADO.test(k)) return 'datos personales';
  if (PROMOCION.test(k)) return 'promoción';
  if ((texto.match(/[#＃][\p{L}\p{N}_]+/gu) ?? []).length > 5) return 'demasiados hashtags';
  const letras = texto.match(/\p{L}/gu) ?? [];
  if (letras.length > 30 && letras.filter((c) => /\p{Lu}/u.test(c)).length > letras.length * 0.7) return 'todo en mayúsculas';
  return null;
}
