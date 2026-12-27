/*
 * ARTERIA · «Ritornelo». Un colibrí de línea que se repite cinco veces y se deshace en el dibujo de un canto.
 * En parte, homenaje a «Hummingbird» (Charles Csuri y James Shaffer, 1968): la repetición y la fragmentación de la
 * línea vienen de ahí; el pájaro, el movimiento y el sonido son propios.
 *
 * Los datos (/visuales/ritornelo/cantos.json) son mediciones de altura, fuerza y timbre hechas sobre grabaciones de
 * avesdeuruguay.com. No hay audio guardado: el sonido se vuelve a sintetizar con esas mediciones, solo si se lo pide.
 *
 * Se monta en #ritornelo-obra (la página) o en #ritornelo-tarjeta (la tarjeta de Visuales). Canvas 2D, sin librerías.
 * window.Ritornelo: { cantos, elegir(i), sonar(), callar(), alCambiar }
 */
(function () {
  'use strict';
  var nodo = document.getElementById('ritornelo-obra') || document.getElementById('ritornelo-tarjeta');
  if (!nodo) return;
  var esTarjeta = nodo.id === 'ritornelo-tarjeta';
  var quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PAJAROS = 5, ECO = 0.42, PAUSA = 1.4; // segundos entre un pájaro y el siguiente, y de silencio entre repeticiones
  var VUELTAS = 3; // repeticiones de cada canto antes de pasar al próximo

  function azar(semilla) {
    return function () {
      semilla = (semilla + 0x6d2b79f5) | 0;
      var x = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function limitar(x) { return Math.max(0, Math.min(1, x)); }
  function suave(x) { x = limitar(x); return x * x * (3 - 2 * x); }

  // ---------- El colibrí: trazos curvos que pasan por unos pocos puntos (1 = medio cuerpo, y hacia abajo) ----------
  function curva(p, n) {
    var sal = [];
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      for (var k = 0; k < n; k++) {
        var t = k / n, t2 = t * t, t3 = t2 * t;
        sal.push([0, 1].map(function (e) {
          return 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t2 + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t3);
        }));
      }
    }
    sal.push(p[p.length - 1]);
    return sal;
  }
  var HOMBRO = [0.13, -0.02];
  var CUERPO = [
    curva([[0.6, -0.33], [0.85, -0.4], [1.12, -0.44], [1.38, -0.45]], 5), // pico
    curva([[0.61, -0.28], [0.86, -0.36], [1.12, -0.42], [1.38, -0.45]], 5),
    curva([[0.6, -0.33], [0.53, -0.43], [0.41, -0.46], [0.3, -0.4], [0.23, -0.28], [0.13, -0.14], [-0.03, 0.04], [-0.2, 0.26], [-0.33, 0.5]], 4), // corona y lomo
    curva([[0.61, -0.28], [0.57, -0.18], [0.51, -0.06], [0.44, 0.08], [0.32, 0.27], [0.14, 0.44], [-0.06, 0.55], [-0.27, 0.6]], 4), // garganta y vientre
    curva([[0.49, -0.34], [0.46, -0.37], [0.43, -0.34], [0.46, -0.31], [0.49, -0.34]], 3), // ojo
    curva([[0.6, -0.3], [0.52, -0.27], [0.42, -0.25], [0.32, -0.27]], 3),
    curva([[-0.02, 0.6], [0.0, 0.68], [0.06, 0.7]], 3), // patas
    curva([[-0.08, 0.6], [-0.07, 0.69], [-0.01, 0.72]], 3),
  ];
  // Plumas de la garganta y del pecho
  for (var g = 0; g < 14; g++) {
    var gy = g / 13, gx = 0.5 - gy * 0.52, gz = -0.14 + gy * 0.6;
    CUERPO.push(curva([[gx - 0.02, gz - 0.02], [gx - 0.09, gz - 0.02 + gy * 0.03], [gx - 0.15, gz + 0.04]], 3));
  }
  // Cola: cinco plumas en abanico
  for (var c = 0; c < 5; c++) {
    var ca = 2.0 + c * 0.13, cl = 0.62 - Math.abs(c - 2) * 0.05, cx = -0.29, cy = 0.54, nx = -Math.sin(ca) * 0.045, ny = Math.cos(ca) * 0.045;
    var px = cx + Math.cos(ca) * cl, py = cy + Math.sin(ca) * cl;
    CUERPO.push(curva([[cx, cy], [cx + Math.cos(ca) * cl * 0.6 + nx, cy + Math.sin(ca) * cl * 0.6 + ny], [px, py], [cx + Math.cos(ca) * cl * 0.6 - nx, cy + Math.sin(ca) * cl * 0.6 - ny], [cx, cy]], 4));
  }
  // Alas: cada pluma se guarda como ángulo y largo, para poder batirlas
  var ALAS = [];
  [{ base: -2.62, abre: 1.0, largo: 1.42, n: 10, fase: 0 }, { base: -1.6, abre: 0.5, largo: 1.16, n: 7, fase: 0.5 }].forEach(function (ala, lado) {
    for (var i = 0; i < ala.n; i++) {
      var u = i / (ala.n - 1);
      ALAS.push({ lado: lado, u: u, base: ala.base, abre: ala.abre, largo: ala.largo * (1 - 0.6 * Math.pow(u, 1.5)), fase: ala.fase });
    }
  });
  function pluma(a, golpe, sal) {
    // golpe: -1 (ala arriba) a 1 (ala abajo). El ala gira y se cierra.
    var signo = a.lado ? 1 : -1;
    var angulo = a.base + (a.lado ? -a.u : a.u) * a.abre * -1 * (0.75 + 0.25 * golpe) + signo * golpe * -0.34;
    var l = a.largo * (0.9 + 0.1 * golpe), an = 0.05 * (1 - a.u * 0.4), x = Math.cos(angulo), y = Math.sin(angulo), arco = signo * 0.13 * (1 - golpe * 0.6);
    for (var k = 0; k <= 12; k++) {
      var t = k / 12, ida = t < 0.5 ? t * 2 : 2 - t * 2, lado = t < 0.5 ? 1 : -1;
      var r = l * ida, ancho = lado * an * Math.sin(Math.PI * Math.pow(ida, 1.4)), dobla = arco * ida * ida * l;
      sal.push([HOMBRO[0] + x * r - y * (ancho + dobla), HOMBRO[1] + y * r + x * (ancho + dobla)]);
    }
  }

  var datos = null, canto = null, actual = 0, listeners = null;
  var lienzo = document.createElement('canvas'), ctx = lienzo.getContext('2d');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  if (getComputedStyle(nodo).position === 'static') nodo.style.position = 'relative';
  nodo.style.background = '#fff';
  nodo.append(lienzo);

  var W = 0, H = 0, sorteos = [], cursor = { x: -999, y: -999, fuerza: 0 };
  (function () { var r = azar(1968); for (var i = 0; i < 2400; i++) sorteos.push([r(), r(), r()]); })();

  function medir() {
    var d = Math.min(2, window.devicePixelRatio || 1);
    W = nodo.clientWidth; H = nodo.clientHeight;
    lienzo.width = Math.round(W * d); lienzo.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (canto) dibujar();
  }

  function preparar(i) {
    actual = (i + datos.cantos.length) % datos.cantos.length;
    var c = datos.cantos[actual];
    var vivos = [], menor = 1e9, mayor = 0;
    c.hz.forEach(function (f, k) { if (c.fuerza[k]) { vivos.push(k); menor = Math.min(menor, f); mayor = Math.max(mayor, f); } });
    menor = Math.min(menor, mayor * 0.6);
    c.vivos = vivos;
    c.dura = c.hz.length * datos.paso;
    c.alto = function (k) { return Math.log(c.hz[k] / menor) / Math.log(mayor / menor); }; // 0 grave, 1 agudo
    // Fuerza suavizada: mueve al pájaro sin saltos
    c.aire = []; var s = 0, h = 0.5; c.vuelo = [];
    c.fuerza.forEach(function (v, k) { s += (v / 99 - s) * (v / 99 > s ? 0.25 : 0.05); c.aire.push(s); if (v) h += (limitar(c.alto(k)) - h) * 0.12; c.vuelo.push(h); });
    canto = c;
    if (window.Ritornelo && window.Ritornelo.alCambiar) window.Ritornelo.alCambiar(c, actual);
  }

  // ---------- Dibujo ----------
  var t = quieta ? 5 : 0; // segundos desde que empezó este canto
  function mira(lista, seg) { var k = Math.floor(seg / datos.paso); return k < 0 || k >= lista.length ? 0 : lista[k]; }

  function dibujar() {
    if (!canto || !W) return;
    var ancho = W, alto = H, vertical = W < H * 0.9;
    var vuelta = canto.dura + PAUSA, ciclo = vuelta * VUELTAS, tt = t % vuelta, avance = (t % ciclo) / ciclo;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, ancho, alto);
    ctx.lineCap = ctx.lineJoin = 'round';

    // Entre una repetición y otra el dibujo se arma y se desarma: vuelve, pero nunca igual
    var desarme = quieta ? 0.92 : Math.pow(Math.sin(Math.PI * limitar(avance)), 0.7);
    var margen = ancho * 0.05, son = { x: margen, w: ancho - margen * 2, y: alto * (vertical ? 0.93 : 0.92), h: alto * (vertical ? 0.42 : 0.62) };
    var n = canto.hz.length, sorteado = 0;

    for (var b = 0; b < PAJAROS; b++) {
      var u = b / (PAJAROS - 1), seg = tt - b * ECO, aire = mira(canto.aire, seg), vuelo = mira(canto.vuelo, seg) || 0.5;
      var talla = vertical ? ancho * (0.085 + 0.13 * u) : Math.min(ancho * (0.034 + 0.058 * Math.pow(u, 1.15)), alto * (0.09 + 0.15 * u));
      var x0 = vertical ? ancho * [0.2, 0.62, 0.26, 0.7, 0.36][b] : ancho * [0.07, 0.205, 0.385, 0.6, 0.84][b];
      var y0 = vertical ? alto * [0.11, 0.19, 0.34, 0.5, 0.7][b] : alto * (0.42 + 0.06 * u);
      y0 += (0.5 - vuelo) * talla * 0.9 + Math.sin(t * 1.3 + b * 1.1) * talla * 0.05;
      var roto = Math.pow(u, 1.1) * (0.1 + 0.68 * desarme) + aire * 0.1 * u;
      var golpe = quieta ? -0.35 + b * 0.18 : Math.sin(t * (7 + aire * 9) * 0.9 + b * 1.4) * (0.45 + aire * 0.55);

      var trazos = CUERPO.slice();
      ALAS.forEach(function (a) { var p = []; pluma(a, golpe * (a.lado ? 0.8 : 1), p); trazos.push(p); });
      var cuerpoTinta = 0.72 + 0.2 * u, grosor = Math.max(0.75, talla * 0.0095);

      for (var i = 0; i < trazos.length; i++) {
        var p = trazos[i], entero = true;
        ctx.beginPath();
        for (var j = 0; j < p.length - 1; j++) {
          var z = sorteos[sorteado++ % sorteos.length];
          var ax = x0 + p[j][0] * talla, ay = y0 + p[j][1] * talla, bx = x0 + p[j + 1][0] * talla, by = y0 + p[j + 1][1] * talla;
          var ida = b === 0 ? 0 : suave((roto * 1.45 - z[0]) / 0.45);
          // El puntero también dispersa
          var dx = ax - cursor.x, dy = ay - cursor.y, d = Math.hypot(dx, dy), radio = Math.min(120, ancho * 0.16);
          if (d < radio && cursor.fuerza > 0.01) { var q = (1 - d / radio) * cursor.fuerza; ax += dx / (d || 1) * q * 40 * z[1]; bx += dx / (d || 1) * q * 40 * z[1]; ay += dy / (d || 1) * q * 40 * z[2]; by += dy / (d || 1) * q * 40 * z[2]; entero = false; }
          if (ida <= 0.001) {
            if (j === 0 || !entero) ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            entero = d >= radio;
            continue;
          }
          entero = false;
          // El pedazo viaja hasta su instante del canto: a lo ancho, el tiempo; a lo alto, la altura del sonido
          var k = canto.vivos[Math.floor(z[1] * canto.vivos.length)] || 0;
          var destinoX = son.x + (k / n) * son.w, destinoY = son.y - canto.alto(k) * son.h + (z[2] - 0.5) * (9 - canto.tono[k]) * 3.2;
          var largo = 2 + canto.fuerza[k] / 99 * talla * 0.16, sig = Math.min(n - 1, k + 2);
          var pend = canto.fuerza[sig] ? Math.atan2(-(canto.alto(sig) - canto.alto(k)) * son.h, (2 / n) * son.w) : 0;
          var giro = Math.sin(ida * Math.PI) * talla * 0.55 * (z[2] - 0.5) * 2;
          var ex = Math.cos(pend) * largo / 2, ey = Math.sin(pend) * largo / 2;
          ax += (destinoX - ex - ax) * ida + giro; ay += (destinoY - ey - ay) * ida - Math.abs(giro) * 0.6;
          bx += (destinoX + ex - bx) * ida + giro; by += (destinoY + ey - by) * ida - Math.abs(giro) * 0.6;
          // Lo que está sonando se marca
          var cerca = ida > 0.9 && !quieta ? limitar(1 - Math.abs(k * datos.paso - tt) / 0.12) : 0;
          if (cerca > 0) {
            ctx.save(); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
            ctx.lineWidth = grosor * (1 + cerca * 2.2); ctx.strokeStyle = 'rgba(0,0,0,' + (0.6 + 0.4 * cerca) + ')'; ctx.stroke(); ctx.restore();
            // el trazo principal sigue en un camino nuevo
            ctx.beginPath();
            continue;
          }
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
        }
        ctx.lineWidth = grosor;
        ctx.strokeStyle = 'rgba(0,0,0,' + cuerpoTinta + ')';
        ctx.stroke();
      }
    }
  }

  // ---------- Sonido: un oscilador y un soplo que siguen las mediciones, con el eco de cada pájaro ----------
  var audio = null, salida = null, fuentes = [], suena = false, proxima = 0, empezo = 0;
  function callarFuentes() { fuentes.forEach(function (f) { try { f.stop(); } catch (e) { /* ya terminó */ } }); fuentes = []; }
  function mesa() {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    salida = audio.createGain();
    var tope = audio.createDynamicsCompressor();
    salida.connect(tope); tope.connect(audio.destination);
    // Cada pájaro repite la frase un poco después y más lejos, de izquierda a derecha
    mesa.entrada = audio.createGain();
    for (var b = 0; b < PAJAROS; b++) {
      var r = audio.createDelay(3), v = audio.createGain(), pan = audio.createStereoPanner ? audio.createStereoPanner() : null;
      r.delayTime.value = b * ECO; v.gain.value = b === 0 ? 0.5 : 0.24 * Math.pow(0.66, b - 1);
      mesa.entrada.connect(r); r.connect(v);
      if (pan) { pan.pan.value = -0.8 + 1.6 * b / (PAJAROS - 1); v.connect(pan); pan.connect(salida); } else v.connect(salida);
    }
    var ruido = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), m = ruido.getChannelData(0);
    for (var i = 0; i < m.length; i++) m[i] = Math.random() * 2 - 1;
    mesa.ruido = ruido;
  }
  function frase(cuando) {
    var osc = audio.createOscillator(), vol = audio.createGain(), soplo = audio.createBufferSource(), banda = audio.createBiquadFilter(), volS = audio.createGain();
    var n = canto.hz.length, hz = new Float32Array(n), silbo = new Float32Array(n), aire = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var f = canto.fuerza[i] / 99, q = canto.tono[i] / 9;
      hz[i] = canto.hz[i] * 10; silbo[i] = f * f * (0.25 + 0.75 * q) * 0.5; aire[i] = f * f * (1 - q) * 0.9;
    }
    silbo[n - 1] = aire[n - 1] = 0;
    osc.type = 'sine';
    soplo.buffer = mesa.ruido; soplo.loop = true;
    banda.type = 'bandpass'; banda.Q.value = 6;
    vol.gain.value = 0; volS.gain.value = 0;
    osc.frequency.setValueCurveAtTime(hz, cuando, canto.dura);
    banda.frequency.setValueCurveAtTime(hz, cuando, canto.dura);
    vol.gain.setValueCurveAtTime(silbo, cuando, canto.dura);
    volS.gain.setValueCurveAtTime(aire, cuando, canto.dura);
    osc.connect(vol); vol.connect(mesa.entrada);
    soplo.connect(banda); banda.connect(volS); volS.connect(mesa.entrada);
    [osc, soplo].forEach(function (s) { s.start(cuando); s.stop(cuando + canto.dura + 0.1); fuentes.push(s); });
    fuentes = fuentes.slice(-6);
  }
  function arrancarSonido() {
    callarFuentes();
    empezo = audio.currentTime + 0.08;
    t = 0; proxima = 0;
    programar();
  }
  // Se programa una vuelta por vez, un poco antes de que haga falta
  function programar() {
    if (!suena) return;
    var vuelta = canto.dura + PAUSA;
    while (empezo + proxima * vuelta < audio.currentTime + 0.6 && proxima < VUELTAS) frase(Math.max(audio.currentTime + 0.02, empezo + vuelta * proxima++));
  }

  function elegir(i) {
    preparar(i);
    t = quieta ? 5 : 0;
    if (suena) arrancarSonido();
    dibujar();
  }

  // ---------- Ciclo ----------
  var corriendo = !quieta, visible = true, cuadro = 0, antes = 0;
  function pedir() { if (!cuadro && corriendo && visible && !document.hidden && canto) cuadro = requestAnimationFrame(paso); }
  function frenar() { cancelAnimationFrame(cuadro); cuadro = antes = 0; }
  function paso(ahora) {
    cuadro = 0;
    var dt = antes ? Math.min(0.1, (ahora - antes) / 1000) : 0;
    if (dt && dt < 0.014) { pedir(); return; } // tope: unos 60 cuadros por segundo
    antes = ahora;
    t = suena ? Math.max(0, audio.currentTime - empezo) : t + dt;
    cursor.fuerza *= 0.985;
    if (t >= (canto.dura + PAUSA) * VUELTAS) elegir(actual + 1);
    dibujar();
    pedir();
  }
  setInterval(function () { // con la animación detenida, el sonido sigue pasando de canto
    if (!suena) return;
    programar();
    if (!cuadro && audio.currentTime - empezo > (canto.dura + PAUSA) * VUELTAS) elegir(actual + 1);
  }, 200);

  nodo.addEventListener('pointermove', function (e) { var r = nodo.getBoundingClientRect(); cursor.x = e.clientX - r.left; cursor.y = e.clientY - r.top; cursor.fuerza = 1; });
  nodo.addEventListener('pointerdown', function (e) { var r = nodo.getBoundingClientRect(); cursor.x = e.clientX - r.left; cursor.y = e.clientY - r.top; cursor.fuerza = 1; });
  document.addEventListener('visibilitychange', function () { document.hidden ? frenar() : pedir(); });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? pedir() : frenar(); }).observe(nodo);
  new ResizeObserver(medir).observe(nodo);
  if (window.ArteriaObras) window.ArteriaObras.instancias.push({
    loop: function () { corriendo = true; pedir(); },
    noLoop: function () { corriendo = false; frenar(); },
    redraw: dibujar,
  });

  window.Ritornelo = {
    cantos: [], elegir: elegir, alCambiar: null,
    actual: function () { return actual; },
    sonar: function () {
      if (!canto || suena) return;
      if (!audio) mesa();
      audio.resume(); suena = true; salida.gain.value = 0.8;
      arrancarSonido();
      pedir();
    },
    callar: function () { if (!suena) return; suena = false; callarFuentes(); salida.gain.value = 0; audio.suspend(); },
    /** Para probar y para capturas */
    ir: function (s) { t = s; dibujar(); },
  };
  window.addEventListener('pagehide', function () { window.Ritornelo.callar(); });

  fetch('/visuales/ritornelo/cantos.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
    datos = d;
    window.Ritornelo.cantos = d.cantos;
    preparar(esTarjeta ? 3 : 0);
    medir();
    pedir();
    nodo.dispatchEvent(new CustomEvent('ritornelo-listo'));
  }).catch(function (e) { console.error('Ritornelo', e); nodo.dispatchEvent(new CustomEvent('ritornelo-falla')); });
})();
