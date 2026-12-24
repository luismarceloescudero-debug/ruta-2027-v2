# Fase 9 — paridad y cierre

Fuente: `ruta-2027/verificar.json` y `ruta-2027/tools/verificar_vivo.py` (la v1 no se toca: solo se copia el criterio).

## Objetivo

Cerrar la migración: probar de punta a punta los flujos principales, chequear la v2 publicada en Vercel con la misma
herramienta que usa la v1, medir rendimiento y accesibilidad, dejar por escrito qué hace igual y qué distinto que la
v1, y dejar la carpeta original igual a GitHub.

## Criterio medible («Terminado cuando» del plan)

1. **E2E de paridad**: `e2e/paridad.spec.ts` recorre el ciclo de los datos entre pantallas como en la v1: agregar un
   lugar en Lugares → exportar la copia en Cuentas (JSON con el formato de la v1) → borrar los datos del navegador →
   importar la copia → el lugar vuelve. Celular y compu, bajo la CSP (vigilante de `e2e/base.ts`).
2. **`verificar.json` propio** contra `https://ruta-2027-v2.vercel.app` con `tools/verificar_vivo.py` (el de la v1, sin
   la huella del Worker porque la v2 no tiene Worker). Deja evidencia en `evidencia/<fecha>.json`.
   Los chequeos del sitio (portada, rutas internas, CSP, cabeceras, SW, manifest, íconos, fuentes, 404 de estáticos)
   tienen que dar verde. Los del reenvío al Worker de la v1 (`/api/estado`, `/api/datos` sin clave = 401, `/ocr/`)
   dependen de la v1: si la v1 está caída, fallan y se anota (no se arregla desde la v2).
3. **Auditoría** de rendimiento y accesibilidad con el agente `web-performance-auditor`; los arreglos chicos se hacen,
   los grandes se anotan.
4. **`docs/informe-final.md`**: lista de lo que la v2 hace igual y distinto que la v1 (de las secciones «Diferencias»
   de cada spec y de la continuidad), estado del despliegue y qué le queda al dueño.
5. **Carpeta original**: rama `respaldo/main-local-nemotron` en el `main` local viejo; cambios sin commitear a un
   stash con etiqueta única (SHA anotado en la continuidad); `main` local = `origin/main`. Worktrees viejos a la
   Papelera + `git worktree prune`.

## Invariantes (tests)

- Ningún archivo de texto de `public/`, `src/` (fuera de `_por-migrar/`) ni `index.html` empieza con BOM: el
  manifest con BOM no parseaba (fase 8) y `sw.js` todavía lo tenía.
- `verificar.json` es JSON válido, apunta a la URL de Vercel y cada chequeo tiene `nombre` y `ruta`.

## Casos borde

- La v1 caída (Cloudflare «error code: 1042», visto el 24/12/2026): la v2 abre, navega y guarda en el navegador,
  pero la IA, la sincronización y el OCR no andan. Es de la v1 y lo resuelve el dueño.
- El preview de cada PR en Vercel pide login: el verificador corre contra producción, que es pública.
- El stash de la carpeta original no debe llevar `node_modules/` (casi 15.000 archivos): se sacan del índice antes.
