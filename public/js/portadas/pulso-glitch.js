/*
 * ARTERIA · Pulso · «Retrato en fuga»
 * Obra reactiva (p5.js, modo instancia). El retrato se descompone en bloques y franjas desplazadas,
 * como una señal que se corrompe. El glitch late suave todo el tiempo (un pulso) y crece donde pasa
 * el cursor o el dedo: los píxeles se desprenden hacia la izquierda.
 *
 * La imagen sale de data-imagen del contenedor .portada__lienzo. La pausa y el movimiento reducido
 * los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  var lienzo = document.querySelector('.portada__lienzo[data-imagen]');
  if (!lienzo || !window.p5) return;

  new p5(function (p) {
    var img, chica, fondo;
    var ox = 0, oy = 0, dw = 0, dh = 0, escala = 1;
    var bloques = [];
    var intensidad = 0.08;
    var cursor = { x: -9999, y: -9999, vel: 0, dentro: false, ultimo: 0 };
    var visible = true;
    var latido = 0;

    p.preload = function () {
      img = p.loadImage(lienzo.dataset.imagen);
    };

    function encuadrar() {
      // Contener la imagen entera (es vertical) y centrarla; en pantallas angostas, cubrir.
      var w = p.width, h = p.height;
      var r = img.width / img.height;
      if (w / h > r) { dh = h; dw = h * r; } else { dw = w; dh = w / r; }
      if (w < 600) { dh = h; dw = h * r; }
      ox = (w - dw) / 2 + (w > 900 ? w * 0.08 : 0);
      oy = (h - dh) / 2;
      // En el celular la foto se recorta: centrar en la cara (a la derecha de la imagen)
      if (w < 600) ox = Math.min(0, Math.max(w - dw, w / 2 - dw * 0.66));
      escala = img.width / dw;
    }

    p.setup = function () {
      p.pixelDensity(1);
      var c = p.createCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      c.parent(lienzo);
      c.elt.setAttribute('aria-hidden', 'true');
      chica = img.get();
      chica.resize(Math.max(1, Math.round(img.width / 8)), 0);
      chica.loadPixels();
      // Fondo: el gris claro del papel de la foto (promedio de la franja de arriba a la derecha)
      var suma = 0, n = 0;
      for (var fx = 0.7; fx < 0.98; fx += 0.04) for (var fy = 0.02; fy < 0.12; fy += 0.03) { suma += img.get(Math.floor(img.width * fx), Math.floor(img.height * fy))[0]; n++; }
      fondo = p.color(suma / n);
      encuadrar();
      p.noStroke();

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(lienzo);
      }
    };

    p.windowResized = function () {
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
        var t = p.random([4, 6, 8, 10, 14]);
        bloques.push({
          x: Math.round(x / t) * t,
          y: Math.round(y / t) * t,
          t: t,
          g: g,
          vx: -p.random(0.4, 4.5) * (0.6 + intensidad),
          vida: p.random(40, 140),
        });
      }
    }

    // Funde los bordes de la foto con el fondo para que no se vea el rectángulo
    function fundirBordes() {
      var ctx = p.drawingContext;
      var ancho = Math.min(90, dw * 0.12);
      var c = fondo.levels;
      var lleno = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',1)';
      var vacio = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)';
      [[ox, ox + ancho], [ox + dw, ox + dw - ancho]].forEach(function (r) {
        var g = ctx.createLinearGradient(r[0], 0, r[1], 0);
        g.addColorStop(0, lleno);
        g.addColorStop(1, vacio);
        ctx.fillStyle = g;
        ctx.fillRect(Math.min(r[0], r[1]) - 1, oy, ancho + 2, dh);
      });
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
      fundirBordes();

      // Franjas desplazadas
      var franjas = Math.floor(intensidad * 16);
      for (var i = 0; i < franjas; i++) {
        var y = p.random(dh);
        if (sobreImagen && p.random() < 0.6) y = p.constrain(cursor.y - oy + p.randomGaussian(0, 60), 0, dh - 1);
        var h = p.random(2, 6 + intensidad * 34);
        var dx = p.randomGaussian(0, 1) * intensidad * 90;
        p.image(img, ox + dx, oy + y, dw, h, 0, y * escala, img.width, h * escala);
      }

      // Separación de canales: un eco claro y otro oscuro, corridos
      if (intensidad > 0.3) {
        var corr = intensidad * 10;
        p.push();
        p.blendMode(p.DIFFERENCE);
        p.tint(255, 40 * intensidad);
        p.image(img, ox + corr, oy, dw, dh);
        p.pop();
      }

      // Bloques que se desprenden hacia la izquierda
      if (sobreImagen) soltar(cursor.x, cursor.y, Math.floor(6 + intensidad * 26), 26 + intensidad * 40);
      if (latido > 0.25) soltar(ox + dw * p.random(0.15, 0.55), oy + dh * p.random(0.1, 0.9), 10, 50);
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
