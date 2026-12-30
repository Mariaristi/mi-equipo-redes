# Mi equipo de redes

Panel local y equipo de diez agentes para llevar una marca personal en TikTok, Instagram y LinkedIn. Buscan novedades, escriben guiones, revisan la edición, proponen respuestas y leen los números. Nada se publica sin aprobación.

![Inicio del panel, con datos de ejemplo](capturas/inicio.webp)

## Usarlo

Hace falta Node.js 24 o más nuevo. En Windows, doble clic en `ABRIR MI EQUIPO.bat`; en cualquier sistema, `npm start`. Se abre en http://localhost:4545.

La guía completa está en [LÉEME.md](LÉEME.md).

## Lo que no está en este repositorio

- **Llaves, base de datos y videos.** Viven en `.env` y `datos/`, solo en el computador de cada persona.
- **Las piezas de React Bits Pro**, porque su licencia no permite publicarlas. `panel/` ya viene armado y funciona sin instalarlas. Para cambiar la interfaz, mira [pagina/README.md](pagina/README.md).

## Por dentro

| Carpeta | Qué tiene |
|---|---|
| `server/` | El servidor, las reglas y las conexiones oficiales con cada red. Sin dependencias |
| `pagina/` | La interfaz, en React |
| `panel/` | La interfaz ya armada, que es la que abre el servidor |
| `vitrina/` | La misma interfaz con datos de ejemplo. Es lo único que Vercel pone en internet |
| `.claude/` | Los diez agentes y sus habilidades para Claude Code |
| `tests/` | Pruebas (`npm test`) y un panel con datos inventados (`npm run prueba`) |
