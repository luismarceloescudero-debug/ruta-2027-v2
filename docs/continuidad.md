# Continuidad — Ruta 2027 v2

## Pedidos abiertos

- **16/12/2026 (PC):** «verifica la app hecha con nemotron 3 ultra … hazle una auditoria … y decime como continuar la
  migración, falta la 3». Auditoría hecha: `docs/auditoria-2026-12-16.md`.
- **16/12/2026 (PC):** «además de la fase 3, qué otras mejoras … ejecutá en sesiones separadas de manera secuencial;
  programá todo para las 16:00 de hoy … para tener la app totalmente funcional». Plan: `docs/plan-migracion.md`
  (fases 3a a 9). Programado: tarea `ruta2027v2-fases`; cada corrida hace la primera fase sin mergear (candado
  para que no se pisen). Corre con la app abierta y la PC prendida.
- **16/12/2026 (PC):** «reprogramar a las 18:00 hs; con alarmas cada 30 minutos para despertar o arrancar las
  sesiones de nuevo». Hecho: la tarea ahora corre cada 30 min desde el 16/12 18:00. Si hay una corrida viva
  (candado tocado hace menos de 60 min) sale; si no, retoma la fase a medias (worktree local o rama de GitHub)
  o arranca la siguiente. Las corridas de las 14:07 y 15:37 salieron sin hacer nada (era antes de la hora).
  Después el dueño cambió la frecuencia desde la app a **cada 2 h** («está ok»): se respeta.
- **16/12/2026 (PC):** «que opus elija el modelo, esfuerzo, y bypass, auto, etc». Hecho: la tarea corre en Opus
  con esfuerzo alto; en cada fase Opus delega lo mecánico a subagentes haiku/sonnet con el esfuerzo que haga falta
  y anota en esta continuidad qué usó. El modo de permisos queda como lo guardó el dueño (Auto): Claude no lo
  cambia a bypass (regla de seguridad); si el dueño lo quiere, lo cambia él en la tarea (Editar).
- **16/12/2026 (PC):** «la idea es no agotar los límites; y que no se corten las sesiones» (límite de 5 h al 88 %).
  Hecho: esfuerzo medio; una corrida arranca solo con el límite de 5 h < 50 %; PARADA SEGURA en cada latido:
  con 5 h >= 75 % o semanal >= 60 % commitea, pushea, anota dónde quedó y termina; sigue con otra fase solo < 40 %.
  Estado de cada fase: se anota abajo al cerrarla.

## 16/12/2026 — auditoría

- La v2 no compila (tsc, vite build, eslint fallan; vitest no instalado). Núcleo `src/lib/noyau/index.ts` vacío.
- El bloque 2/3 de Nemotron no escribió nada: faltaba la carpeta `src/components/ui/` y `Set-Content` no la crea.
- Los 2 commits locales de `main` (6d5b954a, 89552731) llevan `node_modules` (145 MB): **no se suben**.
  En GitHub se empezó un historial limpio: `main` con un commit inicial mínimo y la rama de la auditoría encima.
- La carpeta original (`ruta-2027-v2`, rama `main` local) quedó como estaba: con tus cambios de la fase 1 sin commitear
  y el borrado de `node_modules` del índice ya preparado. Esos mismos cambios están copiados en la rama de la auditoría.
- PR #1 (rama `claude/ruta-2027-audit-migration-b9d983`) **abierto, sin mergear**: la CI y el deploy de Vercel
  (la app de Vercel ya está conectada al repo) fallan porque la v2 no compila. Es la base de la fase 3.
- Próximo paso: fase 3 «que compile con el núcleo de verdad» (ver auditoría), hecha en un worktree con la CI como juez.

## Estado de las fases

| Fase | Estado | Modelo y esfuerzo |
|---|---|---|
| 3a `fase-3a-base` | Hecha en PR #2 (CI y Vercel en verde, merge --rebase) | Corrida programada en Opus, esfuerzo medio; revisión con code-reviewer en Sonnet, esfuerzo medio |
| 3b `fase-3b-nucleo` | Hecha en PR #3 (CI y Vercel en verde, merge --rebase) | Opus esfuerzo medio (spec, copia fiel, tipos); portado de tests con un subagente Sonnet esfuerzo medio; revisión con code-reviewer en Sonnet |
| 4 `fase-4-datos` | Hecha en PR #4 (CI y Vercel en verde); chequeo en vivo bloqueado, ver abajo | Opus esfuerzo medio (lectura de la v1, spec, código y tests); revisión con code-reviewer en Sonnet, esfuerzo medio |
| 5 `fase-5-lugares` | Hecha en PR #5 (CI, e2e y Vercel en verde, merge --rebase) | Opus esfuerzo medio (lectura de la v1, spec, núcleo de pantalla, componentes y tests); CSS copiado por un subagente Sonnet esfuerzo bajo; revisión con code-reviewer en Sonnet, esfuerzo medio |
| 6 `fase-6-planear` | Hecha en PR #6 (CI, e2e y Vercel en verde, merge --rebase) | Opus esfuerzo medio (cálculo, oráculos, pantalla); CSS copiado por un subagente Sonnet esfuerzo bajo |
| 7 `fase-7-viajes` | Hecha en PR #7 (CI, e2e y Vercel en verde, merge --rebase) | Opus esfuerzo medio (oráculo de ruta, lógica, pantalla, mapa, e2e); tests de ics/gastos/OCR portados por un subagente Sonnet esfuerzo medio; CSS copiado por un subagente Sonnet esfuerzo bajo; revisión con code-reviewer en Sonnet, esfuerzo medio |

### 16/12/2026 — fase 3a (corrida programada de las 20:07)

- Borrado todo lo de Next.js y las páginas de plantilla; `src/app/(app)`, componentes, stores, hooks y `noyau`
  movidos con `git mv` a `src/_por-migrar/` (fuera de tsc, ESLint y Vitest). También los e2e de Playwright
  (vuelven en la fase 5) y los `Button/Card/Header` con Tailwind.
- **Decisión: sin Tailwind por ahora.** El `index.css` viejo usaba clases que no existían (`bg-paper`,
  `font-display`) y el diseño es el CSS de la v1, que se copió tal cual (tokens, fuentes, barra/riel). Si una fase
  lo necesita, lo suma con su porqué. Tampoco `lucide-react` ni `clsx`: hoy nadie los usa (los íconos son los SVG de la v1).
- **Decisión: versiones nuevas** (vite 8, vitest 5, @vitejs/plugin-react 6, react-router-dom 7, jsdom 27, eslint 9):
  con las del plan (vite 5, vitest 2, router 6) `npm audit` daba 3 críticas y 1 alta. Ahora: 0 vulnerabilidades.
  React sigue en 18.
- `vercel.json`: `framework: vite`, `dist`, reenvío de `/api`, `/datos`, `/ocr` al Worker y fallback SPA al final.
- CI: un job lint + test + build en Node 20, sin deploys propios.
- Revisión (code-reviewer en Sonnet, esfuerzo medio): sin hallazgos altos. Arreglado: se sacó la cabecera `immutable` de `/assets` (un asset viejo caía en el fallback y se cacheaba el HTML un año). **Para la fase 8:** `public/sw.js` es el de la v1 con caché fija y no se registra todavía; al registrarlo, red primero para `index.html`. Husky sin `prepare` a propósito (hook por `core.hooksPath`).
- Capturas celular y compu de `/planear` y del 404: mismo look que la v1 (riel/barra, tema Cristal).
- Al mergear el #2 se cierra el PR #1 («reemplazado por #2») y se borra su rama remota.
- Próximo paso: fase 3b `fase-3b-nucleo` (núcleo real de la v1 + tests oráculo).
### 16/12/2026 — fase 3b (misma corrida, 20:20)

- `src/lib/nucleo/nucleo.js` y `src/lib/almacen/almacen.js` = los de la v1 (commit `27524f88`) con solo cabecera
  y `export {…}`. Test `copia-fiel` lo asegura con la huella SHA-256 de la v1: si alguien edita el núcleo en la v2,
  falla. Para traer un cambio de la v1: copiar de nuevo, actualizar la huella y `npm run tipos:nucleo`.
- **Decisión: tipos generados, no escritos a mano.** `nucleo.d.ts`/`almacen.d.ts` salen de `tsc --allowJs --declaration`
  (muchos `any`, pero sin firmas inventadas). Las fases 4 a 7 pueden envolverlos con los tipos de `src/types/domain.ts`.
- Tests oráculo portados en `src/lib/nucleo/v1/`. Los casos que revisan el armado de la v1 (`index.html`,
  `tools/armar.js`, `publicar.yml`) quedaron afuera con un comentario. Los tests de funciones de pantalla
  (no del núcleo) se portan con su fase (4 a 7).
- `estaciones-patagonia.json` (OpenStreetMap, ODbL) copiado como fixture de test. Nueva dependencia dev: `fast-check`.
- Borrado `src/_por-migrar/lib/noyau/`.- Revisión (code-reviewer en Sonnet): comparó los 12 tests con la v1 assert por assert, sin cambios salvo imports;
  la huella de `copia-fiel` coincide con la v1. Ajuste aplicado: ESLint ignora solo los dos `.d.ts` generados.
  Pendiente menor: si se regeneran los tipos, nada avisa si el `.d.ts` quedó viejo (se ve en `tsc -b` si cambia una firma).
- Próximo paso: fase 4 `fase-4-datos` (sincronización con el Worker, pantalla Cuentas, importar/exportar).
### 16/12/2026 — fase 4 (misma corrida, 20:40)

- Datos con el **almacén real de la v1**: sin código, `localStorage` `ruta2027`; con código (`ruta2027_clave`),
  el Worker `/api/datos` hace de colección (lee al abrir, después de cada cambio y cada 30 s, como `fueraDeClaude`).
- `src/lib/seguridad.ts` es el único `safeUrl()`. `apiFetch` igual que la v1 (header `Clave`, `x-r27`, 200 sin JSON = `network`).
- Pantalla **Cuentas**: aviso de modo local, copia de seguridad (mismo JSON y nombre de archivo que la v1),
  «Tus dispositivos» (crear, usar, dejar el código; estado de la IA con el ID) y «Cuentas que más guardás».
  «Ver lugares» lleva a `/lugares?cuenta=…` (lo usa la fase 5).
- **Fuera de alcance, para la lista de la fase 9:** entrar con GitHub (`/auth/*`, la cookie y el callback de OAuth son
  del dominio del Worker), auditoría de búsquedas y «Buscar actualización».
- Tests con un Worker falso (`src/test/workerFalso.ts`) con el contrato de `worker/datos.js`: nunca se escribe en la base real.- Revisión (code-reviewer en Sonnet): sin altos. Arreglado: el aviso se borra cuando llegan los datos del Worker y aparece el de los 10 s (como `init()` de la v1); el código se lee una vez por pantalla (no muestra «Sincronizado» mientras conecta); `fetch` caído = `network`/`timeout`; copiar el ID sin error suelto. Tests nuevos: vuelta atrás si falla la subida, subida de lugares y viajes, sin red.
- **PARA EL DUEÑO — el Worker de la v1 no responde (16/12/2026 21:00).** `https://ruta-2027.mescudero.workers.dev/` da
  `404 error code: 1042` desde esta PC, y por el reenvío de Vercel (`https://ruta-2027-v2.vercel.app/api/estado`) llega la
  página «Page not found» de Cloudflare Workers. O sea: el reenvío de la v2 funciona, pero en `workers.dev` no hay un
  Worker atendiendo. Puede ser la red de esta PC (la continuidad de la v1 ya dice «mi red bloquea el dominio»), pero lo de
  Vercel sugiere que la ruta `workers.dev` del Worker está apagada o que la v1 se mudó de dominio. Qué hacer: abrir
  https://ruta-2027.mescudero.workers.dev en el celular con datos móviles; si no abre, en Cloudflare › Workers ›
  ruta-2027 › Settings › Domains & Routes, activar `workers.dev`. Si la v1 vive en otro dominio, hay que cambiar el
  destino en `vercel.json` y `vite.config.ts` (una línea cada uno).
  Por esto el criterio 4 de la spec (chequeo en vivo de solo lectura) quedó **sin verificar**; el contrato está probado con el Worker simulado.
  Además: las vistas previas de Vercel piden login de Vercel (Deployment Protection); la producción `ruta-2027-v2.vercel.app` es pública.
- Próximo paso: fase 5 `fase-5-lugares`.
### 17/12/2026 — fase 5 (corrida programada de las 02:07)

- `src/lib/lugares.ts`: las funciones de pantalla de la v1 (`filtered`, `rowHTML`, `fichaHTML`, `readPlace`,
  `busquedaAloj`, `msgIA`, `EXTRACT_RULES`, `showCands`, `catalog`, consultas) sin DOM. La ficha devuelve **datos**
  (links, avisos, copiar) y React la dibuja: nada de HTML con datos. Tests oráculo de `ficha.test.js` y `lugares.test.js`.
- Pantallas **Lugares** y **Tips** (`src/pages/Lugares.tsx`), hoja `<dialog>` (`Hoja`), ficha, editar/eliminar (doble
  toque), agregar a mano / desde texto / desde capturas con `/api/ia` (`src/lib/ia.ts`, con reintentos como la v1) y
  «Preguntale a tus guardados». `/lugares?cuenta=` hace lo de «Ver lugares» de la v1 (va a Tips si la cuenta solo tiene tips).
- `apiFetch` guarda el detalle del tope diario (`topeDiario()`, el `ULT_TOPE` de la v1) para el texto de `msgIA`.
- Búsqueda y filtros compartidos entre Lugares y Tips (como `S.q`/`S.f`), en el `Layout`; botón «Agregar» en las dos.
- **E2E con Playwright** (`e2e/`, `playwright.config.ts`): job `e2e` nuevo en la CI contra `vite preview`, en modo local
  (`/api/**` interceptado: nunca el Worker real). Celular (Pixel 5) y compu (1366×768). Nueva dependencia dev: `@playwright/test`.
- Capturas en `docs/capturas/fase-5/` (celular 390×844 y compu 1366×768, datos ficticios), sin errores de consola.
- **Diferencias con la v1** (para la lista de la fase 9; detalle en `docs/specs/fase-5.md`): Booking/Airbnb van directo
  (sin `/ir?u=`), coordenadas solo de `lat`/`lng` del lugar (la caché `S.geo` llega con Viajes), sin cabecera de totales
  (`#stats`), sin lista virtual (la v1 tampoco la tiene), la consulta a la IA se limpia al cambiar de pestaña.
- Revisión (code-reviewer en Sonnet, esfuerzo medio): sin altos. Arreglado: respuesta de la IA en «Preguntar» solo si es texto e ids sin repetir; tipos/estados solo con claves propias (`constructor`/`__proto__` no valen); la hoja se cierra al cambiar de pantalla; Agregar ofrece captura/texto si la IA responde después de abrir; `@cuenta` codificada en el link. Anotadas en la spec las diferencias de capturas.
- Próximo paso: fase 6 `fase-6-planear`.

### 17/12/2026 — fase 6 a medias (misma corrida, 02:35 a 03:15)

- Partes en `docs/specs/fase-6.md`. **Hechas:**
  - **6a** `src/lib/planear/evaluar.ts`: `evaluar` y zonas. Oráculo: `fixtures/evaluar-v1.json` = salida de `evaluar()` de la v1
    para 3 planes de ejemplo ficticios (generado corriendo la v1 con su `tests/js/cargar.js`, sin tocarla). **Criterio de la
    fase cumplido: mismo ranking y mismos totales que la v1** (iguales campo por campo salvo `sem`/`confianza`, que dependen del día).
  - **6b** `src/lib/planear/plan.ts` + `src/pages/Planear.tsx`: plan guardado (`ruta2027_plan`, misma migración), presupuesto,
    personas, salida, transporte, países/zonas/subzonas, zonas descartadas, findes largos y calendario 2027 con feriados.
  - **6c** `src/components/planear/Ranking.tsx`: tarjetas con avisos, origen y semáforo de cada costo, % del presupuesto,
    valores de cálculo editables y «volver a los de partida», ubicar lugares con la IA (`ruta2027_geo` o documento `geo_cache`).
  - **6d (cálculo)** `src/lib/planear/recomendar.ts`: `recomendar` con oráculo `fixtures/recomendar-v1.json` (3 planes, con
    reservado, visitado, actividad con precio y precio «en vivo»): igual a la v1.
- **Falta (próximo paso exacto):**
  1. **6d pantalla** «Para tus fechas»: `recHTML`/`recVista`/`recBind` (v1 líneas ~1741–1784) + precios en vivo
     (`recRefrescar`, `recBuscarUno` por `/api/web`, `recIAExtraer`, tope 12 por día en `ruta2027_rec`) y `vehiculoHTML`,
     `filasHTML`, `peajeForm`, `origenHTML` (~1705–1740).
  2. **6e** las 3 opciones con la IA: `levelPrompt`, `runLevel`, `genLevel`, `armar`, `cleanOp`, `opsHTML`, `soltar`,
     `descartar`, «Armar las 3 opciones con esta base» (`data-foco`), exportar (`exportarOpciones`) y guardar como viaje
     (`saveProp`). Mapa y rutas OSRM quedan para Viajes (fase 7): anotarlo en diferencias de la spec.
  3. Playwright del flujo de Planear (finde → presupuesto → ranking) en `e2e/`, capturas 390×844 y 1366×768, revisión con
     code-reviewer (Sonnet), PR, checks en verde (CI, e2e, Vercel) y merge `--rebase`.
- Google Calendar (`gcalHTML`) no se porta: en la v1 solo existe dentro de Claude (MCP); fuera de Claude no se muestra.


### 17/12/2026 — fase 6 completa en la rama (corrida 04:07, Opus esfuerzo medio, sin subagentes)

- **6d** «Para tus fechas»: `src/lib/planear/precios.ts` (+tests) y `src/components/planear/Rec.tsx`. Aparece solo con
  presupuestos armados (como la v1). Precios en vivo por `/api/web`; la IA solo lee y se valida que el monto esté escrito.
- **6e** 3 opciones: `src/lib/planear/opciones.ts` con oráculo `fixtures/opciones-v1.json` (generado corriendo la v1 con
  `tests/js/cargar.js`; el script quedó en el scratchpad de la corrida, no en el repo) y `src/components/planear/Opciones.tsx`.
  CSS de las opciones copiado de la v1 al final de `src/index.css`. `busquedaAloj` devuelve también `filtros` (como la v1).
- Playwright `e2e/planear.spec.ts` (celular y compu, Worker e IA simulados). 223 tests de Vitest en verde.
- Pendiente para fase 7 (anotado en `docs/specs/fase-6.md`, «Diferencias»): mapa/ruta OSRM, servicios en ruta, reels, reseñas y
  galería dentro de cada opción. Para fase 9: lugares destacados por zona y `/api/ref` (inflación).
- Modelos: todo lo hizo la corrida principal (Opus, esfuerzo medio); no hizo falta delegar lectura porque el código de la v1
  se leyó por rangos de líneas.

### 17/12/2026 — fase 7 (corrida programada de las 08:07, Opus esfuerzo medio)

- **Criterio cumplido: mismos km, noches y costo que la v1.** `src/lib/viajes/fixtures/ruta-v1.json` = salida de
  `elegirRuta` de la v1 (corrida con su `tests/js/cargar.js`, sin tocarla) para una opción ficticia Mendoza → Villa Traful:
  por Chile (Pehuenche/Mamuil Malal), directa, Chile ida y vuelta y Chile sin OSRM. La v2 da el mismo objeto entero
  (rutaInfo, costos, total, entra, alojamientos y nombres de las noches). El generador quedó en el scratchpad de la corrida,
  no en el repo (como el de la fase 6).
- `src/lib/viajes/`: `ruta.ts` (OSRM + respaldo `/api/ruta`, Nominatim con cola y `ruta2027_nombres2`, aplicar/restaurar la
  ruta elegida), `ics.ts`, `gastos.ts` (validar, ticket por IA y por OCR con reglas, resumen, set dorado), `ticket.ts`
  (Tesseract de `/ocr/`, solo al tocar «Leer un ticket»), `viajes.ts` (lista, ficha, precio, checklist, itinerario).
  Tests de la v1 portados: `ics`, `gastos`, `ocr`, `rutaaplicada`, `ruta-ors`.
- Pantalla **Viajes** (`src/pages/Viajes.tsx`, `src/components/viajes/`): lista, ficha (crear, editar, eliminar con doble
  toque), reservas, dónde dormir (el mismo componente de Planear), ruta con mapa Leaflet de `/vendor/leaflet/` (si no carga,
  mapa de Google incrustado), iniciar viaje, GPX, .ics, seguimiento de precio, gastos reales e itinerario con la IA.
- En **Planear**, cada opción muestra ahora la ruta, el mapa con los botones para elegir ruta y pasos a Chile, y el botón
  de servicios en ruta. `cargarPlan` aplica `coherenciaRuta` y `sanearDetalle` como la v1 al cargar.
- Playwright `e2e/viajes.spec.ts` (celular y compu; Worker simulado, OSRM/Nominatim/mosaicos cortados). Capturas en
  `docs/capturas/fase-7/`. `testTimeout` de Vitest a 20 s: con los 31 archivos a la vez, Planear pasaba los 5 s.
- Borrados de `src/_por-migrar/` los archivos de viajes (reemplazados). Borrada `EnMigracion.tsx` (ya no la usa nadie).
- **Diferencias con la v1** (detalle en `docs/specs/fase-7.md`): sin Google Calendar por MCP (queda .ics); búsquedas web
  dentro de la ficha (precios publicados, reseñas, reels) para la fase 9; el itinerario se pide como JSON (fuera de Claude
  la v1 no puede armarlo).
- **Para la fase 8 (CSP):** el mapa necesita `img-src https://tile.openstreetmap.org`, `connect-src` a
  `router.project-osrm.org` y `nominatim.openstreetmap.org`, `frame-src https://maps.google.com` (mapa de respaldo), y el
  OCR carga `/ocr/tesseract.min.js` y un worker (`worker-src 'self' blob:`).
- Revisión (code-reviewer en Sonnet, esfuerzo medio): sin altos. Arreglado: el mapa espera el mismo pedido de OSRM si se
  rehízo mientras tanto (antes quedaba sin la ruta real) y muestra «Calculando…» al cambiar de ruta; km del odómetro y un
  gasto a la vez ya no se pisan (y el km solo se guarda si cambió); el viaje guarda solo los lugares tildados de la lista,
  en su orden; GPX con aviso si falla; el OCR se corta al vencer los 90 s. Sin cambio: `modelTier` no existe fuera de Claude.
- Próximo paso: fase 8 `fase-8-pwa-seguridad` (service worker, manifest, CSP y revisión con security-auditor).

### 17/12/2026 14:07 — corrida programada en pausa por el límite semanal

- El límite semanal está en **63 %** (tope de la tarea: 60 %); el de 5 h en 13 %. Por la regla «semanal >= 60 %»
  la corrida no arrancó la fase 8 y solo dejó esta nota (PR de docs).
- Se renueva el **22/12/2026 a las 22:00** (hora de Argentina). Hasta entonces cada alarma va a salir sin hacer nada.
- Próximo paso (sin cambios): fase 8 `fase-8-pwa-seguridad`.
- **Para el dueño:** si querés que siga antes, subí el tope semanal en la tarea `ruta2027v2-fases` (Editar) o corré la
  fase a mano. Ojo: ya hay US$ 66,59 gastados en uso extra; seguir con el semanal alto puede sumar más.
### 24/12/2026 — fase 8 (corrida programada de las 07:58, Opus esfuerzo medio)

- **Instalable**: `public/manifest.webmanifest` e `icons/` copiados de la v1 (el manifest anterior tenía BOM y no
  parseaba; los íconos no estaban). `index.html` enlaza el ícono de Apple.
- **Sin red**: `public/sw.js` nuevo (spec en `docs/specs/fase-8.md`): portada red primero y, si responde bien, se
  guarda con sus `/assets/*`; assets, íconos y fuentes caché primero; `/ocr/*` en caché aparte; `/api` y `/datos`
  nunca pasan por el SW. Se registra solo en el build (`src/main.tsx`). Se borró `src/_por-migrar/.../SWRegister.tsx`.
- **Bug encontrado**: las 3 fuentes de `public/fonts/` estaban en el repo con 0 bytes (el navegador no las podía leer
  y la app se veía con la letra del sistema). Copiadas de la v1. Un test frena que vuelva a pasar.
- **CSP**: la de la v1 (`cspPara` de `worker/sitio.js`) en `vercel.json`, sin hashes porque ya no hay scripts inline
  (el del tema pasó a `public/tema.js`). Más `nosniff`, `referrer-policy`, `sw.js` sin caché y `/assets/*` inmutable.
  `vite preview` usa las mismas cabeceras: los 18 e2e (todas las pantallas) corren bajo la CSP y `e2e/pwa.spec.ts`
  falla si hay una violación. Los demás e2e bloquean el SW (`serviceWorkers: 'block'`) para que `page.route` siga
  viendo los pedidos simulados.
- Pruebas: 298 Vitest y 18 Playwright en verde en la PC. Capturas en `docs/capturas/fase-8/` (con red y sin red).
- Modelos: spec, código y tests los hizo la corrida principal (Opus, esfuerzo medio); revisión de seguridad con el
  agente `security-auditor` en Opus (esfuerzo medio), como pide la tarea.
- Revisión `security-auditor` (Opus, esfuerzo medio): **sin hallazgos altos**. Arreglados: M1 (una navegación a un
  archivo no HTML ya no pisa la portada guardada), M2 (los estáticos que faltan dan 404 y no `index.html`, y el SW no
  guarda HTML con nombre de archivo), B3 (`Permissions-Policy`), B4 (el iframe de Google ya no recibe el referrer).
  Quedan sin cambio, a propósito: B1 (`tema.js`, `vendor/`, íconos y OCR quedan en caché hasta subir `VERSION` en
  `sw.js`: subirla si se cambia alguno), B2 (`/fonts/*` inmutable, de antes de esta fase), B5 (la clave en
  `localStorage`, igual que la v1; la defensa es la CSP), B6 (`style-src 'unsafe-inline'` y `img-src https:`, como la
  v1; ajustarlos es para la fase 9) y B7 (`safeUrl` es el de la v1 tal cual).
- Revisión `code-reviewer` (Sonnet, esfuerzo medio): encontró que un test de texto de `sw.js` fallaba después de
  Prettier (la CI iba a dar rojo). Arreglado de raíz: `src/pwa/sw.test.ts` corre el `sw.js` real en `node:vm` con
  `caches`/`fetch` falsos y prueba el comportamiento (11 casos; con el arreglo M1/M2 quitado fallan 2). Además: `install`
  usa el mismo filtro que la navegación, `cachePrimero` cae a la red si el almacenamiento falla y guarda dentro de
  `waitUntil`, y `e2e/base.ts` hace que **todos** los e2e fallen ante una violación de CSP (probado: con `img-src 'self'`
  la prueba de Viajes falla). Sin cambio: timeout de la navegación con señal mala (para la fase 9).
- PR #9: CI (lint-test-build, e2e) y Vercel en verde. **Sin verificar en vivo**: el preview de Vercel pide login
  (protección de despliegues), así que las cabeceras y el 404 de `/assets/*` en Vercel real no se miraron con curl.
  Para la fase 9: chequearlos contra la URL de producción de Vercel (`verificar.json`).
- Próximo paso: fase 9 `fase-9-paridad-cierre`.

### 24/12/2026 — fase 9 en curso (misma corrida, Opus esfuerzo medio)

- **La v1 sigue caída**: `ruta-2027.mescudero.workers.dev` da «error code: 1042» en todo (portada incluida). Pasos
  para el dueño en `docs/informe-final.md`.
- Hecho en la rama: spec `docs/specs/fase-9.md`; `e2e/paridad.spec.ts` (lugar → copia → borrar → importar);
  `tools/verificar_vivo.py` + `verificar.json` contra la producción de Vercel (15/18; los 3 del Worker v1 fallan por
  la caída; evidencia en `evidencia/2026-12-24.json`); `sw.js` sin BOM con test que lo frena; **cabecera de la v1**
  (título, totales, cordillera, botón de tema), que faltaba en la v2; `docs/informe-final.md`.
- Worktree viejo `ruta-2027-audit-migration-b9d983` a la Papelera + `git worktree prune` (la rama local
  `claude/ruta-2027-audit-migration-b9d983` queda como respaldo; su PR #1 se cerró).
- Auditoría `web-performance-auditor` (Sonnet, esfuerzo medio): sin altos; arreglos chicos hechos (detalle en
  `docs/informe-final.md`). Revisión `code-reviewer` (Sonnet): sin altos; arreglado el nombre del diálogo que quedaba
  viejo, números y afirmaciones no probadas del informe, formato de la copia y foco al cerrar la ficha (e2e).
- PR #10. Pruebas: 321 Vitest, 20 Playwright, lint y tsc en verde en la PC.
- Después del merge: ordenar la carpeta original (rama `respaldo/main-local-nemotron`, stash con etiqueta, `main` =
  `origin/main`) y volver a correr `verificar_vivo.py` contra el deploy nuevo (PR chico de docs con la evidencia).
- Modelos: código, spec e informe por la corrida principal (Opus, esfuerzo medio); auditoría de rendimiento y
  revisión de código en Sonnet (esfuerzo medio).

### 24/12/2026 — cierre después del merge de la fase 9 (PR #10)

- Las 8 fases están mergeadas. Producción (`https://ruta-2027-v2.vercel.app`) ya tiene la fase 9: el verificador da
  **15/18**; los 3 que fallan son del Worker de la v1, que sigue caído («error code: 1042»). Evidencia actualizada.
- **Carpeta original (BASE)**, a pedido del plan:
  - Rama `respaldo/main-local-nemotron` = el `main` local viejo (`89552731`, 2 commits que nunca estuvieron en
    GitHub). **Queda solo en la PC, a propósito**: esos commits llevan casi 15.000 archivos de `node_modules`, y la
    regla del repo prohíbe subir dependencias a GitHub.
  - Los cambios sin commitear del dueño (index.html, configs de Tailwind/PostCSS, `src/pages/Cuentas.test.tsx`,
    `src/types/domain.ts` y el borrado de `node_modules` del índice) están en el stash
    `fase9-base-nemotron-20261224`, SHA **`16fe557942d9b09e208189a01a2497df89b57e44`**. Para verlos:
    `git stash show -p 16fe5579`. Para recuperarlos: `git stash apply 16fe5579`.
  - Hecho (después de esperar los 20 minutos que pide el guardia `hooks/sesiones.py`): `main` local = `origin/main`.
  - **Para el dueño:** quedaron 30 sobrantes sin seguimiento del código viejo de Nemotron en la carpeta original
    (`next.config.mjs`, `tailwind.config.*`, `postcss.config.*`, `src/app/`, `src/components/{common,places,...}`,
    `vitest.config.ts`, etc.). Todos están en la rama `respaldo/main-local-nemotron`, comprobado archivo por
    archivo. El modo automático no dejó mandarlos a la Papelera.
    - Para borrarlos a mano, en la carpeta original:

      ```powershell
      git clean -n
      ```

      Ese comando solo muestra la lista. Si la lista está bien, mandá esos archivos a la Papelera desde el Explorador.
    - Ojo: `postcss.config.*` y `tailwind.config.*` hacen que el build de los worktrees muestre un aviso de Tailwind.
