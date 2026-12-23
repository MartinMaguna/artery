/**
 * Dibujo del mapa de «Poesía sin Tierra»: cada estado se llena con líneas de flujo en rojo, verde y crema.
 * El estado elegido se enciende y, cuando suena, salen de él anillos y ondas. Los límites son un SVG encima.
 */
import { montar, programa, PANTALLA, RUIDO, type GL } from '../obra-gl';

export interface Estado { uf: string; d: string; x: number; y: number }
const N = 28;
const LADO = 1024;

// 0 = verde, 1 = rojo; en el medio se mezclan
const TONO: Record<string, number> = {
  AM: 0.05, PA: 0.3, RO: 0.1, AC: 0.95, RR: 0.9, AP: 0.05, TO: 0.12, MA: 0.85, PI: 0.35, CE: 0.9, RN: 0.8, PB: 0.35, PE: 0.75,
  AL: 0.95, SE: 0.1, BA: 1, MT: 0.95, MS: 0.1, GO: 0.15, DF: 0.1, MG: 0.95, ES: 0.1, RJ: 0.95, SP: 0.25, PR: 0.95, SC: 0.1, RS: 0.95,
};

const FRAGMENTOS = /* glsl */ `
uniform vec2 uRes; uniform float uDens; uniform vec4 uMapa; uniform float uT;
uniform sampler2D uId; uniform vec2 uFoco; uniform float uHay, uSuena, uGrave, uAgudo;
uniform float uAct[${N}]; uniform float uSobre[${N}]; uniform float uTono[${N}];
out vec4 color;
${RUIDO}
const vec3 ROJO = vec3(0.86, 0.05, 0.07), VERDE = vec3(0.05, 0.42, 0.21), CREMA = vec3(0.94, 0.89, 0.78);
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDens;
  vec2 q = (px - uMapa.xy) / uMapa.z;
  vec2 uv = q * vec2(1.0, uMapa.z / uMapa.w);
  int id = 0;
  if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) id = int(texture(uId, uv).r * 255.0 + 0.5);
  vec3 c = vec3(0.0);
  float d = distance(q, uFoco);
  if (id > 0) {
    float act = uAct[id], sobre = uSobre[id], f = float(id);
    float ang = (azar(vec2(f, 3.7)) - 0.5) * 1.5;
    vec2 p = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * q + f * 1.37;
    float t = uT * (0.035 + 0.05 * act);
    float v = p.y + ruido(p * 3.6 + t) * 0.15 + ruido(p * 9.0 - t * 1.3) * 0.04 + ruido(p * 24.0) * 0.006 + act * uGrave * 0.02 * sin(d * 34.0 - uT * 5.0);
    // Pliegues de seda y, encima, las líneas finas
    float seda = 0.5 + 0.5 * ruido(vec2(v * 15.0, p.x * 2.3 + t));
    seda = smoothstep(0.12, 0.95, seda);
    float x = v * clamp(uMapa.z / 3.1, 90.0, 320.0);
    float an = clamp(fwidth(x), 0.02, 0.9);
    // Cada hebra tiene su propia fuerza, que cambia a lo largo del trazo
    float hebra = 0.25 + 0.95 * azar(vec2(floor(x), f)) * (0.55 + 0.6 * ruido(vec2(floor(x) * 0.7, p.x * 5.0)));
    float linea = (1.0 - smoothstep(0.08, 0.08 + an, abs(fract(x) - 0.5))) * clamp(hebra, 0.0, 1.3);
    float vena = smoothstep(0.5, 0.82, 0.5 + 0.5 * ruido(vec2(v * 8.0 + 40.0, p.x * 1.7)));
    float tono = smoothstep(0.3, 0.7, uTono[id] + ruido(p * 2.6 + 9.0) * 0.34);
    vec3 base = mix(VERDE, ROJO, tono);
    c = base * (0.03 + 0.5 * seda * seda) + base * linea * (0.3 + 1.7 * seda);
    c = mix(c, CREMA * (0.16 + 0.8 * linea), vena * (0.4 + 0.5 * seda));
    // Elegido: rojo encendido, más brillante con cada golpe
    vec3 vivo = vec3(1.0, 0.07, 0.08) * (0.34 + 0.5 * seda + 0.55 * linea) + CREMA * (vena * 0.22 + linea * uAgudo * 0.16);
    c = mix(c, vivo * (0.78 + 0.28 * uGrave), act);
    c *= mix(1.0, 0.42, uHay * (1.0 - act) * (1.0 - 0.6 * sobre));
    c *= 1.0 + 0.55 * sobre * (1.0 - act);
  } else {
    // Resplandor, anillos y ondas alrededor del estado que suena
    c += vec3(1.0, 0.06, 0.06) * exp(-d * 9.0) * uHay * (0.3 + 0.35 * uGrave);
    float s = uHay * uSuena;
    if (s > 0.001) {
      float r = d * 11.0 - uT * 0.55;
      float anillo = 1.0 - smoothstep(0.0, fwidth(r) * 1.3, abs(fract(r) - 0.5));
      c += vec3(0.9, 0.1, 0.08) * anillo * s * (0.15 + 0.3 * uGrave) * smoothstep(1.0, 0.1, d);
      float lado = q.x - uFoco.x, alto = 0.0;
      float cuerpo = smoothstep(0.0, 0.25, abs(lado)) * smoothstep(1.0, 0.3, abs(lado));
      for (int i = 0; i < 9; i++) {
        float k = float(i) / 8.0 - 0.5;
        float y = uFoco.y + sin(lado * 15.0 + uT * 1.3 + k * 1.6) * cos(lado * 4.0 - uT * 0.4) * (0.035 + 0.05 * uGrave) * (0.35 + k) * 1.6;
        alto += 1.0 - smoothstep(0.0, 2.0 / uMapa.z, abs(q.y - y));
      }
      c += vec3(1.0, 0.3, 0.22) * alto * cuerpo * s * 0.3;
    }
  }
  color = vec4(c, 1.0);
}`;

/** Un número de estado por píxel, sin bordes suavizados (los tapa el trazo de los límites) */
function siluetas(estados: Estado[], alto: number) {
  const h = Math.round((LADO * alto) / 1000);
  const l = document.createElement('canvas');
  l.width = LADO; l.height = h;
  const c = l.getContext('2d', { willReadFrequently: true })!;
  const ids = new Uint8Array(LADO * h);
  estados.forEach((e, i) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, LADO, h);
    c.setTransform(LADO / 1000, 0, 0, LADO / 1000, 0, 0);
    c.fill(new Path2D(e.d), 'evenodd');
    const px = c.getImageData(0, 0, LADO, h).data;
    for (let k = 0; k < ids.length; k++) if (px[k * 4 + 3] > 110) ids[k] = i + 1;
  });
  return { ids, h };
}

export function crearMapa(nodo: HTMLElement, svg: SVGElement, estados: Estado[], alto: number) {
  const s = { activo: -1, sobre: -1, suena: false, grave: 0, agudo: 0 };
  const act = new Float32Array(N), sobre = new Float32Array(N), tono = new Float32Array(N);
  estados.forEach((e, i) => { tono[i + 1] = TONO[e.uf] ?? 0.5; });
  const foco = { x: 0.6, y: 0.5 };
  let hay = 0, suena = 0, previo = 0;
  const { ids, h } = siluetas(estados, alto);
  const quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const control = montar(nodo, (gl: GL) => {
    const p = programa(gl, PANTALLA, FRAGMENTOS);
    const vacio = gl.createVertexArray();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, LADO, h, 0, gl.RED, gl.UNSIGNED_BYTE, ids);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    let densidad = 1, caja: number[] = [0, 0, 1, 1];
    return {
      medir(_a, _b, d) {
        densidad = d;
        gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      },
      dibujar(t) {
        // En cada cuadro: el mapa puede correrse cuando cambia el panel
        const n = nodo.getBoundingClientRect(), m = svg.getBoundingClientRect();
        caja = [m.left - n.left, m.top - n.top, m.width || 1, m.height || 1];
        const dt = quieta ? 1 : Math.min(0.1, Math.max(0, t - previo));
        previo = t;
        const acercar = (de: number, a: number, vel: number) => de + (a - de) * (quieta ? 1 : 1 - Math.exp(-dt * vel));
        for (let i = 1; i < N; i++) {
          act[i] = acercar(act[i], s.activo === i - 1 ? 1 : 0, 5);
          sobre[i] = acercar(sobre[i], s.sobre === i - 1 ? 1 : 0, 9);
        }
        const e = estados[s.activo];
        if (e) { foco.x = acercar(foco.x, e.x / 1000, 6); foco.y = acercar(foco.y, e.y / 1000, 6); }
        hay = acercar(hay, e ? 1 : 0, 4);
        suena = acercar(suena, s.suena ? 1 : 0, 3);
        s.grave = acercar(s.grave, 0, 5);
        s.agudo = acercar(s.agudo, 0, 10);
        p.usar();
        gl.bindVertexArray(vacio);
        gl.uniform2f(p.u('uRes'), gl.canvas.width, gl.canvas.height);
        gl.uniform1f(p.u('uDens'), densidad);
        gl.uniform4f(p.u('uMapa'), caja[0], caja[1], caja[2], caja[3]);
        gl.uniform1f(p.u('uT'), t);
        gl.uniform2f(p.u('uFoco'), foco.x, foco.y);
        gl.uniform1f(p.u('uHay'), hay);
        gl.uniform1f(p.u('uSuena'), suena);
        gl.uniform1f(p.u('uGrave'), quieta ? 0 : s.grave);
        gl.uniform1f(p.u('uAgudo'), quieta ? 0 : s.agudo);
        gl.uniform1fv(p.u('uAct[0]'), act);
        gl.uniform1fv(p.u('uSobre[0]'), sobre);
        gl.uniform1fv(p.u('uTono[0]'), tono);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  }, { inicio: 20, densidadMaxima: 2 });
  if (!control) return null;
  const cambiar = () => { if (quieta) control.ir(control.tiempo()); };
  return {
    elegir(i: number) { s.activo = i; cambiar(); },
    apuntar(i: number) { if (s.sobre !== i) { s.sobre = i; cambiar(); } },
    sonando(si: boolean) { s.suena = si; cambiar(); },
    golpe(capa: string, fuerza: number) {
      if (capa === 'bd') s.grave = Math.min(1, fuerza);
      else if (capa !== 'bajo') s.agudo = Math.max(s.agudo, fuerza * (capa === 'hh' ? 0.4 : 0.9));
    },
  };
}
