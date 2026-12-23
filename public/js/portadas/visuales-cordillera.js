/*
 * ARTERIA · V1SUALES · «Cordillera»
 * Portada generativa (p5.js, modo instancia). Una montaña hecha de hilos de luz sobre negro, con dunas
 * granuladas adelante. Donde pasa el cursor o el dedo, esa zona se vuelve paisaje: el mismo relieve
 * con color de atardecer, con las columnas de píxeles ordenadas por luz (pixel sorting).
 *
 * Técnica: un mapa de alturas (picos + ruido con crestas) se recorre columna por columna, de cerca a
 * lejos, y de esa única pasada salen las dos imágenes. Una máscara de «tinta» que se expande y se
 * seca decide dónde se ve el paisaje.
 * La pausa y el movimiento reducido los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  var lienzo = document.querySelector('.portada__lienzo');
  if (!lienzo || !window.p5) return;

  // ---------- Ruido propio (más rápido que p.noise para llenar un mapa) ----------
  function azar(x, y) {
    var n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + 1013;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function ruido(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var a = azar(xi, yi), b = azar(xi + 1, yi), c = azar(xi, yi + 1), d = azar(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function nube(x, y) { return ruido(x, y) * 0.55 + ruido(x * 2.1, y * 2.1) * 0.28 + ruido(x * 4.3, y * 4.3) * 0.17; }
  function cresta(x, y) {
    var s = 0, a = 0.55, f = 1;
    for (var i = 0; i < 4; i++) { s += a * (1 - Math.abs(2 * ruido(x * f + i * 17, y * f) - 1)); a *= 0.5; f *= 2.05; }
    return s;
  }
  function suave(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  // ---------- Relieve: x a lo ancho, d distancia ----------
  var X0 = -7, X1 = 7, D0 = 0.55, D1 = 4, NX = 1100, ND = 340, mapa = null;
  //           x      d     alto  ancho fondo
  var PICOS = [
    [0.12, 2.7, 1.62, 0.95, 0.9], [-0.42, 2.4, 1.02, 0.85, 0.7], [0.72, 2.35, 0.8, 0.7, 0.6], [1.35, 2.7, 0.98, 0.8, 0.8], [-1.15, 2.75, 0.8, 0.9, 0.8],
    [0.15, 2.65, 0.72, 2.6, 1.0], [-2.7, 3.2, 0.75, 1.5, 0.8], [3.1, 3.3, 0.8, 1.6, 0.8], [-4.8, 3.2, 0.8, 1.6, 0.8], [5.3, 3.2, 0.7, 1.6, 0.8],
  ];
  function altura(x, d) {
    var h = 0;
    // Deforma el terreno para que los picos no sean conos
    var wx = x + 0.34 * (nube(x * 2.2 + 31, d * 2.2) - 0.5), wd = d + 0.3 * (nube(x * 2.2, d * 2.2 + 47) - 0.5);
    for (var i = 0; i < PICOS.length; i++) {
      var q = PICOS[i], r = Math.hypot((wx - q[0]) / q[3], (wd - q[1]) / q[4]);
      if (r < 1) h = Math.max(h, q[2] * Math.pow(1 - r, 1.25));
    }
    var c = cresta(x * 1.7 + 3, d * 1.7);
    h *= 0.42 + 0.82 * c;
    var cerca = 1 - suave(1.1, 2.1, d);
    h += (0.06 + 0.42 * nube(x * 1.5 + 9, d * 2.1)) * (0.35 + 0.65 * cerca) * (0.7 + 0.5 * suave(0.1, 0.9, Math.abs(x - 0.1) / d));
    return h + 0.09 * c * cerca;
  }
  function construirMapa() {
    mapa = new Float32Array(NX * ND);
    for (var j = 0; j < ND; j++) for (var i = 0; i < NX; i++) mapa[j * NX + i] = altura(X0 + ((X1 - X0) * i) / (NX - 1), D0 + ((D1 - D0) * j) / (ND - 1));
  }
  function leer(x, d) {
    var u = Math.max(0, Math.min(NX - 1.001, ((x - X0) / (X1 - X0)) * (NX - 1)));
    var v = Math.max(0, Math.min(ND - 1.001, ((d - D0) / (D1 - D0)) * (ND - 1)));
    var i = u | 0, j = v | 0, k = j * NX + i;
    u -= i; v -= j;
    return (mapa[k] * (1 - u) + mapa[k + 1] * u) * (1 - v) + (mapa[k + NX] * (1 - u) + mapa[k + NX + 1] * u) * v;
  }

  new p5(function (p) {
    var hilos, paisaje, tinta, capa;
    var esc = 0.5; // resolución de la tinta: más baja, más líquida
    var visible = true, listo = false;
    var cursor = { x: 0, y: 0, ultimo: -9999 };
    // La tinta no sale del cursor: lo sigue de lejos, como agua que tarda en llegar
    var rastro = { x: 0, y: 0, fuerza: 0 };
    var VELO = 0.66; // cuánto se deja ver el paisaje, como máximo (0 a 1)
    var tactil = window.matchMedia('(hover: none)').matches;
    var gota = 0;

    p.setup = function () {
      p.pixelDensity(1);
      var c = p.createCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
      c.parent(lienzo);
      c.elt.setAttribute('aria-hidden', 'true');
      construir();
      listo = true;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(lienzo);
      }
    };
    var espera;
    p.windowResized = function () {
      if (!listo) return;
      clearTimeout(espera);
      espera = setTimeout(function () {
        // En el celular la barra del navegador cambia el alto: no rehacer si el tamaño es el mismo
        if (lienzo.offsetWidth === p.width && lienzo.offsetHeight === p.height) return;
        p.resizeCanvas(lienzo.offsetWidth, lienzo.offsetHeight);
        construir();
      }, 200);
    };

    function hoja(w, h) {
      var g = document.createElement('canvas');
      g.width = Math.max(1, Math.ceil(w));
      g.height = Math.max(1, Math.ceil(h));
      return g;
    }

    function construir() {
      if (!mapa) construirMapa();
      var w = p.width, h = p.height;
      var horizonte = h * 0.44, camara = 0.62, S = h * 0.74;
      var Sx = Math.min(S, w); // en pantallas angostas la montaña entra entera
      hilos = hoja(w, h);
      paisaje = hoja(w, h);
      var ca = hilos.getContext('2d'), cb = paisaje.getContext('2d');
      var ia = ca.createImageData(w, h), ib = cb.createImageData(w, h);
      var A = ia.data, B = ib.data;
      var techo = new Int16Array(w);

      function pintar(D, x, y, r, g, b) {
        var k = (y * w + x) * 4;
        D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 255;
      }

      for (var sx = 0; sx < w; sx++) {
        var yb = h, dPrevio = D0, hiloAzar = 0;
        for (var d = 0.6; d < 3.95 && yb > 0; d *= 1.0032) {
          var x = ((sx - w / 2) * d) / Sx;
          var z = leer(x, d);
          var y = Math.max(0, Math.round(horizonte + ((camara - z) * S) / d));
          if (y >= yb) continue;
          // Pendiente → luz
          var gx = (leer(x + 0.02, d) - leer(x - 0.02, d)) / 0.04;
          var gd = (leer(x, d + 0.02) - leer(x, d - 0.02)) / 0.04;
          var norma = Math.sqrt(1 + gx * gx + gd * gd);
          var luz = Math.max(0, Math.min(1, (0.45 - gx * 0.55 + gd * 0.35) / norma));
          var borde = d - dPrevio > 0.045 && dPrevio > D0;
          var montana = suave(1.45, 2.0, d);

          // --- hilos ---
          var pos = (x + 0.12 * nube(x * 2.4, d * 2.4 + 5) + 0.03 * z) * 64;
          var id = Math.round(pos);
          var px = (Math.abs(pos - id) * Sx) / (64 * d);
          hiloAzar = azar(id, 5);
          var fuerza = hiloAzar > 0.86 ? 1 : 0.3 + hiloAzar * 0.4;
          var hilo = Math.max(0, 1 - px / (hiloAzar > 0.86 ? 1.5 : 0.95)) * fuerza;
          if (hiloAzar > 0.86) hilo += 0.22 * Math.max(0, 1 - px / 5); // halo
          var cuerpo = 0.1 + 0.2 * luz;
          var vMont = cuerpo + hilo * (0.45 + 0.6 * luz);
          var nieve = (0.1 + Math.pow(luz, 1.25) * 1.1) * (0.4 + 0.6 * suave(0.6, 1.0, d));

          // --- paisaje ---
          var n = nube(x * 3.1 + 40, d * 3.1);
          var calida = suave(0.25, 0.75, luz);
          var alta = suave(0.3, 1.25, z);
          var r = 112 + 128 * calida, g = 98 + 72 * calida, b = 158 - 26 * calida;
          r += (218 - r) * alta * 0.4; g += (172 - g) * alta * 0.4; b += (192 - b) * alta * 0.4;
          // bosques en lo bajo, con bruma azul entre medio
          var bosque = (1 - suave(0.3, 0.52, z + n * 0.5 - 0.22)) * (0.55 + 0.45 * suave(0.35, 0.6, n));
          var br = 24 + 60 * luz, bg = 52 + 58 * luz, bb = 92 + 60 * luz;
          r += (br - r) * bosque; g += (bg - g) * bosque; b += (bb - b) * bosque;
          var bruma = suave(1.6, 3.6, d) * 0.4 * (1 - alta);
          r += (176 - r) * bruma; g += (172 - g) * bruma; b += (216 - b) * bruma;

          for (var yy = yb - 1; yy >= y; yy--) {
            var grano = azar(sx * 3 + 1, yy * 7 + 2);
            var chispa = grano > 0.985 ? 0.45 * luz : 0;
            var v = vMont * montana + (nieve * (0.62 + 0.62 * grano) + chispa) * (1 - montana);
            if (borde && yb - yy <= 2) v = Math.max(v, 0.3 + 0.65 * montana);
            v = Math.min(1, v) * 255;
            pintar(A, sx, yy, v, v * 0.965, v * 0.99);
            pintar(B, sx, yy, r, g, b);
          }
          yb = y;
          dPrevio = d;
        }
        techo[sx] = yb;
        // Cielo
        for (var c = yb - 1; c >= 0; c--) {
          var filo = yb - c <= 2 ? 0.85 : 0.22 * Math.exp(-(yb - c) / 5);
          pintar(A, sx, c, 255 * filo, 246 * filo, 252 * filo);
          var t = c / (h * 0.62);
          var nb = nube(sx / 230 + 3, c / 60 + 8);
          var rosa = Math.min(1, t * 1.1);
          var tibio = suave(0.45, 0.75, nb) * (0.35 + 0.65 * (sx / w));
          pintar(B, sx, c,
            190 + 46 * rosa + (62 - 44 * rosa) * tibio,
            160 + 20 * rosa + 22 * tibio,
            216 - 12 * rosa - 26 * tibio);
        }
      }
      ordenar(B, w, h, techo);
      ca.putImageData(ia, 0, 0);
      cb.putImageData(ib, 0, 0);

      tinta = hoja(w * esc, h * esc);
      capa = hoja(w, h);
    }

    // Pixel sorting: cada columna se corta en tramos y cada tramo se ordena de claro a oscuro
    function ordenar(B, w, h, techo) {
      var ancho = 2;
      for (var x = 0; x < w; x += ancho) {
        var y = 0;
        var fin = techo[x];
        var tramo = 0;
        while (y < h) {
          var enCielo = y < fin;
          var tope = enCielo ? fin : h;
          var largo = enCielo
            ? 12 + 46 * azar(x, tramo + 900)
            : h * (0.05 + 0.2 * ruido(x * 0.035, tramo * 3.7) + 0.09 * azar(x, tramo));
          var hasta = Math.min(tope, Math.floor(y + largo) + 1);
          var trozo = [];
          for (var i = y; i < hasta; i++) {
            var k = (i * w + x) * 4;
            trozo.push([B[k], B[k + 1], B[k + 2], B[k] * 0.3 + B[k + 1] * 0.59 + B[k + 2] * 0.11]);
          }
          trozo.sort(function (a, b) { return b[3] - a[3]; });
          var veta = (azar(x, 77) - 0.5) * (enCielo ? 6 : 26); // cada columna, su tono
          for (var j = 0; j < trozo.length; j++) {
            for (var a = 0; a < ancho && x + a < w; a++) {
              var q = ((y + j) * w + x + a) * 4;
              // Clamped: la imagen recorta sola los valores fuera de 0–255
              B[q] = trozo[j][0] + veta; B[q + 1] = trozo[j][1] + veta; B[q + 2] = trozo[j][2] + veta; B[q + 3] = 255;
            }
          }
          y = hasta;
          tramo++;
        }
      }
    }

    function mover(x, y) {
      if (rastro.fuerza < 0.02) { rastro.x = x; rastro.y = y; } // al volver a entrar no viene desde lejos
      cursor.x = x; cursor.y = y;
      cursor.ultimo = p.millis();
    }
    p.mouseMoved = function () { mover(p.mouseX, p.mouseY); };
    p.mouseDragged = p.mouseMoved;
    p.touchStarted = p.touchMoved = function () {
      if (p.touches.length) mover(p.touches[0].x, p.touches[0].y);
      return true;
    };

    function manchar(x, y, r, fuerza) {
      var ctx = tinta.getContext('2d');
      x *= esc; y *= esc; r *= esc;
      // Lóbulos que derivan con ruido: el contorno cambia despacio y nunca es un círculo
      var t = p.millis() / 2600;
      for (var i = 0; i < 5; i++) {
        var a = p.noise(i * 9 + 3, t) * p.TWO_PI * 2, l = r * (0.15 + 0.75 * p.noise(i * 9 + 40, t));
        var gx = x + Math.cos(a) * l, gy = y + Math.sin(a) * l * 0.8, gr = r * (0.35 + 0.6 * p.noise(i * 9 + 80, t));
        var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        g.addColorStop(0, 'rgba(0,0,0,' + fuerza + ')');
        g.addColorStop(0.45, 'rgba(0,0,0,' + fuerza * 0.55 + ')');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      }
    }

    p.draw = function () {
      if (!visible || !listo) return;
      var ctx = tinta.getContext('2d'), tw = tinta.width, th = tinta.height;
      // La tinta chorrea hacia abajo, como las columnas del paisaje, y se va secando
      ctx.save();
      ctx.globalCompositeOperation = 'copy';
      ctx.filter = 'blur(0.6px)';
      ctx.drawImage(tinta, 0, 0.35, tw, th);
      ctx.restore();
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.014)';
      ctx.fillRect(0, 0, tw, th);
      ctx.restore();

      var dentro = cursor.x > 0 && cursor.x < p.width && cursor.y > 0 && cursor.y < p.height;
      rastro.fuerza = p.lerp(rastro.fuerza, dentro && p.millis() - cursor.ultimo < 500 ? 1 : 0, 0.035);
      rastro.x = p.lerp(rastro.x, cursor.x, 0.045);
      rastro.y = p.lerp(rastro.y, cursor.y, 0.045);
      if (rastro.fuerza > 0.02) {
        manchar(rastro.x, rastro.y, p.constrain(p.width * 0.1, 65, 115), 0.05 * rastro.fuerza);
      } else if (tactil && p.millis() > 4000 && p.millis() - cursor.ultimo > 3000) {
        // Sin cursor (celular), una gota recorre la montaña para mostrar que el paisaje está ahí
        gota += 0.004;
        manchar(p.noise(gota) * p.width, p.noise(gota + 50) * p.height, 55, 0.03);
      }

      var c2 = capa.getContext('2d');
      c2.globalCompositeOperation = 'copy';
      c2.drawImage(tinta, 0, 0, capa.width, capa.height);
      c2.globalCompositeOperation = 'source-in';
      c2.drawImage(paisaje, 0, 0);
      p.drawingContext.drawImage(hilos, 0, 0);
      p.drawingContext.globalAlpha = VELO;
      p.drawingContext.drawImage(capa, 0, 0);
      p.drawingContext.globalAlpha = 1;
    };
  });
})();
