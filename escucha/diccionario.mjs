/** Escribe escucha/diccionario.json, la lista completa de formas para revisar a ojo. `npm run escucha:diccionario` */
import { writeFileSync } from 'node:fs';
import { paraRevisar } from './morfologia.mjs';

const { version, familias } = paraRevisar();
writeFileSync(new URL('./diccionario.json', import.meta.url), `{\n"version": ${JSON.stringify(version)},\n"familias": [\n${familias.map((f) => JSON.stringify(f)).join(',\n')}\n]\n}\n`);
