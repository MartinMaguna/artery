// Content-Security-Policy de las páginas de Astro (va como <meta> en el <head>).
// Lista los únicos orígenes externos que el sitio usa. Si una obra nueva carga algo de otro dominio,
// agregarlo acá: si no, el navegador lo bloquea (se ve en la consola como "Content-Security-Policy").
// Las páginas viejas de public/ y el gestor (/admin) no la llevan; para ellas hay una política
// mínima por encabezado en netlify.toml.
const politica: Record<string, string[]> = {
  'default-src': ["'self'"],
  'script-src': [
    "'self'",
    "'unsafe-inline'", // scripts en línea de Astro y de las obras
    'https://cdn.jsdelivr.net', // p5.js, hydra-synth (versión fija)
    'https://apis.google.com', // acceso con Google del panel de moderación
  ],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
  'connect-src': [
    "'self'",
    'https://fonts.gstatic.com', // tipografía que carga el sketch de Posdata
    'https://cdnjs.cloudflare.com', // tipografía del sketch de Pulso
    'https://api.open-meteo.com', // datos del tiempo de Fungarium (sin clave)
    'https://firestore.googleapis.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
  ],
  'media-src': ["'self'", 'blob:', 'data:'],
  'frame-src': ['https://arteria-62901.firebaseapp.com', 'https://accounts.google.com'],
  'worker-src': ["'self'", 'blob:'],
  'form-action': ["'self'"],
};

/** Política para una página. `conEval` solo para obras cuya librería genera código al vuelo (Hydra usa regl). */
export function csp({ conEval = false } = {}) {
  return Object.entries(politica)
    .map(([directiva, fuentes]) => {
      const lista = directiva === 'script-src' && conEval ? [...fuentes, "'unsafe-eval'"] : fuentes;
      return `${directiva} ${lista.join(' ')}`;
    })
    .join('; ');
}
