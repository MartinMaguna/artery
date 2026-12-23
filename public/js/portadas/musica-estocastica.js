/*
 * ARTERIA · Música · «Partitura estocástica»
 * Portada generativa (p5.js, modo instancia): una partitura gráfica que avanza de derecha a izquierda.
 * Los eventos sonoros aparecen al azar como en un proceso de Poisson y toman formas de la música del
 * siglo XX: nubes de granos (música estocástica), haces de glissandi rectos (masas de cuerdas),
 * barras de duración y registro (partituras aleatorias), cintas cortadas y en bucle (música concreta)
 * y una onda de osciloscopio (música electrónica) que se excita cuando un evento cruza el cabezal.
 * El cursor o el dedo agrega eventos a su altura y cambia la frecuencia de la onda.
 *
 * La pausa y el movimiento reducido los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  var lienzo = document.querySelector('[data-portada="musica-estocastica"]') || document.querySelector('.portada__lienzo');
  if (!lienzo || !window.p5) return;

  new p5(function (p) {
    var eventos = [];
    var visible = true;
    var cabezal = 0;
    var energia = 0;
    var fase = 0;
    var cursor = { x: -1, y: -1, ultimo: -9999 };
    var velocidad = 1.1;

    p.setup = function () {
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      var c = p.createCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      c.parent(lienzo);
      c.elt.setAttribute('aria-hidden', 'true');
      cabezal = p.width * 0.32;
      // Arranca con la partitura ya poblada
      for (var x = 0; x < p.width + 200; x += 14) if (p.random() < 0.18) crear(x, null);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(lienzo);
      }
    };

    p.windowResized = function () {
      p.resizeCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      cabezal = p.width * 0.32;
    };

    function mover(x, y) { cursor.x = x; cursor.y = y; cursor.ultimo = p.millis(); }
    p.mouseMoved = function () { mover(p.mouseX, p.mouseY); };
    p.mouseDragged = p.mouseMoved;
    p.touchMoved = function () {
      if (p.touches.length) mover(p.touches[0].x, p.touches[0].y);
      return true;
    };
    p.mousePressed = function () {
      if (p.mouseX >= 0 && p.mouseY >= 0 && p.mouseX <= p.width && p.mouseY <= p.height) {
        for (var i = 0; i < 4; i++) crear(p.mouseX + p.random(-40, 40), p.mouseY);
      }
    };

    function crear(x, yPreferida) {
      var h = p.height;
      var y = yPreferida !== null ? yPreferida + p.randomGaussian(0, h * 0.06) : p.random(h * 0.08, h * 0.92);
      var tipo = p.random();
      var e = { x: x, y: y, brillo: 0 };
      if (tipo < 0.32) {
        // Nube de granos: puntos con distribución gaussiana
        e.tipo = 'nube';
        e.r = p.random(18, 90);
        e.puntos = [];
        var n = Math.floor(p.random(25, 110));
        for (var i = 0; i < n; i++) {
          e.puntos.push([p.randomGaussian(0, e.r * 0.5), p.randomGaussian(0, e.r * 0.35), p.random(1, 3.2)]);
        }
        e.ancho = e.r * 2;
      } else if (tipo < 0.55) {
        // Haz de glissandi: rectas que van de un registro a otro
        e.tipo = 'glissandi';
        e.largo = p.random(90, 320);
        e.lineas = Math.floor(p.random(4, 16));
        e.sep0 = p.random(2, 9);
        e.sep1 = p.random(-6, 14);
        e.dy = p.random(-h * 0.35, h * 0.35);
        e.ancho = e.largo;
      } else if (tipo < 0.78) {
        // Barras de duración y registro (partitura aleatoria)
        e.tipo = 'barra';
        var horizontal = p.random() < 0.7;
        e.w = horizontal ? p.random(12, 160) : p.random(2, 6);
        e.h = horizontal ? p.random(1.5, 7) : p.random(14, 120);
        e.ancho = e.w;
      } else if (tipo < 0.9) {
        // Cinta cortada y en bucle (música concreta): un empalme diagonal y su eco
        e.tipo = 'cinta';
        e.w = p.random(60, 180);
        e.ecos = Math.floor(p.random(2, 5));
        e.ancho = e.w * 1.4;
      } else {
        // Notas puntuales: círculos de distinto tamaño
        e.tipo = 'notas';
        e.notas = [];
        for (var k = 0; k < Math.floor(p.random(2, 7)); k++) {
          e.notas.push([p.random(0, 120), p.randomGaussian(0, 40), p.random(3, 14), p.random() < 0.5]);
        }
        e.ancho = 130;
      }
      eventos.push(e);
    }

    function dibujar(e) {
      var a = 70 + e.brillo * 185;
      p.stroke(255, a);
      p.fill(255, a);
      if (e.tipo === 'nube') {
        p.noStroke();
        for (var i = 0; i < e.puntos.length; i++) {
          var q = e.puntos[i];
          p.circle(e.x + q[0], e.y + q[1], q[2]);
        }
      } else if (e.tipo === 'glissandi') {
        p.strokeWeight(0.8);
        for (var j = 0; j < e.lineas; j++) {
          p.line(e.x, e.y + j * e.sep0, e.x + e.largo, e.y + e.dy + j * e.sep1);
        }
      } else if (e.tipo === 'barra') {
        p.noStroke();
        p.rect(e.x, e.y - e.h / 2, e.w, e.h);
      } else if (e.tipo === 'cinta') {
        p.noFill();
        p.strokeWeight(1);
        for (var k = 0; k < e.ecos; k++) {
          var dx = k * e.w * 0.18;
          p.stroke(255, a * (1 - k / (e.ecos + 1)));
          p.rect(e.x + dx, e.y - 6, e.w, 12);
          p.line(e.x + dx + e.w * 0.62, e.y - 6, e.x + dx + e.w * 0.72, e.y + 6); // empalme
        }
      } else {
        p.strokeWeight(1);
        for (var m = 0; m < e.notas.length; m++) {
          var nota = e.notas[m];
          if (nota[3]) { p.noFill(); } else { p.fill(255, a); }
          p.circle(e.x + nota[0], e.y + nota[1], nota[2]);
          p.line(e.x + nota[0] + nota[2] / 2, e.y + nota[1], e.x + nota[0] + nota[2] / 2, e.y + nota[1] - 26);
        }
      }
    }

    p.draw = function () {
      if (!visible) return;
      p.background(10, 10, 12);

      // Pentagrama tenue: registros de frecuencia
      p.strokeWeight(1);
      for (var r = 1; r < 12; r++) {
        var yy = (p.height * r) / 12;
        p.stroke(255, r % 3 === 0 ? 16 : 7);
        p.line(0, yy, p.width, yy);
      }

      // Proceso de Poisson: más eventos cerca del cursor
      var activo = p.millis() - cursor.ultimo < 1500;
      var tasa = 0.05 + (activo ? 0.12 : 0);
      if (p.random() < tasa) crear(p.width + 20, activo && p.random() < 0.7 ? cursor.y : null);
      if (activo && p.random() < 0.08) crear(Math.max(cabezal + 40, cursor.x), cursor.y);

      // Avanzar y dibujar
      var golpe = 0;
      for (var i = eventos.length - 1; i >= 0; i--) {
        var e = eventos[i];
        e.x -= velocidad;
        var sonando = e.x < cabezal && e.x + e.ancho > cabezal;
        e.brillo = p.lerp(e.brillo, sonando ? 1 : 0, 0.15);
        if (sonando) golpe += 0.02;
        dibujar(e);
        if (e.x + e.ancho < -40) eventos.splice(i, 1);
      }
      energia = p.lerp(energia, Math.min(1, golpe), 0.1);

      // Cabezal de lectura
      p.stroke(255, 90);
      p.strokeWeight(1);
      p.line(cabezal, 0, cabezal, p.height);

      // Osciloscopio: suma de senos; frecuencia según la altura del cursor
      var base = activo ? p.map(cursor.y, 0, p.height, 0.06, 0.01, true) : 0.022;
      fase += 0.06 + energia * 0.2;
      var amp = p.height * (0.03 + energia * 0.12);
      var centro = p.height * 0.5;
      p.noFill();
      p.stroke(255, 150 + energia * 100);
      p.strokeWeight(1.2);
      p.beginShape();
      for (var x = 0; x < p.width; x += 3) {
        var cerca = Math.exp(-Math.pow((x - cabezal) / (p.width * 0.25), 2));
        var y =
          Math.sin(x * base + fase) * 0.6 +
          Math.sin(x * base * 2.01 - fase * 1.3) * 0.25 +
          (Math.sin(x * base * 0.5 + fase * 0.5) > 0 ? 0.15 : -0.15); // un poco de onda cuadrada
        p.vertex(x, centro + y * amp * (0.35 + cerca));
      }
      p.endShape();
    };
  });
})();
