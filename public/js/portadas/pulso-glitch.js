/*
 * ARTERIA · Pulso · «Retrato en fuga»
 * Obra reactiva (p5.js, modo instancia). El retrato se descompone en bloques y franjas desplazadas,
 * como una señal que se corrompe. El glitch late suave todo el tiempo (un pulso) y crece donde pasa
 * el cursor o el dedo: los píxeles se desprenden hacia la izquierda.
 *
 * Se monta en el círculo [data-retrato] de /pulso/, debajo del encabezado; la imagen sale de ese atributo. La pausa y el movimiento reducido
 * los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  var lienzo = document.querySelector('[data-retrato]');
  if (!lienzo || !window.p5) return;

  new p5(function (p) {
    var img, chica, fondo;
    var ox = 0, oy = 0, dw = 0, dh = 0, escala = 1;
    var k = 0.4; // tamaño del efecto según el del círculo (1 = 800 px)
    var bloques = [];
    var intensidad = 0.08;
    var cursor = { x: -9999, y: -9999, vel: 0, dentro: false, ultimo: 0 };
    var visible = true;
    var latido = 0;

    p.preload = function () {
      img = p.loadImage(lienzo.dataset.retrato);
    };

    function encuadrar() {
      // La cabeza entera en el centro del círculo, con aire alrededor: la foto entra completa a lo
      // ancho y sus bordes se funden con el fondo (ver fundirBordes)
      var w = p.width, h = p.height;
      dh = h * 1.04;
      dw = dh * (img.width / img.height);
      ox = w * 0.5 - dw * 0.56;
      oy = h * 0.5 - dh * 0.455; // mismo aire arriba del pelo que debajo de la barba
      escala = img.width / dw;
      k = Math.max(0.35, w / 800);
    }

    p.setup = function () {
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      var c = p.createCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      c.parent(lienzo);
      c.elt.setAttribute('aria-hidden', 'true');
      chica = img.get();
      chica.resize(Math.max(1, Math.round(img.width / 8)), 0);
      chica.loadPixels();
      // Fondo: el gris claro del papel de la foto (promedio de los bordes izquierdo y derecho)
      var suma = 0, n = 0;
      for (var fx = 0.03; fx < 1; fx += 0.93) for (var fy = 0.05; fy < 0.7; fy += 0.03) { suma += img.get(Math.floor(img.width * fx), Math.floor(img.height * fy))[0]; n++; }
      fondo = p.color(suma / n);
      fundirBordes();
      encuadrar();
      p.noStroke();

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(lienzo);
      }
    };

    // Desvanece los bordes izquierdo, derecho y superior de la foto para que no se vea el rectángulo
    function fundirBordes() {
      var ctx = img.drawingContext, w = img.width, h = img.height;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      [[0, 0, w, 0, 0.2, 0.07], [0, 0, 0, h, 0.1, 0]].forEach(function (b) {
        var g = ctx.createLinearGradient(b[0], b[1], b[2], b[3]);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(b[4], '#000');
        g.addColorStop(1 - b[5], '#000');
        g.addColorStop(1, b[5] ? 'rgba(0,0,0,0)' : '#000');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
      ctx.restore();
    }

    p.windowResized = function () {
      if (!fondo) return; // todavía cargando
      p.resizeCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      encuadrar();
    };

    function mover(x, y) {
      var d = p.dist(x, y, cursor.x, cursor.y);
      cursor.vel = Math.min(80, d);
      cursor.x = x;
      cursor.y = y;
      cursor.dentro = x >= 0 && y >= 0 && x <= p.width && y <= p.height;
      cursor.ultimo = p.millis();
    }
    p.mouseMoved = function () { mover(p.mouseX, p.mouseY); };
    p.mouseDragged = p.mouseMoved;
    p.touchMoved = function () {
      if (p.touches.length) mover(p.touches[0].x, p.touches[0].y);
      return true; // dejar que la página scrollee
    };

    function colorEn(x, y) {
      // Color de la imagen chica en la posición (x, y) del lienzo
      var ix = Math.floor(((x - ox) * escala) / 8);
      var iy = Math.floor(((y - oy) * escala) / 8);
      if (ix < 0 || iy < 0 || ix >= chica.width || iy >= chica.height) return null;
      var i = 4 * (iy * chica.width + ix);
      return chica.pixels[i];
    }

    function soltar(cx, cy, n, dispersion) {
      for (var k = 0; k < n && bloques.length < 1400; k++) {
        var x = cx + p.randomGaussian(0, dispersion);
        var y = cy + p.randomGaussian(0, dispersion * 0.8);
        var g = colorEn(x, y);
        if (g === null) continue;
        var t = p.random([2, 3, 4, 5, 7]);
        bloques.push({
          x: Math.round(x / t) * t,
          y: Math.round(y / t) * t,
          t: t,
          g: g,
          vx: -p.random(0.4, 4.5) * k * 1.4 * (0.6 + intensidad),
          vida: p.random(40, 140),
        });
      }
    }

    p.draw = function () {
      if (!visible) return;

      // Pulso: un latido cada ~2,2 s (doble golpe, como un corazón)
      var ciclo = (p.millis() % 2200) / 2200;
      latido = Math.max(0, 1 - ciclo * 9) * 0.35 + Math.max(0, 1 - Math.abs(ciclo - 0.16) * 14) * 0.2;

      var quieto = p.millis() - cursor.ultimo > 900;
      if (quieto) cursor.vel *= 0.9;
      var sobreImagen = cursor.dentro && cursor.x > ox && cursor.x < ox + dw && !quieto;
      var objetivo = 0.06 + latido + (sobreImagen ? 0.35 + Math.min(1, cursor.vel / 25) * 0.6 : 0);
      intensidad = p.lerp(intensidad, Math.min(1.2, objetivo), 0.08);

      p.background(fondo);
      p.image(img, ox, oy, dw, dh);

      // Franjas desplazadas
      var franjas = Math.floor(intensidad * 16);
      for (var i = 0; i < franjas; i++) {
        var y = p.random(dh);
        if (sobreImagen && p.random() < 0.6) y = p.constrain(cursor.y - oy + p.randomGaussian(0, 60 * k), 0, dh - 1);
        var h = p.random(2, 4 + intensidad * 34 * k);
        var dx = p.randomGaussian(0, 1) * intensidad * 90 * k;
        p.image(img, ox + dx, oy + y, dw, h, 0, y * escala, img.width, h * escala);
      }

      // Separación de canales: un eco claro y otro oscuro, corridos
      if (intensidad > 0.3) {
        var corr = intensidad * 10 * k;
        p.push();
        p.blendMode(p.DIFFERENCE);
        p.tint(255, 40 * intensidad);
        p.image(img, ox + corr, oy, dw, dh);
        p.pop();
      }

      // Bloques que se desprenden hacia la izquierda
      if (sobreImagen) soltar(cursor.x, cursor.y, Math.floor(6 + intensidad * 26), (26 + intensidad * 40) * k);
      if (latido > 0.25) soltar(ox + dw * p.random(0.15, 0.55), oy + dh * p.random(0.1, 0.9), 10, 50 * k);
      for (var j = bloques.length - 1; j >= 0; j--) {
        var b = bloques[j];
        b.x += b.vx;
        b.vida -= 1;
        p.fill(b.g, Math.min(255, b.vida * 3));
        p.rect(b.x, b.y, b.t, b.t);
        if (p.random() < 0.02) p.rect(b.x - b.t * 3, b.y + b.t * 0.4, b.t * 3, 1);
        if (b.vida <= 0) bloques.splice(j, 1);
      }

      // Líneas de barrido
      p.fill(0, 0, 0, 22 * intensidad);
      for (var s = 0; s < intensidad * 6; s++) p.rect(0, p.random(p.height), p.width, 1);
    };
  });
})();
