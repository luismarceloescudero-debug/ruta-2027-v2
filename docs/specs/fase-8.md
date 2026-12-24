# Fase 8 — PWA y seguridad

Fuente: `ruta-2027/sw.js`, `ruta-2027/manifest.webmanifest`, `ruta-2027/icons/` y `cspPara()` / `CABECERAS` de
`ruta-2027/worker/sitio.js` (la v1 no se toca: solo se copia).

## Objetivo

La v2 se instala en el celular como la v1, abre sin conexión y se sirve con las mismas cabeceras de seguridad que la v1.

## Criterio medible («Terminado cuando» del plan)

1. **Instalable**: `public/manifest.webmanifest` igual al de la v1 (nombre, `start_url` y `scope` `/`, `display`
   `standalone`, íconos 192 y 512 `any` y `maskable`); los íconos existen en `public/icons/`. El build registra `/sw.js`.
2. **Funciona sin red**: Playwright abre la app, espera al service worker, corta la red, recarga y la app se ve
   (barra de navegación y pantalla Lugares). También abre sin red una ruta interna (`/viajes`).
3. **CSP sin `unsafe-inline` en scripts**: `vercel.json` manda para todo el sitio la CSP de la v1
   (`script-src 'self' 'wasm-unsafe-eval'`, sin `unsafe-inline` ni `unsafe-eval`), `x-content-type-options: nosniff`
   y `referrer-policy: strict-origin-when-cross-origin`. `index.html` no tiene scripts inline (el del tema pasa a
   `public/tema.js`). `vite preview` usa las mismas cabeceras, así los e2e de todas las pantallas corren bajo la CSP
   y un test falla si hay una violación (`securitypolicyviolation`).
4. **Sin hallazgos altos** en la revisión del agente `security-auditor` (Opus).

## Service worker (`public/sw.js`)

- Navegación (`index.html` y rutas internas): **red primero**; si responde bien, se guarda como `/` y se guardan los
  `/assets/*` que nombra; sin red, se sirve el `/` guardado.
- `/assets/*` (archivos con hash de Vite): **caché primero**; lo que baja bien se guarda.
- `/ocr/*`: caché propio (`ruta2027v2-ocr`), caché primero, sobrevive a los cambios de versión (como la v1).
- `/api/*` y `/datos/*`: nunca pasan por el service worker (siempre red, nunca caché: son datos del usuario).
- Otros estáticos propios (íconos, fuentes, `vendor/`, manifest, `tema.js`): caché primero, red de respaldo.
- Pedidos que no son GET o de otro origen: no se tocan.
- `install` guarda el armazón (`/`, sus `/assets/*` y la lista `SHELL`); `activate` borra cachés viejos con el prefijo
  `ruta2027v2-` salvo el actual y el del OCR.

## Invariantes (tests)

- Cada archivo de `SHELL` en `sw.js` existe en `public/` (si falta uno, `install` falla y no hay modo sin red).
- `sw.js` no guarda nada de `/api/` ni `/datos/`.
- `vercel.json`: `sw.js` con `cache-control: no-cache`; `/assets/*` inmutable.
- Ningún `<script>` inline en `index.html`.

## Casos borde

- Primera visita sin red: no hay nada guardado → el navegador muestra su error (igual que la v1).
- Respuesta de navegación con error (404/500) o redirección: se entrega tal cual, no se guarda.
- Despliegue nuevo: la navegación trae el HTML nuevo y se guardan sus assets; los viejos quedan en el caché hasta que
  cambie `VERSION` en `sw.js` (crecimiento chico: un juego de assets por despliegue visitado).
- En desarrollo (`npm run dev`) no se registra el service worker.

## Diferencias con la v1

- La v1 nombra el caché con el hash del `index.html`; la v2 usa una constante `VERSION` y guarda al vuelo los assets
  con hash (Vite ya pone el hash en el nombre). Mismo efecto: siempre la última versión con red, la guardada sin red.
- La CSP de la v1 permite los scripts inline por hash; la v2 no tiene ninguno, así que no lleva hashes.
