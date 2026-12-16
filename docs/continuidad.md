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
