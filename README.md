# Ruta 2027 v2 (migración a React)

> Estado al 16/12/2026: **fase 3a hecha — la base compila** (Vite + React 18 + TypeScript + React Router).
> **Cuentas** ya funciona (fase 4: datos locales o sincronizados con el código, copia de seguridad).
> **Lugares** y **Tips** también (fase 5: lista, filtros, ficha con acciones, editar, agregar a mano o con la IA).
> **Planear** (fase 6: findes, presupuesto, ranking, «Para tus fechas» y las 3 opciones con la IA) y **Viajes** (fase 7:
> lista y ficha, ruta con mapa y pasos a Chile, GPX, calendario .ics, seguimiento de precio, gastos reales con lectura de tickets)
> también. La fase 8 la hace instalable en el celular, la deja abrir sin red y le pone la CSP de la v1.
> Falta la 9 (paridad y cierre).
> La app que funciona sigue siendo `ruta-2027` (https://ruta-2027.mescudero.workers.dev).

## Qué es

El paso de Ruta 2027 (un solo `index.html`) a React, con el mismo diseño, los mismos números y el mismo backend:
el Worker de la v1, sin cambiarlo. Plan por fases: [docs/plan-migracion.md](docs/plan-migracion.md).
Estado entre sesiones: [docs/continuidad.md](docs/continuidad.md). Specs: [docs/specs/](docs/specs/).

- `src/` — la app (rutas en `App.tsx`, barra de navegación en `components/Layout.tsx`, CSS de la v1 en `index.css`).
- `src/lib/nucleo/` y `src/lib/almacen/` — el núcleo de cuentas y el almacén de la v1, copiados tal cual (tests oráculo en `src/lib/nucleo/v1/`).
  Tipos: `npm run tipos:nucleo`.
- `src/_por-migrar/` — código de Nemotron que todavía no compila; materia prima de las fases 3b a 7.
  Está fuera de TypeScript, ESLint y Vitest.
- `vercel.json` — Vercel publica `dist/` y reenvía `/api/*`, `/datos/*` y `/ocr/*` al Worker de la v1.
  En `npm run dev` hace lo mismo el proxy de `vite.config.ts`. También lleva las cabeceras de seguridad (CSP de la v1,
  `nosniff`, `referrer-policy`), que `vite preview` repite para que los e2e corran bajo la misma CSP.
- `public/sw.js` — service worker (solo en el build): portada red primero, assets con hash y OCR desde el caché,
  `/api` y `/datos` siempre por red. `public/manifest.webmanifest` e `icons/` son los de la v1. Ningún script inline
  (la CSP no lo permite): el tema guardado se aplica desde `public/tema.js`.

## Scripts

```bash
npm ci
npm run dev      # Vite en localhost:3000 (con reenvío al Worker)
npm test         # Vitest
npm run lint     # ESLint 9
npm run build    # tsc -b + vite build -> dist/
npm run e2e      # Playwright contra vite preview (la 1.a vez: npx playwright install chromium)
```

Requiere Node 20 o más nuevo.

## Reglas

- `node_modules/`, `.next/`, `dist/` y `.env` no se commitean (lo frena `.husky/pre-commit`, por `core.hooksPath=.husky`).
- Sin claves en el cliente ni en el repo: van como secretos del Worker, igual que en `ruta-2027`.
- Diseño = el de la v1: no se inventa diseño nuevo.
