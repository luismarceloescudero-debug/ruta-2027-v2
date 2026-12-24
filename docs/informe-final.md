# Informe final de la migración a la v2 (24/12/2026)

## En una frase

La v2 (React + Vite, en https://ruta-2027-v2.vercel.app) ya tiene todas las pantallas de la v1 con el mismo diseño,
los mismos números y la misma seguridad. Es instalable y abre sin red (probado en Chromium; falta probarlo en el teléfono). **Pero hoy no está «totalmente
funcional»**, porque el servidor de la v1 (el Worker de Cloudflare que la v2 usa como backend) está caído. Sin él no
andan la IA, la sincronización entre dispositivos ni la lectura de tickets. La v1 tampoco anda.

## Lo que le toca al dueño (en orden)

1. **Volver a levantar el Worker de la v1.** Desde el 16/12/2026, `https://ruta-2027.mescudero.workers.dev` responde
   «error code: 1042» en todas las rutas, incluida la portada.
   - Paso a paso:
     1. Entrá a https://dash.cloudflare.com.
     2. Andá a **Workers & Pages**, abrí **ruta-2027** y entrá a **Settings › Domains & Routes**.
     3. Si `workers.dev` está apagado, activalo.
     4. Si el Worker no aparece, hay que volver a publicarlo desde el repo `ruta-2027` (su CI o `wrangler deploy`).
   - Cuando ande, corré la línea de abajo. Tienen que quedar 18 de 18 en verde:

     ```powershell
     python tools/verificar_vivo.py verificar.json
     ```
   - Si la v1 se mudó a otro dominio, hay que cambiar el destino de los reenvíos en `vercel.json` y en `vite.config.ts`.
2. **Decidir el dominio.** Hoy la v1 sigue siendo la app oficial y la v2 vive en Vercel. Pasar el dominio a la v2
   quedó fuera del plan: es una decisión tuya.
3. **Probarla en el celular.** Abrí https://ruta-2027-v2.vercel.app en Chrome, tocá «Agregar a la pantalla de inicio»
   y abrila una vez en modo avión.

## Qué se verificó

| Qué | Cómo | Resultado |
|---|---|---|
| Núcleo de cuentas y almacén iguales a la v1 | Vitest con los tests de la v1 como oráculo | verde (en la suite de 321 tests) |
| Pantallas Lugares, Tips, Planear, Viajes y Cuentas | Vitest de pantallas y Playwright (celular y compu) | verde (20 e2e) |
| Ciclo de datos entre pantallas | `e2e/paridad.spec.ts`: agregar → exportar copia (formato de la v1) → borrar → importar; foco al cerrar la ficha | verde |
| Instalable y sin red | `e2e/pwa.spec.ts` (abre sin red) y `src/pwa/sw.test.ts` (11 casos del service worker) | verde |
| CSP de la v1 sin `unsafe-inline` en scripts | `src/pwa/pwa.test.ts` y el vigilante de CSP de `e2e/base.ts` en todos los e2e | verde |
| Producción de Vercel en vivo | `tools/verificar_vivo.py verificar.json` (evidencia en `evidencia/2026-12-24.json`, del deploy anterior al merge de esta fase) | 15/18: los 3 que fallan son del Worker de la v1 caído |
| Seguridad | agente `security-auditor` (Opus), fase 8 | sin hallazgos altos; medios arreglados |
| Rendimiento y accesibilidad | agente `web-performance-auditor` (Sonnet), fase 9 | ver «Rendimiento y accesibilidad» |

## Igual que la v1

- Diseño: tokens, CSS, fuentes, íconos, barra de secciones, cabecera con la cordillera, botón de tema y totales.
- Núcleo de cuentas (`nucleo.js`) y almacén (`almacen.js`) copiados tal cual, con las mismas claves `ruta2027_*` en
  el navegador y el mismo formato en el Worker.
- Lugares y Tips (lista, filtros, ficha, editar, agregar a mano o con la IA, contacto); Planear (findes, presupuesto,
  ranking, «Para tus fechas», 3 opciones con la IA); Viajes (ruta con pasos a Chile y mapa, mismos km, noches y costo,
  reservas, gastos con lectura de tickets, GPX, .ics, itinerario); Cuentas (código, copia de seguridad, dispositivos).
- Seguridad: un solo `safeUrl()`, nada de HTML armado con datos, claves solo en el Worker, la misma CSP, `nosniff`.
- Service worker: portada red primero, sin red abre la última guardada, OCR en caché aparte.

## Distinto de la v1 (a propósito o pendiente)

**A propósito:**
- Booking y Airbnb van directo, sin el desvío `/ir?u=` del Worker; los links salen con `rel="noopener noreferrer"`.
- Google Calendar por el conector de Claude no se porta (solo existe dentro de Claude); queda «Descargar .ics».
- El itinerario con la IA llega entero (la v1 lo muestra mientras se escribe) y se pide como JSON.
- «Entrar con GitHub» (`/auth/*`) no aplica: la cookie es del dominio del Worker. Desde Vercel se usa el código.
- El caché del service worker usa una constante `VERSION` en lugar del hash del `index.html`. La portada y los assets
  se actualizan igual; `tema.js`, `vendor/` e íconos solo cambian si se sube `VERSION` (ver pendientes).
- La CSP no lleva hashes de scripts porque la v2 no tiene scripts inline.
- Cada pantalla tiene dos `<h1>` (la cabecera y el título de la pantalla); la v1 tiene uno.
- Más estricta que la v1: `Permissions-Policy`, el iframe de Google sin referrer, y claves como `__proto__` no
  valen como tipo o estado.

**Pendiente** (depende del Worker o de búsquedas web que hoy no se pueden probar en vivo):
- Ajuste por inflación de `/api/ref` en Planear: hoy `recomendar` y `evaluar` corren sin `ref`.
- Lugares destacados por zona dentro de las opciones de Planear.
- Búsquedas web dentro de la ficha del viaje (precios publicados, reseñas, reels) y el botón de servicios en ruta en
  las opciones. Los servicios se muestran si el viaje ya los trae.
- «Preguntale a tus guardados»: la respuesta se borra al cambiar de pestaña.
- Auditoría de búsquedas y «Buscar actualización» (eran de la CI de la v1).
- Bajas de la revisión de seguridad que quedaron anotadas en `docs/continuidad.md` (fase 8): subir `VERSION` en
  `sw.js` cuando cambien `tema.js`, `vendor/` o los íconos; `/fonts/*` inmutable; ajustar `style-src` e `img-src`.

## Rendimiento y accesibilidad

Medido por el agente `web-performance-auditor` (Sonnet), en Chromium contra la producción de Vercel **antes de esta
fase** (sin la cabecera ni la precarga de la fuente: hay que volver a medir después del merge). Es la mediana de
3 cargas en frío. No hay datos de campo y no se corrió Lighthouse. **Sin hallazgos altos.**

| Dispositivo | TTFB | FCP / LCP | CLS | Transferido |
|---|---|---|---|---|
| Celular 390×844 | 142–170 ms | 0,30–0,54 s | 0 | 259 KB (7 pedidos) |
| Celular con señal mala (1,6 Mbps, 150 ms, CPU 4×) | ~245 ms | 1,42–1,52 s | 0–0,05 | 259 KB |
| Compu 1366×768 | 141–163 ms | 0,30–0,52 s | 0–0,03 | 259 KB |

- **Arreglados en la fase 9:**
  - Al cerrar una hoja, el foco vuelve a donde estaba (`useLayoutEffect`).
  - El diálogo se llama como su título (antes no tenía nombre para el lector de pantalla).
  - El campo «Agregar algo para reservar o llevar» tiene nombre.
  - La fuente principal se precarga.
  - Leaflet de `/vendor` se guarda una semana en el navegador.
- **Quedan anotados:**
  - El anillo de foco en tema claro tiene poco contraste (1,6:1). Es el color de la v1 (`--ruta`) y cambiarlo es
    diseño: lo decide el dueño.
  - Hay un salto chico (CLS 0,05) por el aviso «Modo local» con señal mala.
  - El caché del service worker crece un juego de assets por deploy visitado, porque `VERSION` es fija.
  - El polling de 30 s vuelve a dibujar la pantalla aunque no haya cambios.
  - Las pestañas de presupuestos no tienen `tabpanel`.
  - Todas las rutas tienen el mismo `<title>`.
  - Hay toques de 43 px (el mínimo recomendado es 44).
