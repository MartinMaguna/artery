/**
 * Globo de «Contrapikado» en WebGL 2: la Tierra en blanco y negro, dibujada con franjas como los fotogramas de la obra,
 * y un punto por película. Las costas y fronteras son reales (Natural Earth, ver scripts/geografia-mundo.mjs);
 * el grosor de las franjas, la luz y el polvo son textura, no datos.
 */
import { malla, montar, programa, PANTALLA, RUIDO, type GL } from '../obra-gl';

const RAD = Math.PI / 180;
type V3 = [number, number, number];
export interface Punto { pelicula: number; pais: number; v: V3; separacion: number }

export const esfera = (lon: number, lat: number): V3 => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
/** Este, norte y frente del globo visto desde (lon, lat) */
const ejes = (lon: number, lat: number): [V3, V3, V3] => {
  const a = lon * RAD, b = lat * RAD;
  return [[-Math.sin(a), Math.cos(a), 0], [-Math.sin(b) * Math.cos(a), -Math.sin(b) * Math.sin(a), Math.cos(b)], esfera(lon, lat)];
};
const por = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Las películas de un mismo país se abren en espiral alrededor de su centro, para que ninguna tape a otra */
export function repartir(lon: number, lat: number, i: number, cuantas: number): { v: V3; separacion: number } {
  const [e, n, c] = ejes(lon, lat);
  const separacion = Math.min(1.25, 4.4 / Math.sqrt(cuantas)) * RAD;
  const r = separacion * Math.sqrt(i), a = i * 2.39996;
  const v = c.map((k, j) => k + e[j] * r * Math.cos(a) + n[j] * r * Math.sin(a)) as V3;
  const largo = Math.hypot(...v);
  return { v: v.map((k) => k / largo) as V3, separacion };
}

/** El relieve de fantasía se calcula una sola vez y queda en una textura: cada cuadro solo la lee */
const RELIEVE = /* glsl */ `
uniform vec2 uLado; out vec4 color;
${RUIDO}
void main() {
  vec2 uv = gl_FragCoord.xy / uLado;
  float lon = (uv.x - 0.5) * 6.2831853, lat = (0.5 - uv.y) * 3.14159265;
  vec2 s = vec2(lon * cos(lat), lat);
  float grano = 0.5 + 0.5 * (ruido(s * 9.0) * 0.6 + ruido(s * 24.0 + 4.0) * 0.45 + ruido(s * 70.0) * 0.25);
  color = vec4(clamp(grano, 0.0, 1.0), 0.5 + 0.5 * ruido(s * 5.0), 0.0, 1.0);
}`;

const TIERRA = /* glsl */ `
uniform vec2 uCentro, uCaja; uniform float uR, uDens, uT; uniform mat3 uEjes; uniform sampler2D uMapa, uRelieve;
out vec4 color;
${RUIDO}
const float PI = 3.14159265;
void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 p = (px - uCentro) / uR;
  float r = length(p), borde = 1.5 / uR;
  float c = 0.0;
  if (r > 1.0 - borde) {
  // Polvo alrededor: más denso cerca del globo
  for (int k = 0; k < 2; k++) {
    float lado = (k == 0 ? 26.0 : 11.0) * uDens;
    vec2 q = px / lado + float(k) * 31.7, i = floor(q);
    float a = azar(i);
    float hay = step(k == 0 ? 0.86 : 1.0 - 0.16 * exp(-7.0 * max(r - 1.0, 0.0)), a);
    vec2 en = 0.2 + 0.6 * azar2(i + 5.0);
    float brillo = 0.55 + 0.45 * sin(uT * (0.4 + azar(i + 9.0)) + a * 90.0);
    c += hay * brillo * (k == 0 ? 0.45 : 0.3) * smoothstep(1.1 * uDens, 0.2 * uDens, length((q - i - en) * lado));
  }
  float halo = exp(-14.0 * max(r - 1.0, 0.0)) * (0.35 + 0.65 * smoothstep(-0.9, 0.9, dot(p, vec2(-0.5, 0.8))));
  c += 0.13 * halo;
  }
  if (r < 1.0) {
    vec3 n = vec3(p, sqrt(1.0 - r * r));
    vec3 g = uEjes * n;
    float lat = asin(clamp(g.z, -1.0, 1.0)), lon = atan(g.y, g.x);
    vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
    // Sin costura en el antimeridiano: se usa la derivada que no salta
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    float otro = fract(uv.x + 0.5);
    if (abs(dx.x) > 0.4) dx.x = dFdx(otro);
    if (abs(dy.x) > 0.4) dy.x = dFdy(otro);
    // La textura trae la costa arriba y las fronteras abajo
    vec2 mitad = vec2(1.0, 0.5), en = vec2(uv.x, clamp(uv.y, 0.004, 0.996) * 0.5);
    vec2 m = vec2(textureGrad(uMapa, en, dx * mitad, dy * mitad).r, textureGrad(uMapa, en + vec2(0.0, 0.5), dx * mitad, dy * mitad).r);
    // Píxeles de pantalla por píxel del mapa, para trazos de grosor parejo
    float paso = max(1e-4, max(length(dx * vec2(4096.0, 2048.0)), length(dy * vec2(4096.0, 2048.0))));
    float costa = (m.r - 0.50196) * 20.08 / paso, frontera = m.g * 10.0 / paso;
    float tierra = smoothstep(-0.6, 0.6, costa);
    float luz = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.6, 0.65)));
    // Relieve de fantasía: decide el grosor de las franjas
    vec2 relieve = textureGrad(uRelieve, uv, dx, dy).rg;
    float grano = relieve.r;
    float franja = lat * 180.0 / PI * 1.15, an = max(fwidth(franja), 1e-3);
    float grosor = clamp(0.16 + 0.75 * grano, 0.1, 0.85) * 0.5;
    float linea = 1.0 - smoothstep(grosor - an * 0.6, grosor + an * 0.6, abs(fract(franja) - 0.5));
    linea = mix(linea, grosor * 2.0, smoothstep(0.45, 1.0, an));
    float suelo = 0.07 + 0.34 * linea * (0.45 + grano) + 0.12 * grano;
    float mar = 0.018 + 0.03 * smoothstep(0.35, 0.95, relieve.g) + 0.02 * grano;
    mar += 0.12 * exp(-max(0.0, -(m.r - 0.50196) * 20.08) * 0.35) * step(m.r, 0.502);
    float gris = mix(mar, suelo, tierra) * (0.35 + 1.0 * luz * luz);
    gris += tierra * 0.2 * (1.0 - smoothstep(0.2, 1.1, frontera));
    gris += 0.5 * (1.0 - smoothstep(0.3, 1.5, abs(costa))) * (0.3 + 0.7 * luz);
    // Luz rasante en el borde, como una salida del sol vista desde arriba
    float filo = pow(1.0 - n.z, 4.0);
    gris += filo * 0.95 * smoothstep(-0.55, 0.85, dot(p, vec2(-0.55, 0.8)));
    gris *= mix(1.0, 0.82, azar(px));
    c = mix(c, gris, smoothstep(1.0, 1.0 - borde, r));
  }
  // El recuadro se apaga en los bordes
  vec2 b = min(px, uCaja - px) / (28.0 * uDens);
  c *= smoothstep(0.0, 1.0, b.x) * smoothstep(0.0, 1.0, b.y);
  color = vec4(vec3(c), 1.0);
}`;

const COMUN = /* glsl */ `
uniform mat3 uEjes; uniform vec2 uCentro, uCaja; uniform float uR, uDens, uT;
vec4 ubicar(vec3 g, out vec3 v) { v = g * uEjes; return vec4((uCentro + v.xy * uR) / uCaja * 2.0 - 1.0, 0.0, 1.0); }`;

const PUNTOS_V = /* glsl */ `${COMUN}
in vec3 aPos; in vec3 aDato; // película, separación, demora
uniform float uDesde, uElegida, uSobre;
out float vEl, vRadio, vAlfa;
void main() {
  vec3 v; gl_Position = ubicar(aPos, v);
  vEl = max(step(abs(aDato.x - uElegida), 0.1), 0.6 * step(abs(aDato.x - uSobre), 0.1));
  float nace = smoothstep(0.0, 0.45, uDesde - aDato.z);
  vRadio = clamp(uR / uDens * aDato.y * 0.46, 1.5, 5.5) * (1.0 + 0.35 * vEl) * nace;
  vAlfa = nace * smoothstep(0.0, 0.16, v.z) * (uElegida >= 0.0 && vEl < 0.5 ? 0.55 : 1.0);
  gl_PointSize = v.z > 0.0 ? (vRadio * 5.0 + 14.0 * vEl) * uDens : 0.0;
}`;
const PUNTOS_F = /* glsl */ `
in float vEl, vRadio, vAlfa; uniform float uDens, uT; out vec4 color;
const vec3 ROJO = vec3(1.0, 0.24, 0.18);
void main() {
  float lado = vRadio * 5.0 + 14.0 * vEl;
  float d = length(gl_PointCoord - 0.5) * lado, an = 0.7 / uDens;
  float centro = 1.0 - smoothstep(vRadio - an, vRadio + an, d);
  float halo = 0.28 * pow(max(0.0, 1.0 - d / (lado * 0.5)), 2.0);
  float en = vRadio + 3.5 + 0.8 * sin(uT * 3.0);
  float aro = step(0.9, vEl) * (1.0 - smoothstep(0.5, 0.5 + 2.0 * an, abs(d - en)));
  vec3 c = mix(ROJO, vec3(1.0), clamp(vEl * centro + aro, 0.0, 1.0));
  float a = max(max(centro, halo), aro) * vAlfa;
  color = vec4(c * a, a);
}`;
const ARCOS_V = /* glsl */ `${COMUN}
in vec4 aPos; out float vS; out float vVer;
void main() { vec3 v; gl_Position = ubicar(aPos.xyz, v); vS = aPos.w; vVer = v.z > 0.0 || length(v.xy) > 1.0 ? 1.0 : 0.0; }`;
const ARCOS_F = /* glsl */ `
in float vS, vVer; uniform float uDesde; out vec4 color;
void main() { float a = 0.8 * step(0.5, vVer) * step(vS, uDesde * 1.4); color = vec4(vec3(a), a); }`;

function hornear(gl: GL, vacio: WebGLVertexArrayObject) {
  const ancho = 2048, alto = 1024, p = programa(gl, PANTALLA, RELIEVE), t = gl.createTexture()!, marco = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 12, gl.RGBA8, ancho, alto);
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.viewport(0, 0, ancho, alto);
  p.usar();
  gl.uniform2f(p.u('uLado'), ancho, alto);
  gl.bindVertexArray(vacio);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(marco);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

/** El globo va un poco arriba del centro: abajo están los botones (px) */
const SUBE = 14;

export function crearGlobo(nodo: HTMLElement, imagen: ImageBitmap | HTMLImageElement) {
  const vista = { lon: -28, lat: 14, zoom: 1 };
  const meta = { ...vista };
  const base = vista.lon;
  let vaiven = true, elegida = -1, sobre = -1, puntos: Punto[] = [], arcos: Float32Array[] = [];
  let sucioPuntos = true, sucioArcos = true, desdePuntos = 0, desdeArcos = 0, previo = NaN, ultimo = 0, t0 = 0;
  const radio = () => Math.min(nodo.clientWidth, nodo.clientHeight) * 0.415;

  const control = montar(nodo, (gl: GL) => {
    const tierra = programa(gl, PANTALLA, TIERRA);
    const pPuntos = programa(gl, PUNTOS_V, PUNTOS_F, ['aPos', 'aDato']);
    const pArcos = programa(gl, ARCOS_V, ARCOS_F, ['aPos']);
    const vacio = gl.createVertexArray()!;
    const textura = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textura);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, imagen);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const relieve = hornear(gl, vacio);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    sucioPuntos = sucioArcos = true;
    let densidad = 1;
    let verPuntos: ((m: number) => void) | null = null, verArcos: ((m: number) => void)[] = [];
    return {
      medir(_a, _b, d) { densidad = d; gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); },
      dibujar(t) {
        // El mismo instante dos veces = obra quieta (pausa o movimiento reducido): se salta directo al final
        const quieta = t === previo;
        const dt = quieta || Number.isNaN(previo) ? 0 : Math.min(0.1, Math.max(0, t - previo));
        previo = t; ultimo = performance.now();
        if (Number.isNaN(t0) || !t0) t0 = t;
        if (vaiven) meta.lon = base + 30 * Math.sin((t - t0) * 0.07);
        const k = quieta ? 1 : 1 - Math.exp(-dt * 7);
        const giro = ((meta.lon - vista.lon + 540) % 360 + 360) % 360 - 180;
        vista.lon += giro * k;
        vista.lat += (meta.lat - vista.lat) * k;
        vista.zoom += (meta.zoom - vista.zoom) * k;
        if (sucioPuntos) {
          sucioPuntos = false; desdePuntos = t;
          const d = new Float32Array(puntos.length * 6);
          puntos.forEach((p, i) => d.set([...p.v, p.pelicula, p.separacion, (0.35 * i) / puntos.length], i * 6));
          verPuntos = puntos.length ? malla(gl, d, [3, 3]) : null;
        }
        if (sucioArcos) { sucioArcos = false; desdeArcos = t; verArcos = arcos.map((a) => malla(gl, a, [4])); }
        const [e, n, f] = ejes(vista.lon, vista.lat);
        const W = gl.canvas.width, H = gl.canvas.height;
        const comunes = (p: typeof tierra) => {
          p.usar();
          gl.uniformMatrix3fv(p.u('uEjes'), false, [...e, ...n, ...f]);
          gl.uniform2f(p.u('uCentro'), W / 2, H / 2 + SUBE * densidad);
          gl.uniform2f(p.u('uCaja'), W, H);
          gl.uniform1f(p.u('uR'), radio() * vista.zoom * densidad);
          gl.uniform1f(p.u('uDens'), densidad);
          gl.uniform1f(p.u('uT'), t);
        };
        gl.disable(gl.BLEND);
        comunes(tierra);
        gl.uniform1i(tierra.u('uMapa'), 0);
        gl.uniform1i(tierra.u('uRelieve'), 1);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, relieve);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textura);
        gl.bindVertexArray(vacio);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.BLEND);
        if (verArcos.length) {
          comunes(pArcos);
          gl.uniform1f(pArcos.u('uDesde'), quieta ? 9 : t - desdeArcos);
          verArcos.forEach((ver) => ver(gl.LINE_STRIP));
        }
        if (verPuntos) {
          comunes(pPuntos);
          gl.uniform1f(pPuntos.u('uDesde'), quieta ? 9 : t - desdePuntos);
          gl.uniform1f(pPuntos.u('uElegida'), elegida);
          gl.uniform1f(pPuntos.u('uSobre'), sobre);
          verPuntos(gl.POINTS);
        }
      },
    };
  }, { inicio: 1, densidadMaxima: 2, calidadMinima: 0.8 });
  if (!control) return null;

  // Con la animación en pausa los cambios se dibujan igual
  let pedido = 0;
  const refrescar = () => {
    if (pedido) return;
    pedido = requestAnimationFrame(() => { pedido = 0; if (performance.now() - ultimo > 90) { control.ir(control.tiempo()); control.ir(control.tiempo()); } });
  };
  const enPantalla = (v: V3) => {
    const [e, n, f] = ejes(vista.lon, vista.lat), r = radio() * vista.zoom;
    return { x: nodo.clientWidth / 2 + por(v, e) * r, y: nodo.clientHeight / 2 - SUBE - por(v, n) * r, z: por(v, f) };
  };

  return {
    mostrar(lista: Punto[]) { puntos = lista; sucioPuntos = true; sobre = -1; refrescar(); },
    elegir(pelicula: number) {
      elegida = pelicula;
      const suyos = puntos.filter((p) => p.pelicula === pelicula);
      arcos = suyos.slice(1).map((p) => {
        const a = suyos[0].v, w = Math.acos(Math.min(1, por(a, p.v))) || 1e-3, d = new Float32Array(65 * 4);
        for (let i = 0; i <= 64; i++) {
          const s = i / 64, ka = Math.sin((1 - s) * w) / Math.sin(w), kb = Math.sin(s * w) / Math.sin(w), alto = 1 + 0.22 * Math.min(1, w) * Math.sin(Math.PI * s);
          d.set([...a.map((x, j) => (x * ka + p.v[j] * kb) * alto), s], i * 4);
        }
        return d;
      });
      sucioArcos = true;
      if (pelicula >= 0) vaiven = false;
      refrescar();
    },
    apuntar(pelicula: number) { if (sobre !== pelicula) { sobre = pelicula; refrescar(); } },
    /** Punto más cercano a (x, y), hasta `alcance` px */
    en(x: number, y: number, alcance: number): Punto | null {
      let mejor: Punto | null = null, cerca = alcance;
      for (const p of puntos) {
        const q = enPantalla(p.v);
        const d = Math.hypot(q.x - x, q.y - y);
        if (q.z > 0.08 && d < cerca) { cerca = d; mejor = p; }
      }
      return mejor;
    },
    enPantalla,
    girar(dx: number, dy: number) {
      vaiven = false;
      const g = 1 / (radio() * vista.zoom * RAD);
      vista.lon -= dx * g; meta.lon = vista.lon;
      vista.lat = meta.lat = Math.max(-80, Math.min(80, vista.lat + dy * g));
      refrescar();
    },
    mirar(lon: number, lat: number) { vaiven = false; meta.lon = lon; meta.lat = Math.max(-60, Math.min(60, lat)); refrescar(); },
    acercar(factor: number) { vaiven = false; meta.lon = vista.lon; meta.zoom = Math.max(1, Math.min(5, meta.zoom * factor)); refrescar(); return meta.zoom; },
    quieto() { vaiven = false; meta.lon = vista.lon; },
  };
}
