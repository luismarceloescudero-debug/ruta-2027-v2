# Continuidad — Ruta 2027 v2

## Pedidos abiertos

- **16/12/2026 (PC):** «verifica la app hecha con nemotron 3 ultra … hazle una auditoria … y decime como continuar la
  migración, falta la 3». Auditoría hecha: `docs/auditoria-2026-12-16.md`.
- **16/12/2026 (PC):** «además de la fase 3, qué otras mejoras … ejecutá en sesiones separadas de manera secuencial;
  programá todo para las 16:00 de hoy … para tener la app totalmente funcional». Plan: `docs/plan-migracion.md`
  (fases 3a a 9). Programado: tarea `ruta2027v2-fases`, cada 2 h desde las 16:00; cada corrida hace la primera
  fase sin mergear (candado para que no se pisen). Corre con la app abierta y la PC prendida.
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
