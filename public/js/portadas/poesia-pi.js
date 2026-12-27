/*
 * ARTERIA · portada de Poesía: P0ES1A.
 * Los decimales de pi salen a caminar (cada cifra es un rumbo: 0 a 9 = diez direcciones), vuelan hasta formar
 * veinte renglones, algunas cifras se vuelven palabras y en el centro se descifra P0ES1A. Después se desarma y vuelve.
 * Con movimiento reducido se ve quieta, ya formada. La pausa la maneja /js/obras.js.
 */
(function () {
  var nodo = document.getElementById('sketchPortadaPoesia');
  if (!window.p5 || !nodo) return;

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
  var TITULO = 'P0ES1A', CLAVE = '314159';
  var TINTA = '255,243,220';
  var FORMAR = 4.2, FORMADA = 11.5, SOLTAR = 24, CICLO = 31; // segundos
  var quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }
  function tramo(t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }

  function crear() {
    new p5(function (p) {
      var signos = [], titulo = [], cuerpo = 12, grande = 60, visible = true, t = 0, cursor = { x: -999, y: -999 };

      function componer() {
        var c = p.drawingContext;
        var lado = Math.min(p.width * 0.94, p.height * 1.12, 860);
        var alto = Math.min(lado * 0.84, p.height * 0.92), paso = alto / 20;
        var izquierda = (p.width - lado) / 2, arriba = (p.height - alto) / 2 + paso / 2;
        cuerpo = Math.min(paso * 0.62, lado / 41);
        signos = [];

        function renglon(texto, x0, ancho, y) {
          // Cada cifra es una pieza; cada palabra, otra. El aire que sobra se reparte entre las piezas.
          var piezas = texto.split(' ').reduce(function (a, s) { return a.concat(/^\d/.test(s) ? s.split('') : [s]); }, []);
          c.font = '500 ' + cuerpo + 'px "Plex Mono", monospace';
          var letra = c.measureText('0').width, total = piezas.reduce(function (a, s) { return a + s.length * letra; }, 0);
          var aire = (ancho - total) / Math.max(1, piezas.length - 1), x = x0;
          piezas.forEach(function (s) {
            for (var i = 0; i < s.length; i++) signos.push({ x: x + (i + 0.5) * letra, y: y, signo: s[i], palabra: s.length > 1 || /\D/.test(s) });
            x += s.length * letra + aire;
          });
        }
        RENGLONES.forEach(function (r, i) {
          var y = arriba + i * paso, partes = r.split('|');
          renglon(partes[0], izquierda, partes[1] ? lado * 0.25 : lado, y);
          if (partes[1]) renglon(partes[1], izquierda + lado * 0.76, lado * 0.24, y);
        });

        // La caminata de pi, encuadrada en la portada
        var x = 0, y = 0, caja = [0, 0, 0, 0];
        signos.forEach(function (s, i) {
          s.cifra = s.palabra ? String((i * 7 + 3) % 10) : s.signo;
          var a = +s.cifra * Math.PI / 5;
          x += Math.cos(a); y += Math.sin(a);
          s.cx = x; s.cy = y;
          caja = [Math.min(caja[0], x), Math.max(caja[1], x), Math.min(caja[2], y), Math.max(caja[3], y)];
        });
        var zoom = Math.min(p.width * 0.86 / (caja[1] - caja[0]), p.height * 0.86 / (caja[3] - caja[2]));
        signos.forEach(function (s, i) {
          s.cx = p.width / 2 + (s.cx - (caja[0] + caja[1]) / 2) * zoom;
          s.cy = p.height / 2 + (s.cy - (caja[2] + caja[3]) / 2) * zoom;
          s.turno = i / signos.length;
        });

        grande = Math.min(paso * 2.1, lado * 0.105);
        titulo = TITULO.split('').map(function (s, i) { return { signo: s, clave: CLAVE[i], x: p.width / 2 + (i - 2.5) * lado * 0.069, y: arriba + 10.5 * paso }; });
      }

      p.setup = function () {
        p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
        var c = p.createCanvas(nodo.clientWidth, nodo.clientHeight);
        c.parent(nodo);
        c.elt.setAttribute('aria-hidden', 'true');
        p.frameRate(40);
        componer();
        new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(nodo);
      };
      p.windowResized = function () {
        if (nodo.clientWidth === p.width && nodo.clientHeight === p.height) return;
        p.resizeCanvas(nodo.clientWidth, nodo.clientHeight);
        componer();
      };
      p.mouseMoved = function () { cursor.x = p.mouseX; cursor.y = p.mouseY; };
      p.touchMoved = function () { if (p.touches.length) { cursor.x = p.touches[0].x; cursor.y = p.touches[0].y; } return true; };

      p.draw = function () {
        if (!visible) return;
        t += Math.min(p.deltaTime, 100) / 1000;
        var ahora = quieta ? FORMADA + 2 : t % CICLO;
        var c = p.drawingContext;
        p.background(0);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '500 ' + cuerpo + 'px "Plex Mono", monospace';
        var radio = cuerpo * 5;

        signos.forEach(function (s, i) {
          var u = s.turno;
          var nace = tramo(ahora, u * 3.4, u * 3.4 + 0.4), muere = tramo(ahora, CICLO - 3.2 + u * 2.6, CICLO - 2.6 + u * 2.6);
          var luz = nace * (1 - muere);
          if (luz <= 0) return;
          var va = suave(tramo(ahora, FORMAR + u * 3.2, FORMAR + 2.6 + u * 3.2)), vuelve = suave(tramo(ahora, SOLTAR + (1 - u) * 1.6, SOLTAR + 2.4 + (1 - u) * 1.6));
          var k = va * (1 - vuelve);
          var x = s.cx + (s.x - s.cx) * k, y = s.cy + (s.y - s.cy) * k - Math.sin(k * Math.PI) * cuerpo * 3;
          // Las cifras de una palabra se vuelven letras cuando ya están en su lugar
          var letra = s.palabra ? tramo(ahora, 9 + u * 1.6, 9.5 + u * 1.6) * (1 - tramo(ahora, SOLTAR - 1, SOLTAR - 0.4)) : 0;
          if (s.palabra && letra > 0 && letra < 1) luz *= Math.abs(letra * 2 - 1);
          // El cursor abre un claro entre los signos
          var dx = x - cursor.x, dy = y - cursor.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < radio && d > 0) { var f = (1 - d / radio) * cuerpo * 1.4; x += dx / d * f; y += dy / d * f; }
          var brillo = s.palabra ? 1 : 0.86 + 0.14 * Math.sin(ahora * 0.9 + i * 0.37);
          c.fillStyle = 'rgba(' + TINTA + ',' + luz * brillo * (0.6 + 0.4 * k) + ')';
          c.fillText(letra > 0.5 ? s.signo : s.cifra, x, y);
        });

        // P0ES1A: seis cifras de pi que se descifran de izquierda a derecha
        c.font = '700 ' + grande + 'px "Plex Mono", monospace';
        titulo.forEach(function (s, i) {
          var luz = suave(tramo(ahora, 7.6 + i * 0.12, 9 + i * 0.12)) * (1 - suave(tramo(ahora, SOLTAR, SOLTAR + 1.2)));
          var cambio = tramo(ahora, 9.2 + i * 0.28, 9.9 + i * 0.28);
          if (s.signo === s.clave) cambio = 1;
          if (luz <= 0) return;
          c.save();
          c.translate(s.x, s.y);
          c.scale(1, Math.max(0.02, Math.abs(cambio * 2 - 1))); // gira como una placa de anuncios
          c.fillStyle = 'rgba(' + TINTA + ',' + luz + ')';
          c.fillText(cambio > 0.5 ? s.signo : s.clave, 0, 0);
          c.restore();
        });
      };
    });
  }

  var fuente = function (peso) { return new FontFace('Plex Mono', 'url(/asset/fuentes/plex-mono-' + peso + '.woff2)', { weight: String(peso) }).load().then(function (f) { document.fonts.add(f); }); };
  Promise.all([fuente(500), fuente(700)]).catch(function () { /* sigue con la monoespaciada del equipo */ }).then(crear);
})();
