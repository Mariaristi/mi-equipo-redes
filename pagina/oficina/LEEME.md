# La oficina en 3D

Todo está hecho con código, sin modelos descargados. Se usó Blender 5.3 con tarjeta gráfica.

1. `personas.py` arma a cada persona y la guarda en la carpeta de trabajo.
2. `oficina.py` pone los doce puestos y deja `oficina.blend` y `oficina.json`.
3. `retratar.py` saca las imágenes: `todo` (de día o `noche`), `mascara` (qué parte de cada pantalla se ve) y `datos` (`coordenadas.json`).
4. `objetos.py` retrata el objeto de cada quien.
5. `python a_web.py <carpeta de trabajo> ../public/oficina` las pasa a la web.

Los argumentos de cada guion están en sus primeras líneas. Si cambia el encuadre o se mueve una pantalla, hay que volver a pasar las coordenadas a `src/panel/dibujo/plano.json`: ahí van en una escala de 1000 de ancho.
