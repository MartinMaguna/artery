/*
 * ARTERIA · «Jardín Insular» (p5.js, modo instancia)
 * Una isla con plantas impresas en verde sobre papel, como un herbario. La energía (0 a 1) decide cuánto crecen, si se
 * levantan o se doblan, cuántas hojas tienen, su color y si florecen. Cada poema suma su planta: una rama por línea y
 * una hoja por palabra. El dibujo es procedural; las hojas son sellos que se entintan una vez y después se estampan.
 *
 * window.JardinInsular.mostrar(energia, poemas) · poemas: [{ fecha, medida: [3, 0, 1, …] }]
 * La pausa y el movimiento reducido los maneja /js/obras.js: detenida, la obra salta al estado nuevo sin animarlo.
 */
(function () {
  'use strict';
  var nodo = document.getElementById('jardin-obra');
  if (!nodo || !window.p5) return;

  var PAPEL = '#fdf1e3', SECO = [150, 118, 82], MEDIO = [126, 122, 66], VIVO = [80, 98, 44];
  var FLORES = [[186, 84, 66], [206, 150, 58], [116, 108, 160], [196, 122, 138]];
  var MAX_POEMAS = 24;
  var TAU = Math.PI * 2;

  function sorteo(semilla) {
    var a = semilla >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function semillaDe(texto) { var h = 2166136261; for (var i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619); return h; }
  function entre(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function suave(x, a, b) { x = entre((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mezcla(a, b, k) { return a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }); }
  function rgb(c, a) { return 'rgba(' + c.join(',') + ',' + (a === undefined ? 1 : a) + ')'; }
  function verdor(v) { return v < 0.5 ? mezcla(SECO, MEDIO, v * 2) : mezcla(MEDIO, VIVO, v * 2 - 1); }

  // ---------- Sellos: cada hoja se dibuja una vez, apuntando a la derecha desde (0, 0), y se entinta despareja ----------
  var LADO = 128, NIVELES = 5, GRANDES = ['corazon', 'brizna', 'lobulo', 'flor'], sellos = {};

  function manchas(azar) {
    var n = 14, g = [];
    for (var i = 0; i < n * n; i++) g.push(azar());
    return function (x, y) {
      var u = (x / LADO) * (n - 2), w = (y / LADO) * (n - 2), i = Math.floor(u), j = Math.floor(w), f = u - i, k = w - j;
      f = f * f * (3 - 2 * f); k = k * k * (3 - 2 * k);
      return (g[j * n + i] * (1 - f) + g[j * n + i + 1] * f) * (1 - k) + (g[(j + 1) * n + i] * (1 - f) + g[(j + 1) * n + i + 1] * f) * k;
    };
  }

  var FORMAS = {
    // Hoja ovalada con nervaduras
    oval: function (c) {
      c.moveTo(4, 64); c.bezierCurveTo(34, 18, 88, 22, 124, 64); c.bezierCurveTo(88, 106, 34, 110, 4, 64);
      return function () {
        c.moveTo(0, 64); c.lineTo(120, 64);
        for (var x = 22; x < 104; x += 14) { c.moveTo(x, 64); c.lineTo(x + 18, 64 - 26 * Math.sin((x / 118) * Math.PI)); c.moveTo(x, 64); c.lineTo(x + 18, 64 + 26 * Math.sin((x / 118) * Math.PI)); }
      };
    },
    // Pinna de helecho: lóbulos que se achican hacia la punta
    pinna: function (c) {
      for (var i = 0; i < 8; i++) {
        var x = 10 + i * 14, r = 14 * (1 - i / 10);
        [-1, 1].forEach(function (s) { c.moveTo(x + r, 64 + s * r * 0.8); c.ellipse(x + r * 0.4, 64 + s * r * 0.85, r, r * 0.56, s * 0.95, 0, TAU); });
      }
      return function () { c.moveTo(0, 64); c.lineTo(122, 64); };
    },
    // Hoja en forma de corazón, con su red de nervios
    corazon: function (c) {
      c.moveTo(18, 64); c.bezierCurveTo(-8, 20, 34, 2, 62, 14); c.bezierCurveTo(92, 26, 98, 56, 126, 64);
      c.bezierCurveTo(98, 72, 92, 102, 62, 114); c.bezierCurveTo(34, 126, -8, 108, 18, 64);
      return function () {
        c.moveTo(16, 64); c.lineTo(124, 64);
        [-1, 1].forEach(function (s) {
          [[24, 40, 44], [30, 66, 40], [46, 84, 30], [64, 98, 18], [82, 108, 9]].forEach(function (n) {
            c.moveTo(n[0], 64); c.quadraticCurveTo((n[0] + n[1]) / 2, 64 + s * n[2] * 0.4, n[1], 64 + s * n[2]);
          });
          for (var i = 0; i < 6; i++) { c.moveTo(34 + i * 12, 64 + s * 6); c.lineTo(38 + i * 11, 64 + s * (30 - i * 4)); }
        });
      };
    },
    // Lóbulo de trébol
    lobulo: function (c) {
      c.moveTo(4, 64); c.bezierCurveTo(20, 20, 90, -4, 118, 30); c.bezierCurveTo(128, 46, 116, 58, 108, 64);
      c.bezierCurveTo(116, 70, 128, 82, 118, 98); c.bezierCurveTo(90, 132, 20, 108, 4, 64);
      return function () { c.moveTo(4, 64); c.lineTo(102, 64); [-1, 1].forEach(function (s) { c.moveTo(24, 64); c.lineTo(82, 64 + s * 30); c.moveTo(44, 64); c.lineTo(100, 64 + s * 24); }); };
    },
    // Espiguilla
    grano: function (c) {
      [[22, 0, 0], [46, -11, -0.35], [58, 11, 0.35], [80, -8, -0.25], [94, 6, 0.2]].forEach(function (g) { c.moveTo(g[0] + 20, 64 + g[1]); c.ellipse(g[0], 64 + g[1], 21, 8, g[2], 0, TAU); });
      return function () { c.moveTo(0, 64); c.lineTo(96, 64); };
    },
    // Racimo de frutos
    baya: function (c) {
      [[84, 64, 15], [66, 38, 13], [62, 92, 13], [104, 40, 11], [102, 92, 11]].forEach(function (b) { c.moveTo(b[0] + b[2], b[1]); c.arc(b[0], b[1], b[2], 0, TAU); });
      return function () { [[84, 64], [66, 38], [62, 92], [104, 40], [102, 92]].forEach(function (b) { c.moveTo(0, 64); c.quadraticCurveTo(40, 64, b[0], b[1]); }); };
    },
    // Brizna larga
    brizna: function (c) {
      c.moveTo(0, 64); c.quadraticCurveTo(60, 53, 126, 60); c.quadraticCurveTo(60, 63, 0, 64);
      return function () { c.moveTo(0, 64); c.quadraticCurveTo(60, 58, 120, 60); };
    },
  };

  function sello(forma, variante, nivel) {
    var clave = forma + variante + '/' + nivel;
    if (sellos[clave]) return sellos[clave];
    var fino = GRANDES.indexOf(forma) < 0 ? 1 : 2, N = LADO * fino; // las hojas que se ven grandes, con más detalle
    var g = document.createElement('canvas'), c = g.getContext('2d', { willReadFrequently: true });
    g.width = g.height = N;
    c.scale(fino, fino);
    var flor = forma === 'flor', v = nivel / (NIVELES - 1), tinta = flor ? FLORES[variante % FLORES.length] : verdor(v);
    var azar = sorteo(semillaDe(forma) + variante * 977), nervios;
    c.fillStyle = rgb(tinta);
    c.beginPath();
    if (flor) {
      var petalos = 5 + (variante % 4);
      for (var i = 0; i < petalos; i++) { var a = (i / petalos) * TAU; c.moveTo(64, 64); c.ellipse(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34, 28, 62 / petalos + 3, a, 0, TAU); }
    } else nervios = FORMAS[forma](c);
    c.fill();
    // Tinta despareja: donde falta, se ve el papel
    var datos = c.getImageData(0, 0, N, N), d = datos.data, grueso = manchas(azar), corte = flor ? 0.2 : forma === 'corazon' ? 0.52 : 0.46 - v * 0.1;
    for (var y = 0, k = 3; y < N; y++) for (var x = 0; x < N; x++, k += 4) {
      if (!d[k]) continue;
      var m = grueso(x / fino, y / fino) + (azar() - 0.5) * 0.24;
      d[k] *= m < corte ? 0.2 : m < corte + 0.12 ? 0.55 : 0.88;
    }
    c.putImageData(datos, 0, 0);
    if (flor) {
      c.fillStyle = rgb(mezcla(tinta, [60, 42, 24], 0.6));
      for (var j = 0; j < 26; j++) { var r = Math.sqrt(azar()) * 13, b = azar() * TAU; c.beginPath(); c.arc(64 + Math.cos(b) * r, 64 + Math.sin(b) * r, 1.8, 0, TAU); c.fill(); }
    } else {
      c.strokeStyle = rgb(mezcla(tinta, [38, 40, 20], 0.45), 0.85);
      c.lineWidth = forma === 'corazon' ? 0.9 : 1.6;
      c.beginPath();
      nervios();
      c.stroke();
    }
    return (sellos[clave] = g);
  }

  // ---------- Plantas: un eje con hojas y ramas. Los tamaños son fracciones del alto de la planta ----------
  function eje(largo, curva, hojas, ramas) { return { largo: largo, curva: curva, hojas: hojas || [], ramas: ramas || [] }; }
  function hoja(forma, t, ang, tam, u, variante) { return { forma: forma, t: t, ang: ang, tam: tam, u: u, variante: variante || 0 }; }
  function rama(t, ang, e, u) { return { t: t, ang: ang, eje: e, u: u }; }

  var ESPECIES = {
    helecho: function (z) {
      var hojas = [];
      for (var t = 0.2, i = 0; t < 0.99; t += 0.075, i++) [-1, 1].forEach(function (s) { hojas.push(hoja('pinna', t, s * 1.12, 0.05 + 0.2 * Math.pow(1 - t, 0.7), z(), i % 3)); });
      hojas.push(hoja('pinna', 1, 0, 0.09, 0.2, 0));
      return eje(1, 0.35 + z() * 0.3, hojas);
    },
    espiga: function (z) {
      var ramas = [];
      for (var i = 0; i < 9; i++) {
        var t = 0.34 + i * 0.07, granos = [];
        for (var j = 0; j < 5; j++) granos.push(hoja('grano', 0.3 + j * 0.17, j === 4 ? 0 : (j % 2 ? 0.5 : -0.5), 0.085, z(), j % 3));
        ramas.push(rama(t, (i % 2 ? 1 : -1) * (0.55 + z() * 0.2), eje(0.3 * (1.15 - t * 0.6), 0.3 * (i % 2 ? 1 : -1), granos), z() * 0.7));
      }
      return eje(1.1, 0.45 + z() * 0.3, [hoja('grano', 1, 0, 0.1, 0, 0), hoja('grano', 0.95, 0.4, 0.09, 0.2, 1)], ramas);
    },
    umbela: function (z) {
      var ramas = [];
      for (var i = 0; i < 5; i++) {
        var ramitas = [];
        for (var j = 0; j < 4; j++) ramitas.push(rama(0.55 + j * 0.15, (j % 2 ? 1 : -1) * 0.6, eje(0.09, 0, [hoja('baya', 1, 0, 0.075, z(), j % 3)]), z() * 0.6));
        ramas.push(rama(0.42 + i * 0.12, (i % 2 ? 1 : -1) * (0.5 + z() * 0.3), eje(0.36 - i * 0.03, (i % 2 ? -1 : 1) * 0.3, [hoja('baya', 1, 0, 0.09, 0.1, i % 3)], ramitas), z() * 0.4));
      }
      return eje(0.95, 0.2 + z() * 0.3, [hoja('baya', 1, 0, 0.09, 0, 0), hoja('oval', 0.14, 0.7, 0.15, 0.3, 1), hoja('oval', 0.24, -0.7, 0.13, 0.5, 2)], ramas);
    },
    corazon: function (z) { return eje(0.5, 0.5, [hoja('corazon', 1, 1.5, 0.46, 0, 0), hoja('corazon', 0.45, -0.9, 0.24, 0.55 + z() * 0.2, 1)]); },
    trebol: function (z) {
      return eje(0.36, 0.3, [-1.75, 0, 1.75].map(function (a, i) { return hoja('lobulo', 1, a, 0.2, i * 0.1, i); }),
        [rama(0.1, -0.7, eje(0.24, -0.3, [-1.75, 0, 1.75].map(function (a, i) { return hoja('lobulo', 1, a, 0.13, 0.4 + i * 0.1, i); })), 0.3 + z() * 0.2)]);
    },
    ramo: function (z) {
      var hojas = [];
      for (var i = 0; i < 8; i++) hojas.push(hoja('oval', 0.24 + i * 0.1, (i % 2 ? 1 : -1) * 0.75, 0.23 * (1.1 - i * 0.07), z(), i % 3));
      hojas.push(hoja('oval', 1, 0, 0.15, 0, 0));
      return eje(0.85, 0.3 + z() * 0.4, hojas);
    },
    pasto: function (z) {
      var hojas = [];
      for (var i = 0; i < 6; i++) hojas.push(hoja('brizna', 0, (i - 2.5) * 0.2 + (z() - 0.5) * 0.12, 0.45 + z() * 0.35, i * 0.14, i % 3));
      return eje(0.05, 0, hojas);
    },
    flor: function (z) {
      var c = Math.floor(z() * 8);
      return eje(0.8, 0.2 + z() * 0.4, [hoja('flor', 1, 0, 0.17, 0, c), hoja('oval', 0.2, 0.7, 0.16, 0.1, 0), hoja('oval', 0.32, -0.7, 0.15, 0.3, 1), hoja('oval', 0.46, 0.7, 0.11, 0.5, 2)],
        [rama(0.5, -0.5, eje(0.24, 0.3, [hoja('flor', 1, 0, 0.12, 0, c)]), 0.6)]);
    },
    // El poema: una rama por línea y una hoja por palabra. La línea en blanco deja el tallo desnudo.
    poema: function (z, medida) {
      var ramas = [], color = Math.floor(z() * 8);
      medida.forEach(function (n, i) {
        if (!n) return;
        var lado = i % 2 ? 1 : -1, hojas = [];
        for (var j = 0; j < n; j++) hojas.push(hoja('oval', n === 1 ? 1 : 0.25 + (0.75 * j) / (n - 1), j === n - 1 ? 0 : (j % 2 ? 0.7 : -0.7), 0.115, (j / n) * 0.5, j % 3));
        ramas.push(rama(0.14 + i * 0.1, lado * 0.85, eje(0.1 + n * 0.03, -lado * 0.35, hojas), i * 0.04));
      });
      return eje(1, (z() - 0.5) * 0.5, [hoja('flor', 1, 0, 0.2, 0, color)], ramas);
    },
  };

  new p5(function (p) {
    var ancho = 0, alto = 0, isla = {}, fondo, plantas = [], poemas = [], visible = true, listo = false;
    var meta = 0, ahora = 0, tiempo = 0, viento = { x: -999, y: -999, fuerza: 0 };

    function planta(tipo, semilla, x, y, talla, medida) {
      var z = sorteo(semilla), e = ESPECIES[tipo](z, medida), lado = z() < 0.5 ? -1 : 1;
      return { eje: e, lado: lado, x: x, y: y, talla: talla * (0.85 + z() * 0.3), inclina: (z() - 0.5) * 0.3, fase: z() * TAU, retraso: medida ? 0 : z() * 0.3, brote: 1 };
    }
    /** Punto de la isla: dx y dy de -1 a 1 */
    function suelo(dx, dy) { return [isla.x + dx * isla.rx * 0.92 * Math.sqrt(1 - dy * dy * 0.7), isla.y + dy * isla.ry * 0.7]; }

    function plantar(nuevas) {
      var talla = Math.min(alto * 0.56, ancho * 0.6), z = sorteo(3012), tipos = ['espiga', 'helecho', 'flor', 'umbela', 'corazon', 'ramo', 'pasto', 'flor', 'espiga', 'trebol', 'helecho', 'flor', 'umbela', 'pasto', 'ramo', 'trebol', 'flor'];
      var cuantas = Math.round(entre((isla.rx * 2) / (talla * 0.155), 11, 24)), nacidas = plantas.filter(function (q) { return q.fecha; });
      plantas = [];
      for (var i = 0; i < cuantas; i++) {
        var tipo = tipos[i % tipos.length], s = suelo(((i + 0.5) / cuantas) * 2 - 1 + (z() - 0.5) * 0.08, [-0.75, 0.15, -0.25, 0.7][i % 4] + (z() - 0.5) * 0.2);
        plantas.push(planta(tipo, 700 + i * 31, s[0], s[1], talla * (0.86 + ((s[1] - isla.y) / isla.ry) * 0.16)));
      }
      // En una pantalla chica entran menos plantas
      poemas.slice(-Math.round(entre((isla.rx * 2) / (talla * 0.16), 10, MAX_POEMAS))).forEach(function (q) {
        // Cada fecha tiene su lugar, repartido con la proporción áurea
        var dia = Math.round(Date.parse(q.fecha) / 864e5), s = suelo((((dia * 0.618034) % 1) * 2 - 1) * 0.88, ((dia * 0.4142) % 1) * 1.1 - 0.3);
        var v = planta('poema', semillaDe(q.fecha + q.medida.join('')), s[0], s[1], talla * 0.92, q.medida);
        v.fecha = q.fecha;
        v.brote = nuevas && !nacidas.some(function (n) { return n.fecha === q.fecha; }) ? 0 : 1;
        plantas.push(v);
      });
      plantas.sort(function (a, b) { return a.y - b.y; });
    }

    // Papel con fibras y la isla, seca y verde: se dibujan una vez y se funden según la energía
    function tierra(verde) {
      var g = document.createElement('canvas'), d = p.pixelDensity(), z = sorteo(88), c = g.getContext('2d');
      g.width = ancho * d; g.height = alto * d;
      c.scale(d, d);
      var tinta = verde ? VIVO : SECO, n = Math.round(entre(isla.rx * isla.ry * 0.16, 1500, 9000));
      for (var i = 0; i < n; i++) {
        var a = z() * TAU, r = Math.sqrt(z()), x = isla.x + Math.cos(a) * r * isla.rx, y = isla.y + Math.sin(a) * r * isla.ry;
        c.strokeStyle = rgb(tinta, 0.1 + 0.4 * z() * (0.35 + 0.65 * r));
        c.lineWidth = 0.6 + z() * 0.8;
        var l = verde ? 3 + z() * 7 : 1 + z() * 3;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + (z() - 0.5) * l, y - (verde ? l : l * 0.3)); c.stroke();
      }
      if (!verde) for (var h = 0; h < 46; h++) { // hojas caídas
        var s = suelo(z() * 1.9 - 0.95, z() * 1.8 - 0.9), tam = Math.min(ancho, alto) * (0.02 + z() * 0.025);
        c.save(); c.translate(s[0], s[1]); c.rotate(z() * TAU); c.scale(1, 0.45); c.drawImage(sello('oval', h % 3, h % 2), 0, -tam / 2, tam, tam); c.restore();
      }
      return g;
    }
    function medir() {
      ancho = nodo.clientWidth; alto = nodo.clientHeight;
      isla = { x: ancho / 2, y: alto * 0.83, rx: Math.min(ancho * 0.47, alto * 1.05), ry: Math.min(alto * 0.085, ancho * 0.12) };
      var d = p.pixelDensity(), g = document.createElement('canvas'), c = g.getContext('2d'), z = sorteo(5);
      g.width = ancho * d; g.height = alto * d;
      c.scale(d, d);
      c.fillStyle = PAPEL; c.fillRect(0, 0, ancho, alto);
      for (var i = 0; i < (ancho * alto) / 420; i++) {
        c.strokeStyle = z() < 0.5 ? 'rgba(160,126,84,0.07)' : 'rgba(255,255,255,0.4)';
        var x = z() * ancho, y = z() * alto, l = 3 + z() * 12, a = z() * TAU;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); c.stroke();
      }
      fondo = { papel: g, seca: tierra(false), verde: tierra(true) };
      plantar(false);
    }

    p.setup = function () {
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      p.createCanvas(nodo.clientWidth, nodo.clientHeight).parent(nodo);
      p.canvas.setAttribute('aria-hidden', 'true');
      p.frameRate(30);
      medir();
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(nodo);
      listo = true;
    };
    p.windowResized = function () {
      if (!listo || (nodo.clientWidth === ancho && nodo.clientHeight === alto)) return;
      p.resizeCanvas(nodo.clientWidth, nodo.clientHeight, true);
      medir();
      p.redraw();
    };
    nodo.addEventListener('pointermove', function (e) {
      var r = nodo.getBoundingClientRect(), x = e.clientX - r.left;
      if (viento.x > -900) viento.fuerza = entre(viento.fuerza + (x - viento.x) * 0.004, -0.5, 0.5);
      viento.x = x; viento.y = e.clientY - r.top;
    });
    nodo.addEventListener('pointerleave', function () { viento.x = -999; });

    /** Dibuja un eje y todo lo que cuelga de él. v: vigor de la planta; k: parte ya brotada */
    function trazar(c, e, q, x, y, ang, v, k, empuje, grosor, principal) {
      var n = principal ? 14 : 6, largo = e.largo * q.talla * (0.6 + 0.4 * v) * k, paso = largo / n, pts = [[x, y, ang]];
      var seca = Math.pow(1 - v, 1.4), curva = e.curva * (principal ? q.lado : 1);
      for (var i = 1; i <= n; i++) {
        var t = i / n, brisa = Math.sin(tiempo * 0.9 + q.fase + t * 2.2) * 0.035 * t + empuje * t * t;
        // Sin energía el tallo pierde sostén y cae hacia su lado
        var a = ang + curva * t + brisa + (principal ? q.lado * seca * 1.9 * t * t : seca * 0.5 * t * Math.cos(ang) * (1 - Math.sin(ang)));
        x += Math.cos(a) * paso; y += Math.sin(a) * paso;
        pts.push([x, y, a]);
      }
      c.strokeStyle = rgb(mezcla(verdor(v), [58, 44, 20], 0.35), 0.9);
      c.lineWidth = grosor;
      c.setLineDash([7, 1.6, 3, 1.2]);
      c.beginPath();
      pts.forEach(function (s, j) { j ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); });
      c.stroke();
      function en(t) { var f = t * n, j = Math.min(n - 1, Math.floor(f)), r = f - j, a = pts[j], b = pts[j + 1]; return [a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, b[2]]; }
      var presentes = 0.3 + v * 0.85;
      e.ramas.forEach(function (r) {
        if (r.u > presentes || k < r.t) return;
        var s = en(r.t);
        trazar(c, r.eje, q, s[0], s[1], s[2] + r.ang * (principal ? q.lado : 1), v, suave(k, r.t, 1), empuje, Math.max(0.7, grosor * 0.62), false);
      });
      var nivel = Math.round(v * (NIVELES - 1));
      e.hojas.forEach(function (h) {
        var abre = h.forma === 'flor' ? suave(v, 0.3, 0.75) : 1;
        if (h.u > presentes || k < h.t * 0.9 || abre <= 0.02) return;
        var s = en(h.t), a = s[2] + h.ang, tam = h.tam * q.talla * (0.62 + 0.38 * v) * suave(k, h.t * 0.9, 1.0001) * abre;
        a += Math.sin(Math.PI / 2 - a) * seca * 0.9; // cuelga
        c.save();
        c.translate(s[0], s[1]);
        c.rotate(a);
        if (h.forma === 'flor') c.drawImage(sello('flor', h.variante, 4), -tam / 2, -tam / 2, tam, tam);
        else { c.scale(1, 0.4 + 0.6 * Math.min(1, v * 1.5)); c.drawImage(sello(h.forma, h.variante, nivel), 0, -tam / 2, tam, tam); }
        c.restore();
      });
    }

    p.draw = function () {
      if (!visible || !fondo) return;
      var dt = Math.min(p.deltaTime || 33, 100) / 1000, c = p.drawingContext, quieta = !p.isLooping();
      tiempo += dt;
      ahora = quieta ? meta : ahora + (meta - ahora) * (1 - Math.exp(-dt * 1.1));
      viento.fuerza *= Math.exp(-dt * 1.6);

      c.drawImage(fondo.papel, 0, 0, ancho, alto);
      // El mar: líneas de agua alrededor de la isla
      c.lineCap = 'round';
      for (var i = 0; i < 6; i++) {
        var r = 1.05 + i * 0.075;
        c.strokeStyle = rgb([92, 112, 118], 0.42 - i * 0.055);
        c.lineWidth = 1;
        c.setLineDash([26 + i * 9, 14 + i * 12, 8, 20]);
        c.lineDashOffset = tiempo * (i % 2 ? 3 : -3) + i * 40;
        c.beginPath();
        c.ellipse(isla.x, isla.y + i * 2, isla.rx * r, isla.ry * (1.08 + i * 0.2), 0, 0, TAU);
        c.stroke();
      }
      c.lineDashOffset = 0;
      c.globalAlpha = 1 - ahora * 0.8;
      c.drawImage(fondo.seca, 0, 0, ancho, alto);
      c.globalAlpha = Math.min(1, ahora * 1.2);
      c.drawImage(fondo.verde, 0, 0, ancho, alto);
      c.globalAlpha = 1;

      plantas.forEach(function (q) {
        q.brote = quieta ? 1 : Math.min(1, q.brote + dt / 5);
        // Unas despiertan antes que otras; una planta recién nacida del poema llega con algo de vigor propio
        var v = entre((ahora - q.retraso * (1 - ahora)) * 1.05, 0, 1);
        if (q.fecha) v = entre(ahora * 0.9 + 0.12, 0, 1);
        var cerca = Math.exp(-Math.pow((q.x - viento.x) / (q.talla * 0.6), 2));
        trazar(c, q.eje, q, q.x, q.y, -Math.PI / 2 + q.inclina, v, q.brote, viento.fuerza * cerca, Math.max(1.1, q.talla * 0.006), true);
      });
      c.setLineDash([]);

      // Con mucha energía, semillas en el aire
      var aire = suave(ahora, 0.6, 1);
      if (aire > 0) for (var s = 0; s < 26; s++) {
        var u = (s * 0.618 + tiempo * 0.012 * (1 + (s % 3) * 0.4)) % 1, x = isla.x + Math.sin(s * 2.4 + tiempo * 0.15) * isla.rx * 0.9, y = isla.y - u * alto * 0.72;
        c.fillStyle = rgb(s % 3 ? VIVO : FLORES[s % 4], aire * 0.6 * Math.sin(u * Math.PI));
        c.beginPath(); c.arc(x, y, 1.2 + (s % 3) * 0.6, 0, TAU); c.fill();
      }
    };

    window.JardinInsular = {
      mostrar: function (energia, lista) {
        meta = entre(energia, 0, 1);
        if (lista) {
          var antes = poemas.length;
          poemas = lista;
          if (listo) plantar(antes > 0 || arrancada);
        }
        arrancada = true;
        if (listo && !p.isLooping()) p.redraw();
      },
    };
    var arrancada = false;
  }, nodo);
})();
