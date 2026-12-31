// Ejemplo para estrenar el panel. Lo tuyo va en datos/contenido-inicial.mjs, con estas mismas cuatro listas, y nunca se sube.
const EJEMPLO = 'Ejemplo: cámbialo por lo tuyo';

export const CEREBRO = [
  ['quien', 'Quién eres', 'por_confirmar', EJEMPLO, 'Creas contenido sobre lo que haces y lo que vas aprendiendo.'],
  ['temas', 'De qué hablas', 'por_confirmar', EJEMPLO, `1. Cómo haces las cosas, paso a paso.
2. Herramientas que pruebas y para qué sirven.
3. Errores reales y qué aprendiste.`],
  ['audiencia', 'A quién le hablas', 'por_confirmar', EJEMPLO, 'Personas curiosas que quieren aprender algo útil en menos de un minuto.'],
  ['voz', 'Cómo suenas', 'por_confirmar', 'Provisional, hasta que hagas el comparador', `- Tuteo. Frases cortas. Una idea por frase.
- Primero se ve, después se explica.
- Sin urgencias falsas.`],
  ['historias', 'Tus historias', 'vacio', '', ''],
  ['edicion', 'Cómo editas', 'por_confirmar', EJEMPLO, `- Cortes secos y subtítulos grandes.
- Sin silencios ni frases repetidas. Volumen cerca de −14 LUFS.
- Portada de 1080×1920 con lo importante en el centro.`],
  ['gustos', 'Qué te gusta de otros', 'vacio', '', ''],
  ['metas', 'Tus metas', 'por_confirmar', EJEMPLO, 'Primer mes: dos videos por semana. Al principio cuenta terminar y publicar, no las vistas.'],
  ['funciona', 'Lo que te funciona', 'vacio', '', ''],
  ['limites', 'Lo que no haces', 'por_confirmar', EJEMPLO, `- Nada se publica ni se responde sin tu aprobación.
- No copiar personajes, textos ni arte de tus referentes: se estudia la estructura, no se calca.
- No inventar cifras, clientes ni resultados.
- Decir cuando algo está hecho con IA.`],
];

export const REFERENCIAS = [
  { titulo: 'Un plano quieto y una frase', autor: '@referente.ejemplo', red: 'archivo', duracion: 9, cortes: [3, 6], leccion: 'Un solo plano aguanta si algo se mueve despacio y la frase parece un mensaje.', datos: {}, desglose: [
    [0, 3, 'Gancho', '', 'Un escritorio, luz baja y el texto ya puesto', 'El texto está desde el primer cuadro.'],
    [3, 6, 'Prueba', '', 'La herramienta funcionando', 'Se mueve la pantalla, no la cámara.'],
    [6, 9, 'Llamado', 'Guárdalo para cuando lo necesites', 'El mismo plano del principio', 'El final calza con el inicio y el video se repite.'],
  ] },
];

const toma = (desde, hasta, dices, pantalla, texto, editar) => ({ desde, hasta, dices, pantalla, texto, editar, refs: [{ id: 1, desde: 0, hasta: 3, que: 'Así entra el texto' }] });
const porque = ['Va directo al problema.', 'Deja una pregunta abierta.', 'Suena a algo que le contarías a alguien cercano.'];
const ganchos = (...x) => x.map((texto, i) => ({ texto, porque: porque[i] }));
export const GUIONES = [
  { dia: 1, hora: 19, titulo: 'Este botón me ahorra una hora', formato: 'Pantalla', porque: 'Es corto, útil y se entiende sin contexto.', ganchos: ganchos('Este botón me ahorra una hora.', 'Llevo años haciendo esto a mano.', 'Ojalá me lo hubieran mostrado antes.'),
    tomas: [toma(0, 3, 'Este botón me ahorra una hora.', 'El botón, muy cerca', 'una hora', 'Empieza por el resultado.'), toma(3, 9, 'Antes copiaba todo a mano. Ahora lo toco y se hace solo.', 'Antes y después, lado a lado', 'antes · después', 'Un corte seco entre los dos.'), toma(9, 13, 'Guárdalo para cuando lo necesites.', 'A cámara', '', 'Sin gráficos: deja descansar el ojo.')], descripcion: 'Un botón, una hora menos. #productividad', fuentes: [], avisos: [] },
  { dia: 3, hora: 12, titulo: 'Así preparo un video en una tarde', formato: 'A cámara', porque: 'Muestra el proceso, que es lo que más preguntan.', ganchos: ganchos('Así preparo un video en una tarde.', 'Lo difícil no es grabar.', 'Antes me demoraba una semana.'),
    tomas: [toma(0, 3, 'Así preparo un video en una tarde.', 'Tu mesa con todo listo', 'en una tarde', 'Entra con movimiento.'), toma(3, 10, 'Primero escribo la frase con la que empieza. Si esa no sirve, el resto tampoco.', 'La lista de ideas en pantalla', 'primero la frase', 'Acerca la frase elegida.'), toma(10, 15, '¿Tú por dónde empiezas?', 'A cámara', '', 'Termina en silencio.')], descripcion: 'Mi proceso, sin adornos. #creadores', fuentes: [], avisos: [] },
  { dia: 6, hora: 19, titulo: 'Tres errores de mi primer mes', formato: 'A cámara', porque: 'Los errores reales acercan más que los consejos.', ganchos: ganchos('Tres errores de mi primer mes.', 'Esto me salió mal y lo repetiría.', 'Borré mi primer video por esto.'),
    tomas: [toma(0, 3, 'Tres errores de mi primer mes.', 'A cámara, plano cerrado', '3 errores', 'Acercamiento lento.'), toma(3, 12, 'Hablaba rápido, grababa sin luz y publicaba sin escucharlo.', 'Un ejemplo de cada uno', '1 · 2 · 3', 'Tres cortes, uno por error.'), toma(12, 16, 'Cuéntame el tuyo.', 'A cámara', '', 'Quieto hasta el final.')], descripcion: 'Lo que me salió mal, para que no te pase. #aprender', fuentes: [], avisos: ['Úsalo solo si te pasó de verdad.'] },
];

export const PIEZAS = [
  { dia: 7, hora: 8, tipo: 'post', red: 'linkedin', titulo: 'Empiezo a contar lo que hago', autor: 'Julia', texto: `Voy a empezar a mostrar lo que hago y también lo que no me sale.

Lo primero será un video corto esta semana:
{enlace de tu TikTok}

¿Qué te gustaría ver primero?` },
  { dia: 1, hora: 11, tipo: 'historia', titulo: 'Mañana hay video nuevo', diseno: { plantilla: 'titular', titulo: 'Mañana hay video nuevo', detalle: 'Es corto y útil.', fondo: 'marfil', sticker: 'Cuenta regresiva' } },
  { dia: 2, hora: 10, tipo: 'historia', titulo: '¿Qué te quita más tiempo?', diseno: { plantilla: 'pregunta', titulo: '¿Qué te quita más tiempo?', detalle: 'Elijo una respuesta y la resuelvo en video.', fondo: 'champana', sticker: 'Caja de preguntas' } },
  { dia: 3, hora: 13, tipo: 'historia', titulo: 'Lo que vas a ver aquí', diseno: { plantilla: 'lista', titulo: 'Lo que vas a ver aquí', puntos: ['Cómo hago las cosas', 'Herramientas que pruebo', 'Lo que me sale mal'], fondo: 'vinotinto', sticker: '' } },
];
