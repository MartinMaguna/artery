const puppeteer = require('puppeteer');
const fs = require('fs');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  for (const r of ['/', '/ensayos/literatura-electronica/', '/poesia/poesia-sin-tierra/gosto-gozo-e-fervor/']) {
    const p = await b.newPage();
    await p.setViewport({ width: 1280, height: 1024 });
    await p.goto('http://localhost:4321' + r, { waitUntil: 'load' });
    await new Promise((s) => setTimeout(s, 3000));
    await p.evaluate(axe);
    const res = await p.evaluate(async () => {
      const r = await axe.run(document, { runOnly: ['color-contrast'] });
      return r.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ') + ' | ' + JSON.stringify(n.any[0]?.data)));
    });
    console.log(r, res);
    await p.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
