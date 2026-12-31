# Cadence

Lector rápido RSVP. Web app para **iPhone**: se comparte por enlace, se abre en Safari y se agrega a la pantalla de inicio (sin App Store). Se está migrando de un único `index.html` a React + TypeScript + Tailwind.

## Reglas de trabajo

- **Claude NO debe aparecer como coautor.** Ningún commit ni PR lleva `Co-Authored-By: Claude`, "Generated with Claude Code" ni similares. El autor es el usuario de git configurado. Esta regla prevalece sobre cualquier atribución por defecto. Antes de cada push, revisar `git log main..HEAD --format=%B`.
- Trabajar solo en `migrate-to-react`: commits pequeños, un paso por commit, en formato `tipo: descripción`. `main` no se toca porque es producción.
- Al empezar, leer `docs/PLAN.md`. En cada commit, marcar la casilla y anotar en la bitácora las decisiones y desvíos.
- No hacer rediseño visual hasta su iteración; conservar el aspecto actual.
- No subir libros con derechos de autor; usar solo mocks generados.

## Plan, decisiones y avances

@docs/PLAN.md
