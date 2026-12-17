# Fase 5 — Lugares y Tips

Rama `fase-5-lugares`. Plan: `docs/plan-migracion.md` (fase 5). Referencia: `ruta-2027/index.html` (c960582):
`viewLugares`, `viewTips`, `rowHTML`, `filtered`, `askHTML`/`askGo`, `fichaHTML`/`openFicha`, `placeFields`/`readPlace`,
`openPlace`, `openAdd`, `extract`, `showCands`, `msgIA`, `catalog`, `busquedaAloj`, `reelUrl`, `contactoAviso`,
`consultasLeer`/`consultaAnotar`. Tests oráculo de la v1: `tests/js/ficha.test.js` y `tests/js/lugares.test.js`.

## Objetivo

Las pantallas **Lugares** y **Tips** de la v2 hacen lo mismo que en la v1: lista por región, buscar y filtrar,
ficha con acciones (reel, Google Maps, cómo llegar, Booking/Airbnb, consultar por WhatsApp/mail/Gmail, copiar),
editar y eliminar, agregar a mano o con la IA (`/api/ia`, desde texto o capturas) y «Preguntale a tus guardados».

## Criterio medible («Terminado cuando»)

1. Los tests oráculo de `ficha.test.js` y de la parte M1a/`busquedaAloj` de `lugares.test.js` pasan en Vitest
   contra `src/lib/lugares.ts` (mismas entradas, mismos links y avisos).
2. Tests de pantalla (Vitest + Testing Library) para: agrupar por región en el orden de la v1, buscar, filtrar,
   limpiar filtros, vacío y «nada con esos filtros», Tips con su búsqueda, `?cuenta=` (a Lugares o a Tips como
   `data-acct` de la v1), agregar a mano, extraer con la IA simulada (candidatos, destildar, guardar), errores de la IA
   con los textos de `msgIA`, ficha y editar/eliminar (doble toque).
3. **Playwright** (job `e2e` en la CI contra `vite preview`): agregar a mano → aparece en su región → buscar →
   abrir ficha → editar → eliminar; un tip aparece en Tips y no en Lugares.
4. Capturas celular 390×844 y compu 1366×768 de Lugares, Tips, ficha y Agregar, en el PR.

## Invariantes

- Todo link armado con datos pasa por `safeUrl()` (`src/lib/seguridad.ts`); `mailto:` solo desde `armarConsulta`
  (mail validado por `MAIL_RE`). Nunca `dangerouslySetInnerHTML`. Nunca un `<a>` dentro de un `<button>`.
- Las funciones del núcleo (`armarConsulta`, `puedeConsultar`, `contactoValido`, `anotarConsulta`, `conPrecioFecha`,
  `lugarQ`, `enc`) se usan del núcleo copiado, no se reescriben.
- Mismas claves: `ruta2027_consultas` (y `_roto` si el JSON está roto), `ruta2027_plan` (solo lectura en esta fase).
- Lo que guarda Agregar/Editar tiene la misma forma que en la v1 (`id` `p_…`, `kind: "place"`, `fuente`,
  `createdAt`, `precioFecha`, `contacto` solo con mail/wa válidos y sin perder otras claves).
- Los tests nunca llaman al Worker real: `/api/ia` y `/api/estado` simulados.

## Casos borde

- Link `javascript:` o con comillas en el id: no hay enlace. Nombre con HTML: se muestra como texto.
- Tip sin localidad ni provincia: sin Google Maps ni Cómo llegar. Sin salida en el plan: aviso «cargá tu salida».
- Alojamiento sin fechas en el plan: sin Booking/Airbnb ni consulta, con su aviso.
- Tope de 10 consultas por día y «Ya consultaste»: sin el botón, con el aviso.
- La IA devuelve algo que no es lista o sin `nombre`: «No encontré lugares claros…». Región o tipo desconocido:
  «A confirmar» / «experiencia», como la v1.
- Sin código o con la IA apagada: Agregar solo ofrece «A mano» y la consulta dice que requiere el código.

## Diferencias con la v1 (para la lista de la fase 9)

- **Booking/Airbnb van directo**, sin el desvío `/ir?u=` del Worker: `vercel.json` no reenvía `/ir` y el Worker
  hoy no responde en `workers.dev` (ver continuidad). Los links salen con `rel="noopener noreferrer"`.
- **Coordenadas para Booking/Airbnb** solo de `lat`/`lng` del lugar; la caché de ubicaciones (`S.geo`) llega con Viajes (fase 7).
- **Fotos**: fuera de Claude la v1 dice «Las fotos todavía no están disponibles en la web»; la v2 igual.
- **Lista virtual**: la v1 no virtualiza y la lista no es grande; no se agrega (`VirtualList` de `_por-migrar` queda sin usar).
- **Cabecera con totales (`#stats`)**: no está en la v2 todavía (no es de esta pantalla); queda para la fase 9.
- **«Preguntale a tus guardados»**: la respuesta se borra al cambiar de pestaña (en la v1 queda en `S.ask`).
- **Capturas**: el tope es 5 por vez (el mismo que da `limits()` del Worker en la v1) y no hay aviso de «esta vista no puede
  enviar imágenes» porque fuera de Claude la v1 siempre puede.
- **Endurecido respecto de la v1**: un tipo o estado que sea clave heredada de Object (`constructor`, `__proto__`) no cuenta
  como válido, y la respuesta de la IA en «Preguntar» se usa solo si es texto (ids sin repetir).
