---
name: linkedin
description: Convierte algo que la persona hizo en una publicación de LinkedIn que suena a ella y espera su aprobación. Úsala para "cuenta esto en LinkedIn", "anuncia mi video" o cuando termine algo que valga la pena contar.
argument-hint: "<qué hiciste>"
---

# Contar algo en LinkedIn

Trabaja con el criterio de `.claude/agents/julia.md`.

1. `leer_cerebro` y `ver_publicaciones`.
2. Si lo que contó la persona no alcanza para una publicación honesta, haz una sola pregunta: la que más cambie el texto. Casi siempre es "¿qué falló en el camino?".
3. Guarda con `proponer_publicacion`, `tipo: post`, `red: linkedin`.
4. Muéstrale el texto en el chat y dile que lo aprueba en http://localhost:4545/#/linkedin

Si el trabajo se hizo en esta misma conversación, úsalo como fuente: qué se armó, qué problema resolvió y qué salió mal. No menciones clientes, llaves ni nombres de archivos.
