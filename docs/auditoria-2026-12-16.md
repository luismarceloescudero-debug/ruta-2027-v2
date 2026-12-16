# Auditoría de Ruta 2027 v2 — 16/12/2026

Revisión de la app generada con Nemotron 3 Ultra (bloques de PowerShell pegados a mano).
Hecha con Claude Code: compilación, lint y tests reales, más revisión de seguridad y de estructura
(skills `karpathy-guidelines`, `spec-primero`, `cierre-con-evidencia`; criterios de `code-reviewer` y `security-auditor`).

## Veredicto en una línea

La v2 **no es todavía una migración**: es un cascarón que no compila, con dos frameworks mezclados
y el núcleo de cuentas vacío. La app real (`ruta-2027`, 3.306 líneas en `index.html`, 443 en `src/nucleo.js`,
71 archivos de test) sigue siendo la única que funciona.

## Evidencia (corrida en la carpeta original, con tus cambios sin commitear)

| Qué se probó | Cómo | Resultado |
|---|---|---|
| Tipos | `npx tsc --noEmit` | ❌ `ExtractSheet.tsx(75,1): error TS1109` (se corta ahí; hay más detrás) |
| Build | `npx vite build` | ❌ `Rollup failed to resolve import "@tanstack/react-query"` |
| Lint | `npx eslint .` | ❌ ESLint no arranca: `Cannot find package 'typescript-eslint'` (lo pide `eslint.config.js`) |
| Tests | `vitest` | ❌ no está instalado (no figura en `package.json`) |
| Bloque 2/3 | `Test-Path src/components/ui` | ❌ la carpeta no existe: **ningún archivo del bloque 2 se escribió**, aunque el script dijo «✅ listo» |
| Repo | `git ls-tree HEAD` | ❌ los 2 commits llevan 14.962 archivos de `node_modules` (145 MB) y 41 de `.next` |
| GitHub | `gh repo view` | Repo público y **vacío**: nada se subió todavía |

## Hallazgos, del más grave al menos

1. **Núcleo vacío.** `src/lib/noyau/index.ts` tiene ~70 funciones con el cuerpo `/* … */ return 0` (o `null`, `[]`).
   `costoViaje`, `ruta`, `precioNoche`, `veredictoDe`… devuelven siempre cero. Además `[ … ]` no es TypeScript válido.
   Los tests de `pricing.test.ts` prueban esas funciones vacías: fallarían todos.
2. **Dos apps a la vez.** `src/app/` es Next.js 14 (usa `next/link`, `next/navigation`) y `src/main.tsx` + `vite.config.ts` es Vite.
   `vercel.json` dice `"framework": "nextjs"`, `package.json` corre Vite, la CI corre `npm run start` y `npm run test` (no existen).
3. **Dependencias que faltan.** El código importa `zustand`, `@tanstack/react-query`, `@tanstack/react-virtual`, `clsx`,
   `leaflet`, `file-saver`, `vitest`; ninguno está en `package.json`. `vite.config.ts` además parte en trozos
   `ky`, `zod`, `framer-motion`, `react-hook-form`, que tampoco están.
4. **`App.tsx` apunta a páginas que no existen**: `@/pages/Planear`, `Lugares`, `Viajes`, `Tips`, `Cuentas`.
   Las que sí existen (`Home`, `About`, `Contact`) son de una plantilla genérica («Rendimiento Extremo», `hola@ruta2027.dev`).
5. **Script destructivo dentro del README** (ya sacado en esta rama): tenía `Remove-Item $base -Recurse -Force`
   sobre la carpeta del proyecto. Si alguien lo copiaba y corría, borraba todo sin Papelera.
6. **El hook de commit bajaba cosas de internet**: `.husky/pre-commit` corría `npx lint-staged`, que no es dependencia.
   Reemplazado por una guardia que frena `node_modules/`, `.next/`, `dist/` y `.env`.
7. **Service worker que congela la app** (`public/sw.js`): sirve todo desde caché primero y guarda cualquier respuesta,
   incluso de otros dominios. Después del primer uso, una versión nueva nunca llegaría al celular.
8. **Links sin filtrar**: `TipsClient.tsx:88` pone `href={t.link}` tal cual. En la app real todo link pasa por `safeUrl()`
   (un `javascript:` guardado ejecutaría código). `PlaceRow.tsx` sí filtra con `startsWith("http")`.
9. **Bloque 2 con errores aunque se hubiera escrito**: `Map.tsx` usa `useState` sin importarlo, importa `useStore`
   de `@/stores/appStore` (no existe) y deja `mapRef`, `MapPin` sin usar (con `noUnusedLocals` el build falla).

Lo que está bien y se puede aprovechar: `src/types/domain.ts` (los tipos del dominio, bien pensados),
`src/lib/almacen/puertas.ts` (la idea de «puertas» del almacén) y los diseños de componentes en `src/components/`.

## Por qué falló el bloque 2

`Set-Content` **no crea carpetas**. Como `src/components/ui/` no existía, cada archivo dio
`DirectoryNotFoundException`. El `Write-Host "✅ BLOQUE 2/3 listo"` del final se imprime igual, haya fallado o no.

## Cómo seguir (fase 3)

**Recomendación: no pedirle a Nemotron el bloque 3 con el mismo método.** Pegar bloques grandes de PowerShell
no prueba nada: el script dice «listo» aunque falle, y el núcleo vino vacío. Mejor: una fase 3 chica, con criterio medible,
que haga Claude en un worktree y que termine con el build en verde.

### Fase 3 — «Que compile con el núcleo de verdad»

Criterio de terminado: `npm ci && npm run lint && npm test && npm run build` en verde en la CI de GitHub.

1. **Un solo framework (Vite).** Borrar los `page.tsx`/`layout.tsx` de Next en `src/app/`, `next.config.mjs`, `next-env.d.ts`,
   `.eslintrc.json` viejo, `postcss.config.mjs` y `tailwind.config.ts` duplicados; `vercel.json` sin `nextjs`.
   Sacar `Home`, `About`, `Contact` de plantilla.
2. **Dependencias reales** en `package.json`: `zustand`, `@tanstack/react-query`, `@tanstack/react-virtual`, `clsx`,
   `leaflet`, `vitest`, `jsdom`; `vite.config.ts` sin los paquetes que no se usan. Scripts `test` y `preview` que existan.
3. **Núcleo de verdad**: copiar `ruta-2027/src/nucleo.js` tal cual (ya está probado) y tiparlo con un `nucleo.d.ts`,
   en vez de las funciones vacías. Pasar sus tests de `ruta-2027/tests/js/` como oráculo: tienen que dar lo mismo.
4. **Pantallas**: mover `LugaresClient`, `ViajesClient`, `TipsClient`, `CuentasClient` y `PlanearClient` a `src/pages/`,
   cambiando `next/link` por `react-router-dom`. Links por un `safeUrl()` único.
5. **Service worker**: red primero para `index.html`, caché solo para archivos con hash.
6. **CI** sin `npm run start` (Vite usa `preview`) y sin deploy a Vercel hasta que haya secretos y se decida dónde publicar.

Si de todos modos querés seguir con bloques de PowerShell, cada bloque tiene que:
crear la carpeta antes (`New-Item -ItemType Directory -Force src/components/ui | Out-Null`), escribir con
`[IO.File]::WriteAllText(ruta, texto, [Text.UTF8Encoding]::new($false))` (sin BOM) y terminar con
`npx tsc --noEmit; if ($LASTEXITCODE) { throw "no compila" }` en vez de un «✅ listo» fijo.
