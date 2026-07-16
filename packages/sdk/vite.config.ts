import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

// Package npm (ESM + CJS) : deux points d'entrée, pas de bundle IIFE/UMD ici
// (Rollup n'autorise qu'un entry point unique pour ces formats).
export default defineConfig({
  plugins: [
    dts({
      include: ['src'],
      outDir: 'dist',
      exclude: ['src/cdn-entry.ts'],
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
        widget: resolve(__dirname, 'src/widget.ts'),
      },
      name: 'AntiPepins',
      fileName: (format, entryName) => {
        const ext = format === 'es' ? 'js' : 'cjs';
        return `${entryName}.${ext}`;
      },
      formats: ['es', 'cjs'],
    },
    minify: true,
    sourcemap: true,
  },
});
