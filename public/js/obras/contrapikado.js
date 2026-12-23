/*
 * ARTERIA · Visuales · «Contrapikado»
 * Obra p5.js (modo instancia). Lee la luz de un fotograma y lo vuelve a dibujar con franjas horizontales:
 * más gruesas donde hay más luz, y en perspectiva, como si se mirara desde abajo. Cada pocos segundos se deshace
 * en el siguiente. Cerca del cursor o del dedo las franjas toman el color de la película (o rojo, si es gris).
 *
 * Los fotogramas salen de #contrapikado-fotogramas (JSON con rutas). Se monta en #contrapikado-obra (página)
 * y en #contrapikado-tarjeta. La pausa y el movimiento reducido los maneja /js/obras.js.
 */
(function () {
  var datos = document.getElementById('contrapikado-fotogramas');
  if (!datos || !window.p5) return;
  var RUTAS = JSON.parse(datos.textContent);
  if (!RUTAS.length) return;
  var COLS = 160, FILAS = 96; // luz que se guarda de cada fotograma
  var CADA = 7000, PASO = 2200; // milisegundos entre fotogramas y lo que tarda el pasaje

  /** Luz por celda (0 a 1) y color dominante de un fotograma */
  function leer(ruta, listo) {
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = COLS; c.height = FILAS;
      var x = c.getContext('2d', { willReadFrequently: true });
      // Recorta los bordes negros de la copia
      x.drawImage(img, img.width * 0.03, img.height * 0.03, img.width * 0.94, img.height * 0.94, 0, 0, COLS, FILAS);
      var d = x.getImageData(0, 0, COLS, FILAS).data, luz = new Float32Array(COLS * FILAS), r = 0, g = 0, b = 0, orden;
      for (var i = 0; i < luz.length; i++) {
        luz[i] = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]) / 255;
        r += d[i * 4]; g += d[i * 4 + 1]; b += d[i * 4 + 2];
      }
      // Contraste: del 4 % más oscuro al 4 % más claro
      orden = Float32Array.from(luz).sort();
      var lo = orden[Math.floor(luz.length * 0.04)], hi = orden[Math.floor(luz.length * 0.96)];
      for (i = 0; i < luz.length; i++) luz[i] = Math.pow(Math.max(0, Math.min(1, (luz[i] - lo) / (hi - lo || 1))), 1.25);
      var m = Math.max(r, g, b), gris = m - Math.min(r, g, b) < m * 0.15;
      listo({ luz: luz, color: gris ? [255, 52, 40] : [60 + (195 * r) / m, 60 + (195 * g) / m, 60 + (195 * b) / m] });
    };
    img.src = ruta;
  }

  function montar(nodo, principal) {
    new p5(function (p) {
      var cuadros = [], pedidos = [], actual = 0, siguiente = -1, empezo = 0, desde = 0, visible = true;
      var cursor = { x: -9999, y: -9999, fuerza: 0, vivo: 0 };

      function pedir(i) {
        if (pedidos[i]) return;
        pedidos[i] = true;
        leer(RUTAS[i], function (f) { cuadros[i] = f; });
      }
      function pasar() {
        if (siguiente >= 0 || RUTAS.length < 2) return;
        siguiente = (actual + 1) % RUTAS.length;
        pedir(siguiente);
        empezo = 0;
      }
      p.setup = function () {
        p.pixelDensity(Math.min(principal ? 2 : 1.5, window.devicePixelRatio || 1));
        var c = p.createCanvas(nodo.clientWidth, nodo.clientHeight || 300);
        c.parent(nodo);
        c.elt.setAttribute('aria-hidden', 'true');
        p.frameRate(30);
        pedir(0);
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(nodo);
        }
        if (principal) window.addEventListener('contrapikado:siguiente', function () { pasar(); if (!p.isLooping()) quieto(); });
      };
      // Con la animación en pausa, el botón cambia de fotograma sin pasaje
      function quieto() {
        if (!cuadros[siguiente]) { setTimeout(quieto, 100); return; }
        terminar();
        p.redraw();
      }
      function terminar() {
        actual = siguiente;
        siguiente = -1;
        desde = p.millis();
        if (principal) window.dispatchEvent(new CustomEvent('contrapikado:cambio', { detail: actual }));
      }
      p.windowResized = function () { p.resizeCanvas(nodo.clientWidth, nodo.clientHeight || 300); };
      p.mouseMoved = p.mouseDragged = function () { cursor.x = p.mouseX; cursor.y = p.mouseY; cursor.vivo = p.millis(); };
      p.touchStarted = p.touchMoved = function () {
        if (p.touches.length) { cursor.x = p.touches[0].x; cursor.y = p.touches[0].y; cursor.vivo = p.millis(); }
        return true;
      };

      function franjas(c, A, B, avance) {
        var w = p.width, h = p.height, t = p.millis() / 1000, n = principal ? FILAS : 60;
        var arriba = h * 0.05, util = h * 0.93;
        // La imagen conserva su proporción (4:3) en la base; arriba se angosta
        var base = Math.max(w * 1.02, util * 1.45), punta = base * 0.6;
        c.beginPath();
        for (var j = 0; j < n; j++) {
          var v = (j + 0.5) / n;
          var prof = Math.pow(v, 1.22); // las filas de arriba, más juntas
          var y = arriba + prof * util, alto = (1.22 * Math.pow(v, 0.22) * util) / n;
          var ancho = punta + (base - punta) * prof;
          var fila = Math.min(FILAS - 1, Math.floor(v * FILAS)) * COLS;
          // Cada franja pasa al otro fotograma en su momento, de abajo hacia arriba
          var k = B ? Math.max(0, Math.min(1, avance * 2.2 - (1 - v) * 0.9 - 0.3 * Math.abs(Math.sin(j * 12.9)))) : 0;
          var corre = Math.sin(k * Math.PI) * Math.sin(j * 7.3) * w * 0.12 + Math.sin(t * 0.5 + j * 0.11) * w * 0.0025;
          var x0 = w / 2 - ancho / 2 + corre, paso = ancho / (COLS - 1), i, luz, e;
          var bordes = [];
          for (i = 0; i < COLS; i++) {
            luz = A.luz[fila + i];
            if (k > 0) luz += (B.luz[fila + i] - luz) * k;
            e = (0.05 + 0.92 * luz) * alto * 0.5;
            bordes.push(e);
            if (i) c.lineTo(x0 + i * paso, y - e); else c.moveTo(x0, y - e);
          }
          for (i = COLS - 1; i >= 0; i--) c.lineTo(x0 + i * paso, y + bordes[i]);
          c.closePath();
        }
        c.fill();
      }

      p.draw = function () {
        if (!visible) return;
        var c = p.drawingContext, A = cuadros[actual];
        p.background(0);
        if (!A) return;
        var ahora = p.millis(), avance = 0, B = null;
        if (!desde) desde = ahora;
        if (siguiente < 0 && ahora - desde > CADA) pasar();
        if (siguiente >= 0 && cuadros[siguiente]) {
          if (!empezo) empezo = ahora;
          avance = (ahora - empezo) / PASO;
          if (avance >= 1) { terminar(); A = cuadros[actual]; } else B = cuadros[siguiente];
        }
        c.fillStyle = '#f2f0ea';
        franjas(c, A, B, avance);
        // Color cerca del cursor, con borde difuso: solo tiñe lo ya dibujado
        var dentro = cursor.x > 0 && cursor.x < p.width && cursor.y > 0 && cursor.y < p.height && ahora - cursor.vivo < 2500;
        cursor.fuerza = p.lerp(cursor.fuerza, dentro ? 1 : 0, 0.08);
        if (cursor.fuerza > 0.02) {
          var tono = (B && avance > 0.5 ? B : A).color.map(Math.round).join(','), radio = Math.min(p.width, p.height) * 0.42;
          var g = c.createRadialGradient(cursor.x, cursor.y, 0, cursor.x, cursor.y, radio);
          g.addColorStop(0, 'rgba(' + tono + ',' + cursor.fuerza + ')');
          g.addColorStop(0.5, 'rgba(' + tono + ',' + cursor.fuerza * 0.7 + ')');
          g.addColorStop(1, 'rgba(' + tono + ',0)');
          c.save();
          c.globalCompositeOperation = 'multiply';
          c.fillStyle = g;
          c.fillRect(cursor.x - radio, cursor.y - radio, radio * 2, radio * 2);
          c.restore();
        }
      };
    });
  }
  var obra = document.getElementById('contrapikado-obra'), tarjeta = document.getElementById('contrapikado-tarjeta');
  if (obra) montar(obra, true);
  if (tarjeta) montar(tarjeta, false);
})();
