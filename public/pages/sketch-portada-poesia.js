function sketchPortadaPoesia(p) {
  let chars = "POESÍA";
  let letters = [];
  let frameInterval = 15; // más lento

  let visible = true;
  p.windowResized = function () {
    const c = document.getElementById('sketchPortadaPoesia');
    p.resizeCanvas(c.offsetWidth, c.offsetHeight);
    p.background(0);
  };

  p.setup = function () {

    const containerWidth = document.getElementById('sketchPortadaPoesia').offsetWidth;
    const containerHeight = document.getElementById('sketchPortadaPoesia').offsetHeight;
    let canvas = p.createCanvas(containerWidth, containerHeight);

    canvas.parent('sketchPortadaPoesia');
    p.background(0);
    p.textSize(24);
    p.textAlign(p.CENTER, p.CENTER);
    p.noStroke();
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas.elt);
  };

  p.draw = function () {
    if (!visible) return;
    // Fondo semitransparente para no borrar completamente
    p.fill(0, 30);
    p.rect(0, 0, p.width, p.height);

    // Agregar una nueva letra cada cierto tiempo
    if (p.frameCount % frameInterval === 0) {
      let char = chars.charAt(p.floor(p.random(chars.length)));
      letters.push({
        char: char,
        x: p.random(p.width),
        y: p.random(p.height),
        life: 255 // opacidad inicial
      });
    }

    // Dibujar letras y disminuir opacidad
    for (let i = letters.length - 1; i >= 0; i--) {
      let l = letters[i];
      p.fill(255, l.life);
      p.text(l.char, l.x, l.y);
      l.life -= 8; // velocidad de desvanecimiento

      if (l.life < 0) {
        letters.splice(i, 1);
      }
    }



  };
}

new p5(sketchPortadaPoesia);
