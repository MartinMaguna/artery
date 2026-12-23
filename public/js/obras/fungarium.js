/*
 * ARTERIA · Posdata · «Fungarium»
 * Hongos de láminas en blanco y negro (p5.js, modo instancia). Dos usos:
 *  - Tarjeta de Posdata: contenedor #fungarium-tarjeta. Un detalle quieto que respira.
 *  - Obra (/posdata/fungarium/): contenedor #fungarium-obra. La colonia se comporta según el tiempo que
 *    hace en Uruguay. La página le pasa los datos con window.Fungarium.clima({...}).
 *
 * Cómo se traduce cada dato: temperatura → tamaño y ritmo · humedad → cuántos hongos y cuánto se abren ·
 * lluvia → gotas y brotes nuevos · viento → inclinación y esporas · nubes y noche → luz.
 * La pausa y el movimiento reducido los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  if (!window.p5) return;

  /**
   * Un sombrero visto desde abajo: láminas que bajan del borde ondulado hacia el pie.
   * o: x, y (pie) · r (radio) · ang (hacia dónde se abre) · ab (cuánto se abre) · s (semilla) · t (tiempo)
   *    luz (0–1) · curva (inclinación de las láminas)
   */
  function sombrero(p, o) {
    if (o.r < 4) return;
    var c = p.drawingContext;
    var n = Math.max(24, Math.min(130, Math.floor((o.r * o.ab) / 5)));
    var borde = [], i, u;
    for (i = 0; i <= n; i++) {
      u = i / n;
      var onda = (p.noise(o.s + u * 3.2, o.t) - 0.5) * 0.5 + Math.sin(u * 9 + o.s + o.t * 2) * 0.035;
      var caida = Math.pow(Math.abs(u - 0.5) * 2, 4) * 0.22; // los extremos se recogen
      var a = o.ang + (u - 0.5) * o.ab;
      var r = o.r * (1 + onda - caida);
      borde.push([o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, a, r]);
    }
    // Carne oscura: tapa lo que queda atrás
    c.beginPath();
    c.moveTo(o.x, o.y);
    borde.forEach(function (b) { c.lineTo(b[0], b[1]); });
    c.closePath();
    c.fillStyle = '#070708';
    c.fill();

    // Láminas
    var g = c.createRadialGradient(o.x, o.y, o.r * 0.08, o.x, o.y, o.r * 1.15);
    g.addColorStop(0, 'rgba(120,120,122,0.12)');
    g.addColorStop(0.45, 'rgba(170,170,172,0.6)');
    g.addColorStop(0.85, 'rgba(236,236,236,1)');
    g.addColorStop(1, 'rgba(200,200,200,0.9)');
    c.strokeStyle = g;
    c.lineCap = 'butt';
    for (i = 0; i <= n; i++) {
      var b = borde[i];
      u = i / n;
      // Pliegues: zonas que reciben luz y zonas en sombra
      var pliegue = p.noise(o.s * 3 + u * 6, o.t * 0.6);
      c.globalAlpha = Math.min(1, (0.12 + Math.pow(pliegue, 1.6) * 1.9) * o.luz);
      c.lineWidth = Math.max(0.6, ((o.r * o.ab) / n) * (0.3 + 0.32 * pliegue));
      var am = b[2] + o.curva + (pliegue - 0.5) * 0.12;
      c.beginPath();
      c.moveTo(o.x + Math.cos(b[2]) * o.r * 0.06, o.y + Math.sin(b[2]) * o.r * 0.06);
      c.quadraticCurveTo(o.x + Math.cos(am) * b[3] * 0.55, o.y + Math.sin(am) * b[3] * 0.55, b[0], b[1]);
      c.stroke();
    }
    // Borde del sombrero, grueso y suave
    [[Math.max(2.5, o.r * 0.03), 0.16], [Math.max(1.2, o.r * 0.012), 0.75]].forEach(function (z) {
      c.globalAlpha = Math.min(1, z[1] * o.luz);
      c.lineWidth = z[0];
      c.strokeStyle = '#d8d8d8';
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      borde.forEach(function (q, k) { if (k) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
      c.stroke();
    });
    c.globalAlpha = 1;
  }

  /** Lienzo común: tamaño, visibilidad y cursor. */
  function montar(nodo, cuadros, obra) {
    new p5(function (p) {
      var visible = true, listo = false;
      var cursor = { x: -9999, y: -9999 };
      p.setup = function () {
        p.pixelDensity(Math.min(1.5, window.devicePixelRatio || 1));
        var c = p.createCanvas(nodo.clientWidth, nodo.clientHeight || 300);
        c.parent(nodo);
        c.elt.setAttribute('aria-hidden', 'true');
        p.frameRate(cuadros);
        p.noiseSeed(4);
        if (obra.preparar) obra.preparar(p);
        listo = true;
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(nodo);
        }
      };
      p.windowResized = function () { if (listo) p.resizeCanvas(nodo.clientWidth, nodo.clientHeight || 300); };
      p.mouseMoved = function () { cursor.x = p.mouseX; cursor.y = p.mouseY; };
      p.touchStarted = p.touchMoved = function () {
        if (p.touches.length) { cursor.x = p.touches[0].x; cursor.y = p.touches[0].y; }
        return true;
      };
      p.draw = function () { if (visible) obra.dibujar(p, cursor); };
    });
  }

  // ---------- Tarjeta ----------
  var tarjeta = document.getElementById('fungarium-tarjeta');
  if (tarjeta) {
    //            x     y     r     ang    ab   s   curva  (en proporción al alto; x al ancho)
    var DETALLE = [[0.2, 0.75, 0.95, -1.75, 1.7, 3, 0.1], [0.85, 0.7, 0.95, -1.35, 1.6, 21, -0.12], [0.05, 1.25, 0.95, -1.2, 1.7, 40, 0.15], [0.62, 1.2, 1.02, -1.75, 1.75, 11, 0.16], [0.42, 1.62, 0.98, -1.75, 1.5, 58, 0.12], [1.0, 1.55, 0.85, -1.75, 1.4, 71, -0.1]];
    montar(tarjeta, 20, {
      dibujar: function (p, cursor) {
        p.background(0);
        DETALLE.forEach(function (q) {
          var x = q[0] * p.width, y = q[1] * p.height, r = q[2] * p.height;
          var cx = x + Math.cos(q[3]) * r * 0.75, cy = y + Math.sin(q[3]) * r * 0.75;
          var cerca = Math.max(0, 1 - p.dist(cursor.x, cursor.y, cx, cy) / (p.height * 0.7));
          sombrero(p, { x: x, y: y, r: r * (1 + cerca * 0.04), ang: q[3], ab: q[4], s: q[5], t: p.frameCount * 0.004, luz: 0.85 + cerca * 0.6, curva: q[6] });
        });
      },
    });
  }

  // ---------- Obra ----------
  var nodo = document.getElementById('fungarium-obra');
  if (!nodo) return;

  var clima = { temperatura: 18, humedad: 75, lluvia: 0, viento: 10, nubes: 40, dia: true };
  var apuro = 0; // cuadros en los que la colonia avanza más rápido, para que un cambio simulado se note enseguida
  var colonia = [], esporas = [], gotas = [], inst = null, viento = 0, luz = 0.8, tiempo = 0;
  var MAX = 26;

  // 0 cuando el frío o el calor los detienen, 1 en el rango más favorable (18 a 24 °C)
  function vigor(t) {
    if (t < 18) return Math.max(0.12, Math.min(1, (t - 2) / 16));
    if (t > 24) return Math.max(0.12, 1 - (t - 24) / 12);
    return 1;
  }
  function humedad() { return Math.max(0, Math.min(1, (clima.humedad - 30) / 65)); }

  function brotar(p, i) {
    // Los de atrás son más altos y nacen más arriba
    var fondo = 1 - i / MAX;
    return {
      lugar: i, u: (((i * 0.618) % 1) * 1.1 - 0.05), v: 1.02 - fondo * 0.42 + p.random(-0.03, 0.03),
      r: p.random(0.2, 0.36) * (0.75 + 0.4 * fondo), inclina: p.random(-0.5, 0.5), ab: p.random(1.3, 2.2),
      s: p.random(1000), curva: p.random(-0.2, 0.2), crece: 0, vida: p.random(0.6, 1.4), edad: 0,
    };
  }

  function avanzar(p, cursor) {
    var V = vigor(clima.temperatura), H = humedad();
    tiempo += 0.0025 + V * 0.004;
    viento = p.lerp(viento, Math.min(1, clima.viento / 55), 0.03);
    luz = p.lerp(luz, (clima.dia ? 1.15 : 0.62) * (1 - (clima.nubes / 100) * 0.28), 0.03);
    var cantidad = Math.round(5 + H * (MAX - 5));
    for (var i = 0; i < MAX; i++) {
      if (!colonia[i]) colonia[i] = brotar(p, i);
      var f = colonia[i];
      // Reparte los lugares: con poca humedad quedan pocos, bien separados
      var vive = ((i * 7) % MAX) < cantidad;
      f.edad += (0.0002 + V * 0.0007) / f.vida;
      var meta = vive && f.edad < 1 ? (0.35 + 0.65 * V) : 0;
      f.crece = p.lerp(f.crece, meta, meta > f.crece ? 0.01 + V * 0.02 : 0.02);
      if (f.edad >= 1 && f.crece < 0.03) colonia[i] = brotar(p, i);
    }
    // Lluvia
    var lluvia = Math.min(220, clima.lluvia > 0 ? 25 + clima.lluvia * 45 : 0);
    while (gotas.length < lluvia) gotas.push({ x: p.random(-0.2, 1.2), y: p.random(-1, 1), v: p.random(0.018, 0.034) });
    gotas.length = Math.min(gotas.length, Math.round(lluvia));
    gotas.forEach(function (g) {
      g.y += g.v; g.x += viento * 0.012;
      if (g.y > 1.05) {
        g.y = -0.05; g.x = p.random(-0.3, 1.1);
        // De vez en cuando, una gota adelanta un brote
        if (p.random() < 0.02) { var k = colonia[Math.floor(p.random(MAX))]; if (k) k.edad = Math.max(0, k.edad - 0.3); }
      }
    });
    // Esporas: más con humedad, y vuelan con el viento
    if (esporas.length < 30 + H * 190 && p.random() < 0.3 + H * 0.6) {
      var o = colonia[Math.floor(p.random(MAX))];
      if (o && o.crece > 0.2) esporas.push({ x: o.u + p.random(-0.08, 0.08), y: o.v - o.r * o.crece * 0.8, a: 0, s: p.random(1000), d: p.random(1, 2.6) });
    }
    for (var e = esporas.length - 1; e >= 0; e--) {
      var q = esporas[e];
      q.a += 0.004;
      q.x += viento * 0.007 + (p.noise(q.s, tiempo * 6) - 0.5) * 0.004;
      q.y += (p.noise(q.s + 9, tiempo * 6) - 0.62) * 0.004;
      if (q.a > 1 || q.x > 1.1 || q.y < -0.1) esporas.splice(e, 1);
    }
  }

  function dibujar(p, cursor) {
    var w = p.width, h = p.height, lado = Math.min(h, w * 1.15), H = humedad();
    var c = p.drawingContext;
    var g = c.createLinearGradient(0, 0, 0, h);
    var tono = Math.round((clima.dia ? 44 : 14) * (0.55 + luz * 0.4));
    g.addColorStop(0, 'rgb(' + tono + ',' + tono + ',' + (tono + 2) + ')');
    g.addColorStop(0.75, '#060607');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    colonia.forEach(function (f) {
      if (f.crece < 0.02) return;
      var x = f.u * w, y = f.v * h + lado * 0.12;
      var r = f.r * lado * 1.5 * f.crece;
      var cerca = Math.max(0, 1 - p.dist(cursor.x, cursor.y, x, y - r * 0.6) / (lado * 0.35));
      var mece = Math.sin(tiempo * 9 + f.s) * (0.015 + viento * 0.09) + viento * 0.3;
      sombrero(p, {
        x: x, y: y, r: r, ang: -Math.PI / 2 + f.inclina * 0.7 + mece,
        ab: f.ab * (0.5 + 0.5 * H) * (1 + cerca * 0.25), s: f.s, t: tiempo, luz: luz * (0.7 + 0.3 * (1 - f.lugar / MAX) + cerca * 0.6), curva: f.curva + viento * 0.15,
      });
    });
    p.noStroke();
    esporas.forEach(function (q) {
      p.fill(255, 210 * Math.sin(Math.min(1, q.a) * Math.PI) * Math.min(1, luz + 0.2));
      p.circle(q.x * w, q.y * h, q.d);
    });
    p.stroke(255, 110);
    p.strokeWeight(1);
    gotas.forEach(function (q) {
      var l = q.v * h * 0.9;
      p.line(q.x * w, q.y * h, q.x * w - viento * l * 0.6, q.y * h - l);
    });
  }

  montar(nodo, 24, {
    preparar: function (p) {
      inst = p;
      for (var i = 0; i < 260; i++) avanzar(p); // empieza con la colonia ya crecida
    },
    dibujar: function (p, cursor) {
      for (var i = apuro > 0 ? 7 : 1; i > 0; i--) avanzar(p);
      if (apuro > 0) apuro--;
      dibujar(p, cursor);
    },
  });

  window.Fungarium = {
    /** Datos nuevos. Con `rapido`, la colonia llega antes al estado nuevo. En pausa, lo muestra directamente. */
    clima: function (datos, rapido) {
      if (rapido) apuro = 70;
      Object.keys(clima).forEach(function (k) { if (datos[k] !== undefined && datos[k] !== null) clima[k] = datos[k]; });
      if (inst && !inst.isLooping()) {
        for (var i = 0; i < 260; i++) avanzar(inst);
        inst.redraw();
      }
    },
  };
})();
