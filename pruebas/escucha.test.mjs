// Pruebas de «La última vez que alguien dijo». `npm run probar:escucha`. Los textos de acá son inventados para probar y no salen de esta carpeta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateKeyPairSync, createSign } from 'node:crypto';
import { FAMILIAS, DICCIONARIO, clave, paraRevisar } from '../escucha/morfologia.mjs';
import { coincidencias, esEspanol, fragmentos } from '../escucha/texto.mjs';
import { motivo, etiquetaExcluye, nombraAAlguien } from '../escucha/moderacion.mjs';
import { Registro, diaDe, fechaDeRkey } from '../escucha/registro.mjs';
import { enMemoria } from '../escucha/almacen.mjs';
import { interpretar, tanda, revisar } from '../escucha/tanda.mjs';
import { responder, senalar } from '../escucha/consultas.mjs';
import { esModeradora, panel } from '../escucha/panel.mjs';

const ORDEN = 'Abyecto,Alquimia,Aversión,Atávico,Anacrónico,Anodino,Anfibio,Aséptica,Apócrifo,Anomia,Aterciopelada,Balcanizados,Bucólica,Carmín,Conspicuos,Clivajes,Cimarronaje,Ciénagas,Cristalizadas,Desdén,Desgarbado,Desidia,Desmembrar,Desgajar,Desasosiego,Díscolo,Dislocado,Digresión,Desollar,Desafección,Dislates,Diáfana,Exhumar,Endeble,Estuario,Escaramuzas,Estulticia,Espurios,Escindido,Estertores,Esperpentos,Eclosión,Entelequia,Epifanía,Exégesis,Fulgor,Fagocitado,Filamentos,Filigrana,Fratricidio,Fortuito,Furibunda,Hendiduras,Ignominia,Imbricado,Improperios,Intersticios,Intempestivo,Inusitada,Insular,Inasible,Inefable,Indolente,Irascible,Iracundo,Insondable,Lacónico,Lacerante,Lasciva,Madriguera,Miscelánea,Metabolizar,Moléculas,Obstinado,Ominoso,Orfandad,Ostracismo,Oprobio,Performativo,Petricor,Pueriles,Plexo,Pliegues,Prerrogativas,Prístina,Probidad,Rufianes,Sedimentar,Subyugado,Subterfugios,Subrepticiamente,Zozobra,Sórdido,Supino,Tensionar,Telúricos,Tórrido,Ultrajante,Ubicua,Urdimbre,Vacuidad,Vanidad'.split(',');
const familias = (t) => coincidencias(t).map((c) => `${c.familia}:${c.nivel}`);

test('las 102 entradas conservan orden y etiqueta', () => {
  assert.equal(FAMILIAS.length, 102);
  assert.deepEqual(FAMILIAS.map((f) => f.etiqueta), ORDEN);
});

test('el diccionario publicado para revisar está al día', () => {
  assert.deepEqual(JSON.parse(readFileSync(new URL('../escucha/diccionario.json', import.meta.url))), JSON.parse(JSON.stringify(paraRevisar())), 'Correr npm run escucha:diccionario');
});

for (const f of FAMILIAS) {
  test(`familia ${f.etiqueta}: positivos y negativos`, () => {
    const formas = [[f.etiqueta, 'e'], ...f.flexivas.map((x) => [x.forma, 'f']), ...f.derivativas.map((x) => [x.forma, 'd'])];
    for (const [forma, nivel] of formas) {
      const t = `ayer dijo ${forma.toLowerCase()}, y nada más`, [c] = coincidencias(t);
      assert.ok(c, `${forma} tiene que coincidir`);
      assert.equal(c.familia, f.id);
      assert.equal(c.nivel, nivel);
      assert.equal(t.slice(c.inicio, c.fin), forma.toLowerCase());
    }
    const p = f.etiqueta.toLowerCase();
    for (const no of [`xx${p}`, `${p}xq`, `@${p}`, `#${p}`, `https://sitio.com/${p}`, `${p}.com`, `${p}_1`, `${p}3`, `hola@${p}.uy`]) assert.deepEqual(familias(`dijo ${no} ayer`), [], no);
    // Lo dudoso no se busca hasta que el artista lo apruebe
    for (const d of f.dudosas) assert.ok(!DICCIONARIO.has(clave(d.replace(/ \(.*/, ''))), d);
  });
}

test('casos del encargo y falsos amigos', () => {
  assert.deepEqual(familias('las laceraciones del brazo'), ['lacerante:d']);
  assert.deepEqual(familias('una sonrisa vanidosa'), ['vanidad:d']);
  assert.deepEqual(familias('un jarabe carminativo'), []);
  assert.deepEqual(familias('las tensiones del barrio, la tensión'), []);
  assert.deepEqual(familias('un fagocito y otro'), []);
  assert.deepEqual(familias('viajó a Pristina'), []);
  assert.deepEqual(familias('nieve pristina'), []);
  assert.deepEqual(familias('nieve prístina'), ['pristina:e']);
  assert.deepEqual(familias('nació en Ciénaga'), []);
  assert.deepEqual(familias('nació en una ciénaga'), ['cienagas:f']);
  assert.deepEqual(familias('escucho a Aterciopelados'), []);
});

test('tildes, mayúsculas y Unicode descompuesto', () => {
  assert.deepEqual(familias('PETRICOR'), ['petricor:e']);
  assert.deepEqual(familias('que exegesis'), ['exegesis:e']);
  const nfd = 'era díscolo'.normalize('NFD'), [c] = coincidencias(nfd);
  assert.equal(nfd.slice(c.inicio, c.fin).normalize('NFC'), 'díscolo');
  const t = '🌧️🌧️ qué petricor'; const [d] = coincidencias(t);
  assert.equal(t.slice(d.inicio, d.fin), 'petricor');
});

test('idioma: español sí; portugués, italiano, gallego y catalán no', () => {
  assert.ok(esEspanol('Hay una zozobra que no se me va con nada', ['es']));
  assert.ok(esEspanol('Hay una zozobra que no se me va con nada', []));
  assert.ok(!esEspanol('Hay una zozobra que no se me va con nada', ['pt']), 'manda lo declarado');
  assert.ok(!esEspanol('A vaidade não é uma coisa muito boa para você', ['es']));
  assert.ok(!esEspanol('il fulgor della notte che non ho più e anche questo', ['es']));
  assert.ok(!esEspanol('petricor', []));
});

test('el verso es un tramo literal, continuo y con la palabra adentro', () => {
  const textos = [
    'Salí al patio. Había un petricor que me devolvió la infancia entera. Después me fui.',
    'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince, y entonces la zozobra de siempre volvió a la casa, como vuelven los perros, sin avisar y con hambre de todo lo que no hubo en el invierno pasado',
    'Mirá esto https://ejemplo.com/zozobra la zozobra de esperar una carta @alguien.bsky.social ayer',
    'Qué ignominia.\nNo hay otra palabra para esto que pasa.',
  ];
  for (const t of textos) for (const f of fragmentos(t)) {
    assert.equal(t.slice(f.a, f.b), f.texto);
    assert.ok(t.includes(f.texto));
    assert.ok((f.texto.match(/[\p{L}]+/gu)).length <= 20, f.texto);
    assert.ok(f.halladas.length);
    for (const h of f.halladas) assert.equal(f.texto.slice(h.inicio, h.fin), h.forma);
    assert.ok(!/https?:|@|\n/.test(f.texto), f.texto);
  }
  assert.equal(fragmentos(textos[0])[0].texto, 'Había un petricor que me devolvió la infancia entera.');
  assert.equal(fragmentos(textos[2]).length, 1);
  assert.equal(fragmentos('Pero esto es la vanidad de https://x.com/a')[0].texto, 'Pero esto es la vanidad');
  assert.equal(fragmentos('Petricor')[0], undefined, 'una palabra sola no es un verso');
  const doble = fragmentos('entre la vanidad y la zozobra elegí el silencio');
  assert.equal(doble.length, 1, 'un recorte, dos asociaciones');
  assert.equal(doble[0].halladas.length, 2);
});

test('moderación', () => {
  assert.equal(motivo('la zozobra de esperar una carta'), null);
  assert.equal(motivo('un petricor penetrante y maternal'), null, 'no bloquea por parecido');
  for (const t of ['pensó en el suicidio con zozobra', 'llamame al 099 123 456 7 qué zozobra', 'escribime a yo@correo.com', 'sorteo: petricor en frasco']) assert.ok(motivo(t), t);
  assert.ok(etiquetaExcluye([{ val: '!no-unauthenticated' }]));
  assert.ok(etiquetaExcluye([{ val: 'porn' }]));
  assert.ok(!etiquetaExcluye([{ val: 'porn', neg: true }]));
  assert.ok(nombraAAlguien('la vanidad de Juana Pérez'));
  assert.ok(!nombraAAlguien('La vanidad de Montevideo'));
});

// ---------- Registro, tandas y API, con un Bluesky de mentira ----------
const B32 = '234567abcdefghijklmnopqrstuvwxyz';
const rkey = (ms, k = 0) => { let n = (BigInt(Math.round(ms)) * 1000n << 10n) | BigInt(k), s = ''; for (let i = 0; i < 13; i++) { s = B32[Number(n & 31n)] + s; n >>= 5n; } return s; };
const T0 = Date.parse('2026-12-20T12:00:00Z'), MIN = 6e4;
let serie = 0;
const post = (texto, ms, { did = `did:plc:persona${++serie}`, langs = ['es'], labels = [] } = {}) => ({ did, uri: `at://${did}/app.bsky.feed.post/${rkey(ms, serie % 1000)}`, cid: 'c' + serie, texto, langs, labels, ms, creada: new Date(ms).toISOString() });
const evento = (p, operation = 'create', us = p.ms * 1000) => JSON.stringify({ did: p.did, time_us: us, kind: 'commit', commit: { operation, collection: 'app.bsky.feed.post', rkey: p.uri.split('/').pop(), ...(operation !== 'delete' && { record: { $type: 'app.bsky.feed.post', createdAt: p.creada, langs: p.langs, text: p.texto } }) } });
class Red {
  constructor() { this.posts = new Map(); this.eventos = []; this.desde = 0; }
  publicar(p) { this.posts.set(p.uri, p); this.eventos.push([p.ms * 1000, evento(p)]); return p; }
  borrar(p, ms) { this.posts.delete(p.uri); this.eventos.push([ms * 1000, evento(p, 'delete', ms * 1000)]); }
  editar(p, texto, ms) { const q = { ...p, texto }; this.posts.set(p.uri, q); this.eventos.push([ms * 1000, evento(q, 'update', ms * 1000)]); }
  opciones(ahora, mas = {}) {
    return {
      ahora: () => ahora, familiasPorTanda: 0, atras: 36e5,
      leer: async ({ cursor, alRecibir }) => {
        const l = this.eventos.filter(([us]) => us >= Math.max(cursor, this.desde * 1000)).sort((a, b) => a[0] - b[0]);
        l.forEach(([, d]) => alRecibir(d));
        return { primero: this.desde > cursor / 1000 ? this.desde * 1000 : cursor, ultimo: ahora * 1000, alDia: true, eventos: l.length + 1, servidor: 0 };
      },
      consultar: async (uris) => new Map(uris.filter((u) => this.posts.has(u)).map((u) => [u, this.posts.get(u)])),
      buscar: async () => [], ...mas,
    };
  }
}
const pedir = async (a, que, q = '', ahora) => { const [c, r] = await responder(a, que, new URLSearchParams(q), ahora); assert.equal(c, 200, JSON.stringify(r)); return r; };
const vigente = async (a, id, ahora) => (await pedir(a, 'presente', '', ahora)).familias.find((f) => f.id === id).verso?.texto ?? null;

test('la más reciente reemplaza el verso; el archivo conserva las dos; repetir eventos no duplica', async () => {
  const red = new Red(), a = enMemoria();
  red.publicar(post('había una zozobra vieja en la casa', T0 - 20 * MIN));
  red.publicar(post('la gente zozobraba igual que los barcos', T0 - 10 * MIN));
  await tanda(a, red.opciones(T0));
  assert.equal(await vigente(a, 'zozobra', T0), 'la gente zozobraba igual que los barcos');
  let r = await pedir(a, 'archivo', 'familia=zozobra', T0);
  assert.equal(r.fragmentos.length, 2);
  assert.deepEqual(r.fragmentos.map((f) => f.halladas[0].tipo), ['derivativa', 'exacta']);
  // Mismo tramo otra vez (como tras un reinicio con el cursor viejo)
  const i = await a.leer('indice'); i.cursor = (T0 - 36e5) * 1000; await a.escribir('indice', i);
  await tanda(a, red.opciones(T0 + MIN));
  r = await pedir(a, 'archivo', 'familia=zozobra', T0 + MIN);
  assert.equal(r.fragmentos.length, 2);
  assert.equal((await pedir(a, 'presente', '', T0 + MIN)).familias.find((f) => f.id === 'zozobra').vivo, 2);
});

test('corte entre los días y el índice: la tanda siguiente repite sin duplicar', async () => {
  const red = new Red(), a = enMemoria();
  red.publicar(post('un petricor de otro verano, casi ajeno', T0 - 5 * MIN));
  const escribir = a.escribir;
  a.escribir = async (k, v) => { if (k === 'indice') throw new Error('corte'); return escribir.call(a, k, v); };
  await assert.rejects(tanda(a, red.opciones(T0)));
  a.escribir = escribir;
  await tanda(a, red.opciones(T0 + MIN));
  assert.equal((await pedir(a, 'archivo', '', T0 + MIN)).fragmentos.length, 1);
});

test('borrado, edición, cuenta cerrada y #fueradelpoema', async () => {
  const red = new Red(), a = enMemoria(), did = 'did:plc:unapersona';
  const vieja = red.publicar(post('una epifanía chiquita en la parada del ómnibus', T0 - 30 * MIN));
  const nueva = red.publicar(post('tuve una epifanía mirando la heladera abierta', T0 - 20 * MIN));
  const suya = red.publicar(post('el estuario se ve marrón desde la ventana', T0 - 15 * MIN, { did }));
  await tanda(a, red.opciones(T0));
  red.borrar(nueva, T0 + MIN);
  await tanda(a, red.opciones(T0 + 2 * MIN));
  assert.equal(await vigente(a, 'epifania', T0 + 2 * MIN), vieja.texto, 'vuelve el verso anterior');
  red.editar(vieja, 'una vanidad chiquita en la parada del ómnibus', T0 + 3 * MIN);
  await tanda(a, red.opciones(T0 + 4 * MIN));
  assert.equal(await vigente(a, 'epifania', T0 + 4 * MIN), null);
  assert.equal(await vigente(a, 'vanidad', T0 + 4 * MIN), 'una vanidad chiquita en la parada del ómnibus');
  assert.equal(await vigente(a, 'estuario', T0 + 4 * MIN), suya.texto);
  red.publicar(post('no quiero estar ahí #fueradelpoema', T0 + 5 * MIN, { did, langs: ['en'] }));
  red.publicar(post('otra vez el estuario, más marrón que nunca', T0 + 7 * MIN, { did }));
  await tanda(a, red.opciones(T0 + 6 * MIN));
  await tanda(a, red.opciones(T0 + 8 * MIN));
  assert.equal(await vigente(a, 'estuario', T0 + 8 * MIN), null, 'sale y no vuelve a entrar');
  assert.ok(!JSON.stringify([...a.m]).includes('unapersona'), 'no queda rastro de la cuenta, salvo su huella');
  const otra = red.publicar(post('qué ominoso el ruido de la bomba de agua', T0 + 9 * MIN));
  await tanda(a, red.opciones(T0 + 10 * MIN));
  red.eventos.push([(T0 + 11 * MIN) * 1000, JSON.stringify({ did: otra.did, kind: 'account', time_us: (T0 + 11 * MIN) * 1000, account: { active: false, status: 'deactivated' } })]);
  await tanda(a, red.opciones(T0 + 12 * MIN));
  assert.equal(await vigente(a, 'ominoso', T0 + 12 * MIN), null);
});

test('elegibilidad: cuentas que piden no verse sin sesión, fechas cambiadas, publicaciones ya borradas', async () => {
  const red = new Red(), a = enMemoria();
  red.publicar(post('la urdimbre del poncho de mi abuela', T0 - 9 * MIN, { labels: [{ val: '!no-unauthenticated' }] }));
  const importada = post('la urdimbre del telar de hace años', T0 - 8 * MIN); importada.creada = '2014-03-01T00:00:00Z'; red.publicar(importada);
  const efimera = red.publicar(post('la urdimbre que ya no está más acá', T0 - 7 * MIN)); red.posts.delete(efimera.uri);
  await tanda(a, red.opciones(T0));
  assert.equal(await vigente(a, 'urdimbre', T0), null);
  assert.equal((await a.leer('indice')).metricas.noElegibles, 3);
});

test('búsqueda retrospectiva: se distingue y no pisa lo más reciente', async () => {
  const red = new Red(), a = enMemoria();
  const vivo = red.publicar(post('subió un fulgor desde la rambla vacía', T0 - 5 * MIN));
  const viejo = post('aquel fulgor de los tubos de luz del liceo', T0 - 40 * 864e5);
  red.posts.set(viejo.uri, viejo);
  await tanda(a, red.opciones(T0, { familiasPorTanda: 102, buscar: async (q) => (q === 'Fulgor' ? [viejo] : []) }));
  assert.equal(await vigente(a, 'fulgor', T0), vivo.texto);
  const p = await pedir(a, 'presente', '', T0), f = p.familias.find((x) => x.id === 'fulgor');
  assert.deepEqual([f.vivo, f.busqueda], [1, 1]);
  assert.equal(p.metricas.fragmentos, 1, 'las métricas en vivo no cuentan lo buscado');
  assert.equal((await pedir(a, 'archivo', 'origen=busqueda', T0)).fragmentos[0].texto, viejo.texto);
});

test('un fallo de red no borra nada ni hace avanzar el cursor', async () => {
  const red = new Red(), a = enMemoria();
  red.publicar(post('qué lacónico el cartel de la farmacia', T0 - 5 * MIN));
  await tanda(a, red.opciones(T0, { consultar: async () => { throw new Error('sin red'); } }));
  assert.equal((await a.leer('indice')).cursor, null);
  await tanda(a, red.opciones(T0 + MIN));
  assert.equal(await vigente(a, 'laconico', T0 + MIN), 'qué lacónico el cartel de la farmacia');
  const r = await Registro.abrir(a);
  assert.equal(await revisar(r, async () => { throw new Error('sin red'); }), 0);
  assert.equal(r.claves.size, 1);
  assert.equal(await revisar(r, async () => new Map()), 1, 'ya no está disponible: se retira');
});

test('hueco: lo que no se pudo recuperar queda anotado', async () => {
  const red = new Red(), a = enMemoria();
  await tanda(a, red.opciones(T0));
  red.desde = T0 + 5 * 36e5;
  await tanda(a, red.opciones(T0 + 6 * 36e5));
  const { huecos } = await pedir(a, 'presente', '', T0 + 6 * 36e5);
  assert.equal(huecos.length, 1);
  assert.equal(huecos[0][1], red.desde);
});

test('estado: sin datos, escuchando, interrumpida', async () => {
  const red = new Red(), a = enMemoria();
  assert.equal((await pedir(a, 'estado', '', T0)).estado, 'sin-datos');
  await tanda(a, red.opciones(T0));
  assert.equal((await pedir(a, 'estado', '', T0 + 10 * MIN)).estado, 'escuchando');
  assert.equal((await pedir(a, 'estado', '', T0 + 200 * MIN)).estado, 'interrumpida');
});

test('Sedimentos: se recorre entero, sin repetidos ni saltos, con altas y bajas en el medio', async () => {
  const red = new Red(), a = enMemoria(), todos = [];
  for (let k = 0; k < 230; k++) todos.push(red.publicar(post(`la zozobra número ${'x'.repeat(k % 7 + 1)} de esta lista`, T0 - k * 5 * 36e5 - 5000)));
  await tanda(a, red.opciones(T0, { atras: 90 * 864e5 }));
  assert.equal((await pedir(a, 'presente', '', T0)).total, 230);
  for (const orden of ['desc', 'asc']) {
    const frontera = T0 + serie; let cursor = '', vistos = [], paginas = 0;
    do {
      const r = await pedir(a, 'archivo', `limite=40&orden=${orden}&frontera=${frontera}&cursor=${encodeURIComponent(cursor)}`, T0 + 1e9);
      vistos.push(...r.fragmentos); cursor = r.cursor; paginas++;
      if (paginas === 2 && orden === 'desc') {
        red.publicar(post('una zozobra recién llegada, arriba de todo', T0 + 5 * MIN));
        red.borrar(todos[200], T0 + 6 * MIN);
        await tanda(a, red.opciones(T0 + 60 * 864e5));
      }
    } while (cursor && paginas < 60);
    assert.equal(new Set(vistos.map((f) => f.id)).size, vistos.length, 'sin repetidos');
    const ts = vistos.map((f) => f.publicado);
    assert.deepEqual(ts, [...ts].sort((x, y) => (orden === 'desc' ? y - x : x - y)));
    assert.equal(vistos.length, 229, orden);
  }
});

test('Sedimentos: filtros, verso compartido y parámetros inválidos', async () => {
  const red = new Red(), a = enMemoria();
  red.publicar(post('la vanidad y la desidia se sacan una foto', T0 - 3 * MIN));
  red.publicar(post('qué vanidoso el gato de la vecina', T0 - 2 * 864e5));
  await tanda(a, red.opciones(T0, { atras: 5 * 864e5 }));
  const n = async (q) => (await pedir(a, 'archivo', q, T0)).fragmentos.length;
  assert.equal(await n('familia=vanidad'), 2);
  assert.equal(await n('familia=vanidad,desidia'), 2, 'un recorte con dos familias sale una vez');
  assert.equal(await n('familia=desidia'), 1);
  assert.equal(await n('familia=petricor'), 0);
  assert.equal(await n('tipo=derivativa'), 1);
  assert.equal(await n(`hasta=${diaDe(T0 - 864e5)}`), 1);
  assert.equal(await n(`desde=${diaDe(T0)}`), 1);
  const [f] = (await pedir(a, 'archivo', '', T0)).fragmentos;
  assert.equal(await n('verso=' + f.id), 1);
  for (const q of ['limite=9999', 'familia=inventada', 'cursor=../../x', 'desde=ayer', 'orden=azar', 'verso=x']) assert.equal((await responder(a, 'archivo', new URLSearchParams(q)))[0], 400, q);
});

test('señalar un verso lo suspende; el panel lo restituye, lo retira o excluye la cuenta', async () => {
  const red = new Red(), a = enMemoria();
  const p = red.publicar(post('un rufián simpático me vendió la bicicleta', T0 - 3 * MIN));
  await tanda(a, red.opciones(T0));
  const [{ id }] = (await pedir(a, 'archivo', '', T0)).fragmentos;
  assert.equal((await senalar(a, '../indice'))[0], 400);
  assert.equal((await senalar(a, '3n5vuzydhys2j-0000'))[0], 404);
  assert.equal((await senalar(a, id))[0], 200);
  assert.equal(await vigente(a, 'rufianes', T0), null);
  await panel(a, 'POST', { accion: 'mantener', id });
  assert.equal(await vigente(a, 'rufianes', T0), p.texto);
  await senalar(a, id);
  assert.equal(await vigente(a, 'rufianes', T0), p.texto, 'lo ya revisado no se vuelve a suspender');
  await panel(a, 'POST', { accion: 'retirar', id });
  assert.equal(await vigente(a, 'rufianes', T0), null);
  await tanda(a, red.opciones(T0 + MIN));
  assert.equal((await a.leer('publico')).familias.rufianes.vivo, 0, 'la tanda lo asienta');
  await panel(a, 'POST', { accion: 'restituir', id });
  await tanda(a, red.opciones(T0 + 2 * MIN));
  assert.equal(await vigente(a, 'rufianes', T0 + 2 * MIN), p.texto);
  await panel(a, 'POST', { accion: 'excluir-cuenta', id });
  await tanda(a, red.opciones(T0 + 3 * MIN));
  assert.equal((await pedir(a, 'archivo', '', T0 + 3 * MIN)).fragmentos.length, 0);
});

test('panel: solo entra una sesión firmada por Google, de este proyecto y de la cuenta que modera', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), otra = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const claves = async () => [{ ...publicKey.export({ format: 'jwk' }), kid: 'k1' }], s = Math.floor(Date.now() / 1000);
  const bien = { aud: 'arteria-62901', iss: 'https://securetoken.google.com/arteria-62901', sub: 'N92BtrSvsVSPpk5IFl9GK1JZYOS2', iat: s - 5, exp: s + 3000 };
  const firmar = (d, k = privateKey, alg = 'RS256') => { const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), t = `${b({ alg, kid: 'k1' })}.${b(d)}`; return `Bearer ${t}.${createSign('RSA-SHA256').update(t).sign(k).toString('base64url')}`; };
  assert.ok(await esModeradora(firmar(bien), { claves }));
  for (const [q, h] of Object.entries({ vacía: '', nula: null, otraClave: firmar(bien, otra.privateKey), otraCuenta: firmar({ ...bien, sub: 'x' }), vencida: firmar({ ...bien, exp: s - 1 }), otroProyecto: firmar({ ...bien, aud: 'x' }), sinFirma: firmar(bien, privateKey, 'none') })) assert.equal(await esModeradora(h, { claves }), false, q);
});

test('eventos malformados no rompen la tanda', () => {
  for (const d of ['', '{', '{"kind":"commit"}', '{"did":"x","kind":"commit"}', '{"did":"did:plc:a","kind":"commit","commit":{"collection":"app.bsky.feed.post","operation":"create","rkey":"a","record":{"text":5}}}']) assert.doesNotThrow(() => interpretar(d));
  assert.equal(fechaDeRkey('hola'), null);
});

test('la vista previa dice que es una muestra, y al vencer no muestra versos', async () => {
  const a = enMemoria();
  await a.escribir('publico', { actualizado: 1000, caduca: 5000, dias: {}, familias: {} });
  const estado = async (ahora) => (await responder(a, 'presente', new URLSearchParams(), ahora))[1].estado;
  assert.equal(await estado(2000), 'muestra');
  assert.equal(await estado(6000), 'interrumpida');
});

test('con un almacén lento, la tanda lee y guarda los días en paralelo', async () => {
  const lento = (m, ms) => Object.fromEntries(['leer', 'escribir', 'borrar', 'listar'].map((k) => [k, async (...x) => { await new Promise((r) => setTimeout(r, ms)); return m[k](...x); }]));
  const a = enMemoria(), red = new Red(), viejos = Array.from({ length: 60 }, (_, k) => post('entre el fulgor y la calma elegí el silencio', T0 - (k + 2) * 864e5));
  viejos.forEach((p) => red.posts.set(p.uri, p));
  const buscar = async (q) => viejos.filter((_, k) => FAMILIAS.findIndex((f) => f.etiqueta === q) === Math.floor(k / 8));
  const antes = Date.now();
  await tanda(lento(a, 50), red.opciones(T0, { familiasPorTanda: 8, buscar }));
  await tanda(lento(a, 50), red.opciones(T0 + 30 * MIN, { familiasPorTanda: 8, buscar }));
  const dias = [...a.m.keys()].filter((k) => k.startsWith('dia/')).length;
  assert.equal(dias, 60);
  assert.ok(Date.now() - antes < 3000, `tardó ${Date.now() - antes} ms`); // de a uno serían más de 9 segundos
});

test('un reintento justo después de una tanda no la repite', async () => {
  const a = enMemoria(), red = new Red();
  red.publicar(post('con la zozobra de esperar una carta', T0 - MIN));
  await tanda(a, red.opciones(T0, { pausa: 10 * MIN }));
  const guardado = a.m.get('indice');
  assert.deepEqual(await tanda(a, red.opciones(T0 + MIN / 2, { pausa: 10 * MIN })), { repetida: true });
  assert.equal(a.m.get('indice'), guardado);
  assert.ok((await tanda(a, red.opciones(T0 + 30 * MIN, { pausa: 10 * MIN }))).eventos);
});
