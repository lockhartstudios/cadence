# Cadence

Lector rápido RSVP. Web app para **iPhone**: se comparte por enlace, se abre en Safari y se agrega a la pantalla de inicio (sin App Store). Hecha en React + TypeScript + Tailwind.

## Reglas de trabajo

- **Claude NO debe aparecer como coautor.** Ningún commit ni PR lleva `Co-Authored-By: Claude`, "Generated with Claude Code" ni similares. El autor es el usuario de git configurado. Esta regla prevalece sobre cualquier atribución por defecto. Antes de cada push, revisar `git log main..HEAD --format=%B`.
- Trabajar solo en `visual-redisign`: commits pequeños, un paso por commit, en formato `tipo: descripción`. `main` no se toca porque es producción.
- Al empezar, leer `docs/PLAN.md`. En cada commit, marcar la casilla y anotar en la bitácora las decisiones y desvíos.
- El aspecto sigue el rediseño aprobado (Fase 8 de `docs/PLAN.md`). No inventar otro estilo.
- No subir libros con derechos de autor. Solo se permiten mocks generados y clásicos de dominio público en `public/catalog/`, revisando también al traductor.

## Plan, decisiones y avances

@docs/PLAN.md
