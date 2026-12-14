// Revisión de accesibilidad con axe (WCAG 2.2 AA) sobre el sitio servido en local.
// Falla si hay violaciones. Lo que axe no puede decidir solo (por ejemplo, texto sobre un canvas animado)
// se lista como "para revisar a mano" y no hace fallar el control.
//
// Uso (con `npm run build` y `npm run preview` corriendo):
//   npm i --no-save puppeteer@24 axe-core@4.11 && node scripts/accesibilidad.cjs
const fs = require('node:fs');
const path = require('node:path');
const puppeteer = require('puppeteer');

const BASE = process.env.SITIO ?? 'http://localhost:4321';
const { paginas } = JSON.parse(fs.readFileSync(path.join(__dirname, 'paginas.json'), 'utf8'));
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

(async () => {
  const navegador = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  let violaciones = 0;
  for (const ruta of paginas) {
    const pagina = await navegador.newPage();
    await pagina.setViewport({ width: 1280, height: 1024 });
    const errores = [];
    pagina.on('pageerror', (e) => errores.push(e.message));
    await pagina.goto(BASE + ruta, { waitUntil: 'load', timeout: 60000 });
    await new Promise((r) => setTimeout(r, 3000)); // obras, fuentes y datos de Firestore
    await pagina.evaluate(axe);
    const r = await pagina.evaluate((etiquetas) => axe.run(document, { runOnly: etiquetas }), ETIQUETAS);
    const lineas = [];
    for (const v of r.violations) {
      for (const n of v.nodes) lineas.push(`  ✗ ${v.id}: ${n.target.join(' ')}\n      ${n.failureSummary?.split('\n').slice(1).join(' ').trim()}`);
    }
    const revisar = r.incomplete.reduce((t, v) => t + v.nodes.length, 0);
    violaciones += lineas.length;
    console.log(`${lineas.length ? '✗' : '✓'} ${ruta}${revisar ? `  (${revisar} para revisar a mano)` : ''}`);
    if (lineas.length) console.log(lineas.join('\n'));
    if (errores.length) console.log(`  ! errores de JavaScript: ${errores.join(' | ')}`);
    await pagina.close();
  }
  await navegador.close();
  if (violaciones) {
    console.error(`\n${violaciones} problemas de accesibilidad.`);
    process.exit(1);
  }
  console.log(`\nSin violaciones en ${paginas.length} páginas.`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
