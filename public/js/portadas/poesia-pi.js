/*
 * ARTERIA · portada de Poesía: P0ES1A.
 * Lámina fija, en blanco sobre negro: los decimales de pi en veinte renglones, algunas cifras vueltas palabras
 * y en el centro P0ES1A. Sin animación (pedido de Martín) y sin librerías.
 */
(function () {
  var nodo = document.getElementById('sketchPortadaPoesia');
  if (!nodo) return;

  // Un renglón por línea. En los renglones con «|» el centro queda libre para el título.
  var RENGLONES = [
    'day 14159265358979323846 data 33832795',
    '02884197 sky framework 93751058209 data 9445',
    '45923078 shadow 28620899862803482534',
    'be 1170679821480865132823066470',
    'precision 384460955058 up 2317253594081',
    '8111745028410270193852105559644',
    '2948954930381964 by 88109756659334',
    '128475648233786783165 be 71201909 a',
    'system 0726024914127372458700660631',
    '81748815209209628 by 9254091715367',
    '89259036|213841',
    '46951945|5959195',
    '3092186117381932611793105118548',
    'sound 2 by 47371907021798 interface 2171762',
    '84674818467669 line 051320005 square 812',
    '7178721468440901224953430146549',
    '37105079227968925892354201995 motion',
    '212902196086403441815981 dot 629774',
    '95105973173281609631859502 grid 459',
    '3 song 6908302642522308253344685035',
  ];
  var lienzo = document.createElement('canvas'), c = lienzo.getContext('2d');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.cssText = 'display:block;width:100%;height:100%';
  nodo.append(lienzo);

  function dibujar() {
    var ancho = nodo.clientWidth, alto = nodo.clientHeight, densidad = Math.min(3, window.devicePixelRatio || 1);
    if (!ancho || !alto) return;
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(alto * densidad);
    c.scale(densidad, densidad);
    c.fillStyle = '#000';
    c.fillRect(0, 0, ancho, alto);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    var lado = Math.min(ancho * 0.94, alto * 1.12, 860), hoja = Math.min(lado * 0.84, alto * 0.92), paso = hoja / 20;
    var izquierda = (ancho - lado) / 2, arriba = (alto - hoja) / 2 + paso / 2, cuerpo = Math.min(paso * 0.62, lado / 41), n = 0;
    c.font = '500 ' + cuerpo + 'px "Plex Mono", monospace';
    var letra = c.measureText('0').width;

    function renglon(texto, x, largo, y) {
      // Cada cifra es una pieza; cada palabra, otra. El aire que sobra se reparte entre las piezas.
      var piezas = texto.split(' ').reduce(function (a, s) { return a.concat(/^\d/.test(s) ? s.split('') : [s]); }, []);
      var total = piezas.reduce(function (a, s) { return a + s.length * letra; }, 0), aire = (largo - total) / Math.max(1, piezas.length - 1);
      piezas.forEach(function (s) {
        var palabra = /\D/.test(s);
        for (var i = 0; i < s.length; i++, n++) {
          c.globalAlpha = palabra ? 1 : 0.8 + 0.2 * Math.sin(n * 0.37); // las palabras, a pleno; las cifras, con vaivén de tinta
          c.fillText(s[i], x + (i + 0.5) * letra, y);
        }
        x += s.length * letra + aire;
      });
    }
    RENGLONES.forEach(function (r, i) {
      var y = arriba + i * paso, partes = r.split('|');
      renglon(partes[0], izquierda, partes[1] ? lado * 0.25 : lado, y);
      if (partes[1]) renglon(partes[1], izquierda + lado * 0.76, lado * 0.24, y);
    });

    c.globalAlpha = 1;
    c.font = '700 ' + Math.min(paso * 2.1, lado * 0.105) + 'px "Plex Mono", monospace';
    'P0ES1A'.split('').forEach(function (s, i) { c.fillText(s, ancho / 2 + (i - 2.5) * lado * 0.069, arriba + 10.5 * paso); });
  }

  var fuente = function (peso) { return new FontFace('Plex Mono', 'url(/asset/fuentes/plex-mono-' + peso + '.woff2)', { weight: String(peso) }).load().then(function (f) { document.fonts.add(f); }); };
  Promise.all([fuente(500), fuente(700)]).catch(function () { /* sigue con la monoespaciada del equipo */ })
    .then(function () { new ResizeObserver(dibujar).observe(nodo); });
})();
