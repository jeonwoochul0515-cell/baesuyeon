import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: projectRoot,
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: resolve(projectRoot, 'dist/content-assets'),
    emptyOutDir: false,
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve(projectRoot, 'src/content-pages.tsx'),
      output: {
        entryFileNames: 'content-pages.js',
        assetFileNames: 'content-pages[extname]',
      },
    },
  },
});
