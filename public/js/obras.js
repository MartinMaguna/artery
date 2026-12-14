/*
 * ARTERIA · control de las obras p5.js de una página.
 * Se carga justo después de p5.js y antes de los sketches.
 *
 * - Registra cada instancia de p5 (modo instancia) para poder pausarlas.
 * - Pausa también el sketch en modo global, si existe.
 * - Botones con [data-pausa] alternan pausa/reanudar (WCAG 2.2.2).
 * - Con prefers-reduced-motion, las animaciones se detienen a los 3 segundos.
 */
(function () {
  'use strict';
  var Original = window.p5;
  if (!Original || window.ArteriaObras) return;

  var instancias = [];
  var pausado = false;

  class P5Registrado extends Original {
    constructor(sketch, nodo) {
      super(sketch, nodo);
      instancias.push(this);
    }
  }
  window.p5 = P5Registrado;

  function aplicar() {
    instancias.forEach(function (i) {
      try { pausado ? i.noLoop() : i.loop(); } catch (e) { /* instancia sin iniciar */ }
    });
    if (typeof window.noLoop === 'function' && typeof window.loop === 'function') {
      try { pausado ? window.noLoop() : window.loop(); } catch (e) { /* modo global sin iniciar */ }
    }
    document.querySelectorAll('[data-pausa]').forEach(function (b) {
      var texto = b.querySelector('[data-pausa-texto]');
      var icono = b.querySelector('[data-pausa-icono]');
      if (texto) texto.textContent = pausado ? 'Reanudar animación' : 'Pausar animación';
      if (icono) icono.textContent = pausado ? '▶' : '❚❚';
    });
  }

  function pausar(valor) {
    pausado = valor;
    aplicar();
  }

  document.addEventListener('click', function (e) {
    var boton = e.target.closest && e.target.closest('[data-pausa]');
    if (boton) pausar(!pausado);
  });

  window.addEventListener('load', function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTimeout(function () { pausar(true); }, 3000);
    }
  });

  window.ArteriaObras = { pausar: pausar, instancias: instancias };
})();
