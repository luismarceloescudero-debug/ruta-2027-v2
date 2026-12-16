# Ruta 2027 v2 (experimento de migración a React)

> Estado al 16/12/2026: **no compila**. Es un esqueleto generado con Nemotron 3 Ultra.
> La app que funciona sigue siendo `ruta-2027` (un solo `index.html`, con tests y Worker).

## Qué es

Un intento de pasar Ruta 2027 a React 18 + TypeScript + Vite + Tailwind + React Router.
Hoy conviven dos arquitecturas a medio hacer (Next.js en `src/app/` y Vite en `src/main.tsx`)
y el núcleo de cuentas (`src/lib/noyau/index.ts`) tiene las funciones vacías.

Detalle, evidencia y cómo seguir: [docs/auditoria-2026-12-16.md](docs/auditoria-2026-12-16.md).
Estado entre sesiones: [docs/continuidad.md](docs/continuidad.md).

## Scripts (los que existen en `package.json`)

```bash
npm install
npm run dev      # Vite en localhost:3000
npm run build    # tsc + vite build (hoy falla)
npm run lint     # ESLint (hoy falla)
```

## Reglas

- `node_modules/`, `.next/`, `dist/` y `.env` no se commitean (lo frena `.husky/pre-commit`).
- Sin claves en el cliente ni en el repo: van como secretos del Worker, igual que en `ruta-2027`.
