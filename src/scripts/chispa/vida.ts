/**
 * «Chispa de mar»: los organismos. Cada especie es un grupo de agentes con reglas propias; no sabe nada de cómo se dibuja.
 * El espacio va de z = 2 (casi tocando la pantalla) a z = 14 (lejos). El cuerpo de la persona está en z = PLANO:
 * lo que está más cerca pasa por delante de él, y lo demás por detrás. A una profundidad z se ve de -z/2 a z/2 en alto.
 */
import { sorteo } from '../obra-gl';
import type { Valores } from './valores';

export const PLANO = 6;
export type Suceso = 'dispersion' | 'actividad' | 'quietud' | 'alebrije' | 'mariposa';

/** Campo de influencia: una grilla sobre la pantalla con cuánto se movió la persona en cada zona, y hacia dónde */
export const COLS = 24, FILAS = 14;
export class Campo {
  energia = new Float32Array(COLS * FILAS);
  vx = 0; vy = 0;
  /** Presencia (0 a 1), centro (0 a 1 en pantalla) y cuánto hace que está quieta, en segundos */
  presencia = 0; cx = 0.5; cy = 0.5; quieta = 0;
  /** Actividad general, suavizada */
  pulso = 0;
  private otra = new Float32Array(COLS * FILAS);

  sumar(x: number, y: number, fuerza: number, radio = 1.6) {
    const gx = x * COLS - 0.5, gy = y * FILAS - 0.5, r = Math.ceil(radio * 2);
    for (let j = Math.max(0, Math.floor(gy) - r); j <= Math.min(FILAS - 1, gy + r); j++)
      for (let i = Math.max(0, Math.floor(gx) - r); i <= Math.min(COLS - 1, gx + r); i++) {
        const d = ((i - gx) ** 2 + (j - gy) ** 2) / (radio * radio);
        this.energia[j * COLS + i] = Math.min(1.5, this.energia[j * COLS + i] + fuerza * Math.exp(-d));
      }
  }
  /** La perturbación se propaga a las celdas de al lado y se apaga */
  avanzar(dt: number) {
    const e = this.energia, o = this.otra, k = Math.min(0.2, dt * 5), baja = Math.exp(-dt * 0.9);
    let suma = 0;
    for (let j = 0; j < FILAS; j++) for (let i = 0; i < COLS; i++) {
      const n = j * COLS + i, c = e[n];
      const v = (i ? e[n - 1] : c) + (i < COLS - 1 ? e[n + 1] : c) + (j ? e[n - COLS] : c) + (j < FILAS - 1 ? e[n + COLS] : c);
      o[n] = (c + (v - 4 * c) * k) * baja;
      suma += o[n];
    }
    this.energia = o; this.otra = e;
    const media = Math.min(1, (suma / e.length) * 6);
    this.pulso += (media - this.pulso) * Math.min(1, dt * 1.5);
    this.vx *= Math.exp(-dt * 1.4); this.vy *= Math.exp(-dt * 1.4);
    this.quieta = this.presencia > 0.3 && media < 0.1 ? this.quieta + dt : 0;
  }
  /** Energía en un punto de la pantalla y hacia dónde crece */
  leer(x: number, y: number): [number, number, number] {
    const i = Math.max(1, Math.min(COLS - 2, Math.floor(x * COLS))), j = Math.max(1, Math.min(FILAS - 2, Math.floor(y * FILAS))), n = j * COLS + i, e = this.energia;
    return [e[n], (e[n + 1] - e[n - 1]) / 2, (e[n + COLS] - e[n - COLS]) / 2];
  }
}

export interface Ser {
  x: number; y: number; z: number; tam: number;
  dx: number; dy: number; dz: number; fase: number;
  tono: number; energia: number; semilla: number; extra: number;
  vx: number; vy: number; vz: number;
}
interface Alebrije extends Ser { partes: { alas: boolean; tentaculos: boolean; campana: boolean; sombrero: boolean }; edad: number; dura: number }
export type Rama = { a: [number, number, number, number]; b: [number, number, number, number]; semilla: number; punta: number };

const TAU = Math.PI * 2;
/** Corriente: campo suave que cambia con el tiempo, hecho de ondas que no se repiten juntas */
export function corriente(x: number, y: number, z: number, t: number): [number, number] {
  return [
    Math.sin(y * 0.7 + t * 0.11 + z) + 0.6 * Math.sin(x * 0.43 - t * 0.17 + y * 1.1),
    Math.cos(x * 0.6 - t * 0.13 + z * 0.7) + 0.6 * Math.sin(y * 0.51 + t * 0.19 + x * 0.9),
  ];
}

export class Vida {
  peces: Ser[] = []; medusas: Ser[] = []; noctilucas: Ser[] = []; hongos: Ser[] = []; hojas: Ser[] = []; mariposas: Ser[] = [];
  alebrije: Alebrije | null = null;
  ramas: Rama[] = [];
  chispas = new Float32Array(0); // x, y, z, tamaño, brillo, tono
  private vel = new Float32Array(0);
  private vidaChispa = new Float32Array(0);
  private asp = 1.6;
  private r = sorteo(20261227);
  private proximo = 38;
  private armada = '';
  alSuceder: (s: Suceso) => void = () => {};

  private ser(z: number, tam: number, tono: number): Ser {
    const r = this.r, an = r() * TAU;
    return { x: (r() - 0.5) * z * this.asp, y: (r() - 0.5) * z, z, tam, dx: Math.cos(an), dy: 0, dz: Math.sin(an) * 0.3, fase: r() * TAU, tono, energia: 0, semilla: r(), extra: 0.2, vx: Math.cos(an) * 0.3, vy: 0, vz: 0 };
  }
  private ajustar(lista: Ser[], n: number, crear: (i: number) => Ser) {
    while (lista.length < n) lista.push(crear(lista.length));
    lista.length = n;
  }

  /** Cantidades según la densidad elegida, el ancho y lo que aguante el equipo. Lo que ya vive no se reinicia. */
  poblar(v: Valores, aspecto: number, aguante: number) {
    const clave = [JSON.stringify(v.species), v.organismDensity, aspecto.toFixed(2), aguante.toFixed(2)].join();
    if (clave === this.armada) return;
    this.armada = clave;
    this.asp = aspecto;
    const r = this.r, e = v.species, d = (v.organismDensity / 0.45) * aguante * (0.45 + 0.55 * Math.min(1, aspecto / 1.5));
    const n = (base: number, k: number) => Math.round(base * d * k), plantados = (base: number, k: number) => Math.round((base * d * k) / aguante);
    this.ajustar(this.peces, n(40, e.fish), (i) => this.ser(3.6 + r() * 9, 0.6 + r() * 0.65, 0.02 + (i % 3) * 0.13 + r() * 0.1 + (r() < 0.25 ? 0.5 : 0)));
    this.ajustar(this.medusas, n(6, e.jellyfish), (i) => {
      const s = this.ser([7.4, 4.6, 10, 12, 8.6, 11][i % 6] + r() * 0.6, 0.62 + r() * 0.4, 0.42 + r() * 0.25);
      const lado = i % 2 ? -1 : 1;
      s.x = lado * (0.24 + r() * 0.2) * s.z * this.asp; s.y = (r() * 0.5 - 0.05) * s.z; s.dx = lado * -0.25; s.dy = 1; s.dz = 0.2;
      return s;
    });
    this.ajustar(this.noctilucas, n(26, e.noctiluca), () => this.ser(3 + r() * 9, 0.1 + r() ** 2 * 0.24, r() * 0.5));
    this.ajustar(this.mariposas, n(5, e.butterfly), () => this.ser(4.4 + r() * 5, 0.36 + r() * 0.26, 0.3 + r() * 0.4));
    // Lo que está plantado sale siempre de la misma semilla: si cambia el tamaño, sigue en su lugar
    const flora = sorteo(1968), vivo = this.r;
    this.r = flora;
    const suelo = (z: number, borde: number) => {
      const lado = flora() < 0.5 ? -1 : 1;
      return [lado * (borde + (1.04 - borde) * flora()) * z * 0.5 * this.asp, -z * 0.5];
    };
    this.hongos = []; this.hojas = []; this.ramas = [];
    for (let c = 0; c < plantados(7, e.mushroom); c++) {
      const z = c % 3 === 0 ? 4 + flora() : 6.4 + flora() * 5, [x, y] = suelo(z, z > 8 ? 0.2 : 0.62), base = 0.17 + flora() * 0.17;
      for (let k = 0; k < 2 + Math.floor(flora() * 3); k++) {
        const s = this.ser(z + flora() * 0.5, base * (0.5 + flora() * 0.7), 0.0 + flora() * 0.2);
        s.x = x + (flora() - 0.5) * base * 9; s.y = y + base * (0.2 + flora() * 0.9); s.extra = flora();
        this.hongos.push(s);
      }
    }
    for (let k = 0; k < plantados(9, e.plants); k++) {
      const z = k % 3 === 0 ? 3.8 + flora() : 6.3 + flora() * 4, [x, y] = suelo(z, 0.68), s = this.ser(z, 0.62 + flora() * 0.62, flora() * 0.35);
      s.x = x; s.y = y - 0.05;
      const an = Math.PI / 2 + (x > 0 ? 1 : -1) * (0.15 + flora() * 0.6);
      s.dx = Math.cos(an); s.dy = Math.sin(an); s.dz = 0;
      this.hojas.push(s);
    }
    for (let k = 0; k < plantados(9, e.plants); k++) {
      const z = k % 4 === 0 ? 4.2 + flora() : 6.5 + flora() * 5, [x, y] = suelo(z, z > 9 ? 0.3 : 0.72);
      this.coral([x, y - 0.1, z], 0.085 + flora() * 0.05, (x > 0 ? 1 : -1) * 0.2 * flora());
    }
    this.r = vivo;
    const m = Math.round(620 * d * Math.max(0.3, e.noctiluca));
    if (m * 6 !== this.chispas.length) {
      this.chispas = new Float32Array(m * 6); this.vel = new Float32Array(m * 2); this.vidaChispa = new Float32Array(m);
      for (let i = 0; i < m; i++) this.nacer(i, false);
    }
  }

  /** Coral: sistema L con azar. X crece, F avanza, + y - giran, [ ] abren y cierran una rama. */
  private coral(base: [number, number, number], paso: number, inclina: number) {
    const r = this.r;
    let texto = 'X';
    for (let i = 0; i < 5; i++) texto = texto.replace(/[XF]/g, (c) => {
      if (c === 'F') return r() < 0.3 ? 'FF' : 'F';
      const q = r();
      return q < 0.42 ? 'F[+X][-X]' : q < 0.72 ? 'F[+X]F[-X]X' : q < 0.9 ? 'F[-X]FX' : 'FF[+X]-X';
    });
    const pila: [number, number, number, number, number][] = [], semilla = r();
    let [x, y, z] = base, an = Math.PI / 2 - inclina, g = paso * 0.36, nivel = 0;
    for (let i = 0; i < texto.length && this.ramas.length < 5200; i++) {
      const c = texto[i];
      if (c === 'F') {
        const l = paso * (0.8 + r() * 0.6), x2 = x + Math.cos(an) * l, y2 = y + Math.sin(an) * l, z2 = z + (r() - 0.5) * paso, g2 = g * 0.94, fin = texto[i + 1] === ']' || texto[i + 1] === 'X';
        this.ramas.push({ a: [x, y, z, g], b: [x2, y2, z2, g2], semilla, punta: Math.min(1, nivel / 5 + (fin ? 0.25 : 0)) });
        x = x2; y = y2; z = z2; g = g2; an += (r() - 0.5) * 0.28;
      } else if (c === '+') an += 0.34 + r() * 0.3;
      else if (c === '-') an -= 0.34 + r() * 0.3;
      else if (c === '[') { pila.push([x, y, z, an, g]); g = Math.max(paso * 0.075, g * 0.74); nivel++; }
      else if (c === ']') { [x, y, z, an, g] = pila.pop()!; nivel--; }
    }
  }

  /** Una chispa nueva: plancton en el agua, o una espora que sale de un hongo */
  private nacer(i: number, espora: boolean) {
    const r = this.r, c = this.chispas, k = i * 6, h = espora && this.hongos.length ? this.hongos[Math.floor(r() * this.hongos.length)] : null;
    const z = h ? h.z : 2.6 + r() ** 1.4 * 10;
    c[k] = h ? h.x + (r() - 0.5) * h.tam * 1.6 : (r() - 0.5) * z * this.asp;
    c[k + 1] = h ? h.y + h.tam * 0.9 : (r() - 0.5) * z;
    c[k + 2] = z;
    c[k + 3] = h ? 0.03 : 0.022 + r() ** 5 * 0.07;
    c[k + 4] = 0; c[k + 5] = h ? 0.05 : r();
    this.vel[i * 2] = 0; this.vel[i * 2 + 1] = h ? 0.12 : 0;
    this.vidaChispa[i] = espora ? 9 + r() * 8 : 8 + r() * 30;
  }

  private pantalla(s: { x: number; y: number; z: number }): [number, number] { return [0.5 + s.x / (s.z * this.asp), 0.5 + s.y / s.z]; }
  /** Rumbo que gira de a poco hacia donde va */
  private orientar(s: Ser, dt: number, rapidez: number) {
    const l = Math.hypot(s.vx, s.vy, s.vz) || 1, k = Math.min(1, dt * rapidez);
    s.dx += (s.vx / l - s.dx) * k; s.dy += (s.vy / l - s.dy) * k; s.dz += (s.vz / l - s.dz) * k;
    const m = Math.hypot(s.dx, s.dy, s.dz);
    if (m < 0.05) { s.dz = 1; } else { s.dx /= m; s.dy /= m; s.dz /= m; }
  }

  avanzar(t: number, dt: number, v: Valores, campo: Campo) {
    const ritmo = 0.35 + v.organismSpeed * 2.6, influye = v.bodyInfluence / 0.6, asp = this.asp;
    // Donde está la persona, en el plano del cuerpo
    const px = (campo.cx - 0.5) * asp, py = campo.cy - 0.5, calma = campo.presencia * Math.min(1, Math.max(0, campo.quieta - 2) / 6) * influye;
    this.cardumen(t, dt, ritmo, influye, calma, px, py, campo);

    for (const m of this.medusas) {
      const [sx, sy] = this.pantalla(m), [e, gx, gy] = campo.leer(sx, sy), [cx, cy] = corriente(m.x * 0.3, m.y * 0.3, m.semilla * 9, t * 0.5);
      const golpe = Math.max(0, Math.cos(t * 1.25 + m.fase)); // avanza cuando la campana se contrae
      const casa = 0.32 * m.z * asp * (m.x > 0 ? 1 : -1);
      m.vx += (cx * 0.05 + (casa - m.x) * 0.012 + campo.vx * e * 0.5 * influye - gx * 0.5 * influye) * dt * ritmo;
      m.vy += (cy * 0.05 + golpe * 0.09 - 0.028 - m.y * 0.008 + campo.vy * e * 0.4 * influye - gy * 0.5 * influye) * dt * ritmo;
      m.vx *= Math.exp(-dt * 0.5); m.vy *= Math.exp(-dt * 0.5);
      m.x += m.vx * dt * ritmo; m.y += m.vy * dt * ritmo;
      if (m.y > m.z * 0.72) { m.y = -m.z * 0.8; m.x = casa * (0.6 + this.r() * 0.7); } // sale por arriba y vuelve de abajo, fuera de cuadro
      m.energia += (Math.min(1, e * influye + calma * 0.25) - m.energia) * dt * 1.1;
      m.extra += (0.15 + e * 1.6 * influye - m.extra) * dt * 1.2;
      const k = dt * 0.35; // se inclina hacia donde deriva
      m.dx += (Math.max(-0.6, Math.min(0.6, m.vx * 3 + Math.sin(t * 0.13 + m.fase) * 0.35)) - m.dx) * k; m.dy += (1 - m.dy) * k; m.dz += (0.28 - m.dz) * k;
    }

    for (const s of this.noctilucas) {
      const [sx, sy] = this.pantalla(s), [e, gx, gy] = campo.leer(sx, sy), [cx, cy] = corriente(s.x * 0.5, s.y * 0.5, s.semilla * 20, t * 0.6);
      s.vx += (cx * 0.035 + (campo.vx * e * 1.6 - gx * 0.8) * influye) * dt; s.vy += (cy * 0.035 + (campo.vy * e * 1.6 - gy * 0.8) * influye) * dt;
      s.vx *= Math.exp(-dt * 0.6); s.vy *= Math.exp(-dt * 0.6);
      s.x += s.vx * dt * ritmo; s.y += s.vy * dt * ritmo;
      this.envolver(s, 0.6);
      // Se enciende rápido y se apaga lento, sin parpadear
      const meta = Math.min(1, e * 1.5 * influye + 0.12 * Math.max(0, Math.sin(t * 0.3 + s.fase * 3)));
      s.energia += (meta - s.energia) * Math.min(1, dt * (meta > s.energia ? 2.2 : 0.45));
    }

    // Mariposas: van hacia lo que brilla
    for (const s of this.mariposas) {
      const [sx, sy] = this.pantalla(s), [e, gx, gy] = campo.leer(sx, sy);
      let bx = 0, by = 0, mejor = 0.06;
      for (const q of this.noctilucas) { const w = q.energia / (1 + (q.x - s.x) ** 2 + (q.y - s.y) ** 2); if (w > mejor) { mejor = w; bx = q.x - s.x; by = q.y - s.y; } }
      if (calma > 0.2) { bx = px * s.z - s.x; by = (py + 0.18) * s.z - s.y; if (Math.hypot(bx, by) < 0.8 && s.extra < 1) { s.extra = 1; this.alSuceder('mariposa'); } } else s.extra = 0;
      const w = t * 0.9 + s.fase;
      s.vx += (Math.sin(w * 0.7) * 0.5 + Math.sin(w * 1.9) * 0.4 + bx * 0.16 - gx * 3 * influye - (Math.abs(s.x) > s.z * asp * 0.42 ? s.x * 0.12 : 0)) * dt;
      s.vy += (Math.sin(w * 2.3) * 0.7 + Math.cos(w * 0.6) * 0.35 + by * 0.16 - gy * 3 * influye - (Math.abs(s.y) > s.z * 0.36 ? s.y * 0.2 : 0)) * dt;
      s.vz += (Math.sin(w * 0.31) * 0.25 + (6 - s.z) * 0.03) * dt;
      const f = Math.exp(-dt * 0.8); s.vx *= f; s.vy *= f; s.vz *= f;
      s.x += s.vx * dt * ritmo; s.y += s.vy * dt * ritmo; s.z = Math.max(3.4, Math.min(11, s.z + s.vz * dt * ritmo));
      s.energia += (Math.min(1, e * influye + calma * 0.4) - s.energia) * dt * 1.2;
      this.orientar(s, dt, 0.9);
    }
    for (const lista of [this.hongos, this.hojas]) for (const s of lista) {
      const [e] = campo.leer(...this.pantalla({ x: s.x, y: s.y + s.tam, z: s.z }));
      s.energia += (Math.min(1, e * influye + calma * 0.3) - s.energia) * dt * 0.8;
    }
    this.plancton(t, dt, ritmo, influye, campo);
    this.hibridos(t, dt, ritmo, v, campo);

    if (campo.pulso > 0.32) this.alSuceder('actividad');
    else if (campo.pulso > 0.12) this.alSuceder('dispersion');
    if (campo.quieta > 9) this.alSuceder('quietud');
  }

  private envolver(s: Ser, margen: number) {
    const hx = s.z * 0.5 * this.asp + margen, hy = s.z * 0.5 + margen;
    if (s.x > hx) s.x = -hx; else if (s.x < -hx) s.x = hx;
    if (s.y > hy) s.y = -hy; else if (s.y < -hy) s.y = hy;
  }

  /** Boids: separación, alineación y cohesión. El movimiento los asusta; la quietud los acerca. */
  private cardumen(t: number, dt: number, ritmo: number, influye: number, calma: number, px: number, py: number, campo: Campo) {
    const p = this.peces;
    for (const a of p) {
      let ax = 0, ay = 0, az = 0, mx = 0, my = 0, mz = 0, cx = 0, cy = 0, cz = 0, n = 0;
      for (const b of p) {
        if (a === b) continue;
        const dx = b.x - a.x, dy = b.y - a.y, dz = (b.z - a.z) * 0.8, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > 5.8) continue;
        n++; mx += b.vx; my += b.vy; mz += b.vz; cx += dx; cy += dy; cz += dz;
        if (d2 < 1.3) { const k = 0.4 / (d2 + 0.08); ax -= dx * k; ay -= dy * k; az -= dz * k; }
      }
      const [sx, sy] = this.pantalla(a), [e, gx, gy] = campo.leer(sx, sy), susto = Math.min(1, e * 1.4 * influye);
      const [ox, oy] = corriente(a.x * 0.35, a.y * 0.35, a.semilla * 1.5, t * 0.8);
      if (n) { const u = 1 - susto; ax += ((mx / n - a.vx) * 0.7 + (cx / n) * 0.2) * u; ay += ((my / n - a.vy) * 0.7 + (cy / n) * 0.2) * u; az += ((mz / n - a.vz) * 0.5 + (cz / n) * 0.12) * u; }
      ax += ox * 0.16 - gx * 16 * influye; ay += oy * 0.09 - gy * 13 * influye; az += (a.z < 3.4 ? 0.6 : a.z > 12.5 ? -0.6 : 0) + Math.sin(t * 0.21 + a.fase) * 0.05;
      if (calma) { // rodean a la persona sin tocarla
        const dx = px * a.z - a.x, dy = py * a.z - a.y, d = Math.hypot(dx, dy) || 1, k = calma * 0.42 * Math.max(-1, Math.min(1, (d - a.z * 0.24) / 1.5));
        ax += (dx / d) * k - (dy / d) * calma * 0.12; ay += (dy / d) * k + (dx / d) * calma * 0.12;
      }
      const hx = a.z * 0.5 * this.asp + 0.9, hy = a.z * 0.44;
      if (a.x > hx) ax -= 1.2; else if (a.x < -hx) ax += 1.2;
      if (a.y > hy) ay -= 0.9; else if (a.y < -hy) ay += 0.9;
      a.vx += ax * dt; a.vy += ay * dt - a.vy * dt * 0.35; a.vz += az * dt - a.vz * dt * 0.4;
      const v = Math.hypot(a.vx, a.vy, a.vz) || 1, tope = 0.55 + susto * 1.5, minimo = 0.3, q = v > tope ? 1 + (tope / v - 1) * Math.min(1, dt * 2.5) : v < minimo ? 1 + dt : 1;
      a.vx *= q; a.vy *= q; a.vz *= q;
      a.x += a.vx * dt * ritmo; a.y += a.vy * dt * ritmo; a.z = Math.max(2.8, Math.min(13.5, a.z + a.vz * dt * ritmo));
      a.energia += (Math.min(1, susto + calma * 0.25) - a.energia) * Math.min(1, dt * (susto > a.energia ? 2 : 0.7));
      this.orientar(a, dt, 2.2);
    }
  }

  private plancton(t: number, dt: number, ritmo: number, influye: number, campo: Campo) {
    const c = this.chispas, w = this.vel, u = this.vidaChispa;
    for (let i = 0, n = u.length; i < n; i++) {
      const k = i * 6, z = c[k + 2], sx = 0.5 + c[k] / (z * this.asp), sy = 0.5 + c[k + 1] / z;
      u[i] -= dt;
      if (u[i] <= 0) { this.nacer(i, this.r() < 0.3); continue; }
      const [e, gx, gy] = campo.leer(sx, sy), [ox, oy] = corriente(c[k] * 0.6, c[k + 1] * 0.6, z * 0.4, t);
      w[i * 2] += (ox * 0.05 + (campo.vx * e * 4 - gx * 2.4) * influye - w[i * 2] * 0.7) * dt;
      w[i * 2 + 1] += (oy * 0.045 + 0.006 + (campo.vy * e * 4 - gy * 2.4) * influye - w[i * 2 + 1] * 0.7) * dt;
      c[k] += w[i * 2] * dt * ritmo; c[k + 1] += w[i * 2 + 1] * dt * ritmo;
      const meta = (0.28 + 0.22 * Math.sin(t * 0.5 + i * 2.4) + Math.min(1, e * 1.6 * influye)) * Math.min(1, u[i] / 2.5);
      c[k + 4] += (meta - c[k + 4]) * Math.min(1, dt * 1.6);
    }
  }

  /** Alebrijes: cada tanto cruza uno, hecho con partes de las demás especies. Nunca dos iguales seguidos. */
  private hibridos(t: number, dt: number, ritmo: number, v: Valores, campo: Campo) {
    const r = this.r;
    if (!this.alebrije) {
      this.proximo -= dt * v.species.alebrije * (1 + campo.pulso * 1.5);
      if (this.proximo > 0) return;
      const s = this.ser(5 + r() * 3.4, 1.5 + r() * 0.5, r()), lado = r() < 0.5 ? -1 : 1, q = Math.floor(r() * 4);
      s.x = -lado * (s.z * 0.5 * this.asp + 2.2); s.y = (r() - 0.35) * s.z * 0.4; s.vx = lado * 0.42; s.dx = lado; s.dy = s.dz = 0; s.extra = 0.4;
      this.alebrije = { ...s, edad: 0, dura: 0, partes: { alas: q !== 1, tentaculos: q !== 0, campana: q === 2, sombrero: q === 3 || q === 1 } };
      this.proximo = 60 + r() * 70;
      return;
    }
    const a = this.alebrije, antes = a.edad;
    a.edad += dt;
    a.vy += (Math.sin(t * 0.5 + a.fase) * 0.12 - a.y * 0.02 - a.vy * 0.4) * dt;
    a.x += a.vx * dt * ritmo; a.y += a.vy * dt * ritmo;
    a.energia += (0.35 + Math.min(0.65, campo.pulso) - a.energia) * dt * 0.7;
    this.orientar(a, dt, 0.8);
    const adentro = Math.abs(a.x) < a.z * 0.5 * this.asp - 0.6;
    if (adentro && !a.dura) { a.dura = antes + 0.001; this.alSuceder('alebrije'); }
    if (a.edad > 4 && Math.abs(a.x) > a.z * 0.5 * this.asp + 3) this.alebrije = null;
  }
  /** Para probar: que aparezca ya */
  llamarAlebrije() { if (!this.alebrije) this.proximo = 0; }
}
