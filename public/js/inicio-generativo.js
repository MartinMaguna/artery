let nodes = [];
let nodeCount = 600;
let noiseScale = 0.01;
let inicioVisible = true;

// Obra generativa de inicio. Adaptada en la Etapa 2: se monta en #art-generativo
// y toma el tamaño de ese contenedor (antes ocupaba la ventana entera).
function contenedor() {
  return document.getElementById('art-generativo');
}

function setup() {
  const c = contenedor();
  createCanvas(c.clientWidth, c.clientHeight).parent(c);
  new IntersectionObserver((e) => { inicioVisible = e[0].isIntersecting; }).observe(c);
  background(0);
  stroke(255, 30);
  noFill();

  for (let i = 0; i < nodeCount; i++) {
    nodes.push({
      x: random(width),
      y: random(height),
      px: null,
      py: null,
      angle: random(TWO_PI),
      stepSize: random(0.5, 2),
      life: int(random(100, 300))
    });
  }
}

function draw() {
  if (!inicioVisible) return;
  for (let n of nodes) {
    if (n.life > 0) {
      let dx = mouseX - n.x;
      let dy = mouseY - n.y;
      let distToMouse = sqrt(dx * dx + dy * dy);

      // Aumentamos el área de influencia y la fuerza
      let force = constrain(300 / distToMouse, -10, 10);

      let noiseAngle = noise(n.x * noiseScale, n.y * noiseScale) * TWO_PI * 4;

      // Mayor impacto del mouse sobre la dirección
      let angle = noiseAngle + force * 0.2;

      n.px = n.x;
      n.py = n.y;
      n.x += cos(angle) * n.stepSize;
      n.y += sin(angle) * n.stepSize;

      // Línea más gruesa cerca del mouse para hacerlo más notorio
      let sw = map(distToMouse, 0, 200, 1.5, 0.2, true);
      strokeWeight(sw);
      stroke(255, 50);
      line(n.px, n.py, n.x, n.y);

      n.life--;

      if (n.x < 0 || n.x > width || n.y < 0 || n.y > height) {
        n.x = random(width);
        n.y = random(height);
        n.life = int(random(100, 300));
      }
    }
  }
}

function windowResized() {
  const c = contenedor();
  resizeCanvas(c.clientWidth, c.clientHeight);
  background(0);
}
