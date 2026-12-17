# Fase 6 — Planear

Rama `fase-6-planear`. Plan: `docs/plan-migracion.md` (fase 6). Referencia: `ruta-2027/index.html` (c960582),
bloque «Planear» (líneas ~1362–2760): `PLAN_DEF`, `evaluar`/`rankHTML`, `recomendar` («Para tus fechas»), `calHTML`
(calendario de findes), `viewPlanear`/`bindPlanear`, `opsHTML` y la generación de las 3 opciones con la IA (`levelPrompt`,
`runLevel`, `armar`), veredicto y semáforo (`veredictoDe`, `semaforo`, `rangoDeFilas` del núcleo).

## Objetivo

La pantalla **Planear** de la v2 hace lo que la de la v1: salida, fechas, personas, transporte, presupuesto (tope o
aproximado, ARS o USD), países y zonas; calendario 2027 con feriados y findes largos; «¿Qué rinde más con tu plata?»
(ranking de bases con costo puerta a puerta, veredicto y semáforo); «Para tus fechas»; y las 3 opciones con la IA.

## Criterio medible («Terminado cuando»)

1. **Para 3 planes de ejemplo, el ranking y los totales coinciden con la v1**: `src/lib/planear/evaluar.test.ts` compara
   `evaluar()` de la v2 contra lo que devuelve `evaluar()` de la v1 (fixture `src/lib/planear/fixtures/evaluar-v1.json`,
   generado corriendo la v1 con su `tests/js/cargar.js`; datos ficticios). Iguales campo por campo salvo `sem`/`confianza`,
   que dependen del día en que se corre.
2. Tests de pantalla (Vitest + Testing Library) del formulario, el calendario y el ranking; Playwright del flujo principal.
3. Capturas celular 390×844 y compu 1366×768 en el PR.

## Partes (cada una se commitea y pushea; una corrida puede cortar entre partes)

- **6a — cálculo** (hecha): `evaluar`, zonas (`paisDe`, `enZonas`, `excluido`, `baseList`) en `src/lib/planear/evaluar.ts`.
- **6b — plan guardado y formulario** (hecha): `PLAN_DEF` + migración vieja (`ruta2027_plan`, misma forma), formulario de salida,
  fechas, personas, transporte, presupuesto, países/zonas; calendario de findes (`calHTML`, `FERIADOS`, `FINDES`).
- **6c — ranking en pantalla** (hecha): `rankHTML` (tarjetas, costos, % del presupuesto, alertas), parámetros (`PRM_TXT`,
  «volver a los valores de partida»), ubicar lugares con la IA (`geoGo`, caché `ruta2027_geo`).
- **6d — «Para tus fechas»** (hecha): `recomendar` (oráculo `fixtures/recomendar-v1.json`), pantalla `Rec.tsx` y precios en vivo
  (`precios.ts`: reglas, IA que solo lee, tope de 12 por día en `ruta2027_rec`, peajes). Aparece solo con presupuestos armados.
- **6e — 3 opciones con la IA** (hecha): `opciones.ts` (oráculo `fixtures/opciones-v1.json`: los 3 prompts, `cleanOp`,
  `entraOp` y `exportarOpciones` iguales a la v1) y `Opciones.tsx` (tarjetas, costos, alojamientos, descartar, exportar,
  guardar como viaje). Playwright `e2e/planear.spec.ts`.

## Diferencias con la v1 (a propósito)

- Dentro de cada opción no están todavía: mapa y ruta por caminos (`rutaHTML`, OSRM), servicios en ruta (`detalle`),
  reels de la zona, reseñas por web y galería de fotos. Son de Viajes y llegan en la **fase 7** (misma pieza para las dos pantallas).
- Booking y Airbnb van directo, sin `/ir?u=` (como en la ficha, fase 5).
- `recomendar` y `evaluar` corren con `ref` nulo (sin ajuste por inflación de `/api/ref`) hasta que la v2 lea `/api/ref`.
- Google Calendar (`gcalHTML`) no se porta: en la v1 solo existe dentro de Claude.
- Lugares destacados por zona (`destacados`) quedan para la fase 9 (paridad); `destTexto` ya los respeta si están en el plan.

## Invariantes

- Las cuentas de costo son las del núcleo copiado (`costoViaje`, `prmDe`, `ruta`, `semaforo`…): no se reescriben.
- Mismas claves de `localStorage`: `ruta2027_plan`, `ruta2027_geo`, `ruta2027_rec`.
- Todo link con datos por `safeUrl()`; nada de HTML con datos.
- Los tests nunca llaman al Worker real.

## Casos borde

- Sin salida o sin fechas: «Completá desde dónde salen y las fechas…». Origen no ubicable: pide ubicar, no calcula desde (0,0).
- Base a menos de 60 km sin alojamiento: no cuenta. Viaje en el que casi todo es ruta: «quedó afuera».
- Presupuesto en USD: se pasa a ARS con el dólar de los parámetros.
