/*
 * ARTERIA · «Arterias»: cientos de trazos finos que siguen un campo de ruido y se desvían hacia el puntero o el dedo.
 * Es la portada del sitio (#art-generativo, blanco sobre negro) y, con data-invertida, la de Pulso (#portada-pulso,
 * negro sobre blanco). La pausa y el movimiento reducido los maneja /js/obras.js; fuera de pantalla no dibuja.
 */
(function () {
  if (!window.p5) return;
  var CUANTOS = 600, ESCALA = 0.01;

  document.querySelectorAll('#art-generativo, #portada-pulso').forEach(function (nodo) {
    if (nodo.dataset.montada) return; // el inicio pide este archivo dos veces: por la portada y por el bloque de Pulso
    nodo.dataset.montada = 'si';
    var invertida = 'invertida' in nodo.dataset;
    var papel = invertida ? 255 : 0, tinta = invertida ? 0 : 255;

    new p5(function (p) {
      var trazos = [], visible = true;

      function empezar() {
        p.background(papel);
        trazos = [];
        for (var i = 0; i < CUANTOS; i++) {
          trazos.push({ x: p.random(p.width), y: p.random(p.height), paso: p.random(0.5, 2), vida: p.int(p.random(100, 300)) });
        }
      }

      p.setup = function () {
        p.createCanvas(nodo.clientWidth, nodo.clientHeight).parent(nodo);
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(nodo);
        p.noFill();
        empezar();
      };

      p.draw = function () {
        if (!visible) return;
        p.stroke(tinta, invertida ? 64 : 50); // el negro sobre blanco se ve más fino: lleva un poco más de tinta
        trazos.forEach(function (n) {
          if (n.vida <= 0) return;
          var dx = p.mouseX - n.x, dy = p.mouseY - n.y;
          var lejos = Math.sqrt(dx * dx + dy * dy);
          var fuerza = p.constrain(300 / lejos, -10, 10);
          var angulo = p.noise(n.x * ESCALA, n.y * ESCALA) * p.TWO_PI * 4 + fuerza * 0.2;
          var x = n.x, y = n.y;
          n.x += Math.cos(angulo) * n.paso;
          n.y += Math.sin(angulo) * n.paso;
          p.strokeWeight(p.map(lejos, 0, 200, 1.5, 0.2, true)); // más gruesa cerca del puntero
          p.line(x, y, n.x, n.y);
          n.vida--;
          if (n.x < 0 || n.x > p.width || n.y < 0 || n.y > p.height) {
            n.x = p.random(p.width);
            n.y = p.random(p.height);
            n.vida = p.int(p.random(100, 300));
          }
        });
      };

      p.windowResized = function () {
        // En el celular, la barra del navegador avisa cambios de tamaño que no son: la trama no se borra
        if (nodo.clientWidth === p.width && nodo.clientHeight === p.height) return;
        p.resizeCanvas(nodo.clientWidth, nodo.clientHeight);
        empezar();
      };
    });
  });
})();
