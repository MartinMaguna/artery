/**
 * ARTERIA · Acróstico · tapa del libro (WebGL 2).
 * Papel jaspeado en azul que corre despacio. Desde unas pocas manchas crece otra materia, verde, con hebras y
 * granos amarillos, como un cultivo visto al microscopio; cubre la tapa y después el azul vuelve a ganar.
 */
import { montar, programa, PANTALLA, RUIDO } from './obra-gl';

/** Segundos que tarda en ir del azul al verde y volver */
const CICLO = 96;

const TAPA = /* glsl */ `
uniform vec2 u_tam;
uniform float u_t, u_verde, u_px;
out vec4 color;
${RUIDO}
float suma(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { s += a * ruido(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; }
  return s;
}
void main() {
  // La tapa mide 1 de ancho; el jaspeado baja en diagonal, como en la pasta de papel
  vec2 uv = gl_FragCoord.xy / u_tam.x;
  vec2 p = mat2(0.80, 0.60, -0.60, 0.80) * uv * vec2(1.0, 1.0);
  p = vec2(p.x * 1.15, p.y * 2.5);
  float t = u_t * 0.016;

  vec2 q = vec2(suma(p * 0.9 + vec2(t, 1.3)), suma(p * 0.9 + vec2(5.2, -t)));
  vec2 r = vec2(suma(p + 2.1 * q + vec2(1.7, 9.2) + t * 0.6), suma(p + 2.1 * q + vec2(8.3, 2.8) - t * 0.5));
  float campo = suma(p * 0.75 + 2.3 * r);

  // Vetas anchas de tinta y, entre ellas, las finas que deja el peine
  float vetas = 0.5 + 0.5 * sin(campo * 15.0 + q.x * 6.0);
  float finas = 0.5 + 0.5 * sin(campo * 62.0 + r.y * 9.0);
  float grano = azar(floor(gl_FragCoord.xy / max(1.0, u_px)));
  float tela = suma(uv * vec2(150.0, 60.0));

  float claro = smoothstep(0.05, 0.95, vetas * 0.78 + finas * 0.16 + r.x * 0.35);
  vec3 azul = mix(vec3(0.030, 0.085, 0.185), vec3(0.075, 0.215, 0.390), smoothstep(0.0, 0.34, claro));
  azul = mix(azul, vec3(0.200, 0.420, 0.625), smoothstep(0.30, 0.66, claro));
  azul = mix(azul, vec3(0.490, 0.680, 0.830), smoothstep(0.68, 1.0, claro));
  azul += tela * 0.10 * (0.4 + claro);

  // La otra materia: hebras que siguen el mismo jaspeado…
  vec2 h = vec2(campo * 46.0 + r.y * 5.0, p.x * 3.2 + q.y * 3.0);
  float hebra = 1.0 - abs(ruido(h));
  hebra = pow(clamp(hebra, 0.0, 1.0), 5.0);
  float hondo = smoothstep(0.1, 0.9, claro);
  vec3 verde = mix(vec3(0.020, 0.070, 0.090), vec3(0.110, 0.255, 0.265), hondo);
  verde = mix(verde, vec3(0.330, 0.500, 0.480), hebra * (0.35 + 0.5 * hondo));
  // …y granos, sueltos o en colonias amarillas
  float colonia = smoothstep(0.06, 0.42, suma(uv * 1.7 + 0.5 * q + vec2(3.1, 0.4)));
  for (int k = 0; k < 2; k++) {
    float n = k == 0 ? 46.0 : 78.0;
    vec2 g = uv * n + 5.0 * r + float(k) * 7.0, c = floor(g), a = azar2(c + float(k) * 31.0);
    float d = length(fract(g) - 0.5 - (a - 0.5) * 0.55);
    float hay = step(a.x * a.y + a.x * 0.35, 0.16 + 0.75 * colonia);
    float disco = smoothstep(0.34, 0.16, d) * hay;
    vec3 tinte = mix(vec3(0.520, 0.700, 0.560), vec3(0.800, 0.760, 0.180), clamp(colonia * 1.2 + a.y * 0.25 - 0.1, 0.0, 1.0));
    verde = mix(verde, tinte * (0.55 + 0.55 * a.x), disco * (0.30 + 0.60 * colonia));
  }
  verde += vec3(0.16, 0.17, 0.02) * colonia * 0.55;

  // El frente avanza por donde pasa el jaspeado
  float frente = suma(uv * 1.3 + 0.7 * q + 11.0) * 0.55 + (campo - 0.1) * 0.25 + 0.5;
  float m = smoothstep(frente - 0.13, frente + 0.13, u_verde * 1.5 - 0.25);
  vec3 c = mix(azul, verde, m);
  c += (grano - 0.5) * 0.045;
  // Luz de costado y la cajuela, el surco junto al lomo
  float x = uv.x;
  c *= 1.0 - 0.28 * smoothstep(0.035, 0.0, x) + 0.05 * smoothstep(0.03, 0.05, x) * smoothstep(0.09, 0.05, x);
  c *= 0.94 + 0.10 * uv.y / (u_tam.y / u_tam.x);
  color = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const nodo = document.querySelector<HTMLElement>('[data-tapa]');
if (nodo) {
  const control = montar(nodo, (gl) => {
    const p = programa(gl, PANTALLA, TAPA), vao = gl.createVertexArray();
    let densidad = 1;
    return {
      medir(_a, _b, d) { densidad = d; gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); },
      dibujar(t) {
        p.usar();
        gl.bindVertexArray(vao);
        gl.uniform2f(p.u('u_tam'), gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform1f(p.u('u_t'), t);
        gl.uniform1f(p.u('u_px'), densidad);
        // Empieza en azul, se queda un rato en cada materia
        const onda = 0.5 - 0.5 * Math.cos((t / CICLO) * Math.PI * 2);
        gl.uniform1f(p.u('u_verde'), onda * onda * (3 - 2 * onda));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }, { densidadMaxima: 2 });
  if (control) {
    nodo.dataset.lista = '';
    (window as unknown as { ArteriaTapa: unknown }).ArteriaTapa = control; // para probar y para capturas
  }
}
