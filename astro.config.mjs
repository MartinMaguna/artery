// @ts-check
import { defineConfig } from 'astro/config';

// Sitio estático. Las obras existentes viven en public/ y conservan sus URL.
export default defineConfig({
  site: 'https://arteria.uy',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
