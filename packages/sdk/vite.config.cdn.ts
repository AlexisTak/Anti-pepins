import { defineConfig } from 'vite';
import { resolve } from 'path';

// Bundle CDN : IIFE unique exposé sur `window.AntiPepins`, servi via
// <script src=".../sdk/v{version}.js" integrity="sha384-...">.
// Config séparée de vite.config.ts car IIFE n'autorise qu'un seul entry point,
// alors que le package npm expose deux entrées (index + widget).
export default defineConfig({
  build: {
    outDir: 'dist-cdn',
    emptyOutDir: true,
    lib: {
      entry: resolve(__dirname, 'src/cdn-entry.ts'),
      name: 'AntiPepins',
      formats: ['iife'],
      fileName: () => 'anti-pepins-sdk.js',
    },
    minify: true,
    sourcemap: false,
  },
});
