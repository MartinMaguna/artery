/*
 * ARTERIA · «Intersticios»: palabras suspendidas en un volumen, que se puede recorrer por dentro.
 * Las posiciones y las vecinas vienen de /visuales/intersticios/mapa.json (scripts/intersticios.mjs): son cálculos sobre
 * representaciones de un modelo de lenguaje, nunca azar. El polvo de fondo sí es decorativo.
 *
 * Se monta en #intersticios-obra (la página) o en #intersticios-tarjeta (la tarjeta de Visuales, solo gira).
 * Canvas 2D con perspectiva propia, sin librerías: funciona también donde no hay WebGL.
 * window.Intersticios: { listo, datos, elegir, derivar, general, cambiar, entrar, alElegir, alDerivar }
 */
(function () {
  'use strict';
  var nodo = document.getElementById('intersticios-obra') || document.getElementById('intersticios-tarjeta');
  if (!nodo) return;
  var esTarjeta = nodo.id === 'intersticios-tarjeta';
  var quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TINTA = '255,243,220', FONDO = '#0b0b0c';
  var LEJOS = 3.7, CERCA = 1.5; // distancia de la cámara en la vista general y frente a una palabra
  var CADA = 7; // segundos que la deriva se queda en cada palabra

  var lienzo = document.createElement('canvas'), c = lienzo.getContext('2d');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  if (getComputedStyle(nodo).position === 'static') nodo.style.position = 'relative';
  nodo.style.background = FONDO;
  nodo.append(lienzo);

  var W = 0, H = 0, densidad = 1;
  var datos = null, modo = 'palabra', palabras = [], porId = new Map(), elegida = null, encima = null;
  var camara = { x: 0, y: 0, z: 0, d: LEJOS, giro: 0.5, alza: 0.18 };
  var meta = { x: 0, y: 0, z: 0, d: LEJOS };
  var deriva = false, reloj = 0, visitadas = [], dentro = false;
  var polvo = [], t = 0;

  // Polvo repetible: no representa nada
  (function () {
    var s = 7, r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (var i = 0; i < 260; i++) polvo.push([(r() - 0.5) * 7, (r() - 0.5) * 7, (r() - 0.5) * 7, r()]);
  })();

  function medir() {
    densidad = Math.min(2, window.devicePixelRatio || 1);
    W = nodo.clientWidth; H = nodo.clientHeight;
    lienzo.width = Math.round(W * densidad); lienzo.height = Math.round(H * densidad);
    c.setTransform(densidad, 0, 0, densidad, 0, 0);
    if (datos) dibujar();
  }

  function cargar(nombre) {
    var m = datos.modos[nombre];
    modo = nombre;
    var hay = new Map(m.nodos.map(function (n) { return [n.id, n]; }));
    m.nodos.forEach(function (n) {
      var p = porId.get(n.id);
      if (!p) { p = { id: n.id, palabra: n.palabra, x: n.pos[0], y: n.pos[1], z: n.pos[2], luz: 0 }; porId.set(n.id, p); palabras.push(p); }
      if (p.luz < 0.02) { p.x = n.pos[0]; p.y = n.pos[1]; p.z = n.pos[2]; }
      p.palabra = n.palabra; p.nodo = n;
    });
    // Las que no tienen texto en esta cartografía se apagan: no se les inventa un lugar
    palabras.forEach(function (p) { p.esta = hay.has(p.id); p.nodo = hay.get(p.id) || p.nodo; });
    if (quieta) palabras.forEach(function (p) { p.luz = p.esta ? 1 : 0; p.x = p.nodo.pos[0]; p.y = p.nodo.pos[1]; p.z = p.nodo.pos[2]; });
  }

  // ---------- Dibujo ----------
  var cg, sg, ca, sa, foco;
  function proyectar(x, y, z) {
    x -= camara.x; y -= camara.y; z -= camara.z;
    var x1 = x * cg - z * sg, z1 = x * sg + z * cg, y1 = y * ca - z1 * sa, z2 = y * sa + z1 * ca + camara.d;
    if (z2 < 0.12) return null;
    var k = foco / z2;
    return [centroX() + x1 * k, H / 2 + y1 * k, z2, k];
  }
  // Con el título a la izquierda, el mapa se corre a la derecha
  var corrido = 1;
  function centroX() { return W / 2 + (esTarjeta || W < 800 ? 0 : W * 0.2 * corrido); }

  var cajas = [];
  function dibujar() {
    if (!W || !datos) return;
    c.fillStyle = FONDO;
    c.fillRect(0, 0, W, H);
    cg = Math.cos(camara.giro); sg = Math.sin(camara.giro); ca = Math.cos(camara.alza); sa = Math.sin(camara.alza);
    foco = Math.min(W * 1.15, H * 1.05, 1100);

    polvo.forEach(function (p) {
      var q = proyectar(p[0] + Math.sin(t * 0.05 + p[3] * 9) * 0.2, p[1] + Math.cos(t * 0.04 + p[3] * 7) * 0.2, p[2]);
      if (!q) return;
      c.fillStyle = 'rgba(' + TINTA + ',' + Math.min(0.34, 0.5 / q[2]) * (0.3 + p[3] * 0.7) + ')';
      var r = Math.min(1.8, 2.2 / q[2] + 0.35);
      c.fillRect(q[0], q[1], r, r);
    });

    var vecinas = new Map(), ancla = elegida && elegida.esta ? elegida : null;
    if (ancla) ancla.nodo.vecinas.slice(0, 6).forEach(function (v) { vecinas.set(v[0], v[1]); });

    var vista = [];
    palabras.forEach(function (p) {
      p.q = p.luz > 0.01 ? proyectar(p.x, p.y, p.z) : null;
      if (p.q && p.q[0] > -200 && p.q[0] < W + 200 && p.q[1] > -60 && p.q[1] < H + 60) vista.push(p);
    });

    // Filamentos: solo de la palabra elegida a sus vecinas
    if (ancla && ancla.q) {
      vecinas.forEach(function (s, id) {
        var v = porId.get(id);
        if (!v || !v.q) return;
        var mx = (ancla.q[0] + v.q[0]) / 2, my = (ancla.q[1] + v.q[1]) / 2 - 18 + Math.sin(t * 0.5 + s * 40) * 5;
        c.beginPath();
        c.moveTo(ancla.q[0], ancla.q[1]);
        c.quadraticCurveTo(mx, my, v.q[0], v.q[1]);
        c.lineWidth = 0.6 + s;
        c.strokeStyle = 'rgba(' + TINTA + ',' + (0.12 + s * 0.4) * v.luz + ')';
        c.stroke();
      });
    }

    // De adelante hacia atrás: si dos palabras se pisan, la de atrás se atenúa. Nunca se mueven.
    function peso(p) { return p === ancla ? -9 : p === encima ? -8 : vecinas.has(p.id) ? -4 + p.q[2] * 0.1 : p.q[2]; }
    vista.sort(function (a, b) { return peso(a) - peso(b); });
    cajas = [];
    var dibujos = [];
    vista.forEach(function (p) {
      var fuerte = p === ancla, cercana = vecinas.has(p.id), z = p.q[2];
      var cuerpo = Math.max(0, Math.min(fuerte ? 54 : 40, 0.118 * p.q[3] * (fuerte ? 1.35 : 1)));
      if (fuerte) cuerpo = Math.max(24, cuerpo); else if (cercana || p === encima) cuerpo = Math.max(14, cuerpo);
      var luz = p.luz * Math.max(0.1, Math.min(1, 1.5 - z / (camara.d + 2.6))) * Math.min(1, (z - 0.12) / 0.5);
      if (ancla && !fuerte && !cercana && p !== encima) luz *= 0.42;
      if (fuerte || cercana || p === encima) luz = Math.max(luz, 0.9 * p.luz);
      if (cuerpo < 7.5) { dibujos.push([p, 0, luz]); return; }
      var ancho = p.palabra.length * cuerpo * 0.6, x0 = p.q[0] - ancho / 2, y0 = p.q[1] - cuerpo * 0.55, x1 = x0 + ancho, y1 = y0 + cuerpo * 1.1, tapa = false;
      for (var i = 0; i < cajas.length; i++) { var b = cajas[i]; if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) { tapa = true; break; } }
      if (tapa && !fuerte && !cercana) luz *= 0.22; else cajas.push([x0, y0, x1, y1, p]);
      dibujos.push([p, cuerpo, luz]);
    });
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    for (var i = dibujos.length - 1; i >= 0; i--) {
      var p = dibujos[i][0], cuerpo = dibujos[i][1];
      c.fillStyle = 'rgba(' + TINTA + ',' + dibujos[i][2].toFixed(3) + ')';
      if (!cuerpo) { c.beginPath(); c.arc(p.q[0], p.q[1], 1.3, 0, 7); c.fill(); continue; }
      c.font = (p === ancla ? '700 ' : '500 ') + cuerpo.toFixed(1) + 'px "Plex Mono", ui-monospace, Consolas, monospace';
      c.fillText(p.palabra, p.q[0], p.q[1]);
    }
  }

  // ---------- Movimiento ----------
  function avanzar(dt) {
    t += dt;
    var k = 1 - Math.exp(-dt * 1.7);
    ['x', 'y', 'z', 'd'].forEach(function (e) { camara[e] += (meta[e] - camara[e]) * k; });
    corrido += ((dentro ? 0 : 1) - corrido) * (1 - Math.exp(-dt * 2.4));
    palabras.forEach(function (p) {
      p.luz += ((p.esta ? 1 : 0) - p.luz) * (1 - Math.exp(-dt * 2));
      if (!p.esta) return;
      var q = 1 - Math.exp(-dt * 1.1);
      p.x += (p.nodo.pos[0] - p.x) * q; p.y += (p.nodo.pos[1] - p.y) * q; p.z += (p.nodo.pos[2] - p.z) * q;
    });
    if (!dentro || deriva) camara.giro += dt * (deriva ? 0.05 : 0.035);
    if (deriva) { reloj += dt; if (reloj > CADA) paseo(); }
  }
  /** La deriva pasa a una vecina que no se haya visitado hace poco; las más parecidas tienen más chance */
  function paseo() {
    reloj = 0;
    var vivas = palabras.filter(function (p) { return p.esta; });
    if (!vivas.length) return derivar(false);
    if (!elegida || !elegida.esta) return elegir(vivas[Math.floor(Math.random() * vivas.length)].id, { deriva: true });
    var hay = elegida.nodo.vecinas.filter(function (v) { return visitadas.indexOf(v[0]) < 0; });
    if (!hay.length) hay = elegida.nodo.lejanas; // un barrio agotado: se sale por lo lejano
    var suma = hay.reduce(function (s, v) { return s + Math.max(0.01, v[1]); }, 0), r = Math.random() * suma;
    for (var i = 0; i < hay.length; i++) { r -= Math.max(0.01, hay[i][1]); if (r <= 0) break; }
    elegir(hay[Math.min(i, hay.length - 1)][0], { deriva: true });
  }

  var api = window.Intersticios = { datos: null, alElegir: null, alDerivar: null };
  function saltar() { ['x', 'y', 'z', 'd'].forEach(function (e) { camara[e] = meta[e]; }); }
  function elegir(id, op) {
    op = op || {};
    var p = porId.get(id);
    elegida = p || null;
    if (p && p.esta) {
      meta.x = p.nodo.pos[0]; meta.y = p.nodo.pos[1]; meta.z = p.nodo.pos[2]; meta.d = Math.min(meta.d, CERCA);
      if (meta.d < 0.7) meta.d = CERCA;
      visitadas.push(id); visitadas = visitadas.slice(-14);
    }
    reloj = 0;
    if (quieta) saltar();
    if (api.alElegir) api.alElegir(p ? p.id : null, op);
    dibujar(); pedir();
  }
  function general() { elegida = null; meta = { x: 0, y: 0, z: 0, d: LEJOS }; if (quieta) saltar(); if (api.alElegir) api.alElegir(null, {}); dibujar(); pedir(); }
  function derivar(si) {
    if (deriva === si) return;
    deriva = si;
    if (si) paseo();
    if (api.alDerivar) api.alDerivar(deriva);
    pedir();
  }
  api.elegir = elegir; api.general = general; api.derivar = derivar;
  api.cambiar = function (m) {
    cargar(m);
    if (!datos.modos[m].nodos.length) derivar(false);
    if (elegida && elegida.esta) elegir(elegida.id, { mismo: true }); else { meta.d = LEJOS; meta.x = meta.y = meta.z = 0; if (quieta) saltar(); }
    dibujar(); pedir();
  };
  api.entrar = function (si) {
    dentro = si;
    nodo.style.touchAction = si ? 'none' : 'pan-y';
    if (quieta) corrido = si ? 0 : 1;
    if (!si) { derivar(false); general(); }
    dibujar(); pedir();
  };

  var corriendo = !quieta, visible = true, cuadro = 0, antes = 0;
  function pedir() { if (!cuadro && (corriendo || deriva) && visible && !document.hidden && datos) cuadro = requestAnimationFrame(paso); }
  function frenar() { cancelAnimationFrame(cuadro); cuadro = antes = 0; }
  function paso(ahora) {
    cuadro = 0;
    var dt = antes ? Math.min(0.1, (ahora - antes) / 1000) : 0.016;
    antes = ahora;
    if (quieta) { reloj += dt; if (deriva && reloj > CADA) paseo(); } // sin desplazamientos: pasa de palabra en palabra
    else { avanzar(dt); dibujar(); }
    pedir();
  }

  // ---------- Puntero: un dedo gira, dos acercan y desplazan ----------
  if (!esTarjeta) {
    var punteros = new Map(), movido = 0, junta = 0, medio = null;
    var lugar = function (e) { var r = nodo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    var alcanza = function (x, y) {
      var mejor = null, dist = 26;
      for (var i = 0; i < cajas.length; i++) {
        var b = cajas[i], dx = Math.max(b[0] - x, 0, x - b[2]), dy = Math.max(b[1] - y, 0, y - b[3]), d = Math.hypot(dx, dy);
        if (d < dist) { dist = d; mejor = b[4]; }
        if (d === 0) break;
      }
      return mejor;
    };
    var desplazar = function (dx, dy) {
      var k = camara.d / foco;
      // de la pantalla al espacio: la inversa del giro de la cámara
      var x1 = -dx * k, y1 = -dy * k, z1 = -y1 * sa, y = y1 * ca;
      meta.x += x1 * cg + z1 * sg; meta.y += y; meta.z += -x1 * sg + z1 * cg;
      ['x', 'y', 'z'].forEach(function (e) { meta[e] = Math.max(-2.2, Math.min(2.2, meta[e])); });
      if (quieta) saltar();
    };
    var acercar = function (f) { meta.d = Math.max(0.35, Math.min(6.5, meta.d * f)); if (quieta) saltar(); dibujar(); pedir(); };
    api.acercar = acercar;
    api.girar = function (x, y) { camara.giro += x; camara.alza = Math.max(-1.35, Math.min(1.35, camara.alza + y)); dibujar(); };
    api.desplazar = function (x, y) { desplazar(x, y); dibujar(); pedir(); };

    nodo.addEventListener('pointerdown', function (e) {
      if (!dentro) return;
      nodo.setPointerCapture(e.pointerId);
      punteros.set(e.pointerId, lugar(e)); movido = punteros.size > 1 ? 99 : 0; junta = 0; medio = null;
    });
    nodo.addEventListener('pointermove', function (e) {
      if (!dentro) return;
      var p = lugar(e), a = punteros.get(e.pointerId);
      if (!a) { var q = alcanza(p[0], p[1]); if (q !== encima) { encima = q; nodo.style.cursor = q ? 'pointer' : 'grab'; dibujar(); } return; }
      var dx = p[0] - a[0], dy = p[1] - a[1];
      punteros.set(e.pointerId, p);
      if (punteros.size === 1) {
        movido += Math.abs(dx) + Math.abs(dy);
        if (movido < 6) return;
        derivar(false); // cualquier gesto propio pausa la deriva
        if (e.shiftKey || e.buttons === 2) { desplazar(dx, dy); dibujar(); pedir(); } else api.girar(dx * 0.005, dy * 0.005);
      } else if (punteros.size === 2) {
        derivar(false);
        var v = [...punteros.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]), m = [(v[0][0] + v[1][0]) / 2, (v[0][1] + v[1][1]) / 2];
        if (junta) acercar(junta / d);
        if (medio) desplazar(m[0] - medio[0], m[1] - medio[1]);
        junta = d; medio = m;
      }
    });
    var soltar = function (e) {
      if (!punteros.has(e.pointerId)) return;
      var p = lugar(e);
      punteros.delete(e.pointerId); junta = 0; medio = null;
      if (e.type === 'pointerup' && movido < 6 && dentro) { var q = alcanza(p[0], p[1]); if (q) { derivar(false); elegir(q.id, { propia: true }); } }
    };
    nodo.addEventListener('pointerup', soltar);
    nodo.addEventListener('pointercancel', soltar);
    nodo.addEventListener('pointerleave', function () { if (encima) { encima = null; dibujar(); } });
    nodo.addEventListener('contextmenu', function (e) { if (dentro) e.preventDefault(); });
    nodo.addEventListener('wheel', function (e) { if (!dentro) return; e.preventDefault(); derivar(false); acercar(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); }, { passive: false });
  }

  document.addEventListener('visibilitychange', function () { document.hidden ? frenar() : pedir(); });
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? pedir() : frenar(); }).observe(nodo);
  new ResizeObserver(medir).observe(nodo);
  if (window.ArteriaObras) window.ArteriaObras.instancias.push({
    loop: function () { corriendo = true; quieta = false; pedir(); },
    // La pausa general también frena la deriva; con movimiento reducido la obra ya está quieta
    noLoop: function () { if (quieta) return; corriendo = false; derivar(false); frenar(); },
    redraw: dibujar,
  });

  var fuentes = [500, 700].map(function (p) { return new FontFace('Plex Mono', 'url(/asset/fuentes/plex-mono-' + p + '.woff2)', { weight: String(p) }).load().then(function (f) { document.fonts.add(f); }).catch(function () {}); });
  api.listo = Promise.all([fetch('/visuales/intersticios/mapa.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })].concat(fuentes)).then(function (r) {
    datos = api.datos = r[0];
    cargar('palabra');
    medir();
    pedir();
    return datos;
  });
  api.listo.catch(function (e) { console.error('Intersticios', e); });
})();
