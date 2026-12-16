# Fase 3a — base que compila

Plan: [docs/plan-migracion.md](../plan-migracion.md), fila 3a y «Detalle por fase».

## Objetivo

Que la v2 sea **un solo proyecto Vite + React Router que compila**, sin restos de Next.js, con las cinco
secciones de la v1 como rutas (páginas mínimas «En migración: fase N») y con el reenvío al Worker de la v1
listo en Vercel y en `npm run dev`. Es el piso firme para las fases 3b a 9.

## Criterio medible («Terminado cuando»)

1. En la CI: `npm ci && npm run lint && npm test && npm run build` termina en verde.
2. El check de **Vercel** del PR en verde (deploy de vista previa).
3. El PR #1 queda cerrado («reemplazado por #N») y su rama remota borrada.

## Invariantes (cada una con su test o su chequeo)

- Rutas: `/` lleva a `/planear`; existen `/planear`, `/lugares`, `/viajes`, `/tips`, `/cuentas`; cualquier otra da 404
  con link para volver. → `src/App.test.tsx`.
- Navegación inferior con las 5 secciones, en el orden y con los nombres de la v1; la actual marcada con
  `aria-current="page"`. → `src/App.test.tsx`.
- Nada de Next.js: no hay `next.config.*`, `next-env.d.ts`, `src/app/**/page.tsx` ni dependencias `next*`.
  → `src/base.test.ts` (lee `package.json` y el disco).
- `vercel.json`: `framework: vite`, `outputDirectory: dist`, reenvío de `/api/*`, `/datos/*` y `/ocr/*` al Worker
  `https://ruta-2027.mescudero.workers.dev` y fallback SPA a `/index.html` **después** de esos reenvíos.
  → `src/base.test.ts`.
- `src/_por-migrar/` (materia prima de las fases 3b a 7) queda fuera de tsc, ESLint y Vitest, y no se borra.
- Diseño = el de la v1: tokens de color (`:root` claro/oscuro), fuentes locales y barra de navegación copiados
  de `ruta-2027/index.html`. No se inventa diseño.
- Sin claves ni datos reales en el repo; la v1 (repo y Worker) no se toca.

## Casos borde

- Ruta desconocida dentro de la SPA en Vercel (`/lo-que-sea`): el fallback sirve `index.html` y la app muestra 404.
- `/api/...` en Vercel nunca cae en el fallback SPA (el orden de `rewrites` importa).
- Tema: se respeta `ruta2027_theme` de `localStorage` (mismo script que la v1 en `index.html`).
- Pantallas angostas (390 px): barra abajo; desde 768 px: riel lateral (mismas reglas que la v1).

## Fuera de alcance

Núcleo de cuentas (3b), datos (4), pantallas reales (5 a 7), service worker y CSP (8), e2e (5 y 9).

## Fuentes

- v1: `ruta-2027/index.html` (commit `c960582`), líneas 15-60 (fuentes y tokens) y 113-150 (navegación).
- Auditoría: [docs/auditoria-2026-12-16.md](../auditoria-2026-12-16.md).
