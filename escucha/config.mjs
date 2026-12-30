/** Ajustes de la escucha. Los que llevan variable de entorno se pueden cambiar sin tocar el código. */
const env = (globalThis.process?.env ?? {});
export const CONFIG = {
  /** Si es false no se escucha ni se muestra ningún fragmento */
  activa: env.ESCUCHA_ACTIVA !== 'no',
  servidores: (env.ESCUCHA_SERVIDORES ?? 'wss://jetstream2.us-east.bsky.network,wss://jetstream1.us-east.bsky.network,wss://jetstream2.us-west.bsky.network').split(','),
  busqueda: env.ESCUCHA_BUSQUEDA ?? 'https://api.bsky.app',
  consulta: 'https://public.api.bsky.app',
  /** Niveles de coincidencia habilitados: exacto, flexivo, derivativo */
  niveles: ['e', 'f', 'd'],
  /** Palabras por fragmento */
  minimo: 4, ideal: 5, maximo: 20,
  /** Búsqueda retrospectiva: cuántos fragmentos por familia y cuántas familias por tanda */
  porFamilia: 8, familiasPorTanda: 8, diasAtras: 400,
  /** Fragmentos que se vuelven a comprobar en cada tanda (de a 25 por consulta) */
  revisarPorTanda: 200,
  /** Fragmentos por cuenta y por día: una sola voz no ocupa el poema */
  porAutorDia: 3,
  /** Minutos entre tandas (netlify/functions/escucha.mjs) y minutos sin tandas para decir «interrumpida» */
  cadencia: 30, interrumpida: 95,
  /** Conteo de senales de visitantes que ocultan un verso hasta que se revise; más allá, solo quedan en la lista */
  suspendidosPorSenal: 10,
  /** Etiqueta que cualquiera puede publicar en su cuenta para salir de la obra */
  salida: 'fueradelpoema',
};
