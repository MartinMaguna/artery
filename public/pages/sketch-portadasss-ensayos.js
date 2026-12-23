// ==========================
// Sketch Portada Ensayos
// La palabra codificada, 3N54Y05. Una franja blanca rasgada la atraviesa y la descifra: cada tanto sola,
// o cuando el cursor pasa por encima.
// ==========================
function sketchPortadaEnsayos(p) {
  const PALABRA = 'ENSAYOS', CODIGO = '3N54Y05';
  const CADA = 9, DURA = 3.4; // segundos entre franjas y cuánto dura cada una
  const caja = document.getElementById('sketchPortadaEnsayos');
  let abierta = 0; // 0 = código, 1 = franja abierta
  let ruido = 0;
  let visible = true;
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(caja);

  p.setup = function () {
    p.createCanvas(caja.offsetWidth, caja.offsetHeight).parent(caja);
    p.textFont('Courier New');
    p.textAlign(p.CENTER, p.CENTER);
    p.noStroke();
  };

  p.draw = function () {
    if (!visible) return;
    p.background(0);
    const izquierda = p.width * (p.width > 500 ? 0.14 : 0.11), ancho = p.width * 0.78, paso = ancho / CODIGO.length;
    const cuerpo = Math.min(paso * 1.25, p.height * 0.24);
    const y = p.height * 0.5, alto = cuerpo * 1.5;

    const encima = p.mouseX > 0 && p.mouseX < p.width && Math.abs(p.mouseY - y) < alto * 0.6;
    const turno = (p.millis() / 1000) % CADA > CADA - DURA;
    abierta = p.lerp(abierta, encima || turno ? 1 : 0, 0.09);

    p.textSize(cuerpo);
    p.fill(255);
    letras(CODIGO, izquierda, paso, y);
    if (abierta > 0.01) {
      const c = p.drawingContext;
      c.save();
      franja(y, alto * abierta);
      c.clip();
      p.fill(0);
      letras(PALABRA, izquierda, paso, y);
      c.restore();
    }
    ruido += 0.01;
  };

  function letras(palabra, x, paso, y) {
    for (let i = 0; i < palabra.length; i++) p.text(palabra[i], x + (i + 0.5) * paso, y);
  }

  // Franja de borde a borde, con los bordes rasgados
  function franja(y, alto) {
    const n = 150, borde = [];
    for (let i = 0; i <= n; i++) borde.push([(p.width * i) / n, alto / 2 + p.noise(i * 0.1, ruido) * 25 * abierta]);
    p.fill(255);
    p.beginShape();
    borde.forEach(([x, d]) => p.vertex(x, y - d));
    borde.reverse().forEach(([x, d]) => p.vertex(x, y + d));
    p.endShape(p.CLOSE);
  }

  p.windowResized = function () { p.resizeCanvas(caja.offsetWidth, caja.offsetHeight); };
}

if (document.getElementById('sketchPortadaEnsayos')) new p5(sketchPortadaEnsayos);



// ==========================
// Sketch Arte Electrónico - Torres García
// ==========================
function sketchTorresGarcia(p) {
  let cols = 40;
  let rows = 40;
  let grid = [];
  let palette = ['#e63946', '#f1faee', '#a8dadc', '#457b9d', '#1d3557', '#f9c74f', '#f9844a'];
  let hover = false;
  let container;

  p.setup = function () {
    container = p.select('#torres-garcia-container');
    let w = container.elt.clientWidth;
    let h = container.elt.clientHeight || 300;
    let canvas = p.createCanvas(w, h);
    canvas.parent('torres-garcia-container');
    p.noStroke();
    p.pixelDensity(1);
    p.frameRate(15);
    generateGrid();
  };

  function generateGrid() {
    grid = [];
    for (let j = 0; j < rows; j++) {
      let row = [];
      for (let i = 0; i < cols; i++) {
        let val = p.floor(p.random(2));
        let col = p.random(palette);
        row.push({ val, col });
      }
      grid.push(row);
    }
  }

  p.draw = function () {
    p.background('#f1faee');
    let cellW = p.width / cols;
    let cellH = p.height / rows;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        let x = i * cellW;
        let y = j * cellH;
        if (hover) {
          p.fill(grid[j][i].col);
        } else {
          p.fill(grid[j][i].val === 1 ? 0 : 255);
        }
        p.rect(x, y, cellW, cellH);
      }
    }
  };

  p.mouseMoved = function () {
    hover = p.mouseX >= 0 && p.mouseX <= p.width && p.mouseY >= 0 && p.mouseY <= p.height;
  };

  p.windowResized = function () {
    let w = container.elt.clientWidth;
    let h = container.elt.clientHeight || 300;
    p.resizeCanvas(w, h);
    generateGrid();
  };
}
if (document.getElementById('torres-garcia-container')) new p5(sketchTorresGarcia);


// ==========================
// Sketch Literatura Electrónica
// ==========================
function sketchLiteraturaElectronica(p) {
  let cols = 40;
  let rows = 40;
  let grid = [];
  let palette = ['#e63946', '#f9c74f', '#f9844a', '#a8dadc', '#457b9d', '#9a4eec', '#00b9e1'];
  let container;

  p.setup = function () {
    container = p.select('#literatura-electronica-container');
    let w = container.elt.clientWidth;
    let h = container.elt.clientHeight || 300;
    let canvas = p.createCanvas(w, h);
    canvas.parent('literatura-electronica-container');
    p.noStroke();
    p.pixelDensity(1);
    p.frameRate(30);
    generateGrid();
  };

  function generateGrid() {
    grid = [];
    for (let j = 0; j < rows; j++) {
      let row = [];
      for (let i = 0; i < cols; i++) {
        let val = p.floor(p.random(2));
        let col = p.random(palette);
        row.push({ val, col });
      }
      grid.push(row);
    }
  }

  p.draw = function () {
    p.fill(0, 40);
    p.rect(0, 0, p.width, p.height);
    let cellW = p.width / cols;
    let cellH = p.height / rows;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        let x = i * cellW + cellW / 2;
        let y = j * cellH + cellH / 2;
        let d = p.dist(p.mouseX, p.mouseY, x, y);
        let nearCursor = d < 80;
        if (nearCursor) {
          p.fill(p.random(palette));
        } else {
          p.fill(255, p.random(100, 200));
        }
        if (p.random() < 0.02) grid[j][i].val = 1 - grid[j][i].val;
        p.textAlign(p.CENTER, p.CENTER);
        p.textSize(cellW * 0.6);
        p.text(grid[j][i].val === 1 ? "█" : ".", x, y);
      }
    }
  };

  p.windowResized = function () {
    let w = container.elt.clientWidth;
    let h = container.elt.clientHeight || 300;
    p.resizeCanvas(w, h);
    generateGrid();
  };
}
if (document.getElementById('literatura-electronica-container')) new p5(sketchLiteraturaElectronica);


// ==========================
// Sketch Cortar Pegar
// ==========================
function sketchCopiarPegar(p) {
  let cols = 40;
  let rows = 40;
  let grid = [];
  let palette = ['#e63946', '#f9c74f', '#f9844a', '#a8dadc', '#457b9d', '#9a4eec', '#00b9e1'];
  let container;
  let symbols = ['█', '.', '#', '%', '@', '&', '*', '¤', '∆', 'Ω', '♢', '♪'];

  p.setup = function () {
    container = p.select('#copiar-pegar-container');
    let w = container.elt.clientWidth;
    let h = container.elt.clientHeight || 300;
    let canvas = p.createCanvas(w, h);
    canvas.parent('copiar-pegar-container');
    p.noStroke();
    p.pixelDensity(1);
    p.frameRate(30);
    p.textFont('monospace');
    generateGrid();
  };

  function generateGrid() {
    grid = [];
    for (let j = 0; j < rows; j++) {
      let row = [];
      for (let i = 0; i < cols; i++) {
        row.push({
          val: p.floor(p.random(2)),   // 0 o 1
          col: p.random(palette),
          symbol: p.random(symbols)
        });
      }
      grid.push(row);
    }
  }

  p.draw = function () {
    // Fondo semitransparente para persistencia visual
    p.fill(0, 40);
    p.rect(0, 0, p.width, p.height);

    let cellW = p.width / cols;
    let cellH = p.height / rows;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        let x = i * cellW + cellW / 2;
        let y = j * cellH + cellH / 2;
        let d = p.dist(p.mouseX, p.mouseY, x, y);
        let nearCursor = d < 80;

        if (nearCursor) {
          // Colores vivos cerca del cursor
          p.fill(p.random(palette));
        } else {
          // Símbolos blancos tenues, intermitentes
          p.fill(255, p.random(100, 200));
        }

        if (p.random() < 0.02) grid[j][i].val = 1 - grid[j][i].val;

        p.textAlign(p.CENTER, p.CENTER);
        p.textSize(cellW * 0.6);
        p.text(grid[j][i].val === 1 ? grid[j][i].symbol : ".", x, y);
      }
    }
  };

  p.windowResized = function () {
    let w = container.elt.clientWidth;
    let h = container.elt.clientHeight || 300;
    p.resizeCanvas(w, h);
    generateGrid();
  };
}

if (document.getElementById('copiar-pegar-container')) new p5(sketchCopiarPegar);
