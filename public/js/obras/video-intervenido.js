/*
 * ARTERIA · motor «video-intervenido» (Poesía sin Tierra).
 * Videos de archivo pasados por un filtro que separa los canales de color (rojo, verde, azul),
 * con la lectura del poema de fondo. Reescritura en modo instancia de los sketches originales
 * poema-sintierra*.js, con inicio a pedido, pausa y silencio.
 *
 * Lee la configuración de <script type="application/json" id="obra-config"> y dibuja en #obra-lienzo.
 * Expone window.ArteriaObra = { iniciar, pausar, reanudar, silenciar, pausarVisual }.
 */
(function () {
  'use strict';
  var config = JSON.parse(document.getElementById('obra-config').textContent);
  var contenedor = document.getElementById('obra-lienzo');

  var SHADER = [
    'precision highp float;',
    'uniform sampler2D tex0;',
    'varying vec2 vTexCoord;',
    'vec2 zoom(vec2 c, float a) { vec2 r = c - 0.5; r /= a; return r + 0.5; }',
    'void main() {',
    '  gl_FragColor = vec4(',
    '    texture2D(tex0, vTexCoord).r,',
    '    texture2D(tex0, zoom(vTexCoord, 1.05)).g,',
    '    texture2D(tex0, zoom(vTexCoord, 1.1)).b,',
    '    texture2D(tex0, vTexCoord).a);',
    '}',
  ].join('\n');

  var audio = config.audio ? new Audio(config.audio) : null;
  if (audio) {
    audio.loop = Boolean(config.audio_en_bucle);
    audio.preload = 'auto';
    audio.volume = 0.8;
  }

  var instancia = null;
  var videos = [];
  var orden = [];
  var actual = 0;
  var ultimoCambio = 0;
  var visualPausado = false;

  function mezclar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function videoActual() { return videos[orden[actual]]; }

  function siguiente() {
    var v = videoActual();
    if (v) v.pause();
    actual++;
    if (actual >= orden.length) { orden = mezclar(orden); actual = 0; }
    var n = videoActual();
    n.time(0);
    // En «secuencia» cada video suena una vez; en «intervalo» se repite hasta el próximo cambio
    if (!visualPausado) { if (config.modo_video === 'secuencia') n.play(); else n.loop(); }
    ultimoCambio = instancia ? instancia.millis() : 0;
  }

  function sketch(p) {
    var filtro;
    p.setup = function () {
      var c = p.createCanvas(contenedor.clientWidth, contenedor.clientHeight, p.WEBGL);
      c.parent(contenedor);
      filtro = p.createFilterShader(SHADER);
      config.videos.forEach(function (ruta) {
        var v = p.createVideo([ruta]);
        v.hide();
        v.volume(0);
        v.elt.muted = true;
        v.elt.setAttribute('playsinline', '');
        v.elt.preload = 'auto';
        if (config.modo_video === 'secuencia') v.onended(siguiente);
        videos.push(v);
      });
      orden = mezclar(videos.map(function (_, i) { return i; }));
      actual = 0;
      var primero = videoActual();
      if (config.modo_video === 'secuencia') primero.play(); else primero.loop();
      ultimoCambio = p.millis();
    };
    p.draw = function () {
      if (config.modo_video === 'intervalo' && p.millis() - ultimoCambio > config.intervalo_segundos * 1000) siguiente();
      p.background(0);
      var v = videoActual();
      if (!v) return;
      p.push();
      p.imageMode(p.CENTER);
      // Recorta el video para cubrir el lienzo sin deformarlo
      var vw = v.elt.videoWidth || 16, vh = v.elt.videoHeight || 9;
      var escala = Math.max(p.width / vw, p.height / vh);
      p.image(v, 0, 0, vw * escala, vh * escala);
      p.filter(filtro);
      p.pop();
    };
    p.windowResized = function () {
      p.resizeCanvas(contenedor.clientWidth, contenedor.clientHeight);
    };
  }

  function pausarVisual(valor) {
    visualPausado = valor;
    if (!instancia) return;
    var v = videoActual();
    if (valor) { instancia.noLoop(); if (v) v.pause(); }
    else { instancia.loop(); if (v) v.play(); }
  }

  window.ArteriaObra = {
    iniciar: function () {
      if (!instancia) instancia = new p5(sketch);
      if (audio) audio.play().catch(function () {});
    },
    pausar: function () {
      pausarVisual(true);
      if (audio) audio.pause();
    },
    reanudar: function () {
      pausarVisual(false);
      if (audio) audio.play().catch(function () {});
    },
    silenciar: function (valor) { if (audio) audio.muted = valor; },
    pausarVisual: pausarVisual,
    tieneAudio: Boolean(audio),
  };
})();
