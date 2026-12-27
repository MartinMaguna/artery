/*
 * ARTERIA · obras p5 de las tarjetas de Ensayos: Estética del dato, El arte del archivo, MÚS1C4,
 * Las máquinas de lo probable y Pestañas cerradas (estas dos son también la portada de su ensayo).
 * Mismo lenguaje que las otras tarjetas (sketch-portadasss-ensayos.js): blanco sobre negro y color
 * cerca del cursor o del dedo. Cada una se monta en su contenedor (campo visual.contenedor del ensayo).
 * La pausa y el movimiento reducido los maneja /js/obras.js; fuera de pantalla no dibujan.
 */
(function () {
  if (!window.p5) return;
  var PALETA = ['#e63946', '#f9c74f', '#f9844a', '#a8dadc', '#457b9d', '#9a4eec', '#00b9e1'];

  /** Crea la obra: preparar(p) al empezar y al cambiar de tamaño; dibujar(p, cursor) en cada cuadro. */
  function montar(id, preparar, dibujar) {
    var nodo = document.getElementById(id);
    if (!nodo) return;
    new p5(function (p) {
      var visible = true, listo = false;
      var cursor = { x: -9999, y: -9999 };
      p.setup = function () {
        p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
        var c = p.createCanvas(nodo.clientWidth, nodo.clientHeight || 300);
        c.parent(nodo);
        c.elt.setAttribute('aria-hidden', 'true');
        p.frameRate(30);
        preparar(p);
        listo = true;
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(nodo);
        }
      };
      p.windowResized = function () {
        if (!listo) return;
        p.resizeCanvas(nodo.clientWidth, nodo.clientHeight || 300);
        preparar(p);
      };
      p.mouseMoved = function () { cursor.x = p.mouseX; cursor.y = p.mouseY; };
      p.touchMoved = function () {
        if (p.touches.length) { cursor.x = p.touches[0].x; cursor.y = p.touches[0].y; }
        return true;
      };
      p.draw = function () { if (visible) dibujar(p, cursor); };
    });
  }

  // ---------- Estética del dato: series que forman un relieve ----------
  (function () {
    var filas = 15, t = 0;
    montar('estetica-dato-container', function () {}, function (p, cursor) {
      t += 0.006;
      p.background(0);
      var paso = p.width / 64;
      var alto = p.height / (filas + 3);
      for (var f = 0; f < filas; f++) {
        var base = alto * (f + 3.2);
        var ys = [];
        for (var i = 0; i <= 64; i++) {
          var centro = Math.exp(-Math.pow((i - 32 - 8 * Math.sin(f * 0.7)) / 13, 2));
          ys.push(base - Math.pow(p.noise(i * 0.16, f * 0.9, t), 1.6) * alto * (0.7 + centro * 6));
        }
        // Tapa las series de atrás
        p.noStroke();
        p.fill(0);
        p.beginShape();
        p.vertex(0, base + 2);
        for (var a = 0; a <= 64; a++) p.vertex(a * paso, ys[a]);
        p.vertex(p.width, base + 2);
        p.endShape(p.CLOSE);
        for (var k = 0; k < 64; k++) {
          var x = k * paso;
          var cerca = p.dist(cursor.x, cursor.y, x, ys[k]) < 60;
          p.strokeWeight(cerca ? 1.8 : 1);
          p.stroke(cerca ? PALETA[(k + f) % PALETA.length] : 235);
          p.line(x, ys[k], x + paso, ys[k + 1]);
          // Cada dato, un punto; cerca del cursor baja su barra hasta el eje
          if (cerca) {
            p.line(x, ys[k], x, base);
            p.noStroke();
            p.fill(PALETA[(k + f) % PALETA.length]);
            p.circle(x, ys[k], 5);
          }
        }
      }
    });
  })();

  // ---------- El arte del archivo: estantes de carpetas que se asoman ----------
  (function () {
    var estantes = [];
    montar('arte-archivo-container', function (p) {
      p.randomSeed(7);
      estantes = [];
      var n = 5;
      for (var e = 0; e < n; e++) {
        var x = 4, lomos = [];
        while (x < p.width - 4) {
          var w = p.random([3, 4, 5, 7, 9, 13]);
          lomos.push({
            x: x, w: Math.min(w, p.width - 4 - x), h: p.random(0.6, 0.88), g: p.random([30, 60, 105, 160, 215, 245]),
            sube: 0, marca: p.random(0.15, 0.6), c: p.random(PALETA), etiqueta: p.random() < 0.45,
          });
          x += w + 1.5;
          if (p.random() < 0.05) x += p.random(8, 26); // lo que falta también es archivo
        }
        estantes.push(lomos);
      }
    }, function (p, cursor) {
      p.background(0);
      var alto = p.height / estantes.length;
      // Sin cursor, una mano invisible recorre los estantes
      var fila = Math.floor(p.frameCount / 150) % estantes.length;
      var guia = ((p.frameCount % 150) / 150) * p.width * 1.2 - p.width * 0.1;
      p.noStroke();
      estantes.forEach(function (lomos, e) {
        var piso = alto * (e + 1) - 3;
        lomos.forEach(function (l) {
          var cx = l.x + l.w / 2;
          var cerca = p.dist(cursor.x, cursor.y, cx, piso - alto / 2) < 55;
          var consulta = e === fila && Math.abs(cx - guia) < 12;
          l.sube = p.lerp(l.sube, cerca || consulta ? 1 : 0, 0.18);
          var h = alto * l.h;
          var y = piso - h - l.sube * alto * 0.16;
          if (cerca) p.fill(l.c); else p.fill(p.lerp(l.g, 255, l.sube));
          p.rect(l.x, y, l.w, h);
          if (l.etiqueta && l.w > 4) {
            p.fill(l.g > 120 || cerca ? 0 : 240);
            p.rect(l.x + 1.2, y + h * l.marca, l.w - 2.4, h * 0.16);
          }
        });
        p.fill(255);
        p.rect(0, piso, p.width, 1);
      });
    });
  })();

  // ---------- MÚS1C4: tiras sonoras que se combinan (los sonetos cortados de Queneau) ----------
  (function () {
    var N = 14, tiras = [];
    function tira(p) {
      return { tipo: Math.floor(p.random(4)), semilla: p.random(1000), f: p.random(0.05, 0.3), dx: 0 };
    }
    montar('musica-ensayo-container', function (p) {
      tiras = [];
      for (var i = 0; i < N; i++) tiras.push(tira(p));
    }, function (p, cursor) {
      p.background(0);
      var h = p.height / N;
      // Cada tanto se da vuelta una tira: entra otra versión del mismo verso
      if (p.frameCount % 40 === 0) {
        var k = Math.floor(p.random(N));
        tiras[k] = tira(p);
        tiras[k].dx = p.random([-1, 1]) * p.width;
      }
      tiras.forEach(function (q, i) {
        q.dx *= 0.86;
        var cy = h * (i + 0.5);
        var toca = Math.abs(cursor.y - cy) < h * 1.6 && cursor.x >= 0 && cursor.x <= p.width;
        var t = p.frameCount * (toca ? 0.16 : 0.04);
        p.stroke(255, 60);
        p.strokeWeight(0.5);
        p.line(0, h * (i + 1), p.width, h * (i + 1));
        for (var x = 0; x < p.width; x += 4) {
          var cerca = toca && Math.abs(cursor.x - x) < 80;
          var c = cerca ? PALETA[(i + Math.floor(x / 24)) % PALETA.length] : 255;
          var X = x + q.dx;
          var n = p.noise(x * 0.02 + q.semilla, i, t * 0.4);
          p.stroke(c);
          p.strokeWeight(1.2);
          if (q.tipo === 0) { // onda
            p.line(X, cy + Math.sin(x * q.f + t) * h * 0.38 * n * 1.6, X + 4, cy + Math.sin((x + 4) * q.f + t) * h * 0.38 * n * 1.6);
          } else if (q.tipo === 1) { // intensidad
            var a = Math.pow(n, 2) * h * 1.5;
            p.line(X, cy - Math.min(a, h * 0.45), X, cy + Math.min(a, h * 0.45));
          } else if (q.tipo === 2) { // ritmo
            if (Math.floor((x + q.semilla) / 12) % 3 !== 1 && n > 0.36) { p.strokeWeight(h * 0.34); p.strokeCap(p.SQUARE); p.line(X, cy, X + 4, cy); }
          } else if (x % 16 === 0) { // alturas
            p.noStroke();
            p.fill(c);
            p.circle(X, cy + (n - 0.5) * h * 1.2, h * 0.26);
          }
        }
      });
    });
  })();

  // ---------- Las máquinas de lo probable: caminos que se bifurcan según su probabilidad ----------
  (function () {
    var caminos = [], PASOS = 9, elegido = null, desde = 0;
    montar('maquinas-probable-container', function (p) {
      p.randomSeed(2017);
      caminos = [];
      for (var i = 0; i < 230; i++) {
        var y = 0, prob = 1, puntos = [0];
        for (var k = 1; k <= PASOS; k++) {
          var salto = p.randomGaussian(0, 1);
          prob *= Math.exp(-salto * salto / 9);
          y += Math.round(salto * 1.3) / 1.3 * (0.35 + k * 0.05);
          puntos.push(y);
        }
        caminos.push({ y: puntos, prob: prob, c: PALETA[i % PALETA.length] });
      }
      elegido = null;
    }, function (p, cursor) {
      p.background(0);
      p.noFill();
      var dx = p.width / PASOS, dy = p.height / 9;
      function trazar(c, hasta) {
        p.beginShape();
        for (var k = 0; k <= PASOS; k++) {
          var u = Math.min(1, Math.max(0, hasta * PASOS - k + 1));
          if (u <= 0) break;
          var a = c.y[Math.max(0, k - 1)], y = a + (c.y[k] - a) * u, x = k === 0 ? 0 : (k - 1 + u) * dx;
          y = p.height / 2 + y * dy + Math.sin(p.frameCount * 0.012 + k + c.y[k]) * 2;
          if (k === 0) { p.vertex(0, p.height / 2); p.vertex(dx * 0.15, p.height / 2); } else p.bezierVertex(x - dx * 0.5, p.height / 2 + a * dy, x - dx * 0.5, y, x, y);
        }
        p.endShape();
      }
      caminos.forEach(function (c) {
        p.stroke(255, 18 + c.prob * 190);
        p.strokeWeight(0.5 + c.prob * 1.6);
        trazar(c, 1);
      });
      // Con el cursor se elige el camino que pasa más cerca; sin él, cada tanto se prueba uno improbable
      if (cursor.x >= 0 && cursor.x <= p.width && cursor.y >= 0 && cursor.y <= p.height) {
        var k = Math.max(1, Math.round(cursor.x / dx)), mejor = 1e9;
        caminos.forEach(function (c) { var d = Math.abs(p.height / 2 + c.y[k] * dy - cursor.y); if (d < mejor) { mejor = d; if (elegido !== c) { elegido = c; desde = p.frameCount - 90; } } });
      } else if (!elegido || p.frameCount - desde > 190) {
        var raros = caminos.filter(function (c) { return c.prob < 0.25; });
        elegido = p.random(raros.length ? raros : caminos);
        desde = p.frameCount;
      }
      p.stroke(elegido.c);
      p.strokeWeight(2.4);
      trazar(elegido, Math.min(1, (p.frameCount - desde) / 90));
      p.noStroke();
      p.fill(255);
      p.circle(3, p.height / 2, 9);
    });
  })();

  // ---------- Pestañas cerradas: ventanas que se cierran y el hilo que queda entre ellas ----------
  (function () {
    var hojas = [];
    function hoja(p, i) {
      var w = p.width * p.random(0.26, 0.42);
      return { x: p.random(p.width * 0.02, p.width * 0.98 - w), y: p.random(p.height * 0.1, p.height * 0.62), w: w, h: p.height * p.random(0.24, 0.36), pest: p.random(0.3, 0.5), lineas: [0, 1, 2, 3, 4].map(function () { return p.random(0.35, 0.95); }), c: PALETA[i % PALETA.length], abre: 0, cierra: false };
    }
    montar('pestanas-cerradas-container', function (p) {
      p.randomSeed(1580);
      hojas = [];
      for (var i = 0; i < 8; i++) { hojas.push(hoja(p, i)); hojas[i].abre = 1; }
    }, function (p, cursor) {
      p.background(0);
      if (p.frameCount % 110 === 0) hojas[0].cierra = true;
      // El hilo une una pestaña con la siguiente: lo que una lectura le dice a la otra
      p.noFill();
      p.strokeWeight(1);
      for (var i = 1; i < hojas.length; i++) {
        var a = hojas[i - 1], b = hojas[i], ax = a.x + a.w / 2, ay = a.y + a.h / 2, bx = b.x + b.w / 2, by = b.y + b.h / 2;
        p.stroke(255, 110 * Math.min(a.abre, b.abre));
        p.bezier(ax, ay, ax, ay - p.height * 0.4, bx, by + p.height * 0.4, bx, by);
      }
      hojas.forEach(function (h) {
        h.abre = p.lerp(h.abre, h.cierra ? 0 : 1, h.cierra ? 0.09 : 0.06);
        var encima = cursor.x > h.x && cursor.x < h.x + h.w && cursor.y > h.y && cursor.y < h.y + h.h;
        var alto = h.h * h.abre, t = 12, y = h.y + (h.h - alto) / 2, color = encima ? h.c : 255;
        if (h.abre < 0.03) return;
        p.fill(0, 225);
        p.stroke(color, 255 * h.abre);
        p.strokeWeight(encima ? 2 : 1.2);
        p.beginShape();
        p.vertex(h.x, y + alto); p.vertex(h.x, y - t * h.abre + 3); p.vertex(h.x + 3, y - t * h.abre);
        p.vertex(h.x + h.w * h.pest - 6, y - t * h.abre); p.vertex(h.x + h.w * h.pest, y); p.vertex(h.x + h.w, y); p.vertex(h.x + h.w, y + alto);
        p.endShape(p.CLOSE);
        var cx = h.x + h.w * h.pest - 13, cy = y - t * h.abre / 2 + 0.5;
        p.line(cx - 2.5, cy - 2.5, cx + 2.5, cy + 2.5);
        p.line(cx + 2.5, cy - 2.5, cx - 2.5, cy + 2.5);
        p.stroke(color, 130 * h.abre);
        h.lineas.forEach(function (l, i) { var ly = y + alto * (0.2 + i * 0.15); p.line(h.x + 10, ly, h.x + 10 + (h.w - 20) * l, ly); });
      });
      // La que se cerró deja su lugar a otra
      if (hojas[0].cierra && hojas[0].abre < 0.03) { hojas.shift(); hojas.push(hoja(p, p.frameCount)); }
    });
  })();
})();
