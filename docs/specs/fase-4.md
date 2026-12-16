# Fase 4 — datos y sincronización

Plan: [docs/plan-migracion.md](../plan-migracion.md), fila 4 y «Detalle por fase».

## Objetivo

Que la v2 guarde y lea lugares y viajes **igual que la v1**: en este navegador (`localStorage`, clave `ruta2027`)
o en el Worker con el **código de sincronización** (`/api/datos`, header `authorization: Clave <código>`), usando el
almacén real de la v1 (`src/lib/almacen/almacen.js`). Y la pantalla **Cuentas** con copia de seguridad
(exportar/importar JSON), «Tus dispositivos» (crear, usar y dejar el código) y «Cuentas que más guardás».

## Criterio medible («Terminado cuando»)

1. Tests con el Worker simulado (mismo contrato que `ruta-2027/worker/datos.js` y `sesion.js`): guardar, leer,
   borrar, id que no coincide = 400 `invalido`, **sin clave = 401 `sin_clave`**. → `src/lib/datos.test.ts`.
2. Tests oráculo de la v1 para `safeUrl`, `respaldoValidar`, `respaldoIgnorados`, `nuevaClave` y `apiFetch`
   (`tests/js/nucleo.test.js`, `apifetch.test.js`). → `src/lib/v1/*.test.ts`.
3. Pantalla Cuentas probada con Testing Library: exportar arma el mismo JSON que la v1, importar suma y avisa los
   ignorados, crear código lo guarda en `ruta2027_clave` y sube los datos del dispositivo. → `src/pages/Cuentas.test.tsx`.
4. Chequeo en vivo **solo de lectura** por el reenvío de Vercel: `/api/estado` responde 200 y `/api/datos` sin clave
   da 401. Nunca se escribe en la base real.
5. CI y Vercel en verde.

## Invariantes

- Mismas claves de `localStorage` que la v1: `ruta2027` (datos locales), `ruta2027_clave` (código), `ruta2027_theme`.
- Mismo formato de copia: `{app:"ruta2027", v:1, fecha, docs:[...lugares, ...viajes]}`, archivo `ruta2027-AAAA-MM-DD.json`.
- Todo link pasa por **un solo** `safeUrl()` (`src/lib/seguridad.ts`), copiado de la v1. Nada de `dangerouslySetInnerHTML`.
- Las escrituras mandan `x-r27: 1` (CSRF de la v1) y el código solo en el header, nunca en la URL.
- Un 200 que no es JSON (portal cautivo) es error `network`, no un guardado exitoso (como la v1).

## Casos borde

- Navegador sin `AbortSignal.timeout` (iOS 15): `apiFetch` igual funciona.
- `localStorage` lleno: el almacén de la v1 vuelve atrás y avisa (`quota_exceeded`); la pantalla muestra el aviso.
- Código con espacios o minúsculas: se normaliza (`ABCD EFGH…` → `ABCDEFGH…`); si no son 26 base32, se rechaza sin guardar.
- Importar un archivo que no es una copia: «Ese archivo no es una copia de Ruta 2027.»

## Fuera de alcance (anotado para la fase 9)

- Entrar con GitHub (`/auth/*`): la cookie y el callback de OAuth son del dominio del Worker; desde Vercel no aplican.
- Auditoría de búsquedas y «Buscar actualización» (la versión estampada por la CI de la v1).

## Fuentes

`ruta-2027/index.html` (commit `c960582`): `respaldoValidar` (l. 507), `apiFetch`/`fueraDeClaude` (l. 571-610),
`viewCuentas`/`respaldoHTML`/`syncHTML`/`activarClave`/`bindRespaldo` (l. 705-830). `worker/datos.js`, `worker/sesion.js`.
