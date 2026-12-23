/**
 * Música de «Poesía sin Tierra»: los patrones son de Strudel (mini-notación, capas y variaciones) y los
 * dispara su reloj (Cyclist). Los sonidos se sintetizan acá con Web Audio, sin bajar muestras: son
 * aproximaciones de tambor, caja, palmas, ganzá, cuerda, fuelle, rabeca, flauta y metales.
 *
 * Strudel es software libre con licencia AGPL-3.0 (https://strudel.cc/). Ver docs/poesia-sin-tierra.md.
 */
import { Cyclist, stack, s, note, noteToMidi } from '@strudel/core';
import { mini } from '@strudel/mini';

export interface Patron {
  grave: string; caja?: string; metal?: string; bajo?: string; melodia?: string;
  timbre: string; metal_timbre: string;
}
export interface Musica { patron: Patron; bpm: number; pulsos: number }
/** Un golpe que ya está programado: sirve para que el mapa reaccione justo cuando suena */
export interface Golpe { cuando: number; capa: string; fuerza: number }

const FUNDIDO = 0.6;

/** Capas de Strudel más las variaciones: cada cuatro compases algo cambia, sin perder el pulso */
export function componer({ patron: p }: Musica) {
  const capas = [
    s(mini(p.grave)).gain(mini('1 .82')),
    p.caja && s(mini(p.caja)).gain(mini('.8 .62 .74 .6')).lastOf(4, (x: any) => x.ply(2)),
    p.metal && s(mini(p.metal)).gain(mini('.9 .5 .62 .5')).lastOf(8, (x: any) => x.degradeBy(0.5)),
    p.bajo && note(mini(p.bajo)).s('bajo').gain(0.8),
    // La melodía respira: calla un compás de cada cuatro y a veces vuelve sobre sus pasos
    p.melodia && note(mini(p.melodia)).s('melodia').gain(mini('.8 .6 .72 .6')).lastOf(3, (x: any) => x.rev()).mask(mini('<1 1 1 0>')),
  ].filter(Boolean);
  return stack(...capas);
}

export function crearSonido(ctx: AudioContext) {
  const maestro = ctx.createGain();
  const limite = ctx.createDynamicsCompressor();
  maestro.connect(limite).connect(ctx.destination);
  const musica = ctx.createGain(); // volumen de la música
  const agache = ctx.createGain(); // baja mientras se recita
  const voz = ctx.createGain();
  const oidoMusica = ctx.createAnalyser();
  const oidoVoz = ctx.createAnalyser();
  oidoMusica.fftSize = oidoVoz.fftSize = 1024;
  musica.connect(agache).connect(oidoMusica).connect(maestro);
  voz.connect(oidoVoz).connect(maestro);

  // Sala pequeña
  const sala = ctx.createConvolver();
  const eco = ctx.createBuffer(2, ctx.sampleRate * 1.3, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = eco.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5;
  }
  sala.buffer = eco;
  const humedo = ctx.createGain();
  humedo.gain.value = 0.16;
  sala.connect(humedo).connect(musica);

  const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const muestras = ruido.getChannelData(0);
  for (let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;

  let bus: GainNode | null = null; // salida del territorio que suena
  let actual: Musica | null = null;
  const golpes: Golpe[] = [];

  /** Envolvente percusiva conectada al territorio que suena */
  function golpe(t: number, nivel: number, dura: number, ataque = 0.002) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, nivel), t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + dura);
    g.connect(bus!);
    return g;
  }
  function soplo(t: number, dura: number, tipo: BiquadFilterType, frec: number, q: number, a: AudioNode) {
    const n = ctx.createBufferSource();
    n.buffer = ruido;
    const f = ctx.createBiquadFilter();
    f.type = tipo; f.frequency.value = frec; f.Q.value = q;
    n.connect(f).connect(a);
    n.start(t, Math.random() * 0.5, dura + 0.05);
  }
  function onda(t: number, dura: number, tipo: OscillatorType, frec: number, a: AudioNode) {
    const o = ctx.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(frec, t);
    o.connect(a);
    o.start(t); o.stop(t + dura + 0.05);
    return o;
  }

  // Cuerda pulsada (Karplus-Strong), calculada una vez por nota
  const cuerdas = new Map<number, AudioBuffer>();
  function cuerda(frec: number) {
    const clave = Math.round(frec * 10);
    if (!cuerdas.has(clave)) {
      const largo = Math.floor(ctx.sampleRate * 1.6);
      const b = ctx.createBuffer(1, largo, ctx.sampleRate);
      const d = b.getChannelData(0);
      const n = Math.max(2, Math.round(ctx.sampleRate / frec));
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.8;
      for (let i = n; i < largo; i++) d[i] = 0.4975 * (d[i - n] + d[i - n + 1]);
      cuerdas.set(clave, b);
    }
    return cuerdas.get(clave)!;
  }
  function pulsar(t: number, frec: number, nivel: number) {
    const b = ctx.createBufferSource();
    b.buffer = cuerda(frec);
    b.connect(golpe(t, nivel, 1.5));
    b.start(t);
  }

  function melodia(t: number, frec: number, nivel: number, dura: number, timbre: string) {
    if (timbre === 'cuerda') {
      pulsar(t, frec, nivel * 0.4);
      pulsar(t + 0.014, frec * 2, nivel * 0.15); // orden doble, como en las violas
      return;
    }
    const g = ctx.createGain();
    const ataque = timbre === 'metales' ? 0.025 : 0.05;
    const n = nivel * { fuelle: 0.13, rabeca: 0.14, flauta: 0.16, metales: 0.16 }[timbre as 'fuelle'];
    const fin = t + Math.max(0.12, dura * 0.92);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(n, t + ataque);
    g.gain.setValueAtTime(n, Math.max(t + ataque, fin - 0.06));
    g.gain.linearRampToValueAtTime(0, fin + 0.05);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(timbre === 'metales' ? 700 : timbre === 'flauta' ? 3200 : 2300, t);
    if (timbre === 'metales') f.frequency.linearRampToValueAtTime(2900, t + 0.07);
    f.connect(g).connect(bus!);
    const largo = fin - t + 0.05;
    const voces = timbre === 'fuelle'
      ? [onda(t, largo, 'sawtooth', frec * 1.003, f), onda(t, largo, 'sawtooth', frec * 0.996, f), onda(t, largo, 'square', frec / 2, f)]
      : timbre === 'flauta'
        ? [onda(t, largo, 'sine', frec, f), onda(t, largo, 'triangle', frec, f)]
        : [onda(t, largo, 'sawtooth', frec, f)];
    if (timbre === 'flauta') soplo(t, largo, 'bandpass', frec * 2, 1.5, (() => { const a = ctx.createGain(); a.gain.value = 0.12; a.connect(f); return a; })());
    if (timbre !== 'metales') {
      const v = ctx.createOscillator(), hondo = ctx.createGain();
      v.frequency.value = 5.2; hondo.gain.value = frec * (timbre === 'rabeca' ? 0.008 : 0.004);
      v.connect(hondo);
      voces.forEach((o) => hondo.connect(o.frequency));
      v.start(t); v.stop(fin + 0.1);
    }
  }

  function tocar(valor: { s?: string; note?: string | number; gain?: number }, t: number, dura: number) {
    if (!bus || !actual) return;
    const fuerza = valor.gain ?? 0.8;
    const capa = valor.s ?? '';
    const p = actual.patron;
    if (capa === 'bd') {
      const g = golpe(t, 0.85 * fuerza, 0.42);
      const o = onda(t, 0.45, 'sine', 128, g);
      o.frequency.exponentialRampToValueAtTime(58, t + 0.09);
      soplo(t, 0.03, 'lowpass', 900, 0.7, golpe(t, 0.35 * fuerza, 0.03));
    } else if (capa === 'sd') {
      soplo(t, 0.14, 'bandpass', 2100, 0.6, golpe(t, 0.42 * fuerza, 0.12));
      onda(t, 0.1, 'triangle', 215, golpe(t, 0.3 * fuerza, 0.08));
    } else if (capa === 'cp') {
      for (const [d, n] of [[0, 0.5], [0.011, 0.6], [0.024, 0.9]]) soplo(t + d, 0.09, 'bandpass', 1250, 1.4, golpe(t + d, n * 0.6 * fuerza, 0.075));
    } else if (capa === 'hh') {
      if (p.metal_timbre === 'triangulo') {
        for (const [f, n] of [[4180, 0.05], [6270, 0.035], [9400, 0.02]]) onda(t, 0.2, 'sine', f, golpe(t, n * fuerza, fuerza > 0.8 ? 0.32 : 0.09));
      } else if (p.metal_timbre === 'casaca') {
        for (let i = 0; i < 5; i++) soplo(t + i * 0.014, 0.012, 'bandpass', 2700 + i * 260, 2.5, golpe(t + i * 0.014, 0.17 * fuerza, 0.012));
      } else if (p.metal_timbre === 'tamanco') {
        const o = onda(t, 0.05, 'triangle', 980, golpe(t, 0.2 * fuerza, 0.045));
        o.frequency.exponentialRampToValueAtTime(520, t + 0.04);
      } else soplo(t, 0.06, 'highpass', 6200, 0.7, golpe(t, 0.13 * fuerza, 0.05, 0.012));
    } else if (valor.note !== undefined) {
      const midi = typeof valor.note === 'number' ? valor.note : noteToMidi(valor.note);
      const frec = 440 * 2 ** ((midi - 69) / 12);
      if (capa === 'bajo') {
        const g = golpe(t, 0.34 * fuerza, Math.max(0.35, dura));
        onda(t, Math.max(0.4, dura), 'sine', frec, g);
        onda(t, 0.2, 'triangle', frec * 2, golpe(t, 0.06 * fuerza, 0.16));
      } else melodia(t, frec, fuerza, dura, p.timbre);
    }
    golpes.push({ cuando: t, capa, fuerza });
  }

  const reloj = new Cyclist({
    interval: 0.05,
    latency: 0.12,
    getTime: () => ctx.currentTime,
    onSchedule: (hap: any, t: number, cps: number) => tocar(hap.value, Math.max(t, ctx.currentTime), hap.duration / cps),
  });

  function callar() {
    reloj.stop();
    golpes.length = 0;
    if (!bus) return;
    const viejo = bus;
    bus = null;
    viejo.gain.cancelScheduledValues(ctx.currentTime);
    viejo.gain.setValueAtTime(viejo.gain.value, ctx.currentTime);
    viejo.gain.linearRampToValueAtTime(0, ctx.currentTime + FUNDIDO);
    setTimeout(() => viejo.disconnect(), FUNDIDO * 1000 + 100);
  }

  return {
    ctx, musica, voz, maestro, oidoMusica, oidoVoz,
    /** Empieza la música de un territorio; la anterior se desvanece */
    async sonar(m: Musica) {
      callar();
      actual = m;
      bus = ctx.createGain();
      bus.gain.setValueAtTime(0, ctx.currentTime);
      bus.gain.linearRampToValueAtTime(1, ctx.currentTime + FUNDIDO / 2);
      bus.connect(musica);
      bus.connect(sala);
      await reloj.setPattern(componer(m), false);
      reloj.setCps(m.bpm / 60 / m.pulsos);
      await reloj.start();
    },
    callar,
    /** Mientras se recita, la música queda atrás */
    recitando(si: boolean) { agache.gain.setTargetAtTime(si ? 0.38 : 1, ctx.currentTime, 0.35); },
    /** Golpes que sonaron desde la última consulta */
    sonaron(): Golpe[] {
      const listos: Golpe[] = [];
      while (golpes.length && golpes[0].cuando <= ctx.currentTime) listos.push(golpes.shift()!);
      return listos;
    },
  };
}
export type Sonido = ReturnType<typeof crearSonido>;
