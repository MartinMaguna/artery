/** Estado 3 · Territorios computacionales: retícula cartesiana de densidad irregular que se escapa un poco de la costa. */
import { CONFIG } from './config';

export const RETICULA = /* glsl */ `
// Familia de rectas paralelas: cada una tiene su brillo y se corta en tramos
float rectas(float x, float y, float paso, float px, float sem) {
  float i = floor(x / paso + 0.5);
  float d = abs(x - i * paso) / px;
  float h = azar(vec2(i, sem));
  float tramo = azar(vec2(i, floor(y / (0.03 + 0.16 * h)) + sem * 7.0));
  return (1.0 - smoothstep(0.35, 1.0, d)) * (h * h) * step(0.36, tramo);
}
float reticula(vec2 m, float d, float px) {
  const float L = ${CONFIG.reticula.paso.toFixed(5)};
  float densa = smoothstep(-0.25, 0.5, ruido(m * 4.0 + 12.0));
  float g = 0.95 * (rectas(m.x, m.y, L, px, 1.0) + rectas(m.y, m.x, L, px, 2.0));
  g += densa * 0.5 * (rectas(m.x, m.y, L / 3.0, px, 3.0) + rectas(m.y, m.x, L / 3.0, px, 4.0));
  // Interferencia: una franja que recorre el mapa muy despacio
  float barrido = exp(-abs(fract(m.y - u_t * 0.035) - 0.5) * 60.0);
  float adentro = 0.055 + g * (0.62 + 0.8 * barrido);
  float afuera = 0.3 * (rectas(m.x, m.y, L * 2.0, px, 5.0) + rectas(m.y, m.x, L * 2.0, px, 6.0)) * exp(-max(-d, 0.0) * ${(3 / CONFIG.reticula.extension).toFixed(3)});
  return d > 0.0 ? adentro : afuera;
}`;
