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

## Fases (una sesión cada una, en orden; cada una termina con su PR mergeado)

| Fase | Tarea programada | Qué entrega | Terminado cuando |
|---|---|---|---|
| 3a | `ruta2027v2-f3a-base` | Solo Vite; borra Next y páginas de plantilla; dependencias reales; `vercel.json` con `framework: vite` y reenvío al Worker; CI sin deploys propios (Vercel ya publica) | `npm ci && npm run lint && npm test && npm run build` verde en la CI **y** el check de Vercel verde. Cierra el PR #1 (lo reemplaza) |
| 3b | `ruta2027v2-f3b-nucleo` | `src/lib/nucleo/` con `nucleo.js` y `almacen.js` de la v1 + tipos; tests oráculo en Vitest; borra `src/lib/noyau/` vacío | Todos los tests portados pasan; ninguna función del núcleo devuelve un valor de relleno |
| 4 | `ruta2027v2-f4-datos` | Sincronización con el Worker (`/api/datos` con la clave de la v1), pantalla **Cuentas**, importar/exportar JSON, `localStorage` con las mismas claves `ruta2027_*` | Tests con la API del Worker simulada (mismo formato que `worker/datos.js`): guardar, leer, borrar, sin clave = 401. Chequeo en vivo **solo de lectura** por el reenvío (`/api/estado` responde, `/api/datos` sin clave da 401). Nunca escribir en la base real desde una sesión sin el dueño |
| 5 | `ruta2027v2-f5-lugares` | Pantallas **Lugares** y **Tips**: lista virtual, filtros, ficha, extraer lugares de un reel con IA (`/api/ia`), contacto (mail/WhatsApp) | Mismos flujos que la v1 (Playwright); capturas en el PR |
| 6 | `ruta2027v2-f6-planear` | Pantalla **Planear**: fechas, calendario de findes, presupuesto, recomendaciones «Para tus fechas», veredicto y semáforo | Para 3 planes de ejemplo, el ranking y los totales coinciden con la v1 |
| 7 | `ruta2027v2-f7-viajes` | Pantalla **Viajes**: ruta ida/vuelta y pasos a Chile, mapa Leaflet, alojamientos, gastos reales, exportar GPX e ICS | Un viaje de ejemplo da los mismos km, noches y costo que la v1; GPX e ICS válidos |
| 8 | `ruta2027v2-f8-pwa-seguridad` | Service worker «red primero» para `index.html` y caché para archivos con hash; manifest e íconos; CSP y cabeceras en `vercel.json`; revisión con `security-auditor` | Instalable en el celular, funciona sin red, CSP sin `unsafe-inline` en scripts, sin hallazgos altos |
| 9 | `ruta2027v2-f9-paridad-cierre` | E2E de paridad v1↔v2, `verificar.json` propio contra la URL de Vercel, auditoría de rendimiento y accesibilidad, informe final; `main` local igual a GitHub | Todo verde; `docs/continuidad.md` con la lista de lo que la v2 hace igual / distinto que la v1 |

Fuera de alcance (lo decide el dueño después): cambiar el dominio de la v1 a la v2, la app Android/Expo (`movil/`),
diseño nuevo, cambios en el Worker.

## Reglas de cada sesión (van también en el prompt de cada tarea)

1. **Límite de uso** (`get_usage`): 5 h ≥ 70 % → reprogramar la misma tarea para 10 min después del reinicio y terminar.
   Semanal ≥ 60 % → no seguir la cadena, anotarlo en `docs/continuidad.md` y avisar.
2. **Worktree propio** desde `origin/main` (la 3a desde la rama del PR #1). Nunca trabajar en la carpeta original.
3. Spec corto en `docs/specs/fase-N.md` antes del código (skill `spec-primero`), tests que fallan primero.
4. Cierre global: commits chicos, docs + continuidad en el mismo PR, `gh pr checks N --watch` sin tubería,
   `gh pr merge N --rebase` solo con **todo** verde, borrar worktree y ramas, tabla de evidencia.
5. **Cadena:** al mergear, arrancar la tarea de la fase siguiente con `run_scheduled_task`. Si la fase no se pudo
   terminar, no se arranca la siguiente: queda anotado qué falta y por qué.
