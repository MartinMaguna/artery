/**
 * «Chispa de mar»: dibujo de la escena. Capas, de atrás hacia adelante:
 * fondo y organismos lejanos → cuerpo de la persona (si hay cámara) → organismos cercanos → resplandor.
 * Las estelas viven en una textura aparte: solo guardan el movimiento de la persona, así el paisaje no se emborrona.
 */
import { montar, programa, type Control, type GL, type Programa } from '../obra-gl';
import { BORROSO, CHISPAS, CORAL, CUERPO, ESPECIES, ESTELAS, FINAL, FONDO } from './sombras';
import { Campo, COLS, FILAS, PLANO, Vida, type Ser, type Suceso } from './vida';
import { INICIALES, type Valores } from './valores';

/** Lo que entrega la cámara: el video y la silueta (0 a 255, primera fila arriba, sin espejar) */
export interface Persona { video: HTMLVideoElement; mascara: Uint8Array | null; ancho: number; alto: number; nueva: boolean; analizada: boolean }

export interface Chispa {
  control: Control;
  valores: Valores;
  vida: Vida;
  campo: Campo;
  /** Cambia los valores del panel */
  ajustar(v: Valores): void;
  /** Movimiento reducido: todo va mucho más lento y no hay estelas */
  sereno(si: boolean): void;
  persona(p: Persona | null): void;
  /** Cursor, dedo o teclado: posición de 0 a 1 (y hacia arriba) */
  tocar(x: number, y: number): void;
  soltar(): void;
  alSuceder: (s: Suceso | 'presencia') => void;
}
interface Lienzo { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }

const rejilla = (nu: number, nv: number) => {
  const d: number[] = [];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i / nu, b = (i + 1) / nu, c = j / nv, e = (j + 1) / nv;
    d.push(a, c, b, c, b, e, a, c, b, e, a, e);
  }
  return new Float32Array(d);
};

export function crearChispa(nodo: HTMLElement, { densidadMaxima = 1.5, tarjeta = false } = {}): Chispa | null {
  const vida = new Vida();
  const campo = new Campo();
  let quien: Persona | null = null;
  let calma = false;
  const puntero = { x: 0.5, y: 0.5, ax: 0.5, ay: 0.5, vivo: 0, fuerza: 0 };
  const api = { valores: structuredClone(INICIALES), vida, campo, alSuceder: () => {} } as unknown as Chispa;
  vida.alSuceder = (s) => api.alSuceder(s);

  const crear = (gl: GL) => {
    const flota = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    const formato = flota ? gl.RGBA16F : gl.RGBA8, tipo = flota ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const especies = Object.fromEntries(Object.entries(ESPECIES).map(([k, [v, f]]) => [k, programa(gl, v, f)])) as Record<keyof typeof ESPECIES, Programa>;
    const pCoral = programa(gl, ...CORAL), pChispas = programa(gl, ...CHISPAS), pFondo = programa(gl, ...FONDO), pEstelas = programa(gl, ...ESTELAS);
    const pCuerpo = programa(gl, ...CUERPO), pBorroso = programa(gl, ...BORROSO), pFinal = programa(gl, ...FINAL);
    const vacio = gl.createVertexArray();

    // ---------- Mallas con ejemplares ----------
    const conEjemplares = (nu: number, nv: number) => {
      const datos = rejilla(nu, nv);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i + 1, 1); }
      gl.bindVertexArray(null);
      return { vao, buf, n: datos.length / 2 };
    };
    const M = { pez: conEjemplares(26, 14), aleta: conEjemplares(6, 8), campana: conEjemplares(22, 40), cinta: conEjemplares(72, 2), noctiluca: conEjemplares(1, 1), hongo: conEjemplares(14, 26), hoja: conEjemplares(18, 6), ala: conEjemplares(8, 10) };
    const vaoCoral = gl.createVertexArray(), bufCoral = gl.createBuffer();
    gl.bindVertexArray(vaoCoral);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, rejilla(1, 1), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufCoral);
    [[4, 0], [4, 16], [2, 32]].forEach(([n, d], i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, 40, d); gl.vertexAttribDivisor(i + 1, 1); });
    const vaoChispas = gl.createVertexArray(), bufChispas = gl.createBuffer();
    gl.bindVertexArray(vaoChispas);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufChispas);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    gl.bindVertexArray(null);

    // ---------- Texturas ----------
    const textura = () => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const lienzo = (): Lienzo => {
      const l = { fb: gl.createFramebuffer()!, tex: textura(), w: 0, h: 0 };
      gl.bindFramebuffer(gl.FRAMEBUFFER, l.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, l.tex, 0);
      return l;
    };
    const talla = (l: Lienzo, w: number, h: number) => {
      w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
      if (l.w === w && l.h === h) return;
      l.w = w; l.h = h;
      gl.bindTexture(gl.TEXTURE_2D, l.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, formato, w, h, 0, gl.RGBA, tipo, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, l.fb);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    };
    const atras = lienzo(), delante = lienzo(), escena = lienzo(), b1 = lienzo(), b2 = lienzo(), b3 = lienzo();
    let estela = lienzo(), estelaOtra = lienzo();
    // Bordes suaves: se dibuja con varias muestras por píxel y después se resuelve
    const suave = { fb: gl.createFramebuffer()!, rb: gl.createRenderbuffer()!, w: 0, h: 0, muestras: 0 };
    // Dos texturas de video: se muestra el cuadro al que corresponde la silueta, así no quedan corridos
    let tVideo = textura(), tEspera = textura();
    const tMascara = textura();
    for (const t of [tVideo, tEspera]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); }
    gl.bindTexture(gl.TEXTURE_2D, tMascara);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 1, 1, 0, gl.RG, gl.UNSIGNED_BYTE, new Uint8Array([0, 0]));

    let W = 2, H = 2, w = 2, h = 2, densidad = 1, mejorDensidad = 0, antes = -1, T = 0, presente = 0, corales = '';
    let hoy = new Float32Array(0), ayer = new Float32Array(0), rg = new Uint8Array(0);
    const camara = [0, 0];

    function tamanos() {
      const q = 0.45 + 0.55 * Math.min(1, api.valores.renderQuality / 0.75), nw = Math.round(W * densidad * q), nh = Math.round(H * densidad * q);
      if (nw === w && nh === h && suave.w === w) return;
      w = nw; h = nh;
      [atras, delante, escena].forEach((l) => talla(l, w, h));
      const maximo = Math.max(...(gl.getInternalformatParameter(gl.RENDERBUFFER, formato, gl.SAMPLES) as Int32Array ?? [0]), 0);
      suave.muestras = Math.min(4, maximo); suave.w = w; suave.h = h;
      gl.bindRenderbuffer(gl.RENDERBUFFER, suave.rb);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, suave.muestras, formato, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, suave.fb);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, suave.rb);
      const k = Math.min(1, 640 / Math.max(w, h)); // las estelas son difusas: alcanza con poca definición
      talla(estela, w * k, h * k); talla(estelaOtra, w * k, h * k);
      talla(b1, w / 4, h / 4); talla(b2, w / 8, h / 8); talla(b3, w / 20, h / 20);
    }
    const usarTextura = (p: Programa, nombre: string, t: WebGLTexture, i: number) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(nombre), i); };
    const pantalla = (a: Lienzo | null) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a ? a.fb : null); gl.viewport(0, 0, a ? a.w : gl.drawingBufferWidth, a ? a.h : gl.drawingBufferHeight); gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    // ---------- Organismos ----------
    const comunes = (p: Programa) => {
      p.usar();
      gl.uniform1f(p.u('uAspecto'), W / H); gl.uniform1f(p.u('uT'), T); gl.uniform1f(p.u('uLuz'), api.valores.bioluminescence);
      gl.uniform2f(p.u('uCamara'), camara[0], camara[1]);
    };
    function especie(p: Programa, m: (typeof M)[keyof typeof M], lista: Ser[], partes: number[], cambia?: (s: Ser) => Partial<Ser>) {
      if (!lista.length) return;
      const d = new Float32Array(lista.length * 12);
      lista.forEach((o, i) => { const s = cambia ? { ...o, ...cambia(o) } : o; d.set([s.x, s.y, s.z, s.tam, s.dx, s.dy, s.dz, s.fase, s.tono, s.energia, s.semilla, s.extra], i * 12); });
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
      comunes(p);
      gl.uniform2f(p.u('uCorriente'), campo.vx, campo.vy);
      gl.bindVertexArray(m.vao);
      for (const k of partes) { gl.uniform1i(p.u('uK'), k); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, lista.length); }
    }
    const CINTAS = Array.from({ length: 17 }, (_, i) => i);
    let nAtras = 0, nDelante = 0;
    function organismos(cerca: boolean) {
      const en = (s: Ser) => s.z < PLANO === cerca, de = (l: Ser[]) => l.filter(en), a = vida.alebrije && en(vida.alebrije) ? vida.alebrije : null, mas = (l: Ser[], si: boolean | undefined) => (a && si ? [...l, a] : l);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const n = cerca ? nDelante : nAtras;
      if (n) {
        comunes(pCoral);
        gl.bindVertexArray(vaoCoral);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufCoral);
        const base = cerca ? nAtras * 40 : 0;
        [[4, 0], [4, 16], [2, 32]].forEach(([c, d], i) => gl.vertexAttribPointer(i + 1, c, gl.FLOAT, false, 40, base + d));
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n);
      }
      especie(especies.hoja, M.hoja, de(vida.hojas), [0]);
      especie(especies.hongo, M.hongo, de(vida.hongos), [2, 1, 0]);
      if (a?.partes.sombrero) especie(especies.hongo, M.hongo, [a], [1, 0], (s) => ({ tam: s.tam * 0.2, y: s.y + s.tam * 0.02, x: s.x - s.dx * s.tam * 0.05 }));
      const med = de(vida.medusas);
      especie(especies.cinta, M.cinta, med, CINTAS);
      especie(especies.campana, M.campana, med, [1, 0]);
      if (a?.partes.campana) especie(especies.campana, M.campana, [a], [1, 0], (s) => ({ tam: s.tam * 0.24, x: s.x + s.dx * s.tam * 0.2, y: s.y + s.dy * s.tam * 0.2 }));
      if (a?.partes.tentaculos) especie(especies.cinta, M.cinta, [a], [0, 1, 2, 5, 7, 9, 11, 13], (s) => ({ tam: s.tam * 0.3, x: s.x - s.dx * s.tam * 0.38, y: s.y - s.dy * s.tam * 0.38 }));
      const pec = mas(de(vida.peces), true);
      especie(especies.pez, M.pez, pec, [0]);
      especie(especies.aleta, M.aleta, pec, [0, 1, 2]);
      const alas = de(vida.mariposas);
      especie(especies.ala, M.ala, alas, [0, 1, 2]);
      if (a?.partes.alas) especie(especies.ala, M.ala, [a], [0, 1], (s) => ({ tam: s.tam * 0.46, x: s.x + s.dx * s.tam * 0.12, y: s.y + s.tam * 0.05 }));
      especie(especies.noctiluca, M.noctiluca, de(vida.noctilucas), [0]);
      // Plancton: los puntos ya están en el buffer; cada capa dibuja los suyos
      const c = vida.chispas, d = new Float32Array(c.length);
      let k = 0;
      for (let i = 0; i < c.length; i += 6) if (c[i + 2] < PLANO === cerca) { d.set(c.subarray(i, i + 6), k); k += 6; }
      if (k) {
        gl.bindBuffer(gl.ARRAY_BUFFER, bufChispas);
        gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, k), gl.DYNAMIC_DRAW);
        comunes(pChispas);
        gl.uniform1f(pChispas.u('uAlto'), h);
        gl.bindVertexArray(vaoChispas);
        gl.drawArrays(gl.POINTS, 0, k / 6);
      }
      gl.disable(gl.BLEND);
    }
    const resolver = (a: Lienzo) => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, suave.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a.fb);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    };
    function plantar() {
      const clave = `${vida.ramas.length},${vida.ramas[0]?.a[0]}`;
      if (clave === corales) return;
      corales = clave;
      const orden = [...vida.ramas].sort((a, b) => Number(a.a[2] < PLANO) - Number(b.a[2] < PLANO));
      nDelante = orden.filter((r) => r.a[2] < PLANO).length; nAtras = orden.length - nDelante;
      const d = new Float32Array(orden.length * 10);
      orden.forEach((r, i) => d.set([...r.a, ...r.b, r.semilla, r.punta], i * 10));
      gl.bindBuffer(gl.ARRAY_BUFFER, bufCoral);
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    }

    // ---------- La persona ----------
    /** Plano del cuerpo: ocupa todo el alto y conserva las proporciones del video */
    const plano = () => { const v = quien?.video, a = v?.videoWidth ? v.videoWidth / v.videoHeight : 4 / 3, an = a / (W / H); return [(1 - an) / 2, 0, an, 1]; };
    function mirar(dt: number) {
      const p = quien, m = p?.mascara;
      if (p?.analizada) { p.analizada = false; [tVideo, tEspera] = [tEspera, tVideo]; }
      if (p?.nueva && p.video.readyState >= 2) { p.nueva = false; gl.bindTexture(gl.TEXTURE_2D, tEspera); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.video); }
      if (!p || !m) { presente = Math.max(0, presente - dt * 1.2); if (!presente && hoy.length) { hoy = new Float32Array(0); ayer = hoy; } return; }
      const n = p.ancho * p.alto;
      if (hoy.length !== n) { hoy = new Float32Array(n); ayer = new Float32Array(n); rg = new Uint8Array(n * 2); }
      // Suavizado en el tiempo: `hoy` sigue a la máscara y `ayer` la sigue más lento. La diferencia es el movimiento.
      const k = 1 - Math.exp(-dt * 22), k2 = 1 - Math.exp(-dt * 7), [x0, , an] = plano();
      const celda = new Float32Array(COLS * FILAS);
      let area = 0, sx = 0, sy = 0, mas = 0, masx = 0, masy = 0, men = 0, menx = 0, meny = 0;
      for (let i = 0; i < n; i++) {
        const v = m[i] / 255, a = (hoy[i] += (v - hoy[i]) * k), b = (ayer[i] += (a - ayer[i]) * k2), o = (n - 1 - i) * 2; // espejada y con la fila 0 abajo
        rg[o] = a * 255; rg[o + 1] = b * 255;
        if (i & 1) continue;
        const col = i % p.ancho, fila = (i - col) / p.ancho, d = a - b;
        if (a > 0.5) { area++; sx += col; sy += fila; }
        if (Math.abs(d) > 0.12) {
          const x = x0 + (1 - col / p.ancho) * an, y = 1 - fila / p.alto;
          if (d > 0) { mas += d; masx += d * x; masy += d * y; } else { men -= d; menx -= d * x; meny -= d * y; }
          const c = Math.floor(x * COLS), f = Math.floor(y * FILAS);
          if (c >= 0 && c < COLS && f >= 0 && f < FILAS) celda[f * COLS + c] += Math.abs(d);
        }
      }
      const parte = (area * 2) / n;
      presente += ((parte > 0.03 ? 1 : 0) - presente) * Math.min(1, dt * 1.6);
      if (parte > 0.03) {
        const f = Math.min(1, dt * 4);
        campo.cx += (x0 + (1 - sx / area / p.ancho) * an - campo.cx) * f; campo.cy += (1 - sy / area / p.alto - campo.cy) * f;
      }
      // Cada celda que cambió empuja el agua, sin importar si fue una mano o todo el cuerpo
      const porCelda = n / 2 / (COLS * FILAS);
      for (let i = 0; i < celda.length; i++) if (celda[i] > porCelda * 0.03) campo.energia[i] = Math.min(1.5, campo.energia[i] + Math.min(1, (celda[i] / porCelda) * 3) * dt * 3.5);
      if (mas > porCelda && men > porCelda) { campo.vx += (masx / mas - menx / men) * dt * 10; campo.vy += (masy / mas - meny / men) * dt * 10; }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.bindTexture(gl.TEXTURE_2D, tMascara);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, p.ancho, p.alto, 0, gl.RG, gl.UNSIGNED_BYTE, rg);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }

    function simular(dt: number) {
      const v = api.valores, lento = calma ? 0.16 : 1;
      T += dt * lento;
      // Cursor o dedo: empuja según su velocidad
      const dx = puntero.x - puntero.ax, dy = puntero.y - puntero.ay, rapido = Math.hypot(dx * (W / H), dy) / Math.max(dt, 0.008);
      puntero.vivo = Math.max(0, puntero.vivo - dt);
      puntero.fuerza += ((puntero.vivo > 0 ? Math.min(1, rapido * 1.3) : 0) - puntero.fuerza) * Math.min(1, dt * 9);
      if (puntero.vivo > 0 && rapido > 0.02) { campo.sumar(puntero.x, puntero.y, Math.min(1, rapido * 0.8) * dt * 5, 1.5); campo.vx += dx * 1.2; campo.vy += dy * 1.2; }
      campo.vx = Math.max(-0.6, Math.min(0.6, campo.vx)); campo.vy = Math.max(-0.6, Math.min(0.6, campo.vy));
      if (!quien) {
        campo.presencia += ((puntero.vivo > 0 ? 0.8 : 0) - campo.presencia) * Math.min(1, dt);
        campo.cx += (puntero.x - campo.cx) * Math.min(1, dt * 3); campo.cy += (puntero.y - campo.cy) * Math.min(1, dt * 3);
      } else { const antesP = campo.presencia; campo.presencia = presente; if (antesP < 0.5 && presente >= 0.5) api.alSuceder('presencia'); }
      campo.avanzar(dt);
      vida.avanzar(T, dt * lento, v, campo);
      const mx = calma ? 0 : (campo.cx - 0.5) * campo.presencia, my = calma ? 0 : (campo.cy - 0.5) * campo.presencia, k = Math.min(1, dt * 0.8);
      camara[0] += (mx * 0.5 + (calma ? 0 : Math.sin(T * 0.07) * 0.18) - camara[0]) * k; camara[1] += (my * 0.35 + (calma ? 0 : Math.cos(T * 0.05) * 0.1) - camara[1]) * k;
    }

    return {
      medir(ancho: number, alto: number, d: number) {
        W = ancho; H = alto; densidad = d; mejorDensidad = Math.max(mejorDensidad, d);
        tamanos();
      },
      dibujar(t: number) {
        const v = api.valores;
        let dt = antes < 0 ? 0 : Math.max(0, Math.min(0.1, t - antes));
        // Si el equipo no llega, además de menos píxeles hay menos organismos
        vida.poblar(v, W / H, (tarjeta ? 0.55 : 1) * (0.5 + 0.5 * (densidad / mejorDensidad)));
        if (antes < 0) for (let i = 0; i < 160; i++) simular(0.05); // la primera imagen ya es un ecosistema en marcha
        antes = t;
        tamanos(); plantar();
        if (dt) { mirar(dt); simular(dt); }
        const pl = plano();

        // Estelas
        const p = pEstelas; p.usar();
        usarTextura(p, 'uAntes', estela.tex, 0); usarTextura(p, 'uMascara', tMascara, 1);
        gl.uniform2f(p.u('uTam'), estela.w, estela.h); gl.uniform4f(p.u('uPlano'), pl[0], pl[1], pl[2], pl[3]);
        gl.uniform1f(p.u('uT'), T); gl.uniform1f(p.u('uDt'), dt); gl.uniform1f(p.u('uDura'), calma ? 0.12 : 0.12 + v.trailPersistence ** 2 * 3.2);
        gl.uniform1f(p.u('uCuerpo'), calma ? 0 : presente); gl.uniform1f(p.u('uCroma'), v.chromaticDispersion); gl.uniform1f(p.u('uFlujo'), 1);
        gl.uniform4f(p.u('uPuntero'), puntero.x, puntero.y, puntero.x - puntero.ax, puntero.y - puntero.ay); gl.uniform3f(p.u('uGesto'), 0, 0, calma ? 0 : puntero.fuerza);
        pantalla(estelaOtra);
        [estela, estelaOtra] = [estelaOtra, estela];
        puntero.ax = puntero.x; puntero.ay = puntero.y;

        // Atrás
        gl.bindFramebuffer(gl.FRAMEBUFFER, suave.fb); gl.viewport(0, 0, w, h);
        pFondo.usar();
        gl.uniform2f(pFondo.u('uTam'), w, h); gl.uniform1f(pFondo.u('uT'), T); gl.uniform2f(pFondo.u('uFoco'), (campo.cx - 0.5) * (W / H), campo.cy - 0.5); gl.uniform1f(pFondo.u('uPresencia'), campo.presencia);
        gl.bindVertexArray(vacio); gl.drawArrays(gl.TRIANGLES, 0, 3);
        organismos(false);
        resolver(atras);
        // Delante
        gl.bindFramebuffer(gl.FRAMEBUFFER, suave.fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        organismos(true);
        resolver(delante);

        // Cuerpo y suma de capas
        const c = pCuerpo; c.usar();
        usarTextura(c, 'uFondo', atras.tex, 0); usarTextura(c, 'uVideo', tVideo, 1); usarTextura(c, 'uMascara', tMascara, 2); usarTextura(c, 'uEstela', estela.tex, 3); usarTextura(c, 'uDelante', delante.tex, 4);
        gl.uniform2f(c.u('uTam'), w, h); gl.uniform4f(c.u('uPlano'), pl[0], pl[1], pl[2], pl[3]);
        gl.uniform1f(c.u('uT'), T); gl.uniform1f(c.u('uCuerpo'), presente); gl.uniform1f(c.u('uTransparencia'), v.transparency); gl.uniform1f(c.u('uCroma'), v.chromaticDispersion);
        gl.uniform1f(c.u('uLuz'), v.bioluminescence); gl.uniform1f(c.u('uMov'), campo.pulso);
        pantalla(escena);

        // Resplandor en tres tamaños
        const b = pBorroso; b.usar();
        let de = escena;
        for (const [a, corte] of [[b1, 0.12], [b2, 0], [b3, 0]] as const) {
          usarTextura(b, 'uDe', de.tex, 0);
          gl.uniform2f(b.u('uPaso'), 1 / a.w, 1 / a.h); gl.uniform1f(b.u('uCorte'), corte || -1);
          pantalla(a);
          de = a;
        }
        const f = pFinal; f.usar();
        usarTextura(f, 'uEscena', escena.tex, 0); usarTextura(f, 'uB1', b1.tex, 1); usarTextura(f, 'uB2', b2.tex, 2); usarTextura(f, 'uB3', b3.tex, 3);
        gl.uniform2f(f.u('uTam'), gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform1f(f.u('uLuz'), v.bioluminescence);
        pantalla(null);
      },
    };
  };

  const control = montar(nodo, crear, { densidadMaxima, calidadMinima: 0.45 });
  if (!control) return null;
  return Object.assign(api, {
    control,
    ajustar(v: Valores) { api.valores = structuredClone(v); },
    sereno(si: boolean) { calma = si; },
    persona(p: Persona | null) { quien = p; if (!p) campo.quieta = 0; },
    tocar(x: number, y: number) { if (!puntero.vivo) { puntero.ax = x; puntero.ay = y; } puntero.x = x; puntero.y = y; puntero.vivo = 12; },
    soltar() { puntero.vivo = 0; },
  });
}
