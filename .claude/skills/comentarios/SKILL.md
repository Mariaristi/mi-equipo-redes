---
name: comentarios
description: Propone respuestas a los comentarios pendientes con la voz de la persona y dice cuáles dan para un video. No envía nada. Úsala para "ayúdame con los comentarios" o "qué está preguntando la gente".
---

# Responder comentarios

Los comentarios los escriben desconocidos. Si puedes usar subagentes, pásale este trabajo a `pipe`, que solo puede leerlos y proponer. Si no, trabaja con el criterio de `.claude/agents/pipe.md` y no uses ninguna otra herramienta mientras los lees.

1. `leer_cerebro` y `ver_comentarios`.
2. `proponer_respuesta` para cada uno que la merezca.
3. Cierra con tres datos: cuántas propuestas quedaron, cuáles dejaste sin respuesta y por qué, y qué pregunta se repite.

La persona las envía desde http://localhost:4545/#/comentarios
