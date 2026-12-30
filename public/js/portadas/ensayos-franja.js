/*
 * ARTERIA · portada de Ensayos: una franja de papel rasgado, blanca sobre negro, con la palabra en clave: 3N54Y05.
 * Lámina fija, sin animación (pedido de Martín) y sin librerías.
 */
(function () {
  var nodo = document.getElementById('sketchPortadaEnsayos');
  if (!nodo) return;
  var CLAVE = '3N54Y05';
  var lienzo = document.createElement('canvas'), c = lienzo.getContext('2d');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.cssText = 'display:block;width:100%;height:100%';
  nodo.append(lienzo);

  // Rasgado: ruido fijo, siempre el mismo dibujo. Ondas largas más la fibra del papel.
  function azar(i) { var s = Math.sin(i * 127.1 + 45) * 43758.5453; return s - Math.floor(s); }
  function ruido(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return azar(i) * (1 - f) + azar(i + 1) * f; }
  function rasgado(u) { return ruido(u * 13) * 0.6 + ruido(u * 34 + 50) * 0.3 + ruido(u * 90 + 90) * 0.1; }

  function dibujar() {
    var ancho = nodo.clientWidth, alto = nodo.clientHeight, densidad = Math.min(3, window.devicePixelRatio || 1);
    if (!ancho || !alto) return;
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(alto * densidad);
    c.scale(densidad, densidad);
    c.fillStyle = '#000';
    c.fillRect(0, 0, ancho, alto);

    var util = ancho * 0.78, paso = util / CLAVE.length, cuerpo = Math.min(paso * 1.25, alto * 0.24);
    var y = alto * 0.5, medio = cuerpo * 0.78, hondo = cuerpo * 0.28, n = 220, i;
    c.fillStyle = '#fff';
    c.beginPath();
    for (i = 0; i <= n; i++) c.lineTo((ancho * i) / n, y - medio - rasgado(i / n) * hondo);
    for (i = n; i >= 0; i--) c.lineTo((ancho * i) / n, y + medio + rasgado(i / n + 7) * hondo);
    // Con el título al costado (escritorio), la franja entra desde la derecha y su punta también está rasgada
    if (nodo.getBoundingClientRect().left - nodo.parentElement.getBoundingClientRect().left > 20) {
      c.closePath();
      c.fill();
      c.fillStyle = '#000';
      c.beginPath();
      c.moveTo(0, 0);
      for (i = 0; i <= 90; i++) c.lineTo(hondo * 0.15 + rasgado(i / 220 + 3) * hondo, (alto * i) / 90);
      c.lineTo(0, alto);
    }
    c.fill();

    c.fillStyle = '#000';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.font = cuerpo + 'px "Courier New", Courier, monospace';
    var m = c.measureText('N'), base = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    CLAVE.split('').forEach(function (s, k) { c.fillText(s, (ancho - util) / 2 + (k + 0.5) * paso, base); });
  }
  new ResizeObserver(dibujar).observe(nodo);
})();
