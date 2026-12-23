/*
 * ARTERIA · Visuales · «Mineral»
 * Portada generativa (p5.js, modo instancia): una masa de cristales que sube en diagonal, en blanco
 * y negro. Donde pasa el cursor o el dedo, el color aparece como una tinta líquida (turquesa, azul
 * profundo, rosa, violeta) que se expande, chorrea y se va secando. Sin interacción, una gota
 * recorre la obra sola.
 *
 * Técnica: los cristales se dibujan una vez en color; una copia en grises es la base. Una capa de
 * «tinta» (máscara) guarda dónde hay color, se difumina, se desplaza un poco hacia abajo y se
 * desvanece; el color se compone solo donde hay tinta.
 * La pausa y el movimiento reducido los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  var lienzo = document.querySelector('[data-portada="visuales-cristal"]') || document.querySelector('.portada__lienzo');
  if (!lienzo || !window.p5) return;

  var PALETA = ['#7fd1c7', '#4fb3a9', '#1d2b6e', '#2f4fa8', '#f28ac6', '#ff9fb0', '#7d5bc4', '#9be08a', '#e8f4f1'];

  new p5(function (p) {
    var color, gris, tinta, capa;
    var esc = 0.5; // resolución de la tinta (más baja = más líquida y más liviana)
    var visible = true;
    var cursor = { x: 0, y: 0, px: 0, py: 0, ultimo: -9999 };
    var gota = { t: Math.random() * 1000 };

    p.setup = function () {
      p.pixelDensity(1);
      var c = p.createCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      c.parent(lienzo);
      c.elt.setAttribute('aria-hidden', 'true');
      construir();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(lienzo);
      }
    };

    p.windowResized = function () {
      p.resizeCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      construir();
    };

    function degradado(ctx, x0, y0, x1, y1, c0, c1, alfa) {
      var g = ctx.createLinearGradient(x0, y0, x1, y1);
      var a = p.color(c0), b = p.color(c1);
      a.setAlpha(alfa); b.setAlpha(alfa);
      g.addColorStop(0, a.toString());
      g.addColorStop(1, b.toString());
      return g;
    }

    function construir() {
      var w = p.width, h = p.height;
      p.randomSeed(11);
      p.noiseSeed(11);

      color = p.createGraphics(w, h);
      color.pixelDensity(1);
      var ctx = color.drawingContext;
      // Cielo turquesa claro, como el papel del afiche
      var cielo = ctx.createLinearGradient(0, 0, w, h);
      cielo.addColorStop(0, '#9ed8cf');
      cielo.addColorStop(1, '#6fbfb3');
      ctx.fillStyle = cielo;
      ctx.fillRect(0, 0, w, h);

      // Borde superior de la masa: una diagonal quebrada de abajo a la izquierda hacia arriba a la derecha
      var borde = function (x) {
        var t = x / w;
        return h * (0.95 - t * 0.72) + (p.noise(t * 6) - 0.5) * h * 0.22;
      };

      // Masa: el contorno bajo el borde, rellena de un fondo profundo con nubes de color
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var bx = 0; bx <= w; bx += 6) ctx.lineTo(bx, borde(bx) + (p.random() < 0.15 ? p.random(-24, 10) : 0));
      ctx.lineTo(w, h);
      ctx.closePath();
      var fondoMasa = ctx.createLinearGradient(0, h, w * 0.6, 0);
      fondoMasa.addColorStop(0, '#0f1748');
      fondoMasa.addColorStop(0.55, '#24508f');
      fondoMasa.addColorStop(1, '#3f9c9a');
      ctx.fillStyle = fondoMasa;
      ctx.fill();
      ctx.clip();
      for (var nb = 0; nb < 26; nb++) {
        var nx = p.random(w), ny = p.random(borde(nx), h);
        var nr = p.random(60, 240);
        var nc = p.color(p.random(PALETA));
        var ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
        nc.setAlpha(170);
        ng.addColorStop(0, nc.toString());
        nc.setAlpha(0);
        ng.addColorStop(1, nc.toString());
        ctx.fillStyle = ng;
        ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
      }

      // Cristales: prismas alargados y facetas superpuestos (dentro de la masa, algunas puntas asoman)
      var total = Math.floor((w * h) / 1400);
      for (var i = 0; i < total; i++) {
        var afuera = i > total * 0.9;
        if (afuera && i === Math.floor(total * 0.9) + 1) { ctx.restore(); ctx.save(); }
        var x = p.random(-0.05, 1.05) * w;
        var techo = borde(x);
        var y = afuera ? techo + p.random(-10, 40) : p.random(techo, h * 1.1);
        var cerca = 1 - p.constrain((y - techo) / (h * 0.5), 0, 1);
        var largo = afuera ? p.random(20, 90) : p.random(40, 260) * (0.6 + (1 - cerca) * 0.8);
        var ancho = largo * p.random(0.25, 0.6);
        var ang = afuera ? p.random(-p.PI * 0.8, -p.PI * 0.2) : p.random(-p.PI, p.PI);
        var lados = Math.floor(p.random(4, 7));
        var c0 = p.random(PALETA), c1 = p.random(PALETA);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath();
        for (var k = 0; k < lados; k++) {
          var t = k / lados;
          var px = (t < 0.5 ? t * 2 : (1 - t) * 2) * largo - largo / 2;
          var py = (k % 2 ? 1 : -1) * ancho * p.random(0.3, 0.6);
          if (k === 0) px = -largo / 2 - p.random(0, 10);
          if (k === Math.floor(lados / 2)) { px = largo / 2 + p.random(5, 30); py = 0; } // punta
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = degradado(ctx, -largo / 2, -ancho, largo / 2, ancho, c0, c1, p.random(120, 215));
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.06 + cerca * 0.2).toFixed(2) + ')';
        ctx.lineWidth = 0.7;
        ctx.stroke();
        if (p.random() < 0.35) {
          // brillo de una faceta
          ctx.beginPath();
          ctx.moveTo(-largo / 2, 0);
          ctx.lineTo(largo / 2, 0);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
      // Sombra profunda abajo
      var sombra = ctx.createLinearGradient(0, h * 0.55, 0, h);
      sombra.addColorStop(0, 'rgba(10,12,40,0)');
      sombra.addColorStop(1, 'rgba(10,12,40,0.55)');
      ctx.fillStyle = sombra;
      ctx.fillRect(0, 0, w, h);

      // Color más saturado, como la fotografía intervenida del afiche
      color.loadPixels();
      var cp = color.pixels;
      for (var q = 0; q < cp.length; q += 4) {
        var lum = 0.299 * cp[q] + 0.587 * cp[q + 1] + 0.114 * cp[q + 2];
        cp[q] = p.constrain(lum + (cp[q] - lum) * 1.8, 0, 255);
        cp[q + 1] = p.constrain(lum + (cp[q + 1] - lum) * 1.8, 0, 255);
        cp[q + 2] = p.constrain(lum + (cp[q + 2] - lum) * 1.8, 0, 255);
      }
      color.updatePixels();

      // Copia en grises con más contraste
      gris = p.createGraphics(w, h);
      gris.pixelDensity(1);
      gris.image(color, 0, 0);
      gris.loadPixels();
      var px = gris.pixels;
      for (var j = 0; j < px.length; j += 4) {
        var l = 0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2];
        l = p.constrain((l - 128) * 1.25 + 140, 0, 255);
        px[j] = px[j + 1] = px[j + 2] = l;
      }
      gris.updatePixels();

      tinta = p.createGraphics(Math.ceil(w * esc), Math.ceil(h * esc));
      tinta.pixelDensity(1);
      capa = p.createGraphics(w, h);
      capa.pixelDensity(1);
    }

    function mover(x, y) {
      cursor.px = cursor.x; cursor.py = cursor.y;
      cursor.x = x; cursor.y = y;
      cursor.ultimo = p.millis();
    }
    p.mouseMoved = function () { mover(p.mouseX, p.mouseY); };
    p.mouseDragged = p.mouseMoved;
    p.touchMoved = function () {
      if (p.touches.length) mover(p.touches[0].x, p.touches[0].y);
      return true;
    };

    function manchar(x, y, r, fuerza) {
      var ctx = tinta.drawingContext;
      x *= esc; y *= esc; r *= esc;
      // varias gotas con borde irregular: se ve líquido
      for (var i = 0; i < 4; i++) {
        var gx = x + p.randomGaussian(0, r * 0.35);
        var gy = y + p.randomGaussian(0, r * 0.35);
        var gr = r * p.random(0.45, 1);
        var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        g.addColorStop(0, 'rgba(0,0,0,' + fuerza + ')');
        g.addColorStop(0.6, 'rgba(0,0,0,' + fuerza * 0.6 + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    p.draw = function () {
      if (!visible || !gris) return;
      var ctx = tinta.drawingContext;
      var tw = tinta.width, th = tinta.height;

      // La tinta fluye: se difumina y se corre apenas hacia abajo (chorrea), y se va secando
      ctx.save();
      ctx.globalAlpha = 0.985;
      ctx.filter = 'blur(1.5px)';
      ctx.globalCompositeOperation = 'copy';
      ctx.drawImage(tinta.elt, 0, 0.6, tw, th);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.008)';
      ctx.fillRect(0, 0, tw, th);
      ctx.restore();

      // Cursor: mancha según la velocidad, con gotas a lo largo del trazo
      var activo = p.millis() - cursor.ultimo < 120;
      if (activo) {
        var d = p.dist(cursor.x, cursor.y, cursor.px, cursor.py);
        var pasos = Math.max(1, Math.floor(d / 14));
        for (var s = 0; s < pasos; s++) {
          var t = s / pasos;
          manchar(p.lerp(cursor.px, cursor.x, t), p.lerp(cursor.py, cursor.y, t), 50 + Math.min(70, d * 0.7), 0.6);
        }
      }
      // Gota que recorre sola (en el celular se ve el color sin tocar)
      gota.t += 0.004;
      if (p.millis() - cursor.ultimo > 2500) {
        manchar(p.noise(gota.t) * p.width, p.noise(gota.t + 50) * p.height, 40, 0.12);
      }

      // Color solo donde hay tinta
      var c2 = capa.drawingContext;
      c2.save();
      c2.globalCompositeOperation = 'copy';
      c2.drawImage(tinta.elt, 0, 0, capa.width, capa.height);
      c2.globalCompositeOperation = 'source-in';
      c2.drawImage(color.elt, 0, 0);
      c2.restore();

      p.image(gris, 0, 0);
      p.image(capa, 0, 0);
    };
  });
})();
