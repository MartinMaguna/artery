/** «Chispa de mar»: sombreadores. Todo se suma sobre negro (luz emitida), así que las criaturas son traslúcidas sin ordenarlas. */
import { PANTALLA, RUIDO } from '../obra-gl';

/** Lo que comparten las criaturas: perspectiva, rumbo y datos de cada ejemplar */
const CABEZA = /* glsl */ `
layout(location=0) in vec2 aUV;
layout(location=1) in vec4 iPos;   // x, y, profundidad, escala
layout(location=2) in vec4 iRumbo; // dirección, fase
layout(location=3) in vec4 iDato;  // tono, energía, semilla, extra
uniform float uAspecto, uT;
uniform vec2 uCamara;
uniform int uK;
out vec2 vUV; out vec3 vP; out vec4 vDato; out float vZ; out vec2 vC;
const float F = 2.0;
vec4 clip(vec3 p) { p.xy -= uCamara * (p.z - 6.0) * 0.12; return vec4(p.x * F / uAspecto, p.y * F, 0.0, p.z); }
void marco(out vec3 a, out vec3 b, out vec3 c) {
  a = normalize(iRumbo.xyz); c = normalize(cross(a, vec3(0.0, 1.0, 0.0001))); b = cross(c, a);
}
void salir(vec3 local) { vP = local; vDato = iDato; vZ = iPos.z; gl_Position = clip(iPos.xyz + local * iPos.w); }
`;
const PIE = /* glsl */ `
in vec2 vUV; in vec3 vP; in vec4 vDato; in float vZ; in vec2 vC;
uniform float uT, uLuz;
uniform int uK;
out vec4 color;
${RUIDO}
vec3 normal() { return normalize(cross(dFdx(vP), dFdy(vP))); }
float borde(float e) { return pow(1.0 - abs(normal().z), e); }
float linea(float d, float g) { return 1.0 - smoothstep(g, g + fwidth(d) * 1.5, abs(d)); }
// Irisado: el color cambia con el ángulo, como en una pompa de jabón
vec3 iris(float x) { return 0.5 + 0.5 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
vec3 paleta(float t) {
  vec3 cian = vec3(0.10, 0.75, 0.95), azul = vec3(0.12, 0.30, 1.0), violeta = vec3(0.52, 0.26, 1.0), rosa = vec3(1.0, 0.30, 0.62);
  t = fract(t) * 4.0;
  return t < 1.0 ? mix(cian, azul, t) : t < 2.0 ? mix(azul, violeta, t - 1.0) : t < 3.0 ? mix(violeta, rosa, t - 2.0) : mix(rosa, cian, t - 3.0);
}
// Lo lejano se apaga en el agua; lo que casi toca la cámara también
void luz(vec3 c) {
  float niebla = exp(-max(0.0, vZ - 4.0) * 0.16) * smoothstep(0.7, 2.2, vZ);
  if (!(dot(c, vec3(1.0)) < 60.0)) c = vec3(0.0); // una normal imposible no puede volverse un destello
  color = vec4(clamp(c, 0.0, 1.6) * niebla * (0.35 + uLuz), 1.0);
}
`;
const par = (v: string, f: string): [string, string] => [CABEZA + v, PIE + f];

export const ESPECIES = {
  // ---------- Pez: cuerpo de vidrio, columna, costillas y un órgano encendido ----------
  pez: par(/* glsl */ `
void main() {
  vUV = aUV; float u = aUV.x, an = aUV.y * 6.2832; vec3 a, b, c; marco(a, b, c);
  float h = 0.155 * pow(sin(3.1416 * pow(u * 0.93 + 0.03, 0.72)), 0.8) + 0.012, w = h * 0.46;
  float onda = 0.075 * sin(uT * (4.0 + iDato.y * 5.0) + iRumbo.w - u * 4.5) * (0.12 + u * u);
  vC = vec2(cos(an), sin(an) * -sign(c.z + 1e-4)); // y > 0: el costado que mira a la pantalla
  salir(a * (0.5 - u) + b * cos(an) * h + c * (sin(an) * w + onda));
}`, /* glsl */ `
void main() {
  float u = vUV.x, y = vC.x, f = borde(1.6), costado = smoothstep(-0.15, 0.25, vC.y);
  vec3 tinte = paleta(vDato.x), frio = mix(vec3(0.25, 0.75, 1.0), tinte, 0.5);
  vec3 c = frio * (0.05 + f * 0.75);
  float dentro = smoothstep(0.2, 0.3, u) * (1.0 - smoothstep(0.86, 0.98, u));
  // Costillas: curvas que salen de la columna hacia atrás
  float r = (u + abs(y - 0.12) * 0.045) * 34.0, costilla = linea(fract(r) - 0.5, 0.05) * dentro * (1.0 - smoothstep(0.55, 0.95, abs(y)));
  float espina = linea(y - 0.14, 0.05) * smoothstep(0.16, 0.22, u);
  c += mix(vec3(0.75, 0.92, 1.0), tinte, 0.35) * (costilla * 0.34 + espina * 0.5) * (0.25 + 0.75 * costado);
  float organo = exp(-(pow((u - 0.33) / 0.09, 2.0) + pow((y + 0.12) / 0.42, 2.0)));
  c += vec3(1.0, 0.28, 0.42) * organo * (0.55 + 0.2 * sin(uT * 2.0 + vDato.z * 40.0) + vDato.y * 0.5);
  float d = length(vec2((u - 0.105) * 5.4, y - 0.3));
  c += vec3(0.75, 0.95, 1.0) * linea(d - 0.17, 0.03) * 0.75 * costado; c *= 1.0 - 0.85 * (1.0 - smoothstep(0.08, 0.12, d)) * costado;
  c += vec3(0.6, 0.85, 1.0) * linea(u - 0.215 - 0.03 * (1.0 - y * y), 0.004) * 0.45; // opérculo
  c += iris(u * 1.5 + y * 0.4 + vDato.z) * f * 0.12;
  luz(c * (0.8 + vDato.y * 0.7));
}`),
  aleta: par(/* glsl */ `
void main() {
  vUV = aUV; float u = aUV.x, v = aUV.y * 2.0 - 1.0; vec3 a, b, c; marco(a, b, c);
  float x, y, s;
  if (uK == 0) { s = 1.0; x = -0.47 - u * (0.10 + 0.17 * abs(v)); y = v * (0.015 + u * 0.19); }
  else if (uK == 1) { s = 0.45; x = 0.06 - (v * 0.5 + 0.5) * 0.24 - u * 0.09; y = 0.135 - (v * 0.5 + 0.5) * 0.025 + u * 0.12 * (1.0 - (v * 0.5 + 0.5) * 0.7); }
  else { s = 0.75; x = -0.16 - (v * 0.5 + 0.5) * 0.15 - u * 0.09; y = -0.12 + (v * 0.5 + 0.5) * 0.05 - u * 0.09 * (1.0 - (v * 0.5 + 0.5) * 0.6); }
  float onda = 0.075 * sin(uT * (4.0 + iDato.y * 5.0) + iRumbo.w - (0.5 - x) * 4.5) * (0.12 + s * s);
  vC = vec2(u, v); salir(a * x + b * y + c * onda);
}`, /* glsl */ `
void main() {
  float rayo = linea(fract(vC.y * (uK == 0 ? 9.0 : 6.0)) - 0.5, 0.07), fin = smoothstep(1.0, 0.55, vC.x);
  luz(mix(vec3(0.3, 0.8, 1.0), paleta(vDato.x), 0.55) * (0.07 + rayo * 0.4 * fin + smoothstep(0.93, 1.0, vC.x) * 0.25) * (0.8 + vDato.y * 0.6));
}`),
  // ---------- Medusa ----------
  campana: par(/* glsl */ `
void main() {
  vUV = aUV; float u = aUV.x, an = aUV.y * 6.2832; vec3 a, b, c; marco(a, b, c);
  float p = pow(0.5 + 0.5 * sin(uT * 1.25 + iRumbo.w), 2.0), capa = uK == 0 ? 1.0 : 0.72;
  float r = sin(min(u * 1.72, 1.72)) * (1.0 - 0.2 * p * u * u) * capa, h = cos(u * 1.72) * (0.72 + 0.14 * p) * capa;
  float festones = pow(u, 7.0) * 0.07 * cos(an * 12.0); r += festones * 0.6; h -= abs(festones);
  h += 0.03 * sin(an * 2.0 + uT * 0.7 + iRumbo.w) * u;
  vC = vec2(u, an); salir(a * h + (b * cos(an) + c * sin(an)) * r);
}`, /* glsl */ `
void main() {
  float u = vC.x, an = vC.y, f = borde(2.0);
  vec3 tinte = paleta(vDato.x);
  float canal = linea(sin(an * 8.0 + sin(u * 5.0) * 0.25), 0.05) * smoothstep(0.12, 0.5, u) * (1.0 - smoothstep(0.92, 1.0, u));
  float vetas = pow(abs(ruido(vec2(an * 2.5, u * 3.0 - uT * 0.05 + vDato.z * 9.0))), 1.5);
  vec3 c = mix(vec3(0.2, 0.7, 1.0), tinte, 0.45) * (0.025 + f * 0.62 + canal * 0.13 + vetas * 0.12);
  c += iris(f * 1.3 + u * 0.5 + vDato.z) * f * 0.2;
  c += vec3(0.6, 0.95, 1.0) * smoothstep(0.94, 1.0, u) * 0.4;
  if (uK == 1) c = vec3(1.0, 0.36, 0.5) * (0.02 + f * 0.25 + vetas * 0.35);
  luz(c * (0.75 + vDato.y * 0.9));
}`),
  // Brazos (uK 0 a 4, anchos y con volados) y tentáculos (uK desde 5, finos)
  cinta: par(/* glsl */ `
${RUIDO}
uniform vec2 uCorriente;
void main() {
  vUV = aUV; float u = aUV.x, v = aUV.y * 2.0 - 1.0; vec3 a, b, c; marco(a, b, c);
  bool brazo = uK < 5; float k = float(uK), an = brazo ? k * 1.2566 : (k - 5.0) * 0.4488 + iDato.z * 6.0;
  float p = pow(0.5 + 0.5 * sin(uT * 1.25 + iRumbo.w - u * 1.6), 2.0);
  float r0 = brazo ? 0.18 : 0.93 * (1.0 - 0.2 * p), largo = brazo ? 1.9 : 2.7 + 1.2 * azar(vec2(k, iDato.z));
  vec3 fuera = b * cos(an) + c * sin(an);
  vec3 q = a * (-(brazo ? -0.15 : 0.08) - u * largo) + fuera * r0 * (1.0 - u * (brazo ? 0.2 : 0.35));
  float s = iDato.z * 31.0 + k * 3.7, amp = u * (brazo ? 0.32 : 0.62);
  q += b * ruido(vec2(u * 2.2 - uT * 0.32, s)) * amp + c * ruido(vec2(u * 2.2 - uT * 0.28, s + 9.0)) * amp;
  q.xy += uCorriente * iDato.w * u * u * 1.4 - iRumbo.xy * 0.0;
  float ancho = brazo ? 0.2 * (1.0 - u * 0.8) * (1.0 + 0.28 * sin(u * 27.0 + s)) : 0.011 * (1.0 - u * 0.6);
  vec3 lado = normalize(vec3(-fuera.y, fuera.x, 0.3)); // de costado a la vista
  if (!brazo) { vec3 d = normalize(-a + 0.0001); lado = normalize(vec3(-d.y, d.x, 0.0)); }
  vC = vec2(u, v); salir(q + lado * v * ancho);
}`, /* glsl */ `
void main() {
  float u = vC.x, v = vC.y; vec3 c;
  if (uK < 5) {
    float n = ruido(vec2(u * 14.0, v * 2.0 + float(uK) * 7.0));
    c = mix(vec3(1.0, 0.32, 0.5), vec3(0.6, 0.4, 1.0), u) * (0.08 + 0.34 * smoothstep(0.6, 1.0, abs(v)) + 0.3 * abs(n)) * (1.0 - u * 0.75);
  } else {
    float perla = pow(0.5 + 0.5 * sin(u * 90.0 + vDato.z * 40.0), 14.0);
    c = mix(paleta(vDato.x + 0.1), vec3(0.65, 0.5, 1.0), u) * (0.46 + perla * 0.9) * (1.0 - v * v) * (1.0 - u * 0.8);
  }
  luz(c * (0.75 + vDato.y * 1.0));
}`),
  // ---------- Noctiluca: célula esférica con filamentos ----------
  noctiluca: par(/* glsl */ `
void main() { vUV = aUV * 2.0 - 1.0; vC = vUV; float r = 1.0 + 0.03 * sin(uT + iRumbo.w); salir(vec3(vUV * r * 1.25, 0.0)); }`, /* glsl */ `
void main() {
  vec2 p = vUV * 1.25; float r = length(p); if (r > 1.24) discard;
  float an = atan(p.y, p.x), z = sqrt(max(0.0, 1.0 - r * r));
  float membrana = exp(-pow((r - 0.97) / 0.035, 2.0)), interior = smoothstep(1.0, 0.6, r);
  vec2 n = p + vec2(0.12, -0.16); float rn = length(n), a2 = atan(n.y, n.x);
  float hilos = pow(abs(sin(a2 * 9.0 + ruido(vec2(rn * 5.0, vDato.z * 20.0 + a2)) * 2.2)), 18.0) * smoothstep(0.75, 0.1, rn) * interior;
  float nucleo = exp(-rn * rn * 42.0), brillo = 0.18 + vDato.y * 1.5;
  vec3 c = mix(vec3(0.35, 0.8, 1.0), paleta(vDato.x), 0.35) * membrana * 0.5 + iris(z + an * 0.16) * membrana * 0.16;
  c += mix(vec3(1.0, 0.55, 0.62), vec3(0.3, 0.75, 1.0), clamp(vDato.y, 0.0, 1.0)) * (hilos * 0.5 + nucleo * 0.9) * (0.5 + brillo);
  c += vec3(0.12, 0.5, 1.0) * interior * (0.012 + vDato.y * 0.22) + vec3(0.15, 0.5, 1.0) * vDato.y * exp(-r * r * 3.0) * 0.5;
  c += vec3(0.9, 1.0, 1.0) * exp(-dot(p - vec2(-0.45, 0.5), p - vec2(-0.45, 0.5)) * 60.0) * 0.35;
  luz(c);
}`),
  // ---------- Hongo: sombrero, láminas y pie, por revolución ----------
  hongo: par(/* glsl */ `
void main() {
  vUV = aUV; float u = aUV.x, an = aUV.y * 6.2832, r, y; float s = iDato.z * 6.2832;
  float alto = 0.8 + iDato.w * 0.6, abre = 0.85 + 0.25 * sin(s * 3.0);
  if (uK == 0) { r = sin(u * 1.5708) * abre * (1.0 + 0.03 * sin(an * 5.0 + s)); y = alto + cos(u * 1.5708) * 0.48; }
  else if (uK == 1) { r = mix(abre, 0.1, u) * (1.0 + 0.03 * sin(an * 5.0 + s)); y = alto + sin(u * 3.1416) * 0.13; }
  else { r = mix(0.1, 0.17, pow(u, 3.0)); y = mix(alto + 0.05, -0.7, u); }
  float mece = (y + 0.7) * 0.06 * sin(uT * 0.6 + s);
  float incl = 0.32; float z = sin(an) * r;
  vC = vec2(u, an); salir(vec3(cos(an) * r + mece + (y * y) * 0.08 * sin(s * 2.0), y * cos(incl) - z * sin(incl), z * cos(incl)));
}`, /* glsl */ `
void main() {
  float u = vC.x, an = vC.y, f = borde(1.5); vec3 cian = mix(vec3(0.08, 0.85, 0.9), paleta(vDato.x), 0.22), c;
  float late = 0.85 + 0.15 * sin(uT * 0.8 + vDato.z * 20.0) + vDato.y * 0.8;
  if (uK == 0) { float n = ruido(vec2(cos(an), sin(an)) * u * 5.0 + vDato.z * 9.0); c = cian * (0.05 + f * 0.5 + smoothstep(0.93, 1.0, u) * 0.4 + 0.1 * abs(n)) + vec3(0.7, 1.0, 1.0) * pow(1.0 - u, 3.0) * 0.12; }
  else if (uK == 1) c = cian * (linea(sin(an * 34.0), 0.12) * 0.4 + 0.05) * (0.4 + 0.9 * u);
  else c = cian * (0.05 + f * 0.42 + 0.1 * linea(sin(an * 7.0), 0.08)) * (1.0 - u * 0.75);
  luz(c * late * 0.72);
}`),
  // ---------- Hoja esqueletizada: queda solo la red de nervaduras ----------
  hoja: par(/* glsl */ `
void main() {
  vUV = aUV; float u = aUV.x, v = aUV.y * 2.0 - 1.0, s = iDato.z * 6.2832; vec3 d = normalize(iRumbo.xyz);
  vec2 e = d.xy, n = vec2(-e.y, e.x); float ancho = 0.36 * pow(sin(3.1416 * pow(u, 0.72)), 0.85) + 0.002;
  float curva = 0.18 * sin(u * 2.0 + s) + 0.05 * sin(uT * 0.45 + s) * u;
  vec2 p = e * u * 1.5 + n * (v * ancho + curva * u);
  vC = vec2(u, v * ancho); salir(vec3(p, v * v * 0.15 + u * 0.2));
}`, /* glsl */ `
float celdas(vec2 p) {
  vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), d = g + azar2(i + g) - f; float k = dot(d, d);
    if (k < a) { b = a; a = k; } else if (k < b) b = k;
  }
  return sqrt(b) - sqrt(a);
}
void main() {
  float u = vC.x, y = vC.y, v = vUV.y * 2.0 - 1.0;
  float media = 1.0 - smoothstep(0.004, 0.014, abs(y)), sec = fract((u - abs(y) * 0.95) * 9.0) - 0.5;
  float secundaria = (1.0 - smoothstep(0.02, 0.07, abs(sec))) * (1.0 - 0.5 * abs(v)), red = 1.0 - smoothstep(0.02, 0.1, celdas(vec2(u * 34.0, y * 40.0) + vDato.z * 50.0));
  float fina = 1.0 - smoothstep(0.02, 0.12, celdas(vec2(u * 80.0, y * 90.0)));
  float falta = smoothstep(-0.25, 0.1, ruido(vec2(u * 3.0, y * 5.0) + vDato.z * 30.0) + 0.3); // partes comidas
  float orilla = smoothstep(0.95, 0.985, abs(v));
  vec3 c = mix(vec3(0.45, 0.85, 0.95), paleta(vDato.x), 0.25) * (media * 0.65 + secundaria * 0.36 + (red * 0.2 + fina * 0.06) * falta + orilla * 0.35);
  luz(c * (0.7 + 0.12 * sin(uT * 0.5 + u * 6.0 - vDato.z * 9.0) + vDato.y * 0.6));
}`),
  // ---------- Mariposa: un ala por vez (uK 0 y 1), y el cuerpo (uK 2) ----------
  ala: par(/* glsl */ `
void main() {
  vUV = aUV; vec3 a, b, c; marco(a, b, c); vec3 l = normalize(c * 0.75 + vec3(0.62, 0.12, 0.0)), arriba = normalize(vec3(-0.12, 0.92, 0.38));
  a = normalize(arriba + iRumbo.xyz * 0.35); l = normalize(cross(a, vec3(0.0, 0.25, 1.0))); vec3 n = cross(l, a);
  if (uK == 2) { float r = 0.028 * sin(3.1416 * pow(aUV.x, 0.8)) + 0.004; vC = aUV; salir(a * (0.32 - aUV.x * 0.62) + l * (aUV.y * 2.0 - 1.0) * r); return; }
  float lado = uK == 0 ? 1.0 : -1.0, golpe = 0.15 + 0.95 * (0.5 + 0.5 * sin(uT * (3.4 + iDato.y * 2.0) + iRumbo.w));
  vC = vec2(aUV.x, aUV.y * 2.0 - 1.0);
  salir(a * vC.y * 0.8 + (l * lado * cos(golpe) + n * sin(golpe)) * vC.x);
}`, /* glsl */ `
void main() {
  if (uK == 2) { luz(vec3(0.6, 0.7, 1.0) * (0.35 + 0.4 * linea(fract(vC.x * 12.0) - 0.5, 0.1))); return; }
  vec2 p = vec2(vC.x, vC.y * 0.8); float an = atan(p.y - 0.02, p.x + 0.02), r = length(p);
  // Dos lóbulos: el ala de adelante y la de atrás
  float del = 1.02 * pow(max(0.0, cos((an - 0.66) * 1.5)), 0.85) * (0.985 + 0.015 * cos(an * 18.0)), tras = 0.66 * pow(max(0.0, cos((an + 0.62) * 1.45)), 0.6) * (0.97 + 0.03 * cos(an * 20.0));
  bool arriba = an > -0.06; float R = arriba ? del : tras; float d = R - r; if (d < 0.0 || r < 0.01) discard;
  float rn = r / R, k = arriba ? (an + 0.06) / 1.75 : (an + 1.7) / 1.65;
  float nerv = linea(fract(k * 7.0 + 0.1 * sin(rn * 3.0)) - 0.5, 0.035) * smoothstep(0.12, 0.4, rn), cruz = linea(rn - 0.52 - 0.06 * sin(k * 20.0), 0.006);
  float margen = smoothstep(0.86, 0.9, rn), punto = margen * smoothstep(0.32, 0.2, length(vec2(fract(k * 14.0) - 0.5, (rn - 0.945) * 9.0)));
  vec3 base = mix(vec3(0.16, 0.34, 1.0), vec3(0.62, 0.3, 1.0), rn + 0.2 * sin(k * 9.0)); base = mix(base, paleta(vDato.x), 0.35);
  vec3 c = base * (0.12 + 0.14 * rn) + vec3(0.6, 0.88, 1.0) * (nerv * 0.42 + cruz * 0.25 + smoothstep(0.03, 0.0, d) * 0.55) + vec3(1.0, 0.8, 0.95) * punto * 0.5;
  c += iris(rn * 0.8 + k + uT * 0.04 + vDato.z) * 0.1 * rn;
  luz(c * (0.8 + vDato.y * 0.6));
}`),
};

/** Coral: cada rama es un segmento con grosor, generado por reglas (sistema L) */
export const CORAL: [string, string] = [/* glsl */ `
layout(location=0) in vec2 aUV; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec2 aS; // punta, base, semilla
uniform float uAspecto, uT; uniform vec2 uCamara;
out vec2 vC; out float vZ; out float vS; out float vG;
vec3 mecer(vec3 p, float g) { p.xy += vec2(sin(uT * 0.5 + p.y * 1.3 + aS.x * 6.0), 0.3 * sin(uT * 0.4 + p.x)) * 0.05 * g; return p; }
vec4 clip(vec3 p) { p.xy -= uCamara * (p.z - 6.0) * 0.12; return vec4(p.x * 2.0 / uAspecto, p.y * 2.0, 0.0, p.z); }
void main() {
  vec3 a = mecer(aA.xyz, aS.y), b = mecer(aB.xyz, aS.y); vec2 d = b.xy - a.xy; float l = length(d) + 1e-5; d /= l;
  float v = aUV.y * 2.0 - 1.0, g = mix(aA.w, aB.w, aUV.x); vec3 p = mix(a, b, aUV.x); p.xy += vec2(-d.y, d.x) * v * g + d * (aUV.x * 2.0 - 1.0) * g * 0.4;
  vC = vec2(aUV.x, v); vZ = p.z; vS = aS.x; vG = aS.y; gl_Position = clip(p);
}`, /* glsl */ `
in vec2 vC; in float vZ; in float vS; in float vG; uniform float uT, uLuz; out vec4 color;
void main() {
  float r = abs(vC.y), orilla = smoothstep(0.35, 0.95, r) * (1.0 - smoothstep(0.95, 1.0, r));
  vec3 c = mix(vec3(0.62, 0.03, 0.09), vec3(1.0, 0.2, 0.26), vG) * (0.3 * (1.0 - r * r) + orilla * 0.62 + 0.25 * step(0.97, vG));
  color = vec4(c * exp(-max(0.0, vZ - 4.0) * 0.16) * (0.35 + uLuz) * (0.9 + 0.1 * sin(uT * 0.7 + vS * 6.0)), 1.0);
}`];

/** Plancton y esporas: puntos de luz que lleva la corriente */
export const CHISPAS: [string, string] = [/* glsl */ `
layout(location=0) in vec4 aP; layout(location=1) in vec2 aD; // x, y, profundidad, tamaño · brillo, tono
uniform float uAspecto, uAlto; uniform vec2 uCamara; out vec2 vD; out float vZ;
void main() { vec3 p = aP.xyz; p.xy -= uCamara * (p.z - 6.0) * 0.12; vD = aD; vZ = p.z; gl_Position = vec4(p.x * 2.0 / uAspecto, p.y * 2.0, 0.0, p.z); gl_PointSize = clamp(aP.w * uAlto / p.z, 1.5, 40.0); }`, /* glsl */ `
in vec2 vD; in float vZ; uniform float uLuz; out vec4 color;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard;
  vec3 c = mix(vec3(0.15, 0.75, 1.0), vec3(0.65, 0.4, 1.0), vD.y);
  color = vec4((c * exp(-r * 4.0) + vec3(0.7, 0.95, 1.0) * exp(-r * 22.0)) * vD.x * exp(-max(0.0, vZ - 4.0) * 0.12) * (0.35 + uLuz), 1.0);
}`];

export const FONDO: [string, string] = [PANTALLA, /* glsl */ `
uniform vec2 uTam; uniform float uT, uLuz; uniform vec2 uFoco; uniform float uPresencia; out vec4 color; ${RUIDO}
void main() {
  vec2 p = gl_FragCoord.xy / uTam, q = (p - 0.5) * vec2(uTam.x / uTam.y, 1.0);
  float n = ruido(q * 1.6 + vec2(uT * 0.015, -uT * 0.01)) + 0.5 * ruido(q * 3.7 - uT * 0.02);
  // Plenilunio: una claridad fría que baja desde arriba
  vec3 c = vec3(0.004, 0.010, 0.024) + vec3(0.010, 0.040, 0.075) * smoothstep(-0.7, 0.9, q.y + n * 0.25) * exp(-length(q - vec2(0.12, 0.62)) * 1.5);
  c += vec3(0.0, 0.022, 0.032) * smoothstep(0.1, -0.6, q.y + n * 0.2);
  c += vec3(0.01, 0.03, 0.07) * uPresencia * exp(-dot(q - uFoco, q - uFoco) * 5.0);
  color = vec4(c, 1.0);
}`];

/** Memoria del movimiento: cada cuadro arrastra el anterior por un campo de ruido, separa los colores y lo apaga de a poco */
export const ESTELAS: [string, string] = [PANTALLA, /* glsl */ `
uniform sampler2D uAntes, uMascara; /* máscara: r = ahora, g = un instante atrás */
uniform vec2 uTam; uniform vec4 uPlano; uniform float uT, uDt, uDura, uCuerpo, uCroma, uFlujo;
uniform vec4 uPuntero; uniform vec3 uGesto; // posición y velocidad del cursor · fuerza
out vec4 color; ${RUIDO}
vec3 iris(float x) { return 0.5 + 0.5 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
void main() {
  vec2 p = gl_FragCoord.xy / uTam, asp = vec2(uTam.x / uTam.y, 1.0), q = p * asp;
  vec2 v = vec2(ruido(q * 2.6 + vec2(uT * 0.10, 3.0)), ruido(q * 2.6 + vec2(7.0, -uT * 0.11))) * 0.05 + vec2(0.0, 0.012);
  v *= uFlujo * uDt; vec2 s = (p - 0.5) * 0.004 * uCroma * uFlujo;
  vec3 a = vec3(texture(uAntes, p - v * 1.25 / asp - s).r, texture(uAntes, p - v / asp).g, texture(uAntes, p - v * 0.75 / asp + s).b);
  // Se difunde un poco en cada paso, como tinta: los bordes viejos son más blandos que los nuevos
  vec2 b = 1.6 / uTam; vec3 difusa = (texture(uAntes, p - v / asp + vec2(b.x, 0)).rgb + texture(uAntes, p - v / asp - vec2(b.x, 0)).rgb + texture(uAntes, p - v / asp + vec2(0, b.y)).rgb + texture(uAntes, p - v / asp - vec2(0, b.y)).rgb) * 0.25;
  a = mix(a, difusa, min(0.6, uDt * 14.0));
  a = max(a * exp(-uDt / uDura) - uDt * 0.02, 0.0);
  vec2 m = (p - uPlano.xy) / uPlano.zw; float dentro = step(0.0, m.x) * step(m.x, 1.0) * step(0.0, m.y) * step(m.y, 1.0);
  float hoy = texture(uMascara, m).r, ayer = texture(uMascara, m).g, cambio = abs(hoy - ayer) * dentro * uCuerpo;
  float tono = 0.52 + 0.22 * ruido(q * 1.8 + uT * 0.06) + uT * 0.02;
  // De cian a azul, violeta y rosa; el arcoíris completo asoma apenas
  float giro = 0.5 + 0.5 * sin(tono * 9.0 + ruido(q * 3.0 - uT * 0.08) * 2.5);
  vec3 tinta = mix(mix(vec3(0.06, 0.6, 0.95), vec3(0.2, 0.22, 1.0), smoothstep(0.0, 0.5, giro)), vec3(0.85, 0.22, 0.85), smoothstep(0.5, 1.0, giro));
  tinta = mix(tinta, iris(tono), 0.22 * uCroma);
  float hebra = 0.45 + 0.55 * smoothstep(-0.35, 0.5, ruido(q * vec2(9.0, 7.0) + ruido(q * 3.0 + uT * 0.1) * 2.0));
  a += tinta * smoothstep(0.05, 0.6, cambio) * hebra * uDt * 2.3;
  // Sin cámara, el cursor o el dedo dejan la misma huella
  vec2 d = (p - uPuntero.xy) * asp; vec2 g = uPuntero.zw * asp; float l = clamp(-dot(d, g) / max(1e-6, dot(g, g)), 0.0, 1.0); d += g * l;
  float trazo = exp(-dot(d, d) * 420.0) * uGesto.z;
  a += mix(tinta, iris(tono + 0.3), 0.35) * trazo * uDt * 7.0;
  color = vec4(a / (1.0 + max(0.0, max(a.r, max(a.g, a.b)) - 0.55) * uDt * 6.0), 1.0);
}`];

/** El cuerpo: la imagen de la cámara, recortada y vuelta agua, vidrio y luz. Delante de él siguen pasando criaturas. */
export const CUERPO: [string, string] = [PANTALLA, /* glsl */ `
uniform sampler2D uFondo, uVideo, uMascara, uEstela, uDelante; uniform vec2 uTam; uniform vec4 uPlano;
uniform float uT, uCuerpo, uTransparencia, uCroma, uLuz, uMov; out vec4 color; ${RUIDO}
vec3 iris(float x) { return 0.5 + 0.5 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
float lum(vec2 m) { return dot(texture(uVideo, vec2(1.0 - m.x, 1.0 - m.y)).rgb, vec3(0.299, 0.587, 0.114)); }
float masc(vec2 m) { return texture(uMascara, m).r; }
void main() {
  vec2 p = gl_FragCoord.xy / uTam, m = (p - uPlano.xy) / uPlano.zw;
  vec3 estela = texture(uEstela, p).rgb;
  vec3 fondo = texture(uFondo, p).rgb;
  float marco = smoothstep(0.0, 0.05, m.x) * smoothstep(1.0, 0.95, m.x) * step(0.0, m.y) * step(m.y, 1.0);
  if (uCuerpo < 0.003 || marco <= 0.0) { color = vec4(fondo + estela * (0.5 + uLuz * 0.7) + texture(uDelante, p).rgb, 1.0); return; }
  vec2 e = vec2(0.0055, 0.0055 * uPlano.z * uTam.x / (uPlano.w * uTam.y)), e2 = e * 3.2;
  float k = (masc(m) * 2.0 + masc(m + vec2(e.x, 0)) + masc(m - vec2(e.x, 0)) + masc(m + vec2(0, e.y)) + masc(m - vec2(0, e.y))) / 6.0;
  float ancho = (masc(m + e2) + masc(m - e2) + masc(m + vec2(e2.x, -e2.y)) + masc(m + vec2(-e2.x, e2.y)) + masc(m + vec2(e2.x * 1.5, 0)) + masc(m - vec2(e2.x * 1.5, 0))) / 6.0;
  float cuerpo = smoothstep(0.35, 0.7, k) * marco * uCuerpo;
  float filo = smoothstep(0.35, 0.65, k) * (1.0 - smoothstep(0.55, 1.0, ancho)), halo = smoothstep(0.02, 0.5, ancho) * (1.0 - smoothstep(0.4, 0.7, k));
  vec2 gm = vec2(masc(m + vec2(e2.x, 0)) - masc(m - vec2(e2.x, 0)), masc(m + vec2(0, e2.y)) - masc(m - vec2(0, e2.y)));
  vec2 gl = vec2(lum(m + vec2(e.x, 0)) - lum(m - vec2(e.x, 0)), lum(m + vec2(0, e.y)) - lum(m - vec2(0, e.y)));
  vec3 n = normalize(vec3(-gl * 2.4 - gm * 0.9, 0.55));
  // Dispersión: cada color mira un lugar apenas distinto
  vec2 ab = (n.xy * 0.008 + 0.002) * uCroma * 1.6; vec3 L = vec3(lum(m + ab), lum(m), lum(m - ab)); L = pow(smoothstep(0.03, 0.8, L), vec3(0.88));
  float l = L.g;
  vec3 agua = mix(vec3(0.006, 0.02, 0.12), vec3(0.03, 0.12, 0.72), smoothstep(0.0, 0.42, l)); agua = mix(agua, vec3(0.22, 0.62, 0.98), smoothstep(0.38, 0.75, l)); agua = mix(agua, vec3(0.82, 0.92, 1.0), smoothstep(0.74, 1.0, l));
  agua += (L - l) * vec3(1.0, 0.6, 1.2) * 0.9;
  // A través del cuerpo se ve el fondo, corrido como detrás de un vidrio
  vec3 atras = texture(uFondo, p + n.xy * (0.018 + 0.03 * uTransparencia)).rgb;
  vec2 q = m * vec2(uPlano.z * uTam.x / (uPlano.w * uTam.y), 1.0); float f1 = ruido(q * 3.2 + vec2(uT * 0.05, -uT * 0.04) + n.xy * 0.35), f2 = ruido(q * 7.5 + f1 * 1.6 - uT * 0.03);
  float filamento = pow(1.0 - min(1.0, abs(f2 + f1 * 0.4) * 2.6), 9.0), banda = pow(1.0 - min(1.0, abs(f1 - 0.12) * 4.2), 4.0);
  vec3 piel = agua * mix(1.05, 0.62, uTransparencia) + atras * (0.35 + uTransparencia * 0.95);
  piel += vec3(0.25, 0.65, 1.0) * filamento * 0.24 * (0.4 + l);
  piel += iris(f1 * 1.8 + n.x * 0.5 + n.y * 0.4 + uT * 0.025) * (banda * 0.3 + length(n.xy) * 0.16) * uCroma * (0.45 + l * 0.6);
  // Vida microscópica en suspensión
  vec2 c = q * 46.0 + vec2(sin(uT * 0.2), uT * 0.18), ci = floor(c); vec2 co = azar2(ci); float mota = exp(-dot(fract(c) - co, fract(c) - co) * 90.0) * step(0.72, azar(ci + 3.1)) * (0.5 + 0.5 * sin(uT * 0.9 + co.x * 40.0));
  piel += vec3(0.6, 0.95, 1.0) * mota * (0.4 + uLuz * 0.7);
  piel += mix(vec3(0.12, 0.62, 1.0), iris(m.y * 0.9 + uT * 0.03), 0.28) * filo * (0.42 + uLuz * 0.65);
  piel *= 1.0 + uMov * 0.22;
  vec3 s = mix(fondo + estela * (0.5 + uLuz * 0.7) + vec3(0.05, 0.3, 0.75) * halo * 0.4 * uLuz * uCuerpo, piel + estela * 0.32, cuerpo * (0.86 + 0.14 * l));
  color = vec4(s + texture(uDelante, p).rgb, 1.0);
}`];

export const BORROSO: [string, string] = [PANTALLA, /* glsl */ `
uniform sampler2D uDe; uniform vec2 uPaso; uniform float uCorte; out vec4 color;
void main() {
  vec2 p = gl_FragCoord.xy * uPaso; vec2 d = uPaso * 1.0; vec3 s = vec3(0.0); float w = 0.0;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { float k = exp(-float(x * x + y * y) * 0.32); s += texture(uDe, p + vec2(x, y) * d * 1.3).rgb * k; w += k; }
  s /= w; float m = max(s.r, max(s.g, s.b)); color = vec4(s * smoothstep(uCorte, uCorte + 0.35, m + 0.0001), 1.0);
}`];

export const FINAL: [string, string] = [PANTALLA, /* glsl */ `
uniform sampler2D uEscena, uB1, uB2, uB3; uniform vec2 uTam; uniform float uLuz; out vec4 color;
float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 p = gl_FragCoord.xy / uTam, q = p - 0.5;
  vec3 c = texture(uEscena, p).rgb + (texture(uB1, p).rgb * 0.34 + texture(uB2, p).rgb * 0.36 + texture(uB3, p).rgb * 0.42) * (0.3 + uLuz);
  c *= 1.0 - dot(q, q) * 0.75;
  c = c * (1.0 + c * 0.12) / (1.0 + c * 0.62); // hombro suave: nada llega a blanco de golpe
  color = vec4(pow(max(c, 0.0), vec3(0.88)) + (azar(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`];
