/** Cartografías mutantes · dibujo: una superficie (topografía, retícula y atlas) y encima los trazos y las partículas. */
import { malla, programa, PANTALLA, type GL, type Obra } from '../obra-gl';
import { ATLAS } from './atlas';
import { CONFIG } from './config';
import type { Geografia } from './geografia';
import type { Trazos } from './red';
import { RETICULA } from './reticula';
import { TOPOGRAFIA } from './topografia';
import { COMUN, UBICAR, fase } from './transicion';

const color = (hex: string) => `vec3(${[1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)).join(', ')})`;
const vec4 = (v: readonly number[]) => `vec4(${v.map((n) => n.toFixed(3)).join(', ')})`;
const I = CONFIG.intensidad;

const SUPERFICIE = /* glsl */ `
uniform vec2 u_lugar, u_pantalla;
uniform float u_densidad, u_borde;
out vec4 salida;
${COMUN}${TOPOGRAFIA}${RETICULA}${ATLAS}
void main() {
  vec2 px = vec2(gl_FragCoord.x, u_pantalla.y * u_densidad - gl_FragCoord.y) / u_densidad;
  vec2 m = (px - u_lugar) / u_caja.z;
  float unidad = 1.0 / (u_caja.z * u_densidad); // un píxel, en medida de mapa
  float d = costa(clamp(m, vec2(-u_caja.y), vec2(u_caja.x, 1.0) + u_caja.y));
  // Fuera de la textura, la distancia sigue creciendo
  d -= length(max(max(-u_caja.y - m, m - vec2(u_caja.x, 1.0) - u_caja.y), 0.0));
  vec4 w = pesos(faseEn(m));
  float gris = 0.0;
  float tierra = smoothstep(-unidad, unidad, d);
  if (w.x > 0.0 && d > -unidad) gris += w.x * tierra * topografia(m, d);
  if (w.z > 0.0) gris += w.z * reticula(m, d, unidad);
  if (w.w > 0.0 && d > -unidad) gris += tierra * atlas(m, unidad, w.w);
  // Halo mínimo de la costa y un velo gris en la red, para que el territorio nunca se pierda
  gris += dot(w, vec4(0.07, 0.08, 0.11, 0.03)) * exp(-abs(d) * 110.0);
  gris += w.y * tierra * 0.035;
  gris *= mix(0.12, 1.0, smoothstep(u_borde * 0.72, u_borde, px.x));
  salida = vec4(${color(CONFIG.color.fondo)} + ${color(CONFIG.color.trazo)} * gris, 1.0);
}`;

const VERTICES_TRAZOS = /* glsl */ `
layout(location = 0) in vec4 a_pq;
layout(location = 1) in vec3 a_s;   // avance, semilla p, semilla q
layout(location = 2) in vec3 a_que; // tipo, alfa, cobre
uniform vec2 u_lugar, u_pantalla;
out vec3 v_color;
out vec2 v_punteado;
${COMUN}${UBICAR}
void main() {
  bool fin = (gl_VertexID & 1) == 1; // cada segmento son dos vértices: p y q
  vec2 punto = fin ? a_pq.zw : a_pq.xy;
  vec4 w = pesosDe(punto, a_que.x < 1.5 ? a_s.y : 0.5);
  vec2 m;
  float alfa = a_que.y, cobre = a_que.z * 0.85 * w.y;
  v_punteado = vec2(0.0);
  if (a_que.x < 0.5) {
    // Arista: en la red es una curva; en la retícula, un codo a 90 grados
    vec4 wp = pesosDe(a_pq.xy, a_s.y), wq = pesosDe(a_pq.zw, a_s.z);
    vec2 p = ubicar(a_pq.xy, a_s.y, wp, 0.0), q = ubicar(a_pq.zw, a_s.z, wq, 0.0);
    vec2 curva = (p + q) * 0.5 + vec2(p.y - q.y, q.x - p.x) * ${CONFIG.red.curvatura.toFixed(3)} * sin(a_s.y * 40.0 + u_t * 0.2);
    m = a_s.x < 0.25 ? p : a_s.x > 0.75 ? q : mix(curva, vec2(q.x, p.y), smoothstep(0.2, 0.8, wp.z));
    // Las conexiones se arman y se sueltan
    alfa *= dot(w, ${vec4(I.aristas)}) * smoothstep(-0.5, 0.5, sin(u_t * 0.3 + (a_s.y + a_s.z) * 25.0) + 0.35);
  } else if (a_que.x < 1.5) {
    m = ubicar(punto, a_s.y, w, step(0.66, a_s.y));
    alfa *= dot(w, ${vec4(I.filamentos)});
  } else if (a_que.x < 2.5) {
    m = punto; // la costa no se mueve
    w = pesos(faseEn(punto));
    alfa *= dot(w, ${vec4(I.costa)});
  } else {
    // Trayectorias: crecen desde la costa a medida que aparece la retícula
    w = pesos(u_fase);
    float crece = smoothstep(0.0, 1.0, w.z);
    m = fin && a_s.x == 1.0 ? mix(a_pq.xy, a_pq.zw, crece) : punto;
    alfa *= dot(w, ${vec4(I.trayectorias)}) * smoothstep(0.0, 0.12, crece * 1.15 - a_s.x * step(a_s.x, 0.999));
    v_punteado = vec2(a_s.y > 1.0 ? 1.0 : 0.0, a_s.x);
  }
  v_color = mix(${color(CONFIG.color.trazo)}, ${color(CONFIG.color.acento)} * 1.25, cobre) * alfa;
  gl_Position = enPantalla(m);
}`;

const VERTICES_PUNTOS = /* glsl */ `
layout(location = 0) in vec4 a_punto; // x, y, semilla, tamaño
layout(location = 1) in vec2 a_que;   // cobre, costa (2 = extremo de una trayectoria)
uniform vec2 u_lugar, u_pantalla;
uniform float u_densidad;
out vec3 v_color;
${COMUN}${UBICAR}
void main() {
  vec2 base = a_punto.xy;
  float sem = a_punto.z;
  vec4 w = pesosDe(base, sem);
  vec2 m = ubicar(base, sem, w, 0.0);
  float alfa = dot(w, ${vec4(I.particulas)}) + 0.9 * (1.0 - max(max(w.x, w.y), max(w.z, w.w)));
  if (a_que.y > 1.5) { m = base; w = pesos(u_fase); alfa = smoothstep(0.7, 1.0, w.z) * 0.8; }
  alfa *= 0.35 + 0.65 * smoothstep(-1.0, 1.0, sin(u_t * (0.4 + sem) + sem * 90.0));
  v_color = mix(${color(CONFIG.color.trazo)}, ${color(CONFIG.color.acento)} * 1.35, a_que.x * w.y * 0.9) * alfa;
  gl_Position = enPantalla(m);
  float escala = clamp(u_caja.z / 700.0, 0.62, 1.3);
  gl_PointSize = max(1.0, a_punto.w * ${CONFIG.red.tamano.toFixed(2)} * escala * u_densidad * mix(1.0, 0.75, w.z + w.w));
}`;

export function crearObra(gl: GL, geo: Geografia, trazos: Trazos, encuadre: (ancho: number, alto: number) => { x: number; y: number; alto: number; borde: number }): Obra {
  const superficie = programa(gl, PANTALLA, SUPERFICIE);
  const hilos = programa(gl, VERTICES_TRAZOS, /* glsl */ `
in vec3 v_color;
in vec2 v_punteado;
uniform float u_densidad, u_borde;
out vec4 salida;
void main() {
  if (v_punteado.x > 0.5 && fract(v_punteado.y * 130.0) > 0.35) discard;
  salida = vec4(v_color * mix(0.12, 1.0, smoothstep(u_borde * 0.72, u_borde, gl_FragCoord.x / u_densidad)), 1.0);
}`);
  const polvo = programa(gl, VERTICES_PUNTOS, /* glsl */ `
in vec3 v_color;
out vec4 salida;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  salida = vec4(v_color * (1.0 - smoothstep(0.55, 1.0, r)), 1.0);
}`);

  const dibujarHilos = malla(gl, trazos.lineas, [4, 3, 3]);
  const dibujarPolvo = malla(gl, trazos.puntos, [4, 2]);
  const vacio = gl.createVertexArray();

  const textura = (unidad: number, interno: number, ancho: number, alto: number, formato: number, tipo: number, datos: ArrayBufferView) => {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, ancho, alto, 0, formato, tipo, datos);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  };
  textura(0, gl.R16F, geo.distancia.ancho, geo.distancia.alto, gl.RED, gl.FLOAT, geo.distancia.valores);
  textura(1, gl.RG8, geo.datos.lado, geo.datos.lado, gl.RG, gl.UNSIGNED_BYTE, geo.datos.valores);

  let ancho = 1, alto = 1, densidad = 1;
  let lugar = { x: 0, y: 0, alto: 1, borde: 0 };

  return {
    medir(w, h, d) {
      [ancho, alto, densidad] = [w, h, d];
      lugar = encuadre(w, h);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    },
    dibujar(t) {
      for (const p of [superficie, hilos, polvo]) {
        p.usar();
        gl.uniform1f(p.u('u_t'), t);
        gl.uniform1f(p.u('u_fase'), fase(t));
        gl.uniform1i(p.u('u_distancia'), 0);
        gl.uniform1i(p.u('u_datos'), 1);
        gl.uniform4f(p.u('u_caja'), geo.aspecto, geo.margen, lugar.alto, densidad);
        gl.uniform2f(p.u('u_lugar'), lugar.x, lugar.y);
        gl.uniform2f(p.u('u_pantalla'), ancho, alto);
        gl.uniform1f(p.u('u_densidad'), densidad);
        gl.uniform1f(p.u('u_borde'), Math.max(0.001, lugar.borde));
      }
      gl.disable(gl.BLEND);
      superficie.usar();
      gl.bindVertexArray(vacio);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE); // la luz se suma: donde hay más trazos, más claro
      hilos.usar();
      dibujarHilos(gl.LINES);
      polvo.usar();
      dibujarPolvo(gl.POINTS);
    },
  };
}
