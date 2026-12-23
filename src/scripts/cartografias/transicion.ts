/**
 * Cartografías mutantes · motor de transformación.
 *
 * `u_fase` va de 0 a 4 y vuelve a empezar: cada unidad es un estado. No hay cortes: cada lugar y cada partícula
 * tiene su propia fase, un poco adelantada o atrasada, y los cuatro pesos (que siempre suman 1) mezclan
 * posición, conectividad, curvatura, color y opacidad. El tiempo del ruido no se reinicia nunca, así que el
 * ciclo cierra sin salto.
 */
import { RUIDO } from '../obra-gl';
import { CONFIG } from './config';

const f = (n: number) => n.toFixed(5);

/** Fase del ciclo (0 a 4) en el segundo t: primero la entrada y después el ciclo parejo */
export function fase(t: number) {
  const e = CONFIG.entrada, [fin, ultima] = e[e.length - 1];
  if (t >= fin) return (ultima + ((t - fin) / CONFIG.ciclo) * 4) % 4;
  const i = Math.max(1, e.findIndex(([s]) => s > t));
  const [t0, f0] = e[i - 1], [t1, f1] = e[i];
  return f0 + (f1 - f0) * Math.max(0, (t - t0) / (t1 - t0));
}

/** GLSL común a todas las capas: campo escalar, fase local y pesos */
export const COMUN = /* glsl */ `
uniform float u_t, u_fase;
uniform sampler2D u_distancia, u_datos;
uniform vec4 u_caja; // aspecto, margen, px de CSS por unidad de mapa, densidad de píxeles
${RUIDO}
vec2 enTextura(vec2 m) { return (m + u_caja.y) / (vec2(u_caja.x, 1.0) + 2.0 * u_caja.y); }
float costa(vec2 m) { return textureLod(u_distancia, enTextura(m), 0.0).r; }
vec2 datos(vec2 m) { return textureLod(u_datos, enTextura(m), 0.0).rg; }

// Pesos de los cuatro estados para una fase; adentro de cada estado hay una meseta y entre dos, una mezcla suave
vec4 pesos(float fase) {
  vec4 d = abs(mod(fase - vec4(0.5, 1.5, 2.5, 3.5) + 2.0, 4.0) - 2.0);
  return 1.0 - smoothstep(${f(0.5 - CONFIG.transicion / 2)}, ${f(0.5 + CONFIG.transicion / 2)}, d);
}
// La mutación avanza por el territorio como una mancha, no toda junta
float faseEn(vec2 m) { return u_fase + ruido(m * 2.3 + 40.0) * 0.17; }

// Cuántas curvas de nivel entran según el tamaño del mapa en píxeles
float curvas() { return clamp(u_caja.z * u_caja.w / 20.0, 18.0, ${f(CONFIG.topografia.curvas)}); }

// Campo escalar procedural: ruido plegado sobre sí mismo que respira. No es elevación real.
float campo(vec2 m) {
  float t = u_t * ${f(CONFIG.topografia.velocidad)};
  vec2 q = m * ${f(CONFIG.topografia.escala)};
  vec2 pliegue = vec2(ruido(q * 0.8 + vec2(t, 3.7)), ruido(q * 0.8 + vec2(8.2, -t)));
  float a = ruido(q + pliegue * 1.5 + vec2(-t * 0.6, t * 0.4));
  float b = ruido(q * 1.9 - pliegue * 1.1 + 21.0);
  float cresta = 1.0 - abs(ruido(q * 0.95 + pliegue * 0.7 + 5.0)) * 2.2;
  float relieve = 0.5 + datos(m).r;
  float aire = 1.0 + ${f(CONFIG.topografia.respiracion)} * sin(u_t * 0.42);
  return (a * 0.62 + b * 0.16 + 0.34 * smoothstep(0.35, 1.0, cresta)) * relieve * aire + 0.17 * smoothstep(0.0, 0.1, costa(m));
}`;

/** GLSL de las partículas y los trazos: dónde está un punto del territorio según la fase */
export const UBICAR = /* glsl */ `
vec4 pesosDe(vec2 base, float sem) { return pesos(faseEn(base) + (sem - 0.5) * 0.16); }

vec2 ubicar(vec2 base, float sem, vec4 w, float libre) {
  vec2 p = vec2(0.0);
  float resto = 0.0;
  if (w.x > 0.0) {
    // Topografía: el punto cae sobre la curva de nivel más cercana
    vec2 a = base;
    const float E = 0.0015;
    float N = curvas();
    float v = campo(a);
    vec2 g = vec2(campo(a + vec2(E, 0)) - v, campo(a + vec2(0, E)) - v) / E;
    a -= clamp(g * (v - floor(v * N + 0.5) / N) / (dot(g, g) + 0.04), -0.02, 0.02);
    p += w.x * a;
  }
  if (w.y > 0.0) {
    // Red orgánica: deriva lenta con un leve balanceo en profundidad
    float t = u_t * 0.16 + sem * 30.0;
    vec2 b = base + ${f(CONFIG.red.deriva)} * vec2(sin(t) + ruido(base * 5.0 + u_t * 0.05), cos(t * 0.83) + ruido(base * 5.0 - u_t * 0.05 + 9.0));
    b.x += (sem - 0.5) * 0.012 * sin(u_t * 0.21);
    p += w.y * b;
  }
  if (w.z > 0.0) {
    // Retícula: se alinea a los ejes (libre = 1 conserva su recorrido orgánico)
    const float L = ${f(CONFIG.reticula.paso)};
    p += w.z * mix(floor(base / L + 0.5) * L, base, libre);
  }
  if (w.w > 0.0) {
    // Atlas: se junta en los bordes de su celda
    const float C = ${f(CONFIG.atlas.celda / 2)};
    vec2 c = (floor(base / C) + 0.5) * C, r = base - c;
    vec2 borde = abs(r.x) > abs(r.y) ? vec2(sign(r.x) * C * 0.5, r.y) : vec2(r.x, sign(r.y) * C * 0.5);
    p += w.w * (c + borde);
  }
  // A mitad de camino los puntos se sueltan
  float suelto = 1.0 - max(max(w.x, w.y), max(w.z, w.w));
  return p + suelto * 0.03 * vec2(ruido(base * 9.0 + sem * 7.0 + u_t * 0.1), ruido(base * 9.0 - sem * 5.0 + 31.0));
}
vec4 enPantalla(vec2 m) {
  vec2 px = u_lugar + m * u_caja.z;
  return vec4(px / u_pantalla * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}`;
