/*
 * ARTERIA · motor «hydra-imagen» (Poéticas Transfronterizas).
 * Una imagen modulada con Hydra (saturación, ruido, rotación, escala y tono) y un audio de fondo.
 * Reescritura de poema-transfronterizo.js con inicio a pedido, pausa y silencio:
 * Hydra corre con autoLoop desactivado y este script decide cuándo avanza.
 *
 * Lee la configuración de #obra-config y dibuja en #obra-lienzo.
 * Expone window.ArteriaObra = { iniciar, pausar, reanudar, silenciar, pausarVisual }.
 */
(function () {
  'use strict';
  var config = JSON.parse(document.getElementById('obra-config').textContent);
  var contenedor = document.getElementById('obra-lienzo');

  var audio = config.audio ? new Audio(config.audio) : null;
  if (audio) {
    audio.loop = Boolean(config.audio_en_bucle);
    audio.preload = 'auto';
    audio.volume = 0.6;
  }

  var hydra = null;
  var cuadro = null;
  var anterior = 0;
  var visualPausado = false;

  function medir() {
    return { w: contenedor.clientWidth || 640, h: contenedor.clientHeight || 360 };
  }

  function bucle(t) {
    if (visualPausado) { cuadro = null; return; }
    var dt = anterior ? t - anterior : 16;
    anterior = t;
    hydra.tick(dt);
    cuadro = requestAnimationFrame(bucle);
  }

  function crear() {
    var m = medir();
    var lienzo = document.createElement('canvas');
    lienzo.width = m.w;
    lienzo.height = m.h;
    lienzo.setAttribute('aria-hidden', 'true');
    lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    contenedor.appendChild(lienzo);

    hydra = new Hydra({ canvas: lienzo, detectAudio: false, enableStreamCapture: false, autoLoop: false, makeGlobal: true });
    speed = 0.1; // velocidad de la obra original

    var img = new Image();
    img.onload = function () {
      s0.init({ src: img, dynamic: false });
      src(s0).saturate(3).contrast(0.5).modulate(noise(0.3, 0.1), 0.02).luma(0.3).out(o0);
      src(o0)
        .saturate(3).contrast(0.7).modulate(noise(0.3, 0.1), 0.02).luma(0.3)
        .modulateRotate(osc(10, 0.1, 1), 0.2)
        .modulateScale(osc(10, 0.1, 1), 0.2)
        .modulateHue(osc(10, 0.1, 1), 0.2)
        .modulate(osc(10, 0.1, 1), 0.2)
        .out(o1);
      render(o1);
    };
    img.src = config.imagen;

    window.addEventListener('resize', function () {
      var r = medir();
      hydra.setResolution(r.w, r.h);
    });
  }

  function pausarVisual(valor) {
    visualPausado = valor;
    if (!hydra) return;
    if (!valor && !cuadro) { anterior = 0; cuadro = requestAnimationFrame(bucle); }
  }

  window.ArteriaObra = {
    iniciar: function () {
      if (!hydra) crear();
      pausarVisual(false);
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
