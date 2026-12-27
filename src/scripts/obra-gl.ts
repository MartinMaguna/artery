/**
 * Base común de las obras en WebGL 2 del sitio (Cartografías mutantes, Discos que laten): lienzo, tamaño,
 * ciclo de dibujo y utilidades de sombreadores. Sin librerías.
 *
 * - Dibuja con requestAnimationFrame y se detiene fuera de pantalla o con la pestaña oculta.
 * - Limita la densidad de píxeles y la baja sola si el equipo no llega a dibujar fluido.
 * - Se registra en window.ArteriaObras (public/js/obras.js): la pausa es la misma que la de las obras p5.
 * - Con movimiento reducido muestra una imagen quieta.
 */
export type GL = WebGL2RenderingContext;

export interface Obra {
  /** Se llama al empezar y cada vez que cambia el tamaño (px de CSS y densidad de dibujo) */
  medir(ancho: number, alto: number, densidad: number): void;
  /** Dibuja el instante `t`, en segundos */
  dibujar(t: number): void;
}

export interface Opciones {
  /** Segundo en el que empieza la obra */
  inicio?: number;
  /** Tope de píxeles del dispositivo por píxel de CSS */
  densidadMaxima?: number;
  /** Hasta cuánto puede bajar la calidad si el equipo no llega (de 0 a 1) */
  calidadMinima?: number;
}

export interface Control {
  /** Lleva la obra a un segundo y lo dibuja (para probar y para capturas) */
  ir(segundo: number): void;
  tiempo(): number;
  /** Arranca o detiene el dibujo (por ejemplo, cuando la persona entra a una obra que estaba quieta) */
  correr(si: boolean): void;
  liberar(): void;
}

/** Monta una obra en `nodo`. Devuelve null si el navegador no tiene WebGL 2. */
export function montar(nodo: HTMLElement, crear: (gl: GL) => Obra, { inicio = 0, densidadMaxima = 1.75, calidadMinima = 0.5 }: Opciones = {}): Control | null {
  const lienzo = document.createElement('canvas');
  lienzo.setAttribute('aria-hidden', 'true');
  lienzo.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl) return null;

  let obra = crear(gl);
  nodo.append(lienzo);

  const quieta = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = inicio;
  let corriendo = !quieta;
  let visible = true;
  let perdida = false;
  let cuadro = 0;
  let anterior = 0;
  let calidad = 1;
  let lentos = 0;
  let arranque = 30;
  let contados = 0;
  let acumulado = 0;

  function medir() {
    const ancho = nodo.clientWidth;
    const alto = nodo.clientHeight;
    if (!ancho || !alto || perdida) return;
    const densidad = Math.min(densidadMaxima, window.devicePixelRatio || 1) * calidad;
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(alto * densidad);
    obra.medir(ancho, alto, densidad);
    obra.dibujar(t);
  }

  // Si en promedio no llega a unos 35 cuadros por segundo, dibuja con menos píxeles
  function vigilar(ms: number) {
    if (ms > 800 || --arranque > 0) return; // pestaña frenada por el navegador, o la obra recién arranca
    lentos = ms > 250 ? lentos + 1 : 0;
    if (ms <= 250) { acumulado += ms; contados++; }
    if (contados < 40 && lentos < 4) return;
    const lenta = lentos >= 4 || acumulado / contados > 28;
    contados = acumulado = lentos = 0;
    if (lenta && calidad > calidadMinima) {
      calidad = Math.max(calidadMinima, calidad * 0.8);
      medir();
    }
  }

  function paso(ahora: number) {
    cuadro = 0;
    const ms = anterior ? ahora - anterior : 16;
    anterior = ahora;
    vigilar(ms);
    t += Math.min(ms, 100) / 1000;
    obra.dibujar(t);
    pedir();
  }
  function pedir() {
    if (!cuadro && corriendo && visible && !perdida && !document.hidden) cuadro = requestAnimationFrame(paso);
  }
  function frenar() {
    cancelAnimationFrame(cuadro);
    cuadro = anterior = 0;
  }

  const tamano = new ResizeObserver(medir);
  tamano.observe(nodo);
  const vista = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? pedir() : frenar();
  });
  vista.observe(nodo);
  const pestana = () => (document.hidden ? frenar() : pedir());
  document.addEventListener('visibilitychange', pestana);
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdida = true; frenar(); });
  lienzo.addEventListener('webglcontextrestored', () => { perdida = false; obra = crear(gl); medir(); pedir(); });

  const instancia = {
    loop() { corriendo = true; pedir(); },
    noLoop() { corriendo = false; frenar(); },
    redraw() { t += 1 / 60; obra.dibujar(t); },
  };
  (window as unknown as { ArteriaObras?: { instancias: unknown[] } }).ArteriaObras?.instancias.push(instancia);
  medir();
  pedir();

  return {
    ir(segundo) { t = segundo; obra.dibujar(t); },
    tiempo: () => t,
    correr(si) { corriendo = si; si ? pedir() : frenar(); },
    liberar() {
      frenar();
      tamano.disconnect();
      vista.disconnect();
      document.removeEventListener('visibilitychange', pestana);
      gl.getExtension('WEBGL_lose_context')?.loseContext(); // suelta buffers, texturas y programas
      lienzo.remove();
    },
  };
}

export interface Programa {
  usar(): void;
  /** Ubicación de un uniform */
  u(nombre: string): WebGLUniformLocation | null;
}

export function programa(gl: GL, vertices: string, fragmentos: string, atributos: string[] = []): Programa {
  const p = gl.createProgram()!;
  for (const [tipo, fuente] of [[gl.VERTEX_SHADER, vertices], [gl.FRAGMENT_SHADER, fragmentos]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\n${fuente}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'Sombreador inválido');
    gl.attachShader(p, s);
  }
  atributos.forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'Programa inválido');
  const lugares = new Map<string, WebGLUniformLocation | null>();
  return {
    usar: () => gl.useProgram(p),
    u(nombre) {
      if (!lugares.has(nombre)) lugares.set(nombre, gl.getUniformLocation(p, nombre));
      return lugares.get(nombre)!;
    },
  };
}

/** Buffer con atributos intercalados: `tamanos` son los componentes de cada atributo, en orden de ubicación. */
export function malla(gl: GL, datos: Float32Array, tamanos: number[]) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
  const total = tamanos.reduce((a, b) => a + b, 0);
  let corrimiento = 0;
  tamanos.forEach((n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, total * 4, corrimiento * 4);
    corrimiento += n;
  });
  gl.bindVertexArray(null);
  const cantidad = datos.length / total;
  return (modo: number) => {
    gl.bindVertexArray(vao);
    gl.drawArrays(modo, 0, cantidad);
  };
}

/** Triángulo que cubre toda la pantalla, sin buffers */
export const PANTALLA = /* glsl */ `
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Azar y ruido coherente, iguales en todos los sombreadores */
export const RUIDO = /* glsl */ `
float azar(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 azar2(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
// Ruido de gradiente, entre -1 y 1 aproximadamente
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(azar2(i) * 2.0 - 1.0, f);
  float b = dot(azar2(i + vec2(1, 0)) * 2.0 - 1.0, f - vec2(1, 0));
  float c = dot(azar2(i + vec2(0, 1)) * 2.0 - 1.0, f - vec2(0, 1));
  float d = dot(azar2(i + vec2(1, 1)) * 2.0 - 1.0, f - vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 1.4;
}`;

/** Azar repetible (mulberry32): la misma semilla da siempre la misma obra */
export function sorteo(semilla: number) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let x = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
