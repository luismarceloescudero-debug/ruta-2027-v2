# Plan de migración a la v2 — app totalmente funcional

Pedido del dueño (16/12/2026): «además de la fase 3, qué otras mejoras o cambios; armá el plan y ejecutá
en sesiones separadas de manera secuencial; programá todo para las 16:00 de hoy; esto para tener la app totalmente funcional».

**Meta:** la v2 (React 18 + TS + Vite) hace **todo** lo que hace hoy `ruta-2027` (un solo `index.html` en
https://ruta-2027.mescudero.workers.dev), con los mismos números, los mismos datos y la misma seguridad.
**La v1 no se toca** (ni su repo ni su Worker en vivo): la v2 la usa como referencia y como backend.

## Decisiones de arquitectura (para todas las fases)

- **Un solo framework: Vite + React Router.** Nada de Next.js.
- **Backend = el Worker de la v1, sin cambiarlo.** La v2 se publica en Vercel (ya conectado al repo) y
  `vercel.json` reenvía `/api/*`, `/datos/*` y `/ocr/*` a `https://ruta-2027.mescudero.workers.dev`.
  Para el navegador es el mismo sitio: no hace falta CORS ni claves en el cliente.
- **Núcleo de cuentas = `ruta-2027/src/nucleo.js` copiado tal cual** (ES module + `nucleo.d.ts`), no reescrito.
  Sus tests de `ruta-2027/tests/js/` se pasan a Vitest como **oráculo**: misma entrada, mismo resultado.
- **Almacén = `ruta-2027/src/almacen.js`** (mismo criterio): misma forma de guardar en el Worker y en `localStorage`.
- **Diseño = el de la v1** (tokens y CSS de `ruta-2027/index.html`). No se inventa diseño nuevo: así las fases
  no necesitan visto bueno previo. Cada PR con pantallas lleva capturas celular (390×844) y compu (1366×768).
- **Seguridad de la v1 se mantiene:** todo link por un `safeUrl()` único; nada de `dangerouslySetInnerHTML` con datos;
  claves solo como secretos del Worker.

## Fases (en orden; cada una termina con su PR mergeado)

| Fase | Rama | Qué entrega | Terminado cuando |
|---|---|---|---|
| 3a | `fase-3a-base` | Solo Vite; borra Next y páginas de plantilla; dependencias reales; `vercel.json` con `framework: vite` y reenvío al Worker; CI sin deploys propios (Vercel ya publica) | `npm ci && npm run lint && npm test && npm run build` verde en la CI **y** el check de Vercel verde. Cierra el PR #1 (lo reemplaza) |
| 3b | `fase-3b-nucleo` | `src/lib/nucleo/` con `nucleo.js` y `almacen.js` de la v1 + tipos; tests oráculo en Vitest; borra `src/lib/noyau/` vacío | Todos los tests portados pasan; ninguna función del núcleo devuelve un valor de relleno |
| 4 | `fase-4-datos` | Sincronización con el Worker (`/api/datos` con la clave de la v1), pantalla **Cuentas**, importar/exportar JSON, `localStorage` con las mismas claves `ruta2027_*` | Tests con la API del Worker simulada (mismo formato que `worker/datos.js`): guardar, leer, borrar, sin clave = 401. Chequeo en vivo **solo de lectura** por el reenvío (`/api/estado` responde, `/api/datos` sin clave da 401). Nunca escribir en la base real desde una sesión sin el dueño |
| 5 | `fase-5-lugares` | Pantallas **Lugares** y **Tips**: lista virtual, filtros, ficha, extraer lugares de un reel con IA (`/api/ia`), contacto (mail/WhatsApp) | Mismos flujos que la v1 (Playwright); capturas en el PR |
| 6 | `fase-6-planear` | Pantalla **Planear**: fechas, calendario de findes, presupuesto, recomendaciones «Para tus fechas», veredicto y semáforo | Para 3 planes de ejemplo, el ranking y los totales coinciden con la v1 |
| 7 | `fase-7-viajes` | Pantalla **Viajes**: ruta ida/vuelta y pasos a Chile, mapa Leaflet, alojamientos, gastos reales, exportar GPX e ICS | Un viaje de ejemplo da los mismos km, noches y costo que la v1; GPX e ICS válidos |
| 8 | `fase-8-pwa-seguridad` | Service worker «red primero» para `index.html` y caché para archivos con hash; manifest e íconos; CSP y cabeceras en `vercel.json`; revisión con `security-auditor` | Instalable en el celular, funciona sin red, CSP sin `unsafe-inline` en scripts, sin hallazgos altos |
| 9 | `fase-9-paridad-cierre` | E2E de paridad v1↔v2, `verificar.json` propio contra la URL de Vercel, auditoría de rendimiento y accesibilidad, informe final; `main` local igual a GitHub | Todo verde; `docs/continuidad.md` con la lista de lo que la v2 hace igual / distinto que la v1 |

Fuera de alcance (lo decide el dueño después): cambiar el dominio de la v1 a la v2, la app Android/Expo (`movil/`),
diseño nuevo, cambios en el Worker.

## Cómo se ejecuta (tarea programada `ruta2027v2-fases`)

Una sola tarea que hace de **alarma desde el 16/12/2026 18:00** (reprogramada a pedido del dueño: «reprogramar a las
18:00 hs; con alarmas … para despertar o arrancar las sesiones de nuevo»). La frecuencia la fija el dueño en la app
(hoy, cada 2 h). Corre en **Opus con esfuerzo medio**; arranca solo con el límite de 5 h < 50 % y hace una parada segura
(commit, push, nota y salir) si llega a 75 %; Opus delega lo mecánico a subagentes haiku/sonnet y elige su
esfuerzo. El modo de permisos es el que guardó el dueño (Auto). Cada corrida es una sesión nueva que:

1. Sale enseguida si es antes del 16/12/2026 18:00, si el límite de 5 h va ≥ 70 % o si hay una corrida viva.
   Una corrida está viva si el candado `C:\Users\Usuario\.claude\ruta2027v2-fases.lock` se tocó hace menos de
   60 minutos: la corrida que trabaja lo toca a cada paso (como mínimo cada 20 minutos), como un latido. Si el
   candado tiene 60 minutos o más, la corrida anterior se murió: se borra y se retoma su trabajo.
   Semanal ≥ 60 % → anota y sale.
2. Elige **la primera fase de la tabla sin PR mergeado** (por nombre de rama, ver abajo). Retoma antes de empezar
   de cero: primero el worktree local que haya dejado una corrida muerta, después la rama de GitHub (con o sin PR);
   si no hay nada, crea worktree desde `origin/main` (la 3a, desde `origin/claude/ruta-2027-audit-migration-b9d983`).
   Pushea después de cada commit, para que la retome la alarma siguiente si se corta.
3. Hace la fase entera: spec (`spec-primero`) → tests que fallan → código → PR → `gh pr checks --watch` →
   merge `--rebase` solo con todo verde (incluido el check de Vercel) → borra worktree y rama → continuidad al día.
4. Si queda tiempo y límite, sigue con la próxima fase en la misma corrida; si no, la toma la corrida siguiente.
5. Cuando las 8 fases están mergeadas, pausa la tarea.

Ramas: `fase-3a-base`, `fase-3b-nucleo`, `fase-4-datos`, `fase-5-lugares`, `fase-6-planear`, `fase-7-viajes`,
`fase-8-pwa-seguridad`, `fase-9-paridad-cierre`.

## Detalle por fase

### 3a — base que compila
- Borrar lo de Next.js: `next.config.mjs`, `next-env.d.ts`, `src/app/layout.tsx`, `src/app/(app)/layout.tsx`, los `page.tsx`;
  duplicados `postcss.config.mjs`, `tailwind.config.ts`, `.eslintrc.json`. Borrar `src/pages/Home|About|Contact.tsx`.
- Lo que tiene lógica y no compila (`src/app/(app)/*Client.tsx`, `src/components/places|plan|trips|shell|common|providers`,
  `src/lib/store|export|almacen|noyau`, `src/hooks`) **no se borra**: `git mv` a `src/_por-migrar/` (excluida de tsc,
  ESLint y Vitest). Es la materia prima de las fases 3b a 7.
- `App.tsx` con rutas `/planear`, `/lugares`, `/viajes`, `/tips`, `/cuentas` (páginas mínimas «En migración: fase N»),
  Layout con navegación inferior y 404.
- `package.json` solo con lo que se usa (react, react-dom, react-router-dom, lucide-react, clsx; dev: vite,
  @vitejs/plugin-react, typescript, vitest, jsdom, @testing-library/react, eslint 9 + typescript-eslint +
  eslint-plugin-react-hooks, tailwind 3, postcss, autoprefixer, prettier). Scripts: dev, build, preview, lint, test, format.
  Sin `prepare: husky install` (el hook va por `core.hooksPath=.husky`).
- `vite.config.ts`: alias `@`, sin `manualChunks` inventados, `server.proxy` de `/api`, `/datos`, `/ocr` al Worker.
- `vercel.json`: `framework: vite`, `outputDirectory: dist`, rewrites de `/api/:path*`, `/datos/:path*`, `/ocr/:path*`
  al Worker y fallback SPA.
- CI: un job lint + test + build (Node 20). Sin deploys propios (Vercel publica solo) y sin e2e hasta la fase 5.
- Al mergear: cerrar el PR #1 («reemplazado por #N») y borrar su rama remota.

### 3b — núcleo real
- `src/lib/nucleo/nucleo.js` = `ruta-2027/src/nucleo.js` pasado a ES module (el `module.exports` final → `export {…}`),
  con cabecera que diga de qué commit de la v1 viene; `nucleo.d.ts` con tipos (usar `src/types/domain.ts`).
- Igual con `ruta-2027/src/almacen.js` → `src/lib/almacen/almacen.js`.
- Portar a Vitest los tests de `ruta-2027/tests/js/` que prueban funciones del núcleo y del almacén (oráculo).
- Borrar `src/_por-migrar/lib/noyau/`.

### 4 — datos y sincronización
- Leer (sin tocar) `ruta-2027/worker/datos.js`, `sesion.js` y la parte de `index.html` que sincroniza: mismo contrato.
- `src/lib/api.ts` (fetch relativo a `/api/...`), stores (zustand si hace falta) sobre el almacén de 3b,
  mismas claves `ruta2027_*` en `localStorage`. Pantalla **Cuentas** (desde `_por-migrar/.../CuentasClient.tsx`),
  importar/exportar JSON.
- Pruebas con la API simulada; chequeo en vivo solo de lectura. Nunca escribir en la base real.

### 5 — Lugares y Tips
- Desde `_por-migrar/`: LugaresClient, PlaceRow, PlaceFilters, PlaceSheet, ExtractSheet, VirtualList, TipsClient,
  comparados con el comportamiento de la v1. Extraer con IA vía `/api/ia` (simulado en tests). `safeUrl()` único.
- Playwright: job e2e en la CI contra `vite preview`.

### 6 — Planear
- PlanForm, Calendar, RankList, RecGrid sobre el núcleo real. Tests: 3 planes de ejemplo dan el mismo ranking y
  los mismos totales que las funciones de la v1.

### 7 — Viajes
- TripSheet, TripMap (Leaflet de `public/vendor/`), TripExpenses, tripExport; ruteo por `/api/...` como la v1;
  GPX e ICS con las funciones del núcleo. Un viaje de ejemplo con mismos km, noches y costo que la v1.

### 8 — PWA y seguridad
- `sw.js` red primero para `index.html`, caché para archivos con hash; manifest e íconos (de `ruta-2027/icons/`).
- Cabeceras en `vercel.json`: CSP sin `unsafe-inline` en scripts, `nosniff`, `referrer-policy`.
- Revisión con el agente `security-auditor`; capturas celular y compu (skill `capturas`).

### 9 — paridad y cierre
- E2E de paridad de los flujos principales; `verificar.json` + script de chequeo contra la URL de producción de Vercel
  (como `ruta-2027/tools/verificar_vivo.py`); agente `web-performance-auditor`; `docs/informe-final.md` con lo que
  la v2 hace igual / distinto que la v1.
- Carpeta original al día: rama `respaldo/main-local-nemotron` en el `main` local viejo; los cambios sin commitear a un
  stash con etiqueta única (anotar su SHA en la continuidad); recién ahí `main` local = `origin/main`. Si algo de esto
  se bloquea, anotarlo para el dueño y no forzarlo.
- Worktrees viejos a la Papelera + `git worktree prune`; ramas mergeadas fuera.
