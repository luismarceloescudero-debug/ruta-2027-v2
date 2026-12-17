# Fase 7 — Viajes

Fuente: `ruta-2027/index.html` (commit `c960582`) y sus tests `tests/js/{ics,gastos,ocr,rutaaplicada,ruta-ors,mapa}.test.js`.

## Objetivo

La pantalla **Viajes** de la v2 hace lo mismo que la de la v1: lista de viajes, ficha de cada viaje (crear, editar,
eliminar), reservas pendientes, dónde dormir, la ruta de ida y vuelta con pasos a Chile, mapa Leaflet, iniciar viaje,
GPX, calendario (.ics), seguimiento de precio, gastos reales (a mano o leyendo un ticket) e itinerario con la IA.
En **Planear**, cada opción gana la ruta con el mapa y los botones para elegir la ruta (principal, directa, por Chile
con sus pasos), que recalculan km, noches y costo como en la v1.

## Criterio medible («Terminado cuando» del plan)

1. **Mismos km, noches y costo que la v1** para un viaje de ejemplo: `fixtures/ruta-v1.json` es la salida de
   `elegirRuta` de la v1 (corrida con su `tests/js/cargar.js`, sin tocarla) para una opción ficticia Mendoza → Villa
   Traful por Chile y por la ruta directa, con OSRM simulado. La v2 da los mismos `rutaInfo` (km, horas y noches de ida
   y vuelta, noches en la base), `costos`, `total`, `entra` y `alojamientos`.
2. **GPX válido**: `gpxViaje` es el del núcleo (ya probado en la fase 3b); la pantalla baja ese texto con el nombre de
   `nombreArchivoGpx`. Test: el archivo bajado parsea como XML con `<gpx>`, `<rte>`/`<wpt>`.
3. **ICS válido**: `viajeIcs` da `BEGIN:VCALENDAR` … `END:VCALENDAR` con CRLF, `DTSTART`/`DTEND` de día completo
   (hasta exclusivo), líneas plegadas como la v1 (74 caracteres más el espacio de continuación) y texto escapado (tests de `ics.test.js` de la v1, portados).
4. Tests portados de la v1 en verde: `ics`, `ruta-ors` (OSRM y respaldo `/api/ruta`), `rutaaplicada` (elegir ruta,
   nombres de Nominatim, restaurar lo de la IA, lista blanca), `gastos` (partes puras) y `ocr` (lectura de tickets
   por reglas).
5. Playwright: crear un viaje, marcar una reserva, cargar un gasto y bajar GPX e ICS (celular y compu), con el Worker
   simulado. Capturas 390×844 y 1366×768 en `docs/capturas/fase-7/`.

## Partes

- **7a** `src/lib/viajes/`: `ics.ts`, `gastos.ts` (validar, ticket por IA, ticket por OCR con reglas, resumen, set
  dorado), `ruta.ts` (OSRM + respaldo, Nominatim con cola y caché `ruta2027_nombres2`, guardar/restaurar lo de la IA,
  `alojDeRuta`, `aplicarRuta`, `elegirRuta`, links de Google Maps), `viajes.ts` (lista, `readTrip`, precio, checklist,
  itinerario, tramos para iniciar viaje).
- **7b** `src/pages/Viajes.tsx` + `src/components/viajes/*`: lista y ficha.
- **7c** `src/components/viajes/Mapa.tsx` (Leaflet de `public/vendor/leaflet/`, si no carga queda el mapa de Google
  incrustado) y `Ruta.tsx` (paradas, avisos, zona de la base), usados en Viajes y en cada opción de Planear.

## Invariantes

- Cuentas = núcleo copiado (`ajusteViaje`, `variantesRuta`, `varianteChile`, `pasosChile`, `capasMapa`, `gpxViaje`,
  `costoViaje`…): no se reescriben.
- Mismas claves: `ruta2027_nombres2` (nombres de ciudades, máx. 300), documentos `trip` con los mismos campos.
- Gastos: solo sus campos (nunca una foto), tope de 200 por viaje; la foto del ticket no se guarda.
- Todo link con datos pasa por `safeUrl()`; nada de HTML con datos (los popups del mapa se arman con `textContent`).
- OSRM y Nominatim con `referrerPolicy: "no-referrer"`; Nominatim una consulta por vez y ≥ 1,1 s entre pedidos.
- Los tests nunca llaman al Worker real, a OSRM ni a Nominatim.

## Casos borde

- Viaje sin fechas: sin ICS; sin ruta: sin mapa, sin GPX ni «Iniciar viaje».
- OSRM caído sin sesión: km aproximados y lo dice; con sesión, `/api/ruta`. Una parte de OSRM falla: se cachea lo que llegó.
- Nominatim sin nombre: «Noche de paso, km N desde X».
- Ruta elegida = principal en ida y vuelta: vuelve exacto a lo de la IA.
- Gasto con monto 0, negativo, texto o moneda rara: no se guarda. Ticket ilegible: «cargalo a mano».

## Diferencias con la v1 (a propósito)

- Google Calendar por el conector (MCP) no se porta: solo existe dentro de Claude. Queda «Descargar .ics».
- Búsquedas web dentro de la ficha (precios publicados, reseñas de alojamientos, reels de la zona) y el botón de
  servicios en ruta de las opciones quedan para la fase 9 (paridad): se muestran los servicios si el viaje ya los trae.
- El itinerario con la IA llega entero (la v1 lo muestra mientras se escribe) y se pide como JSON `{"itinerario":…}`:
  fuera de Claude la v1 llama a la IA como texto y el Worker solo responde JSON, así que ahí no arma itinerarios.
- Booking y Airbnb van directo, sin `/ir?u=` (como en fases 5 y 6).
