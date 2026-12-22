/** Estado 4 · Atlas de discontinuidades: mosaico de celdas con texturas procedurales y vacíos. */
import { CONFIG } from './config';

export const ATLAS = /* glsl */ `
float trazo(float d, float px) { return 1.0 - smoothstep(0.4, 1.3, abs(d) / px); }

// Distancia al borde entre celdas de Voronoi: trazado urbano irregular
float calles(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), r = o + azar2(i + o) - f;
    float d = max(abs(r.x + r.y * 0.35), abs(r.y - r.x * 0.35));
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return b - a;
}
float sombra(vec2 p) {
  const float E = 0.04;
  float a = ruido(p) + 0.5 * ruido(p * 2.3) + 0.25 * ruido(p * 5.1);
  vec2 q = p + E;
  return clamp(0.36 + (ruido(q) + 0.5 * ruido(q * 2.3) + 0.25 * ruido(q * 5.1) - a) * 3.6, 0.0, 1.0);
}
// uv: posición en la celda (0 a 1); lado: tamaño de la celda en el mapa
float textura(vec2 m, vec2 uv, vec2 id, float lado, float px, float vacios) {
  id += ${(CONFIG.atlas.semilla * 13.7).toFixed(1)};
  float h = azar(id + 3.1), k = azar(id + 8.7), tono = 0.55 + 0.6 * azar(id + 1.9);
  float p = px / lado;
  if (h < vacios) return 0.0;
  h = (h - vacios) / (1.0 - vacios);
  if (h < 0.24) return sombra(m * 52.0) * tono * 0.8;                             // relieve
  if (h < 0.42) {                                                                 // barrios
    float e = 55.0 + 60.0 * k;
    return 0.1 + 0.62 * tono * (1.0 - smoothstep(0.0, 1.5 * px * e + 0.03, calles(m * e))) + 0.1 * azar(floor(m * e * 2.0));
  }
  if (h < 0.53) {                                                                 // ciudad radial
    vec2 r = uv - 0.5 - (azar2(id) - 0.5) * 0.3;
    float l = length(r), a = atan(r.y, r.x) / 6.2832;
    float n = l > 0.3 ? 40.0 : l > 0.13 ? 20.0 : 10.0;
    float radios = trazo((fract(a * n) - 0.5) / n * 6.2832 * l, p);
    float anillos = trazo((fract(l * 13.0) - 0.5) / 13.0, p);
    return 0.06 + 0.5 * max(radios * step(0.04, l), anillos * 0.8) * (1.15 - l) * step(0.18, azar(floor(vec2(a * n, l * 13.0)) + id));
  }
  if (h < 0.68) {                                                                 // parcelas
    // Potreros de distinto tamaño: algunos se parten en dos o en cuatro
    vec2 q = uv * lado * 52.0;
    float r = azar(floor(q) + id * 3.0);
    q *= r < 0.3 ? vec2(2.0) : r < 0.55 ? vec2(2.0, 1.0) : r < 0.75 ? vec2(1.0, 3.0) : vec2(1.0);
    vec2 e = abs(fract(q) - 0.5);
    return (0.12 + 0.5 * azar(floor(q) + id)) * tono * (1.0 - 0.7 * smoothstep(0.5 - 70.0 * px, 0.5, max(e.x, e.y)));
  }
  if (h < 0.77) {                                                                 // riego por círculos
    vec2 q = uv * (lado > 0.05 ? 4.0 : 3.0);
    float l = length(fract(q) - 0.5);
    return mix(0.1, 0.28 + 0.4 * azar(floor(q) + id), 1.0 - smoothstep(0.44 - 4.0 * p, 0.44, l)) * tono;
  }
  if (h < 0.86) return 0.12 + 0.42 * tono * step(0.5, fract((k < 0.5 ? uv.x : uv.y) * lado * (190.0 + 160.0 * k)));  // surcos
  // Selva y ríos
  float rio = abs(ruido(m * 13.0 + 3.0) + 0.3 * ruido(m * 40.0));
  return 0.08 + 0.13 * abs(ruido(m * 160.0)) + 0.6 * (1.0 - smoothstep(0.0, 0.028, rio)) * tono;
}
float atlas(vec2 m, float px, float w) {
  float vacios = ${CONFIG.atlas.vacios.toFixed(3)} * 2.0 * datos(m).g;
  float lado = ${CONFIG.atlas.celda.toFixed(5)};
  vec2 id = floor(m / lado);
  // Cada celda puede partirse en cuatro, dos veces
  for (int i = 0; i < 2; i++) {
    if (azar(id * 1.7 + float(i) * 5.3 + 0.5) < (i == 0 ? 0.5 : 0.2)) { lado *= 0.5; id = floor(m / lado) + 100.0 * float(i + 1); }
  }
  vec2 uv = fract(m / lado);
  // Las celdas llegan de a una: se abren desde el centro
  float propia = smoothstep(0.0, 0.55, w * 1.55 - azar(id + 0.7));
  vec2 b = abs(uv - 0.5);
  float dentro = step(max(b.x, b.y), 0.5 * propia);
  float borde = trazo((0.5 * propia - max(b.x, b.y)) * lado, px) * step(0.02, propia);
  float gris = textura(m, uv, id, lado, px, vacios);
  // Algunas celdas laten apenas, como un dato que se actualiza
  gris *= 0.92 + 0.16 * sin(u_t * 0.5 + azar(id) * 40.0);
  return dentro * gris + borde * 0.42;
}`;
