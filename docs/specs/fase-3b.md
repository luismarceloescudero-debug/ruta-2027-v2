# Fase 3b — núcleo real

Plan: [docs/plan-migracion.md](../plan-migracion.md), fila 3b y «Detalle por fase».

## Objetivo

Que la v2 haga las cuentas **con el mismo código que la v1**: `ruta-2027/src/nucleo.js` y `src/almacen.js`
copiados tal cual como ES modules, con tipos, y con los tests de la v1 corriendo en Vitest como **oráculo**
(misma entrada, mismo resultado). Se borra el `noyau` vacío de Nemotron.

## Criterio medible («Terminado cuando»)

1. Todos los tests portados pasan en la CI (`npm test`), junto con lint y build; check de Vercel en verde.
2. Ninguna función del núcleo devuelve un valor de relleno: el núcleo de la v2 es **byte a byte** el de la v1
   salvo la cabecera y la línea de `export` (test `copia-fiel`), y exporta los mismos nombres.

## Invariantes

- `src/lib/nucleo/nucleo.js` y `src/lib/almacen/almacen.js` = archivos de la v1 (commit `27524f88`) con dos cambios:
  cabecera de origen y `module.exports={…}` → `export {…}`. → `src/lib/nucleo/copia-fiel.test.ts` compara con una
  huella SHA-256 del cuerpo de la v1 guardada en el test (la CI no tiene la v1 al lado).
- El núcleo es puro: no importa nada, no toca `window`, `document`, `localStorage` ni `fetch`. → test portado de
  `nucleo-puro.test.js`.
- Tipos: `nucleo.d.ts` y `almacen.d.ts` generados por TypeScript desde el JS (`tsc --allowJs --declaration`),
  así no inventan firmas. Se regeneran con `npm run tipos:nucleo`.
- `src/_por-migrar/lib/noyau/` no existe.

## Tests de la v1 portados (oráculo)

Los que importan `src/nucleo.js` o `src/almacen.js` directamente, o que vía `cargar.js` usan **solo** funciones
del núcleo: `almacen`, `estaciones`, `gpx`, `gpx-revision`, `mapa-capas`, `nucleo-propiedades`, `nucleo-puro`,
`precio-noches`, `sembrados`, `version` (parte del núcleo), `consultas`, `rutavariante`.
Se dejan afuera los casos que revisan `index.html`, `tools/armar.js` o `publicar.yml` de la v1 (prueban el
armado de la v1, no las cuentas). Los tests que usan funciones de la pantalla (no del núcleo) se portan con su fase.

## Casos borde

- Texto con tildes en el núcleo (feriados, pasos): UTF-8 sin BOM; la huella lo detectaría.
- `estaciones-patagonia.json` (OpenStreetMap, ODbL) se copia como fixture de test; no son datos del dueño.

## Dependencias

- `fast-check` (dev): lo usan los tests de propiedades de la v1 (`nucleo-propiedades`).
