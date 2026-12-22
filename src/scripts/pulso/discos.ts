/**
 * ARTERIA · Pulso · «Discos que laten»
 * Portada generativa (WebGL 2). Dos discos negros sobre papel y dos velos plegados que los atraviesan: afuera
 * el velo es sombra; adentro del disco se invierte y es luz. Encima, los rastros de un proceso digital:
 * bloques corridos, contornos escalonados, rectas y gotas con marcas rojas.
 * Todo late apenas, con el doble golpe de un corazón. No reacciona al cursor.
 *
 * Los velos se dibujan aparte (una malla cuya densidad depende de cuánto se pliega) y después se compone todo.
 */
import { malla, montar, programa, PANTALLA, RUIDO, type GL, type Obra } from '../obra-gl';

/** Segundos entre latidos y cuánto se nota el golpe (0 = quieto) */
const LATIDO = { periodo: 2.6, fuerza: 1 };

/** Composición: discos (x, y, radio) y recorrido de cada velo (cuatro puntos) y su ancho, con el lado menor = 1 */
interface Composicion { discos: number[][]; velos: { curva: number[]; ancho: number }[] }
const APAISADA: Composicion = {
  discos: [[-0.1, -0.1, 0.375], [0.42, 0.27, 0.165]],
  velos: [
    { curva: [-0.42, -0.78, -0.34, -0.1, -0.52, 0.1, 0.08, 0.3], ancho: 0.4 },
    { curva: [0.02, 0.12, 0.42, -0.14, 0.5, 0.2, 0.66, 0.72], ancho: 0.3 },
  ],
};
const VERTICAL: Composicion = {
  discos: [[0.03, -0.36, 0.4], [-0.02, 0.4, 0.2]],
  velos: [
    { curva: [-0.24, -1.05, -0.3, -0.42, -0.5, -0.12, 0.06, 0.02], ancho: 0.4 },
    { curva: [0.02, 0.0, 0.52, -0.24, 0.2, 0.32, 0.36, 0.98], ancho: 0.3 },
  ],
};

const VELO = /* glsl */ `
layout(location = 0) in vec2 a_uv;
uniform vec2 u_c[4];
uniform vec2 u_vista, u_corrido;
uniform float u_ancho, u_t, u_golpe, u_cual;
out vec2 v_uv;
out float v_borde;
${RUIDO}
void main() {
  float u = a_uv.x, v = a_uv.y, n = 1.0 - u;
  vec2 c = n * n * n * u_c[0] + 3.0 * n * n * u * u_c[1] + 3.0 * n * u * u * u_c[2] + u * u * u * u_c[3];
  vec2 d = 3.0 * n * n * (u_c[1] - u_c[0]) + 6.0 * n * u * (u_c[2] - u_c[1]) + 3.0 * u * u * (u_c[3] - u_c[2]);
  vec2 normal = normalize(vec2(-d.y, d.x));
  float t = u_t * 0.045, k = u_cual * 17.0;
  // Tela: el ancho cambia a lo largo y se pliega sobre sí misma
  float ancho = u_ancho * (0.55 + 0.75 * abs(ruido(vec2(u * 2.6 + k, t))) + 0.35 * sin(u * 3.1416));
  float w = v - 0.5;
  w += 0.2 * ruido(vec2(u * 3.2 + k, v * 2.2 + t * 1.6)) + 0.075 * ruido(vec2(u * 8.0 - k, v * 4.5 - t * 2.0));
  vec2 p = c + normal * w * ancho * (1.0 + 0.035 * u_golpe);
  p += 0.085 * vec2(ruido(vec2(u * 3.0 + t, v * 2.8 + k)), ruido(vec2(u * 3.4 - t, v * 2.4 + k + 9.0)));
  p += 0.014 * vec2(ruido(vec2(u * 17.0, v * 3.0 + t * 3.0)), ruido(vec2(u * 15.0 + 4.0, v * 3.5 - t * 3.0)));
  v_uv = a_uv;
  v_borde = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.96, u);
  gl_Position = vec4(p * u_vista + u_corrido, 0.0, 1.0);
}`;

const TELA = /* glsl */ `
in vec2 v_uv;
in float v_borde;
uniform float u_cual, u_px;
out vec4 salida;
${RUIDO}
void main() {
  // Donde la tela se comprime sobre la pantalla hay más capas por píxel: ahí nace el pliegue
  vec2 a = dFdx(v_uv), b = dFdy(v_uv);
  float densidad = abs(a.x * b.y - a.y * b.x) / (u_px * u_px);
  float g = 0.05 + 0.075 * min(densidad * 0.15, 8.0);
  // Zonas que se vuelven opacas, como tinta
  float tinta = smoothstep(0.18, 0.5, ruido(vec2(v_uv.x * 2.4 + u_cual * 6.0 + 1.0, v_uv.y * 1.6)) + u_cual * (v_uv.x - 0.45) * 1.1);
  g += tinta * 0.8;
  float hilo = abs(fract(v_uv.y * 150.0) - 0.5) / max(fwidth(v_uv.y * 150.0), 1e-4);
  g += 0.05 * (1.0 - smoothstep(0.3, 1.2, hilo));
  salida = vec4(min(g, 1.0) * v_borde, tinta * 0.35 * v_borde, 0.0, 1.0);
}`;

const COMPONER = /* glsl */ `
uniform sampler2D u_velo;
uniform vec2 u_pantalla, u_vista, u_corrido, u_centro;
uniform vec3 u_disco[2], u_titulo; // u_titulo: el disco enorme donde va el texto
uniform float u_t, u_golpe, u_densidad, u_unidad;
out vec4 salida;
${RUIDO}
float velo(vec2 p) { return texture(u_velo, (p * u_vista + u_corrido) * 0.5 + 0.5).r; }
float linea(float d) { return 1.0 - smoothstep(0.35, 1.0, abs(d)); } // d en píxeles
float zona(vec2 p) { return ruido(p * 2.1 + 7.0) + 0.5 * ruido(p * 5.0 - 3.0); }
// Relieve en bloques: sus escalones dibujan los contornos anidados
float escalon(vec2 b) { return floor((ruido(b * 5.2 + 1.7) + 0.55 * ruido(b * 13.0)) * 13.0 + u_t * 0.1); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, u_pantalla.y * u_densidad - gl_FragCoord.y) / u_densidad;
  vec2 p = (px - u_centro) / u_unidad;
  float u = u_unidad * u_densidad; // píxeles por unidad

  // ---------- Glitch: en algunas zonas la imagen se lee de a bloques corridos ----------
  float z = zona(p);
  vec2 lado = vec2(0.0065, 0.0042);
  vec2 b = floor(p / lado);
  float roto = smoothstep(0.16, 0.34, zona(b * lado));
  vec2 q = p;
  if (roto > azar(b * 0.37 + 2.0) * 0.9 + 0.05) {
    q = (b + 0.5) * lado;
    q.x += (azar(vec2(b.y, floor(b.x / 9.0))) - 0.5) * 0.05 * roto;
    q.y -= azar(vec2(b.x, floor(b.y / 14.0))) * 0.045 * roto;
  }
  float s = velo(q);
  float sombra = s + 0.12 * roto * (azar(b) - 0.5) * smoothstep(0.02, 0.2, s);

  // ---------- Discos ----------
  float disco = 0.0, cerca = 9.0;
  for (int i = 0; i < 2; i++) {
    float r = u_disco[i].z * (1.0 + (i == 0 ? 0.013 : 0.028) * u_golpe);
    float d = length(p - u_disco[i].xy) - r;
    // Un mordisco de bloques en el borde
    vec2 e = floor(p / 0.011);
    float mordida = step(0.62, azar(vec2(e.x, float(i)))) * smoothstep(0.15, 0.4, ruido(vec2(e.x * 0.05, 3.0 + float(i) * 5.0)));
    d += mordida * 0.028 * azar(vec2(e.x, 4.0)) * step(0.0, (p.y - u_disco[i].y) * (i == 0 ? 1.0 : -1.0));
    disco = max(disco, 1.0 - smoothstep(-0.7, 0.7, d * u));
    cerca = min(cerca, d);
  }

  // Disco del título: negro pleno; velos y trazos se apagan apenas entran, para no pelear con el texto
  float dt = length(p - u_titulo.xy) - u_titulo.z - 0.006 * u_golpe;
  disco = max(disco, 1.0 - smoothstep(-0.7, 0.7, dt * u));
  float libre = smoothstep(-0.13, 0.0, dt);

  // ---------- Trazos ----------
  float fino = 0.0;
  // Contornos escalonados
  vec2 g = vec2(0.0105, 0.0075);
  vec2 c = floor(p / g), f = fract(p / g) * g * u;
  float e0 = escalon(c * g);
  float entorno = smoothstep(0.05, 0.5, ruido(p * 3.1 + 3.0) + 0.35 * roto) * smoothstep(0.16, 0.0, cerca) * step(0.4, azar(floor(p / vec2(0.09, 0.05))));
  float contorno = max(step(f.x, 1.0) * step(0.5, abs(e0 - escalon((c - vec2(1, 0)) * g))), step(f.y, 1.0) * step(0.5, abs(e0 - escalon((c - vec2(0, 1)) * g))));
  fino += contorno * entorno * 0.26;
  // Rectas horizontales: del disco mayor hacia la derecha
  float paso = 0.0062, fila = floor(p.y / paso), h = azar(vec2(fila, 5.0));
  float largo = u_disco[0].x + u_disco[0].z * (0.2 + 2.6 * h * h) + 0.03 * u_golpe * h;
  float franja = smoothstep(-0.05, 0.3, ruido(vec2(p.y * 3.4 + 1.0, 2.0)));
  fino += linea((p.y - (fila + 0.5) * paso) * u) * step(u_disco[0].x - 0.1 * h, p.x) * step(p.x, largo) * franja * (0.12 + 0.38 * azar(vec2(fila, 9.0)));

  // Gotas: rectas verticales que cuelgan del velo y terminan en una marca roja
  float rojo = 0.0;
  for (int k = 0; k < 2; k++) {
    vec2 origen = k == 0 ? vec2(u_disco[0].x - u_disco[0].z * 1.0, u_disco[0].y + u_disco[0].z * 0.62) : vec2(u_disco[1].x - u_disco[1].z * 0.4, u_disco[1].y - u_disco[1].z * 0.7);
    float ancho = k == 0 ? 0.34 : 0.2, col = 0.0095;
    float i = floor((p.x - origen.x) / col), a = azar(vec2(i, 21.0 + float(k)));
    if (i < 0.0 || i * col > ancho || a < 0.42) continue;
    float x = origen.x + (i + 0.5) * col;
    float cae = (0.06 + 0.36 * azar(vec2(i, 33.0))) * (0.93 + 0.07 * sin(u_t * 0.3 + a * 30.0)) + 0.014 * u_golpe * a;
    fino += linea((p.x - x) * u) * step(origen.y, p.y) * step(p.y, origen.y + cae) * 0.26;
  }
  // Las marcas se buscan también en las columnas vecinas
  for (int k = 0; k < 2; k++) {
    vec2 origen = k == 0 ? vec2(u_disco[0].x - u_disco[0].z * 1.0, u_disco[0].y + u_disco[0].z * 0.62) : vec2(u_disco[1].x - u_disco[1].z * 0.4, u_disco[1].y - u_disco[1].z * 0.7);
    float ancho = k == 0 ? 0.34 : 0.2, col = 0.0095;
    for (int j = -1; j <= 1; j++) {
      float i = floor((p.x - origen.x) / col) + float(j), a = azar(vec2(i, 21.0 + float(k)));
      if (i < 0.0 || i * col > ancho || a < 0.42) continue;
      float cae = (0.06 + 0.36 * azar(vec2(i, 33.0))) * (0.93 + 0.07 * sin(u_t * 0.3 + a * 30.0)) + 0.014 * u_golpe * a;
      vec2 r = abs(p - vec2(origen.x + (i + 0.5) * col, origen.y + cae));
      float m = max(r.x, r.y), t = 0.002 + 0.0022 * a;
      rojo = max(rojo, step(m, t) * 0.22 + linea((m - t) * u) * 0.5);
    }
  }
  // Marcas sueltas donde la imagen está rota
  vec2 mg = floor(p / 0.017), mr = abs(p - (mg + 0.3 + 0.4 * azar2(mg)) * 0.017);
  if (azar(mg + 77.0) > 0.93 && zona((mg + 0.5) * 0.017) > 0.12 && s > 0.12) {
    float m = max(mr.x, mr.y), t = 0.0016 + 0.0028 * azar(mg + 5.0);
    rojo = max(rojo, (step(m, t) * 0.35 + linea((m - t) * u) * 0.5) * (0.65 + 0.5 * u_golpe));
  }

  // ---------- Papel y tinta: adentro del disco todo se invierte ----------
  const vec3 papel = vec3(0.953, 0.953, 0.949);
  float tinta = clamp(sombra + fino * (1.0 - 0.6 * smoothstep(0.3, 0.9, sombra)), 0.0, 1.0);
  vec3 afuera = papel * (1.0 - tinta);
  vec3 adentro = papel * clamp(sombra * 1.05 + fino * 0.42, 0.0, 1.0) * libre;
  vec3 color = mix(afuera, adentro, disco);
  color = mix(color, vec3(0.76, 0.17, 0.14), clamp(rojo, 0.0, 0.85) * libre);
  salida = vec4(color, 1.0);
}`;

/** Doble golpe suave: sube rápido y afloja */
function golpe(t: number) {
  const c = (t % LATIDO.periodo) / LATIDO.periodo;
  const pico = (x: number, sube: number, baja: number) => (x < 0 ? Math.exp(-((x / sube) ** 2)) : Math.exp(-((x / baja) ** 2)));
  return LATIDO.fuerza * (pico(c - 0.16, 0.05, 0.12) + 0.55 * pico(c - 0.38, 0.05, 0.16));
}

function crear(gl: GL, nodo: HTMLElement, texto: HTMLElement | null): Obra {
  const velos = programa(gl, VELO, TELA);
  const hoja = programa(gl, PANTALLA, COMPONER);
  // Malla de la tela, en triángulos
  const U = 220, V = 90;
  const datos = new Float32Array(U * V * 12);
  let k = 0;
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) {
    datos[k++] = (i + a) / U;
    datos[k++] = (j + b) / V;
  }
  const dibujarTela = malla(gl, datos, [2]);
  const vacio = gl.createVertexArray();
  const lamina = gl.createTexture();
  const marco = gl.createFramebuffer();
  let ancho = 1, alto = 1, densidad = 1, W = 1, H = 1;
  let comp = APAISADA, unidad = 1;
  let centro = [0, 0], titulo = [0, 0, 1];

  return {
    medir(w, h, d) {
      [ancho, alto, densidad, W, H] = [w, h, d, gl.drawingBufferWidth, gl.drawingBufferHeight];
      // La composición se acomoda en lo que deja libre el título: a su derecha en escritorio, arriba en celular
      const caja = nodo.getBoundingClientRect(), otra = texto?.getBoundingClientRect();
      const alLado = !!otra && otra.top < caja.bottom - 40;
      const borde = alLado ? otra.right - caja.left : 0;
      const libre = w - borde;
      comp = libre > h ? APAISADA : VERTICAL;
      unidad = libre > h ? Math.min(h, libre * 0.68) : Math.min(libre * 1.02, h * 0.62);
      centro = [borde + libre / 2, h / 2];
      const r = alLado ? h * 1.5 : w * 1.6;
      const [x, y] = alLado ? [borde + 24 - r, h / 2] : [w / 2, h - 44 + r];
      titulo = [(x - centro[0]) / unidad, (y - centro[1]) / unidad, r / unidad];
      gl.bindTexture(gl.TEXTURE_2D, lamina);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lamina, 0);
      gl.viewport(0, 0, W, H);
    },
    dibujar(t) {
      const g = golpe(t);
      const vista = [(2 * unidad) / ancho, (-2 * unidad) / alto] as const;
      const corrido = [(2 * centro[0]) / ancho - 1, 1 - (2 * centro[1]) / alto] as const;
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      velos.usar();
      gl.uniform1f(velos.u('u_t'), t);
      gl.uniform1f(velos.u('u_golpe'), g);
      gl.uniform1f(velos.u('u_px'), 1 / (unidad * densidad));
      gl.uniform2f(velos.u('u_vista'), ...vista);
      gl.uniform2f(velos.u('u_corrido'), ...corrido);
      comp.velos.forEach((v, i) => {
        gl.uniform2fv(velos.u('u_c'), v.curva);
        gl.uniform1f(velos.u('u_ancho'), v.ancho);
        gl.uniform1f(velos.u('u_cual'), i);
        dibujarTela(gl.TRIANGLES);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.BLEND);
      hoja.usar();
      gl.bindTexture(gl.TEXTURE_2D, lamina);
      gl.uniform2f(hoja.u('u_pantalla'), ancho, alto);
      gl.uniform2f(hoja.u('u_vista'), ...vista);
      gl.uniform2f(hoja.u('u_corrido'), ...corrido);
      gl.uniform2fv(hoja.u('u_centro'), centro);
      gl.uniform3fv(hoja.u('u_titulo'), titulo);
      gl.uniform3fv(hoja.u('u_disco'), comp.discos.flat());
      gl.uniform1f(hoja.u('u_t'), t);
      gl.uniform1f(hoja.u('u_golpe'), g);
      gl.uniform1f(hoja.u('u_densidad'), densidad);
      gl.uniform1f(hoja.u('u_unidad'), unidad);
      gl.bindVertexArray(vacio);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

/** Monta la obra. Sin WebGL 2 queda el dibujo en CSS de los dos discos (ver pulso.astro). */
export const montarDiscos = (nodo: HTMLElement, texto: HTMLElement | null) => montar(nodo, (gl) => crear(gl, nodo, texto), { inicio: 12 });
