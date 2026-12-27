import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  integrations: [react()],
  build: {
    // CSS é pequeno (~25 KB): inlinar remove uma requisição que bloqueia a renderização.
    inlineStylesheets: "always",
  },
  vite: {
    plugins: [tailwindcss()],
    server: {
      fs: {
        // Permite importar os templates da raiz do repositório (?raw).
        allow: ['..'],
      },
    },
  },
});
