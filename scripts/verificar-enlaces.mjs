// Verifica que los enlaces y recursos internos de dist/ existan (o tengan una redirección en netlify.toml).
// Uso: npm run build && npm run verificar:enlaces
// No revisa enlaces externos: eso depende de sitios ajenos y haría fallar los PR sin motivo.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';

const DIST = 'dist';
// Borradores del laboratorio: se publican tal cual, no se mantienen.
const IGNORAR_PAGINAS = [`laboratorio${sep}borradores${sep}`];

// Rutas de origen de las redirecciones (se consideran válidas)
const redirecciones = [...readFileSync('netlify.toml', 'utf8').matchAll(/from\s*=\s*"([^"]+)"/g)].map((m) =>
  decodeURIComponent(m[1]),
);
const tieneRedireccion = (ruta) =>
  redirecciones.some((r) => (r.endsWith('*') ? ruta.startsWith(r.slice(0, -1)) : r === ruta || r === ruta.replace(/\/$/, '')));

function* html(dir) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) yield* html(ruta);
    else if (nombre.endsWith('.html')) yield ruta;
  }
}

function existe(ruta) {
  const archivo = join(DIST, ruta);
  if (existsSync(archivo) && statSync(archivo).isFile()) return true;
  if (existsSync(join(archivo, 'index.html'))) return true;
  if (existsSync(archivo + '.html')) return true; // "Pretty URLs" de Netlify
  return false;
}

const errores = [];
let revisados = 0;
for (const pagina of html(DIST)) {
  const rel = relative(DIST, pagina);
  if (IGNORAR_PAGINAS.some((p) => rel.startsWith(p))) continue;
  const contenido = readFileSync(pagina, 'utf8').replace(/<script[^>]*type="application\/json"[\s\S]*?<\/script>/g, '');
  const base = '/' + relative(DIST, dirname(pagina)).split(sep).join('/');
  for (const [, valor] of contenido.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|javascript:|#|\/\/)/i.test(valor)) continue;
    const sinAncla = valor.split('#')[0].split('?')[0];
    if (!sinAncla) continue;
    const ruta = decodeURIComponent(new URL(sinAncla, `https://x${base.endsWith('/') ? base : base + '/'}`).pathname);
    revisados++;
    if (!existe(ruta) && !tieneRedireccion(ruta)) errores.push(`${rel}: ${valor}`);
  }
}

if (errores.length) {
  console.error(`✗ ${errores.length} enlaces internos rotos (de ${revisados}):`);
  for (const e of errores) console.error('  ' + e);
  process.exit(1);
}
console.log(`✓ ${revisados} enlaces y recursos internos verificados, ninguno roto.`);
