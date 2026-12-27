/*
 * ARTERIA · «Chispa de mar»: encuentra la silueta de la persona, en segundo plano y dentro de este navegador.
 * Usa MediaPipe Image Segmenter (Google, Apache-2.0), alojado en este sitio: ver docs/chispa-de-mar.md.
 *
 * Ninguna imagen sale del equipo. La librería trae un aviso de uso hacia un servidor de Google: acá se corta
 * toda conexión que no sea con este mismo sitio, antes de cargarla.
 */
const propia = (u) => { try { return new URL(typeof u === 'string' || u instanceof URL ? u : u.url, self.location.href).origin === self.location.origin; } catch { return false; } };
const pedir = self.fetch.bind(self);
self.fetch = (u, o) => (propia(u) ? pedir(u, o) : Promise.reject(new TypeError('Conexión externa bloqueada')));
const abrir = XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open = function (m, u, ...r) { if (!propia(u)) throw new TypeError('Conexión externa bloqueada'); return abrir.call(this, m, u, ...r); };
self.WebSocket = self.WebTransport = self.EventSource = undefined;
if (self.navigator.sendBeacon) self.navigator.sendBeacon = () => false;

const BASE = '/asset/mediapipe-1.5.0';
let segmentador = null;

async function preparar() {
  const { ImageSegmenter } = await import(`${BASE}/vision_bundle.mjs`);
  segmentador = await ImageSegmenter.createFromOptions(
    { wasmLoaderPath: `${BASE}/vision_wasm_module_internal.js`, wasmBinaryPath: `${BASE}/vision_wasm_module_internal.wasm` },
    { baseOptions: { modelAssetPath: `${BASE}/selfie_segmenter.tflite`, delegate: 'CPU' }, runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false },
  );
  self.postMessage({ tipo: 'lista' });
}

self.onmessage = ({ data }) => {
  const { imagen, instante } = data;
  try {
    segmentador.segmentForVideo(imagen, instante, (r) => {
      const m = r.confidenceMasks[r.confidenceMasks.length - 1], f = m.getAsFloat32Array(), mascara = new Uint8Array(f.length);
      for (let i = 0; i < f.length; i++) mascara[i] = f[i] * 255;
      self.postMessage({ tipo: 'silueta', mascara, ancho: m.width, alto: m.height }, [mascara.buffer]);
    });
  } catch (e) {
    self.postMessage({ tipo: 'error', detalle: String(e) });
  } finally { imagen.close(); }
};
preparar().catch((e) => self.postMessage({ tipo: 'error', detalle: String(e) }));
