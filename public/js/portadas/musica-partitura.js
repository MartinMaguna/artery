/*
 * ARTERIA · Música · «Partitura para máquina»
 * Portada generativa (p5.js, modo instancia). Una hoja de notación gráfica en franjas horizontales,
 * en homenaje a las partituras de la primera música hecha con computadoras (Londres, 1968): escaleras
 * de registro, cuñas, haces de rectas, barras de duración, tramas y diagonales que cruzan los sistemas.
 * Cada franja se corre muy despacio, a su velocidad. Al cursor o al dedo solo aparecen algunas notas.
 *
 * Las franjas se dibujan una vez y después solo se desplazan. La pausa y el movimiento reducido los
 * maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  var lienzo = document.querySelector('.portada__lienzo');
  if (!lienzo || !window.p5) return;
  var TINTA = '#ececec', PAPEL = '#0b0b0d';

  new p5(function (p) {
    var franjas = [], notas = [], cruces = [];
    var visible = true, listo = false;
    var ultima = { x: -999, y: -999, t: -9999 };
    var densidad = 1;

    p.setup = function () {
      densidad = Math.min(2, window.devicePixelRatio || 1);
      p.pixelDensity(densidad);
      var c = p.createCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      c.parent(lienzo);
      c.elt.setAttribute('aria-hidden', 'true');
      componer();
      listo = true;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(lienzo);
      }
    };
    p.windowResized = function () {
      if (!listo) return;
      p.resizeCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      componer();
    };

    // ---------- Vocabulario gráfico: cada motivo ocupa de x a x + w dentro de una franja de alto h ----------
    var MOTIVOS = {
      escalera: function (c, w, h) {
        var y = h * p.random(0.55, 0.8), x = 0;
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(0, y);
        while (x < w) {
          x = Math.min(w, x + p.random(12, 60));
          c.lineTo(x, y);
          if (x < w) { y = p.constrain(y + p.random([-1, 1, -0.6, 0.6]) * h * 0.25, h * 0.15, h * 0.88); c.lineTo(x, y); }
        }
        c.stroke();
        c.strokeRect(w * 0.4, h * 0.18, p.random(18, 40), h * 0.4);
        c.strokeRect(w * 0.4 + 6, h * 0.28, 8, h * 0.2);
      },
      cunas: function (c, w, h) {
        // Siluetas llenas que crecen y caen
        var x = 0;
        while (x < w - 20) {
          var a = p.random(30, 120), pico = h * p.random(0.12, 0.6);
          c.beginPath();
          c.moveTo(x, h * 0.92);
          c.lineTo(x + a * p.random(0.1, 0.9), pico);
          c.lineTo(Math.min(w, x + a), h * 0.92);
          c.fill();
          x += a * p.random(0.7, 1.3);
        }
      },
      abanico: function (c, w, h) {
        // Haz de rectas: glissandi que abren desde un punto
        var n = Math.floor(p.random(9, 18)), y0 = h * p.random(0.2, 0.8), sube = p.random() < 0.5;
        c.lineWidth = 0.8;
        c.beginPath();
        for (var i = 0; i < n; i++) {
          var y1 = h * (0.08 + (0.84 * i) / (n - 1));
          c.moveTo(sube ? 0 : w, y0);
          c.lineTo(sube ? w : 0, y1);
        }
        c.stroke();
      },
      barras: function (c, w, h) {
        // Duraciones: bloques horizontales en registros fijos
        for (var r = 0; r < 4; r++) {
          var x = p.random(0, 30);
          while (x < w) {
            var l = p.random(8, 90);
            if (p.random() < 0.6) c.fillRect(x, h * (0.18 + r * 0.2), Math.min(l, w - x), p.random([1.5, 2, 4, 7]));
            x += l + p.random(4, 30);
          }
        }
      },
      trama: function (c, w, h) {
        // Rombo tramado y su eco
        var cx = w * p.random(0.3, 0.7), cy = h * 0.5, r = h * 0.4;
        c.save();
        c.beginPath();
        c.moveTo(cx - r * 1.1, cy + r * 0.2); c.lineTo(cx - r * 0.1, cy - r); c.lineTo(cx + r * 1.1, cy - r * 0.2); c.lineTo(cx + r * 0.1, cy + r);
        c.closePath();
        c.clip();
        for (var y = cy - r; y < cy + r; y += 3) for (var x = cx - r * 1.2; x < cx + r * 1.2; x += 3) if (p.random() < 0.62) c.fillRect(x, y, 2.2, 2);
        c.restore();
        c.lineWidth = 0.8;
        c.strokeRect(0, h * 0.3, w * 0.22, h * 0.16);
        c.strokeRect(w * 0.8, h * 0.5, w * 0.2, h * 0.12);
      },
      sosten: function (c, w, h) {
        // Líneas largas y cortes verticales
        c.lineWidth = 1;
        c.beginPath();
        [0.3, 0.36, 0.7].forEach(function (y) { c.moveTo(0, h * y); c.lineTo(w, h * y); });
        for (var i = 0; i < 6; i++) { var x = p.random(w); c.moveTo(x, h * 0.3); c.lineTo(x, h * p.random(0.5, 0.92)); }
        c.stroke();
        c.fillRect(w * p.random(0.1, 0.5), h * 0.7, w * p.random(0.2, 0.45), h * 0.12);
      },
      puertas: function (c, w, h) {
        // Cajas de línea: un proceso que entra y sale
        c.lineWidth = 1.2;
        var x = 0, y = h * 0.78;
        c.beginPath();
        c.moveTo(0, y);
        while (x < w - 30) {
          var a = p.random(16, 60), v = p.random(14, 60), t = h * p.random(0.15, 0.5);
          x += v; c.lineTo(x, y); c.lineTo(x, t);
          x += a; c.lineTo(x, t); c.lineTo(x, y);
        }
        c.lineTo(w, y);
        c.stroke();
      },
      triangulo: function (c, w, h) {
        // Cuña larga y sólida, de silencio a pleno
        c.beginPath();
        if (p.random() < 0.5) { c.moveTo(0, h * 0.5); c.lineTo(w, h * 0.14); c.lineTo(w, h * 0.86); }
        else { c.moveTo(0, h * 0.86); c.lineTo(w, h * 0.86); c.lineTo(w * 0.1, h * 0.2); }
        c.fill();
      },
    };

    function componer() {
      p.randomSeed(1968);
      franjas = [];
      notas = [];
      var arriba = p.height * 0.06, abajo = p.height * 0.97;
      var pesos = p.width < 600 ? [1, 0.6, 1.2, 0.7, 1, 0.8, 1.2] : [1, 0.55, 1.15, 0.7, 1, 0.6, 1.2, 0.8];
      var suma = pesos.reduce(function (a, b) { return a + b; }, 0);
      var nombres = Object.keys(MOTIVOS), y = arriba, mazo = [];
      pesos.forEach(function (peso, i) {
        var h = ((abajo - arriba) * peso) / suma;
        var ancho = Math.ceil(p.width * 1.5);
        var g = document.createElement('canvas');
        g.width = Math.ceil(ancho * densidad);
        g.height = Math.ceil(h * densidad);
        var c = g.getContext('2d');
        c.scale(densidad, densidad);
        c.fillStyle = c.strokeStyle = TINTA;
        var x = 0;
        while (x < ancho - 60) {
          if (!mazo.length) mazo = p.shuffle(nombres.slice());
          var w = Math.min(p.random(130, 330), ancho - x - 10);
          c.save();
          c.translate(x, 0);
          MOTIVOS[mazo.pop()](c, w, h);
          c.restore();
          x += w + p.random([0, 0, 24, 70]);
        }
        franjas.push({ g: g, y: y, h: h, ancho: ancho, x: p.random(ancho), v: p.random(0.12, 0.38), doble: i % 3 === 0 });
        y += h;
      });
      // Diagonales finas que atraviesan varios sistemas
      cruces = [];
      for (var k = 0; k < 7; k++) {
        cruces.push([p.random(-0.1, 0.6) * p.width, p.random(0.1, 0.9) * p.height, p.random(0.5, 1.1) * p.width, p.random(0.1, 0.9) * p.height]);
      }
    }

    // ---------- Notas: la única respuesta al cursor ----------
    function mover(x, y) {
      if (!listo || x < 0 || y < 0 || x > p.width || y > p.height) return;
      if (p.dist(x, y, ultima.x, ultima.y) < 55 || p.millis() - ultima.t < 140) return;
      ultima = { x: x, y: y, t: p.millis() };
      notas.push({
        x: x + p.random(-26, 26), y: y + p.random(-26, 26), s: p.random(15, 24), nace: p.millis(),
        tipo: p.random(['negra', 'corchea', 'corchea', 'blanca', 'dos']), giro: p.random(-0.12, 0.12),
      });
      if (notas.length > 14) notas.shift();
    }
    p.mouseMoved = function () { mover(p.mouseX, p.mouseY); };
    p.mouseDragged = p.mouseMoved;
    p.touchStarted = p.touchMoved = function () {
      if (p.touches.length) mover(p.touches[0].x, p.touches[0].y);
      return true;
    };

    function trazarNota(c, n, s) {
      var alto = s * 2.7;
      function cabeza(x, y) {
        c.save();
        c.translate(x, y);
        c.rotate(-0.38);
        c.beginPath();
        c.ellipse(0, 0, s * 0.62, s * 0.44, 0, 0, Math.PI * 2);
        if (n.tipo === 'blanca') { c.lineWidth += s * 0.13; c.stroke(); } else { c.fill(); c.stroke(); }
        c.restore();
      }
      function plica(x, y, h) { c.beginPath(); c.moveTo(x + s * 0.55, y - s * 0.12); c.lineTo(x + s * 0.55, y - h); c.stroke(); }
      cabeza(0, 0);
      plica(0, 0, alto);
      if (n.tipo === 'corchea') {
        c.beginPath();
        c.moveTo(s * 0.55, -alto);
        c.bezierCurveTo(s * 0.7, -alto + s * 0.8, s * 1.6, -alto + s * 0.9, s * 1.15, -alto + s * 1.9);
        c.bezierCurveTo(s * 1.35, -alto + s * 1.2, s * 0.8, -alto + s * 1.05, s * 0.55, -alto + s * 0.85);
        c.fill();
        c.stroke();
      } else if (n.tipo === 'dos') {
        cabeza(s * 1.9, -s * 0.3);
        plica(s * 1.9, -s * 0.3, alto - s * 0.1);
        c.beginPath();
        c.moveTo(s * 0.55, -alto); c.lineTo(s * 2.45, -alto - s * 0.3); c.lineTo(s * 2.45, -alto + s * 0.15); c.lineTo(s * 0.55, -alto + s * 0.45);
        c.closePath();
        c.fill();
        c.stroke();
      }
    }

    p.draw = function () {
      if (!visible) return;
      var c = p.drawingContext;
      p.background(PAPEL);

      franjas.forEach(function (f) {
        f.x = (f.x + f.v) % f.ancho;
        c.drawImage(f.g, -f.x, f.y, f.ancho, f.h);
        if (f.ancho - f.x < p.width) c.drawImage(f.g, f.ancho - f.x, f.y, f.ancho, f.h);
        c.fillStyle = TINTA;
        c.fillRect(0, f.y, p.width, 1);
        if (f.doble) c.fillRect(0, f.y + 4, p.width, 2.5);
      });
      c.strokeStyle = 'rgba(236,236,236,0.55)';
      c.lineWidth = 0.8;
      c.beginPath();
      cruces.forEach(function (d) { c.moveTo(d[0], d[1]); c.lineTo(d[2], d[3]); });
      // La hoja está hecha de dos páginas pegadas
      c.moveTo(p.width / 2, p.height * 0.06);
      c.lineTo(p.width / 2, p.height * 0.97);
      c.stroke();

      for (var i = notas.length - 1; i >= 0; i--) {
        var n = notas[i], edad = (p.millis() - n.nace) / 1000;
        if (edad > 2.6) { notas.splice(i, 1); continue; }
        var alfa = Math.min(1, edad * 6) * Math.min(1, (2.6 - edad) / 0.9);
        c.save();
        c.globalAlpha = alfa;
        c.translate(n.x, n.y - edad * 7);
        c.rotate(n.giro);
        c.lineJoin = 'round';
        // Halo del color del papel para que se lea sobre la partitura
        c.fillStyle = c.strokeStyle = PAPEL;
        c.lineWidth = 13;
        trazarNota(c, n, n.s);
        c.fillStyle = c.strokeStyle = '#fff';
        c.lineWidth = 2.2;
        trazarNota(c, n, n.s);
        c.restore();
      }
    };
  });
})();
