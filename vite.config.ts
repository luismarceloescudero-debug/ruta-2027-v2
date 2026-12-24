/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import vercel from './vercel.json' with { type: 'json' };

// Backend = el Worker de la v1, sin cambiarlo (docs/plan-migracion.md). En Vercel lo reenvía vercel.json.
const WORKER = 'https://ruta-2027.mescudero.workers.dev';
const reenvio = { target: WORKER, changeOrigin: true, secure: true };
// `vite preview` (e2e) con las cabeceras de seguridad de vercel.json: las pantallas se prueban bajo la misma CSP.
const seguridad = Object.fromEntries(
  (vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? []).map((h) => [h.key, h.value])
);

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 3000, proxy: { '/api': reenvio, '/datos': reenvio, '/ocr': reenvio } },
  preview: { headers: seguridad },
  build: { target: 'es2020' },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    // Las pantallas (Planear, Viajes) recorren flujos largos en jsdom: con los 30 archivos a la vez pasan los 5 s de base.
    testTimeout: 20000,
    exclude: ['src/_por-migrar/**', 'node_modules/**'],
  },
});
