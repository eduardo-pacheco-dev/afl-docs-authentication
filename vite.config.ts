import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * O bundle final é um único `appsscript/index.html`, com JS, CSS e assets
 * embutidos, para ser servido pelo HtmlService do Google Apps Script.
 * Os arquivos `.js` do servidor vivem na mesma pasta e são preservados
 * porque `emptyOutDir` está desativado.
 */
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    outDir: 'appsscript',
    emptyOutDir: false,
    target: 'es2020',
    cssMinify: true,
  },
  css: {
    preprocessorOptions: {
      scss: {
        quietDeps: true,
      },
    },
  },
  server: {
    port: 5173,
    watch: {
      ignored: ['**/appsscript/**'],
    },
  },
});
