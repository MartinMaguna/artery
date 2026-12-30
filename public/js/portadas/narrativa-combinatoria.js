/*
 * ARTERIA · portada de Narrativa: una máquina de relatos combinatorios (canvas 2D, sin librerías).
 * Siete renglones de fragmentos se deslizan; cada hilo fino que los atraviesa es otro relato posible, que nace y se apaga.
 * Un camino se enciende, se lee como un relato mínimo, deja su rastro y da lugar a otro.
 * Cualquier fragmento combina con cualquiera del renglón siguiente: al cambiar una palabra, cuidar que eso siga valiendo.
 * La usan la sección y el inicio. Con movimiento reducido queda quieta, con un relato completo.
 */
(function () {
  'use strict';
  var nodo = document.querySelector('[data-portada="narrativa-combinatoria"]') || document.getElementById('portada-narrativa');
  if (!nodo || nodo.querySelector('canvas')) return;

  var RENGLONES = [
    ['alguien', 'una mujer', 'el menor', 'nadie', 'un extraño', 'la vecina', 'una hija'],
    ['espera', 'escribe', 'se pierde', 'duerme', 'miente', 'despierta'],
    ['frente al río', 'en la cocina', 'bajo la lluvia', 'en otro idioma', 'en un tren', 'a oscuras'],
    ['un martes', 'de madrugada', 'en enero', 'cada noche', 'por última vez', 'otra vez'],
    ['y', 'pero', 'porque', 'mientras', 'aunque', 'hasta que'],
    ['la casa', 'el perro', 'la carta', 'el mar', 'una puerta', 'la historia', 'el padre'],
    ['no llega', 'se repite', 'recuerda', 'desaparece', 'calla', 'empieza'],
  ];
  var TOTAL = RENGLONES.reduce(function (n, r) { return n * r.length; }, 1);
  var FUENTE = '"Jost Variable", Jost, sans-serif';
  // Tiempos de un relato, en segundos: escribirse renglón a renglón, quedar, apagarse
  var PASO = 0.75, QUEDA = 4.5, APAGA = 1.6, ESCRIBE = PASO * RENGLONES.length;
  var quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // El título funde la obra con el negro: por la izquierda en pantallas anchas, por abajo en el celular (base.css)
  var ancha = matchMedia('(min-width: 62rem)');

  // Dos capas: el río de hilos, dibujado por el procesador (la placa gráfica se atasca con tantos trazos finos), y las palabras, nítidas
  function capa(opciones) {
    var l = document.createElement('canvas');
    l.setAttribute('aria-hidden', 'true');
    l.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    nodo.append(l);
    return l.getContext('2d', opciones);
  }
  var fondo = capa({ willReadFrequently: true }), frente = capa(), c = frente;

  var W = 0, H = 0, letra = 16, renglones = [], relato = null, hilos = [], bordes, rastros = [], t = 0, nacio = 0;
  var corriendo = !quieta, visible = true, cuadro = 0, antes = 0;

  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  function medir() {
    W = nodo.clientWidth; H = nodo.clientHeight;
    if (!W || !H) return;
    [[fondo, W < 600 ? 1.5 : 1], [frente, 2]].forEach(function (par) {
      var d = Math.min(par[1], window.devicePixelRatio || 1);
      par[0].canvas.width = Math.round(W * d); par[0].canvas.height = Math.round(H * d);
      par[0].setTransform(d, 0, 0, d, 0, 0);
    });
    c = frente;
    letra = Math.max(14, Math.min(21, Math.sqrt(W * H) / 34));
    var arriba = H < 380 ? 22 : Math.max(30, H * 0.07), abajo = H - (ancha.matches ? Math.max(44, H * 0.11) : H < 380 ? 88 : 112);
    renglones = RENGLONES.map(function (palabras, r) {
      c.font = '600 ' + letra + 'px ' + FUENTE;
      var x = 0, aire = letra * 2.3;
      var ps = palabras.map(function (p) { var a = c.measureText(p).width, q = { p: p, x: x + a / 2, a: a }; x += a + aire; return q; });
      // Si la tira no cubre el ancho, se separa más: nunca se ve dos veces la misma palabra
      var falta = Math.max(0, W + 160 - x) / ps.length;
      ps.forEach(function (q, i) { q.x += falta * (i + 0.5); });
      return { ps: ps, largo: x + falta * ps.length, y: arriba + (abajo - arriba) * r / (RENGLONES.length - 1), v: (r % 2 ? -1 : 1) * (4.5 + (r * 5 % 4)), fase: r * 137 };
    });
    bordes = c.createLinearGradient(0, 0, W, 0);
    bordes.addColorStop(0, '#000'); bordes.addColorStop(0.16, 'rgba(0,0,0,0)'); bordes.addColorStop(0.9, 'rgba(0,0,0,0)'); bordes.addColorStop(1, '#000');
    if (!relato) elegir();
    hilos = [];
    for (var h = 0, cuantos = Math.round(Math.min(260, 90 + W * 0.21)); h < cuantos; h++) hilos.push(tejer(Math.random()));
    dibujar();
  }

  /** Un relato cualquiera, que prefiere las palabras cercanas: así los hilos corren en vez de cruzarse sin fin */
  function tejer(yaVivido) {
    var antesX = Math.random() * W, dura = 14 + Math.random() * 22;
    var camino = renglones.map(function (R, r) {
      var pesos = R.ps.map(function (_, i) { return Math.exp(-Math.abs(lugar(r, i) - antesX) / (W * 0.17)); });
      var azar = Math.random() * pesos.reduce(function (a, b) { return a + b; }, 0), i = 0;
      while (i < pesos.length - 1 && (azar -= pesos[i]) > 0) i++;
      antesX = lugar(r, i);
      return i;
    });
    return { camino: camino, lado: Math.random() * 2 - 1, tono: 0.16 + Math.pow(Math.random(), 3) * 0.5, ancho: 0.5 + Math.random() * 0.5, dura: dura, nace: t - dura * yaVivido };
  }

  // Lugar de una palabra ahora, con la tira dando la vuelta fuera de la vista
  function lugar(r, i) {
    var R = renglones[r], x = (R.ps[i].x + R.fase + R.v * t) % R.largo;
    if (x < 0) x += R.largo;
    return x - (R.largo - W) / 2;
  }
  function luz(x) { return suave(x / (W * 0.16)) * suave((W - x) / (W * 0.1)); }

  function elegir() {
    var dura = ESCRIBE + QUEDA + APAGA;
    relato = renglones.map(function (R, r) {
      // Solo palabras que sigan a la vista hasta que el relato termine
      var sirven = R.ps.map(function (_, i) { return i; }).filter(function (i) {
        var x = lugar(r, i), z = x + R.v * dura, m = R.ps[i].a / 2 + 14;
        return Math.min(x, z) - m > (ancha.matches ? Math.min(215, W * 0.3) : W * 0.08) && Math.max(x, z) + m < W;
      });
      if (!sirven.length) sirven = [R.ps.map(function (_, i) { return i; }).sort(function (a, b) { return Math.abs(lugar(r, a) - W * 0.55) - Math.abs(lugar(r, b) - W * 0.55); })[0]];
      return sirven[Math.floor(Math.random() * sirven.length)];
    });
    nacio = t;
  }
  /** Número de este relato entre todos los posibles */
  function numero() { return relato.reduce(function (n, i, r) { return n * RENGLONES[r].length + i; }, 0) + 1; }

  // Un hilo entre dos palabras; `hasta` (0 a 1) lo dibuja a medias
  function hilo(r, x1, x2, desvio, hasta) {
    var y1 = renglones[r].y + letra * 0.72, y2 = renglones[r + 1].y - letra * 0.78, m = (y2 - y1) * 0.55;
    var ax = x1 + desvio, bx = x2 - desvio;
    c.beginPath(); c.moveTo(x1, y1);
    if (hasta >= 1) c.bezierCurveTo(ax, y1 + m, bx, y2 - m, x2, y2);
    else for (var k = 1; k <= 24; k++) { var p = punto(x1, y1, ax, y1 + m, bx, y2 - m, x2, y2, k / 24 * hasta); c.lineTo(p[0], p[1]); }
    c.stroke();
  }
  function punto(a, b, d, e, f, g, h, i, u) {
    var v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u;
    return [A * a + B * d + C * f + D * h, A * b + B * e + C * g + D * i];
  }

  function dibujar() {
    if (!W || !relato) return;
    c = fondo; c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    var edad = quieta ? ESCRIBE + 1 : t - nacio, brillo = 1 - suave((edad - ESCRIBE - QUEDA) / APAGA);
    var xs = renglones.map(function (R, r) { return R.ps.map(function (_, i) { return lugar(r, i); }); });
    c.lineCap = 'round';

    // El río: cada hilo es un relato completo que nadie eligió
    c.strokeStyle = '#fff';
    var r, n = hilos.length;
    for (var h = 0; h < n; h++) {
      var H1 = hilos[h], vida = quieta ? 0.5 : (t - H1.nace) / H1.dura;
      if (vida >= 1) { H1 = hilos[h] = tejer(0); vida = 0; }
      var ver = suave(vida * 6) * suave((1 - vida) * 6) * H1.tono;
      c.lineWidth = H1.ancho;
      // Un solo trazo por hilo; los bordes se apagan después, con un degradado (mucho más liviano que tramo por tramo)
      var px = xs[0][H1.camino[0]] + H1.lado * renglones[0].ps[H1.camino[0]].a * 0.5, py = renglones[0].y;
      var tramo = h % 6 === 0 ? (t * 0.55 + h * 1.3) % (renglones.length + 3) : -1, gota = null, corte = true;
      c.beginPath();
      for (r = 1; r < renglones.length; r++) {
        var q = H1.camino[r], x = xs[r][q] + H1.lado * (r % 2 ? -1 : 1) * renglones[r].ps[q].a * 0.5 + Math.sin(t * 0.4 + h + r) * 3;
        var y = renglones[r].y, m = (y - py) * 0.52;
        if (Math.max(px, x) < 0 || Math.min(px, x) > W || Math.abs(x - px) > W * 0.6) corte = true;
        else {
          if (corte) c.moveTo(px, py);
          corte = false;
          c.bezierCurveTo(px, py + m, x, y - m, x, y);
          // Un punto baja por algunos hilos, de un renglón a otro
          if (tramo >= r - 1 && tramo < r) gota = punto(px, py, px, py + m, x, y - m, x, y, tramo - r + 1);
        }
        px = x; py = y;
      }
      c.globalAlpha = ver; c.stroke();
      if (gota) { c.globalAlpha = suave(vida * 6); c.fillStyle = '#fff'; c.fillRect(gota[0] - 1.3, gota[1] - 1.3, 2.6, 2.6); }
    }
    c.globalAlpha = 1; c.fillStyle = bordes; c.fillRect(0, 0, W, H);
    c = frente; c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.strokeStyle = '#fff';

    // Rastro de los relatos anteriores
    rastros.forEach(function (camino, n) {
      c.lineWidth = 1.1;
      for (r = 0; r < camino.length - 1; r++) {
        var a = xs[r][camino[r]], b = xs[r + 1][camino[r + 1]];
        c.globalAlpha = 0.5 * (n + 1) / rastros.length * luz(a) * luz(b);
        hilo(r, a, b, 0, 1);
      }
    });

    // El relato de ahora
    c.lineWidth = 3;
    for (r = 0; r < relato.length - 1; r++) {
      var va = suave((edad - PASO * (r + 0.35)) / (PASO * 0.75));
      if (va > 0) { c.globalAlpha = brillo; hilo(r, xs[r][relato[r]], xs[r + 1][relato[r + 1]], 0, va); }
    }

    c.textAlign = 'center'; c.textBaseline = 'middle';
    renglones.forEach(function (R, r) {
      var on = suave((edad - PASO * r) / (PASO * 0.5)) * brillo;
      R.ps.forEach(function (q, i) {
        var x = xs[r][i], l = luz(x), e = relato[r] === i ? on : 0;
        if (l <= 0.01 && !e) return;
        c.globalAlpha = 0.82 * l; c.fillStyle = '#000'; c.fillRect(x - q.a / 2 - letra * 0.35, R.y - letra * 0.68, q.a + letra * 0.7, letra * 1.36);
        if (e) { // la palabra elegida se imprime en negativo
          var a = q.a + letra * 1.1, h = letra * 1.62;
          c.globalAlpha = e; c.fillStyle = '#fff'; c.fillRect(x - a / 2, R.y - h / 2, a, h);
        }
        c.font = (e > 0.5 ? '600 ' : '400 ') + letra + 'px ' + FUENTE;
        c.globalAlpha = e > 0.5 ? 1 : Math.max(l * 0.78, e);
        c.fillStyle = e > 0.5 ? '#000' : '#fff';
        c.fillText(q.p, x, R.y + letra * 0.04);
      });
    });

    // Qué número de relato es, entre todos los que esta máquina puede escribir
    if (H < 380) return void (c.globalAlpha = 1); // en el inicio del celular no hay lugar
    c.globalAlpha = 0.72 * Math.min(1, edad) * brillo; c.fillStyle = '#fff'; c.textAlign = 'right';
    c.font = '400 ' + Math.max(12, letra * 0.7) + 'px ' + FUENTE;
    c.fillText(numero().toLocaleString('es-UY') + ' / ' + TOTAL.toLocaleString('es-UY'), W - 16, ancha.matches ? H - 16 : H - 78);
    c.globalAlpha = 1;
  }

  function paso(ahora) {
    cuadro = 0;
    if (antes && ahora - antes < 30) return pedir(); // todo va despacio: con 30 cuadros por segundo alcanza
    t += antes ? Math.min(100, ahora - antes) / 1000 : 0.016;
    antes = ahora;
    if (t - nacio > ESCRIBE + QUEDA + APAGA) { rastros.push(relato); if (rastros.length > 3) rastros.shift(); elegir(); }
    dibujar(); pedir();
  }
  function pedir() { if (!cuadro && corriendo && visible && !document.hidden) cuadro = requestAnimationFrame(paso); }
  function frenar() { cancelAnimationFrame(cuadro); cuadro = antes = 0; }

  if (window.ArteriaObras) window.ArteriaObras.instancias.push({
    loop: function () { if (!quieta) { corriendo = true; pedir(); } },
    noLoop: function () { corriendo = false; frenar(); },
    redraw: dibujar,
  });
  new ResizeObserver(medir).observe(nodo);
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? pedir() : frenar(); }).observe(nodo);
  document.addEventListener('visibilitychange', function () { document.hidden ? frenar() : pedir(); });
  if (document.fonts) document.fonts.load('600 16px "Jost Variable"').then(medir, function () {});
  medir(); pedir();
})();
