# La interfaz del panel

React con Next.js. No corre sola: `npm run armar`, desde la carpeta principal, la convierte en archivos sueltos y los deja en `panel/`, que es lo que abre el servidor.

## Para cambiarla

1. Instala las dependencias: `npm install` dentro de `pagina/`.
2. Vuelve a poner las cuatro piezas de React Bits Pro. Son de pago y no están en el repositorio. Con tu llave en `.env.local`, como `REACTBITS_LICENSE_KEY`, corre desde la carpeta principal:

   ```
   npx shadcn@latest add @reactbits-starter/silk-waves-tw @reactbits-starter/tilted-tiles-tw @reactbits-starter/card-spread-tw @reactbits-starter/signature-tw --cwd pagina
   ```

3. Cambia lo que quieras en `src/panel/` y corre `npm run armar`.

`npm run armar:vitrina` hace lo mismo sin servidor, en `vitrina/`: empieza en cero y también se puede ver con datos de ejemplo. Esa es la versión que Vercel pone en internet.

## Dónde está cada cosa

- `src/panel/vistas/`: una pantalla por archivo. La primera es `MiOficina.tsx`.
- `src/panel/equipo.ts`: qué hace, qué necesita y qué deja cada quien. De ahí leen la oficina y el modo cámara.
- `src/panel/dibujo/oficina.ts`: lo que se enciende encima de la foto de la oficina (pantallas, tableros y zonas que se tocan). `plano.json` dice dónde queda cada cosa.
- `oficina/`: los guiones de Blender con los que se hizo esa foto. Cómo repetirla está en `oficina/LEEME.md`.
- `src/panel/edicion/` y `src/panel/montaje/`: la sala de edición. La primera pinta y compone el video; la segunda es la pantalla.
- `src/panel/archivo/`: Mi libreta.
- `src/panel/muestra/`: los datos de ejemplo y un servidor de mentira que vive en el navegador.
- `src/panel/estado.tsx`: los datos, las rutas y las acciones que comparten todas las pantallas.
- `src/components/`: piezas de React Bits. Las gratuitas están aquí, con [su licencia](src/components/LICENSE-react-bits.md).
