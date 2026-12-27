/**
 * «Chispa de mar»: cámara. El video se lee en el momento y se descarta: no se graba, no se guarda y no se envía.
 * `cerrar` apaga la cámara (se va la luz del equipo) y termina el proceso que busca la silueta.
 */
import type { Persona } from './obra';

export class Camara {
  private flujo: MediaStream | null = null;
  private vision: Worker | null = null;
  private video = document.createElement('video');
  private ultimo = -1;
  private ocupada = true;
  private cuadro = 0;
  private turno = 0;
  persona: Persona | null = null;
  /** La cámara se cortó sola: la desenchufaron, se retiró el permiso o falló el análisis */
  alCortarse: (motivo: string) => void = () => {};
  /** Primera silueta encontrada */
  alVer: () => void = () => {};

  get activa() { return !!this.flujo; }

  async abrir(): Promise<Persona | null> {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotSupportedError');
    const turno = ++this.turno;
    const flujo = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
    if (turno !== this.turno) { flujo.getTracks().forEach((p) => p.stop()); return null; } // se cerró mientras se pedía permiso
    this.flujo = flujo;
    flujo.getVideoTracks()[0].addEventListener('ended', () => { if (this.flujo === flujo) { this.cerrar(); this.alCortarse('La cámara se desconectó.'); } });
    const v = this.video;
    v.muted = true; v.playsInline = true; v.srcObject = flujo;
    this.persona = { video: v, mascara: null, ancho: 0, alto: 0, nueva: false, analizada: false };
    this.ocupada = true;
    this.vision = new Worker('/js/obras/chispa-vision.js', { type: 'module' });
    const falla = () => { if (this.flujo === flujo) { this.cerrar(); this.alCortarse('No se pudo analizar la imagen en este navegador.'); } };
    this.vision.onerror = falla;
    let vista = false;
    this.vision.onmessage = ({ data }) => {
      if (!this.persona || this.flujo !== flujo) return;
      if (data.tipo === 'error') { console.error('Chispa de mar', data.detalle); falla(); return; }
      if (data.tipo === 'silueta') { Object.assign(this.persona, { mascara: data.mascara, ancho: data.ancho, alto: data.alto, analizada: true }); if (!vista) { vista = true; this.alVer(); } }
      this.ocupada = false;
    };
    try { await v.play(); } catch (e) { if (this.flujo === flujo) this.cerrar(); throw e; }
    if (this.flujo !== flujo) return null;
    this.leer();
    return this.persona;
  }

  /** Un cuadro del video por vez: si el análisis va más lento que el dibujo, se saltean cuadros */
  private leer = () => {
    if (!this.flujo) return;
    this.cuadro = requestAnimationFrame(this.leer);
    const v = this.video;
    if (v.readyState < 2 || v.currentTime === this.ultimo || !this.persona) return;
    this.ultimo = v.currentTime;
    if (this.ocupada || !this.vision) return;
    this.ocupada = true;
    this.persona.nueva = true; // la obra copia este mismo cuadro
    const vision = this.vision, ancho = 256, alto = Math.max(2, Math.round((256 * v.videoHeight) / v.videoWidth));
    createImageBitmap(v, { resizeWidth: ancho, resizeHeight: alto, resizeQuality: 'low' })
      .then((imagen) => { if (this.vision === vision) vision.postMessage({ imagen, instante: performance.now() }, [imagen]); else imagen.close(); })
      .catch(() => { this.ocupada = false; });
  };

  cerrar() {
    this.turno++;
    cancelAnimationFrame(this.cuadro);
    this.flujo?.getTracks().forEach((p) => p.stop());
    this.flujo = null;
    this.vision?.terminate();
    this.vision = null;
    this.video.pause();
    this.video.srcObject = null;
    this.persona = null;
    this.ultimo = -1;
  }
}
