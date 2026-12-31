// Datos inventados para ver el panel lleno. Nada de esto es de nadie: ni las cifras, ni los nombres, ni las noticias.
// Las imágenes son dibujos 3D hechos para este proyecto y viven en /muestra.
import type { Agente, Carrusel, Clip, Comentario, Cuenta, Encargo, Guion, Metrica, Novedad, Pieza, Referencia, Red, Seccion, Todo } from "../tipos";

const H = 36e5;
const D = 24 * H;
export const ahora = () => new Date().toISOString();
const antes = (ms: number) => new Date(Date.now() - ms).toISOString();
const luego = (dias: number, hora: number, min = 0) => { const d = new Date(Date.now() + dias * D); d.setHours(hora, min, 0, 0); return d.toISOString(); };
// "Hace tantas semanas, tal día (0 es lunes), a tal hora": así siempre se nota qué día funciona mejor.
const enSemana = (semanas: number, dia: number, hora: number) => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - semanas * 7 + dia); d.setHours(hora, 10, 0, 0); return d.toISOString(); };

export const AGENTES: Omit<Agente, "frase" | "trabaja" | "encola" | "cantidad">[] = [
  { id: "abril", nombre: "Abril", oficio: "Dirección", hace: "Arma la semana y reparte el trabajo", vista: "calendario", color: "#E5A91F" },
  { id: "simon", nombre: "Simón", oficio: "Radar", hace: "Busca novedades y te dice cuáles sirven", vista: "radar", color: "#2E7DBF" },
  { id: "greta", nombre: "Greta", oficio: "Referentes", hace: "Desarma los videos que te gustan", vista: "referentes", color: "#D94F73" },
  { id: "tomas", nombre: "Tomás", oficio: "Guiones", hace: "Escribe guiones con tu voz", vista: "guiones", color: "#F0682C" },
  { id: "vera", nombre: "Vera", oficio: "Edición", hace: "Edita tus videos y saca la versión de cada red", vista: "montaje", color: "#7A5CCB" },
  { id: "luna", nombre: "Luna", oficio: "Historias", hace: "Mantiene vivas las historias", vista: "historias", color: "#EE8DB4" },
  { id: "pipe", nombre: "Pipe", oficio: "Comunidad", hace: "Propone respuestas a los comentarios", vista: "comentarios", color: "#35A06B" },
  { id: "julia", nombre: "Julia", oficio: "LinkedIn", hace: "Convierte lo que haces en publicaciones", vista: "linkedin", color: "#27597F" },
  { id: "iris", nombre: "Iris", oficio: "Estadísticas", hace: "Lee tus números y dice qué repetir", vista: "estadisticas", color: "#1D9C97" },
  { id: "olmo", nombre: "Olmo", oficio: "Estilo", hace: "Cuida que todo suene a ti", vista: "estilo", color: "#97683C" },
];
export const ENCARGO: Record<string, string> = { semana: "abril", radar: "simon", referencia: "greta", guion: "tomas", edicion: "vera", historias: "luna", respuestas: "pipe", linkedin: "julia", metricas: "iris", estilo: "olmo", libre: "abril" };

const VIDEOS: [string, number, number, number, number, number, Red, string, string][] = [
  ["Mi portátil también se cansa", 1, 1, 19, 13, 41800, "instagram", "portatil", "Meme"],
  ["Cuatro herramientas que abro a diario", 1, 3, 12, 28, 21400, "tiktok", "carpetas", "Lista"],
  ["Tu web no sale en Google: mira esto", 2, 1, 19, 22, 36800, "tiktok", "lupa", "Pantalla"],
  ["Le conté mi semana a una IA", 2, 4, 18, 41, 8900, "instagram", "burbujas", "A cámara"],
  ["Este botón me ahorra una hora", 3, 1, 19, 17, 52100, "instagram", "cursor", "Pantalla"],
  ["Conecté dos apps sin código", 3, 3, 12, 33, 14200, "tiktok", "enchufe", "Pantalla"],
  ["Mi escritorio de noche", 3, 5, 10, 24, 9700, "instagram", "lampara", "A cámara"],
  ["Así grabo con el celular", 4, 1, 19, 19, 31500, "tiktok", "aro", "Detrás de cámaras"],
  ["Probé tres micrófonos baratos", 4, 3, 12, 46, 12800, "instagram", "microfono", "Reseña"],
  ["Cuando la IA cambia lo que no le pediste", 4, 6, 11, 8, 27300, "tiktok", "teclado", "Meme"],
  ["Mi calendario se llena solo", 5, 1, 18, 26, 18700, "instagram", "calendario", "Pantalla"],
  ["La cámara que uso y la que no", 5, 4, 18, 52, 6100, "tiktok", "camara", "Reseña"],
  ["Atajos que nadie usa", 6, 2, 12, 15, 16900, "tiktok", "teclado", "Lista"],
  ["Cómo nombro mis archivos", 6, 5, 10, 31, 5400, "instagram", "cafe", "A cámara"],
  ["Audífonos: tres semanas después", 7, 3, 19, 38, 9900, "instagram", "audifonos", "Reseña"],
  ["Un celular, todo el video", 8, 1, 19, 21, 22600, "tiktok", "celular", "Detrás de cámaras"],
  ["Lo primero que grabé", 10, 2, 12, 35, 3100, "tiktok", "camara", "A cámara"],
  ["Tres pestañas que cierro", 11, 1, 19, 18, 12400, "instagram", "cursor", "Lista"],
  ["Hablé con una hoja de cálculo", 13, 4, 18, 44, 4200, "tiktok", "calendario", "Pantalla"],
  ["Qué hay en mi maleta", 15, 1, 19, 29, 7600, "instagram", "audifonos", "Lista"],
  ["Mi primera automatización", 17, 3, 12, 58, 2300, "tiktok", "enchufe", "A cámara"],
  ["Hola, esta es mi primera vez aquí", 19, 1, 19, 16, 5900, "instagram", "burbujas", "A cámara"],
];
const metricas = (): Metrica[] => VIDEOS.map(([titulo, s, dia, hora, duracion, vistas, red, foto, formato], i) => ({
  id: i + 1, red, externo_id: `muestra-${i}`, titulo, url: "", portada: `${foto}.webp`, publicado: enSemana(s, dia, hora), duracion, vistas, alcance: Math.round(vistas * 0.83),
  me_gusta: Math.round(vistas * (0.058 + (i % 4) * 0.009)), comentarios: Math.round(vistas * (0.004 + (i % 3) * 0.002)), compartidos: Math.round(vistas * (0.009 + (i % 5) * 0.003)), guardados: Math.round(vistas * (formato === "Lista" ? 0.041 : 0.014)),
  seg_vistos: Math.round(duracion * (0.74 - Math.min(0.36, duracion / 150)) * 10) / 10, origen: i % 6 === 5 ? "a mano" : "Buffer", formato,
}));
const seguidores = () => (["instagram", "tiktok"] as Red[]).flatMap((red, k) => Array.from({ length: 70 }, (_, i) => ({ red, dia: new Date(Date.now() - (69 - i) * D).toISOString().slice(0, 10), seguidores: Math.round((k ? 640 : 910) + i * (k ? 21 : 26) + Math.max(0, i - 40) ** 1.6 * (k ? 4.1 : 5.4) + Math.sin(i / 3) * 14) })));

const referencia = (id: number, titulo: string, archivo: string, foto: string, leccion: string, bloques: [number, number, string, string, string, string][]): Referencia => ({
  id, titulo, autor: "@referente.ejemplo", red: "archivo", url: "", archivo, portada: `${foto}.webp`, hoja: "", duracion: bloques.at(-1)![1], cortes: bloques.slice(1).map((b) => b[0]),
  desglose: bloques.map(([desde, hasta, funcion, dice, pantalla, truco]) => ({ desde, hasta, funcion, dice, pantalla, truco })), leccion, transcripcion: bloques.map((b) => b[3]).filter(Boolean).join(" "), datos: {}, estado: "lista", publicado: null, creado: antes((id + 3) * D),
});
const referencias = (): Referencia[] => [
  referencia(1, "El que presenta a todo su equipo", "mi-equipo.mp4", "equipo", "Cambia de imagen cada dos segundos y medio, y cada cambio trae una idea nueva. La frase corta va arriba; abajo no compite nada.", [[0, 2.5, "Gancho", "Este es todo mi equipo.", "Todo el equipo de frente", "La frase entra con la primera palabra"], [2.5, 5, "Giro", "Cabe en una pantalla.", "Un portátil con un chat abierto", "Corte seco, sin transición"], [5, 7.5, "Prueba", "Uno escribe, otro responde.", "Mensajes que suben", "Cada mensaje entra con su frase"], [7.5, 10, "Giro", "Ninguno publica solo.", "Un celular que gira", "La cámara rodea el objeto"], [10, 12.5, "Cierre", "Yo apruebo con un clic.", "Un botón y un cursor", "El clic cae con la última palabra"]]),
  referencia(2, "Un plano y una frase", "portatil.mp4", "portatil", "Un solo plano aguanta si algo se mueve despacio y la frase parece un mensaje.", [[0, 1.2, "Gancho", "", "El portátil quieto, los mensajes flotan", "Movimiento lento de cámara"], [1.2, 2.5, "Cierre", "", "La cámara termina de girar", "Vuelve al inicio sin que se note"]]),
  referencia(3, "El clic que resuelve todo", "cursor.mp4", "cursor", "Muestra primero el resultado y después cómo se llega.", [[0, 1.1, "Gancho", "", "El cursor llega al botón", "Color plano de fondo"], [1.1, 2.5, "Prueba", "", "La cámara rodea el botón", "Un solo objeto en pantalla"]]),
];

type T = [number, number, string, string, string, string, number?];
const guion = (id: number, titulo: string, formato: string, estado: string, dias: number | null, hora: number, ganchos: string[], tomas: T[], x: Partial<Guion> = {}): Guion => ({
  id, titulo, formato, estado, porque: "", duracion: tomas.length ? Math.round(tomas.at(-1)![1]) : null, gancho: 0, ganchos: ganchos.map((texto, i) => ({ texto, porque: ["Empieza con una cifra y deja una pregunta abierta.", "Va directo al problema de quien mira.", "Suena a algo que le contarías a una amiga."][i % 3] })),
  tomas: tomas.map(([desde, hasta, dices, pantalla, texto, editar, ref]) => ({ desde, hasta, dices, pantalla, texto, editar, refs: ref ? [{ id: ref, desde: ref === 1 ? Math.min(10, Math.floor(desde / 2.5) * 2.5) : 0, hasta: ref === 1 ? Math.min(12.5, Math.floor(desde / 2.5) * 2.5 + 2.5) : 2.5, que: "Así entra el texto y así de rápido cambia." }] : [] })),
  descripcion: "", redes: ["tiktok", "instagram"], fecha: dias === null ? null : luego(dias, hora), fuentes: [], avisos: [], video: "", portada: "", revision: {}, autor: "Tomás", creado: antes((id + 1) * D), actualizado: antes(id * H), ...x,
});
const guiones = (): Guion[] => [
  guion(1, "Todo mi equipo cabe en una pantalla", "Pantalla", "editado", 1, 19, ["Todo mi equipo cabe en una pantalla.", "Mi equipo no duerme y vive en mi portátil.", "Tengo diez agentes y ninguno publica sin mí."], [
    [0, 2.5, "Este es todo mi equipo.", "La oficina completa, desde arriba", "Este es todo mi equipo", "Entra con la cámara ya en movimiento.", 1], [2.5, 5, "Cabe en una pantalla.", "El portátil con el chat abierto", "Cabe en una pantalla", "Corte seco en la palabra cabe.", 1], [5, 7.5, "Uno escribe, otro responde.", "Los mensajes suben uno por uno", "Uno escribe, otro responde", "Cada mensaje entra con su frase.", 1], [7.5, 10, "Ninguno publica solo.", "El celular gira", "Ninguno publica solo", "Baja la música en esta frase.", 1], [10, 12.5, "Yo apruebo con un clic.", "El cursor llega al botón", "Yo apruebo con un clic", "El clic cae con la última palabra.", 1]],
    { porque: "Es la historia que más curiosidad despierta y se entiende sin contexto.", descripcion: "Diez agentes, cada uno con un solo oficio. Nada sale hasta que yo lo apruebo. ¿Qué tarea le darías al primero? #ia #automatizacion #tecnologia", video: "mi-equipo.mp4", portada: "equipo.webp",
      revision: { cuando: antes(3 * H), datos: { duracion: 12.5, ancho: 1080, alto: 1920, fps: 24, audio: true, peso: 404591 }, cortes: [2.5, 5, 7.5, 10], lufs: -14.2, puntos: [{ nivel: "bien", que: "Formato vertical", detalle: "1080 por 1920. Llena toda la pantalla." }, { nivel: "bien", que: "Buen ritmo", detalle: "Un corte cada 2,5 segundos, igual que tu referencia." }, { nivel: "bien", que: "Volumen parejo", detalle: "Suena como los demás videos de la red." }, { nivel: "aviso", que: "La tercera frase dura poco", detalle: "El texto está 2,4 segundos en pantalla. Se alcanza a leer, pero justo." }] } }),
  guion(2, "Tu web no sale en Google: mira esto", "Pantalla", "listo", 3, 19, ["Si tu web no sale en Google, mira esto.", "Google no te está ignorando. No te encuentra.", "Busqué mi propia web y no estaba."], [
    [0, 3, "Si tu web no sale en Google, mira esto.", "Tapas la cámara con la mano y la quitas", "¿Tu web no sale?", "El texto entra cuando la mano sale.", 1], [3, 8, "Escribe site, dos puntos y tu dominio.", "La búsqueda en pantalla, muy cerca", "site:tudominio.com", "Acerca la pantalla hasta que solo se vea la barra.", 1], [8, 14, "Si no aparece nada, Google todavía no la conoce.", "La página de resultados vacía", "0 resultados", "Deja un segundo de silencio.", 2], [14, 20, "Entra a Search Console y pídele que la revise.", "El botón de solicitar", "Solicitar indexación", "El clic cae con la palabra revise.", 3], [20, 23, "Vuelve en unos días y me cuentas.", "Tú, a cámara", "Me cuentas", "Termina sin despedida.", 1]],
    { porque: "Responde una duda que la gente ya busca y se resuelve en pantalla.", descripcion: "Una prueba de diez segundos para saber si Google conoce tu web. Guárdalo para cuando la necesites. #seo #google #paginasweb", portada: "lupa.webp", fuentes: [{ titulo: "Ayuda de Search Console: inspección de URLs", url: "https://support.google.com/webmasters/answer/9012289", fecha: "" }] }),
  guion(3, "Cuatro herramientas que abro todos los días", "Lista", "listo", 5, 12, ["Abro cuatro herramientas antes del café.", "Si me quitan estas cuatro, no trabajo.", "La tercera casi nadie la conoce."], [
    [0, 3, "Abro cuatro herramientas antes del café.", "La taza y el cuaderno desde arriba", "4 antes del café", "Plano cenital, sin moverse.", 2], [3, 9, "La primera me ordena las notas.", "La pantalla de tus notas", "1. Notas", "El número se queda en la esquina.", 1], [9, 15, "La segunda me escribe los correos aburridos.", "Un borrador que se llena", "2. Correos", "Acelera la escritura al doble.", 1], [15, 22, "La tercera me avisa cuando algo se rompe.", "Una alerta en el celular", "3. Alertas", "Sonido corto de notificación.", 3], [22, 28, "Y la cuarta me obliga a parar.", "Un reloj de descanso", "4. Descanso", "Cierra con la taza vacía.", 2]],
    { porque: "Las listas son lo que más guarda la gente en esta cuenta de ejemplo.", descripcion: "¿Cuál es la que no puede faltar en tu computador? #herramientas #productividad", portada: "cafe.webp" }),
  guion(4, "Conecté mi formulario con una hoja", "Pantalla", "grabado", 6, 19, ["Copiar y pegar me robaba una hora.", "Un formulario, una hoja y nada de copiar.", "Hice que dos apps se hablaran."], [
    [0, 3, "Copiar y pegar me robaba una hora.", "Tus manos en el teclado", "1 hora diaria", "Cámara rápida.", 1], [3, 12, "Conecté el formulario con la hoja.", "Las dos ventanas, una al lado de la otra", "Formulario a hoja", "Une las ventanas con una línea.", 3], [12, 20, "Ahora cada respuesta cae sola.", "Una fila nueva aparece", "Sola", "Repite la fila tres veces, cada vez más rápido.", 1]],
    { porque: "Se ve el antes y el después en la misma pantalla.", descripcion: "Una hora menos de copiar y pegar. #automatizacion", portada: "enchufe.webp", ganchos: [{ texto: "Copiar y pegar me robaba una hora.", porque: "Va directo al problema.", aprobado: true }, { texto: "Un formulario, una hoja y nada de copiar.", porque: "Muestra las piezas.", aprobado: true }, { texto: "Hice que dos apps se hablaran.", porque: "Suena a algo que contarías." }] }),
  guion(5, "Cuando la IA cambia lo que no le pediste", "Meme", "listo", 8, 11, ["Le pedí cambiar una coma.", "Solo era una coma.", "Yo: cambia la coma. Ella: rehago tu vida."], [
    [0, 3, "", "Escribes: cambia solo esta coma", "Cambia solo la coma", "Teclado muy cerca.", 2], [3, 8, "", "La pantalla se reescribe entera", "…", "Tu cara, sin decir nada. Dos segundos exactos.", 1]],
    { porque: "Un meme corto entre dos videos largos mantiene viva la cuenta.", descripcion: "Era una coma. #ia #humor", portada: "teclado.webp" }),
  guion(6, "Este botón me ahorra una hora", "Pantalla", "publicado", null, 19, ["Este botón me ahorra una hora."], [[0, 17, "Este botón me ahorra una hora.", "El botón y el cursor", "1 hora", "", 3]], { portada: "cursor.webp", video: "cursor.mp4", descripcion: "Un botón, una hora." }),
];

const pieza = (id: number, tipo: string, red: Red, titulo: string, estado: string, fecha: string | null, x: Partial<Pieza> = {}): Pieza => ({
  id, tipo, red, titulo, texto: "", medio: "", enlace: "", diseno: {}, guion_id: null, estado, envio: "automatico", fecha, sale_solo: null, frenada: 0, via: estado === "programada" || estado === "publicada" ? "buffer" : "", externo_id: "", externo_url: "", error: "", autor: "Tomás", creado: antes(id * 5 * H), actualizado: antes(id * H), problemas: [], ...x,
});
const D1 = "Diez agentes, cada uno con un solo oficio. Nada sale hasta que yo lo apruebo. ¿Qué tarea le darías al primero? #ia #automatizacion #tecnologia";
const piezas = (): Pieza[] => [
  pieza(1, "reel", "instagram", "Todo mi equipo cabe en una pantalla", "por_aprobar", luego(1, 19), { texto: D1, medio: "mi-equipo.mp4", guion_id: 1 }),
  pieza(2, "video", "tiktok", "Todo mi equipo cabe en una pantalla", "por_aprobar", luego(1, 19, 15), { texto: D1, medio: "mi-equipo.mp4", guion_id: 1 }),
  pieza(3, "post", "linkedin", "Lo que aprendí armando un equipo de agentes", "por_aprobar", luego(2, 8), { autor: "Julia", texto: "Esta semana armé diez agentes para mi contenido.\n\nEl error fue darle dos tareas al mismo: hacía mal las dos.\n\nAhora cada uno tiene un solo oficio y yo apruebo todo antes de que salga.\n\n¿Qué tarea le darías al primero?", medio: "equipo.webp" }),
  pieza(4, "historia", "instagram", "Mañana presento a mi equipo", "por_aprobar", luego(0, 20), { autor: "Luna", envio: "recordatorio", diseno: { plantilla: "titular", titulo: "Mañana presento a mi equipo", detalle: "Son diez. Ninguno desayuna.", fondo: "vinotinto", quien: "luna", sticker: "Cuenta regresiva" } }),
  pieza(5, "historia", "instagram", "¿Qué te quita más tiempo?", "por_aprobar", luego(1, 12), { autor: "Luna", envio: "recordatorio", diseno: { plantilla: "pregunta", titulo: "¿Qué te quita más tiempo en el día?", detalle: "Elijo una y la automatizo.", fondo: "champana", quien: "pipe", sticker: "Caja de preguntas" } }),
  pieza(6, "historia", "instagram", "Lo que uso para grabar", "por_aprobar", luego(2, 18), { autor: "Luna", diseno: { plantilla: "lista", titulo: "Lo que uso para grabar", puntos: ["El celular", "Un aro de luz", "Un micrófono de solapa"], fondo: "marfil", quien: "vera" } }),
  pieza(7, "post", "instagram", "Cinco atajos que nadie te cuenta", "programada", luego(4, 12), { texto: "Guárdalo: el tercero es el que más uso. #atajos #productividad", medio: "teclado.webp" }),
  pieza(8, "post", "linkedin", "Conecté un formulario con una hoja", "programada", luego(6, 8), { autor: "Julia", texto: "Un negocio copiaba pedidos a mano.\nConecté el formulario con la hoja y ahora cada pedido cae solo.\n\nFueron tres pasos y un error que me costó media tarde." }),
  pieza(9, "reel", "instagram", "Este botón me ahorra una hora", "publicada", enSemana(3, 1, 19), { medio: "cursor.mp4", guion_id: 6, texto: "Un botón, una hora." }),
  pieza(10, "post", "linkedin", "Abrí mi cuenta para contar lo que hago", "publicada", antes(9 * D), { autor: "Julia", texto: "Decidí abrir mi cuenta. Voy a contar las herramientas que uso y lo que me sale mal." }),
  pieza(11, "historia", "instagram", "Detrás de cámaras", "publicada", antes(2 * D), { autor: "Luna", medio: "aro.webp", diseno: { plantilla: "foto", titulo: "Así grabo", foto: "aro.webp" } }),
];

const comentario = (id: number, red: Red, autor: string, texto: string, video: string, horas: number, respuesta = "", estado = respuesta ? "propuesto" : "nuevo"): Comentario => ({ id, red, externo_id: `c${id}`, via: "buffer", video, autor, texto, url: "", publicado: antes(horas * H), respuesta, mia: 0, estado, sale_solo: null, error: "", creado: antes(horas * H), actualizado: antes(horas * H) });
const comentarios = (): Comentario[] => [
  comentario(1, "instagram", "ana.ejemplo", "¿Esto sirve si solo tengo el celular?", "Este botón me ahorra una hora", 1.2, "Sí. Todo lo que muestro se puede hacer desde el celular; el computador solo lo hace más cómodo."),
  comentario(2, "tiktok", "dani_prueba", "La número tres no la conocía, ¿es gratis?", "Cuatro herramientas que abro a diario", 2.6, "Tiene plan gratis y con ese me alcanza. Pago solo cuando algo me ahorra horas de verdad."),
  comentario(3, "linkedin", "Camilo Ejemplo", "¿Funciona para un negocio de tres personas?", "Lo que aprendí armando un equipo de agentes", 5, "Ahí es donde más se nota. Empieza por la tarea que más repites en la semana."),
  comentario(4, "instagram", "laura.ficticia", "Hice lo de la web y sí, no aparecía 😭", "Tu web no sale en Google: mira esto", 7, "¡Nos ha pasado a todo el mundo! Pide la revisión en Search Console y vuelve a buscar en unos días."),
  comentario(5, "tiktok", "otra_cuenta", "Parte dos ya", "Este botón me ahorra una hora", 9),
  comentario(6, "tiktok", "nico.demo", "¿Con qué hiciste la oficina?", "Mi portátil también se cansa", 11),
  comentario(7, "instagram", "vale_muestra", "Lo guardé para el lunes 💛", "Cuatro herramientas que abro a diario", 26, "Me cuentas cuál te quedó gustando.", "enviado"),
];

const novedad = (id: number, titulo: string, fuente: string, tema: string, puntaje: number, motivo: string, horas: number, medios = 1): Novedad => ({ id, titulo, url: "https://example.com/", fuente, tema, resumen: "Noticia inventada para mostrar cómo se ve el radar.", publicado: antes(horas * H), puntaje, motivo, medios, estado: "nuevo" });
const radar = (): Novedad[] => [
  novedad(1, "Una app de edición estrena subtítulos que se mueven con la voz", "Fuente de ejemplo", "Edición", 88, "Se puede mostrar en pantalla y es de hoy", 3, 3),
  novedad(2, "Un buscador resume los resultados antes de que los abras", "Diario de ejemplo", "SEO", 81, "Toca directamente a quien tiene una web", 6, 2),
  novedad(3, "Llega un micrófono de solapa que traduce mientras hablas", "Revista de ejemplo", "Aparatos", 74, "Es un aparato que puedes probar", 11),
  novedad(4, "Una IA ordena tus carpetas y te explica por qué", "Fuente de ejemplo", "IA", 69, "Tiene antes y después", 20),
  novedad(5, "Los videos de menos de veinte segundos vuelven a subir", "Blog de ejemplo", "Redes", 62, "Sirve para decidir la duración", 28),
  novedad(6, "Una hoja de cálculo que responde preguntas", "Diario de ejemplo", "IA", 57, "Se entiende sin saber programar", 40),
];

const cuentas = (): Cuenta[] => [
  { id: 1, usuario: "referente.ejemplo", red: "instagram", motivo: "Cómo empieza sus videos", datos: { seguidores: 48200, publicaciones: 310, medida: "vistas", tipica: 22000, destacados: [{ id: "x1", texto: "Mi escritorio por dentro, carpeta por carpeta", url: "https://example.com/", fecha: antes(4 * D), me_gusta: null, vistas: 310000, veces: 14.1 }, { id: "x2", texto: "El error que repito cada lunes", url: "https://example.com/", fecha: antes(8 * D), me_gusta: null, vistas: 61000, veces: 2.8 }] }, revisado: antes(3 * H), creado: antes(20 * D) },
  { id: 2, usuario: "otro.referente", red: "tiktok", motivo: "", datos: {}, revisado: null, creado: antes(6 * D) },
];

const seccion = (seccion_: string, titulo: string, estado: Seccion["estado"], contenido: string, origen = ""): Seccion => ({ seccion: seccion_, titulo, estado, contenido, origen, actualizado: antes(5 * H) });
const cerebro = (): Seccion[] => [
  seccion("quien", "Quién eres", "confirmado", "Creas contenido sobre tecnología y muestras cómo usas cada herramienta. No vendes nada: enseñas lo que pruebas.", "Lo contaste tú"),
  seccion("temas", "De qué hablas", "confirmado", "1. IA para tareas de todos los días.\n2. SEO explicado en pantalla.\n3. Apps y aparatos que pruebas.\n4. Lo que te sale mal.", "Lo confirmaste tú"),
  seccion("audiencia", "A quién le hablas", "por_confirmar", "Personas curiosas que usan el computador a diario y no programan.", "Suposición inicial"),
  seccion("voz", "Cómo suenas", "confirmado", "- Hablas de tú.\n- Frases cortas: una idea por frase.\n- Primero muestras, después explicas.\n- El humor es seco y dura poco.", "Lo elegiste en el comparador"),
  seccion("historias", "Tus historias", "por_confirmar", "El día en que un agente respondió por ti a las tres de la mañana.", "Lo contaste en otro chat"),
  seccion("edicion", "Cómo editas", "confirmado", "- Un cambio de imagen cada dos o tres segundos.\n- Letras rosadas y amarillas sobre fondo claro.\n- Memes de uno o dos segundos, nunca más.", "Lo confirmaste tú"),
  seccion("gustos", "Qué te gusta de otros", "por_confirmar", "Que muestren la herramienta en la mano y no solo hablen de ella.", "Tus videos guardados"),
  seccion("metas", "Tus metas", "por_confirmar", "Tres videos por semana durante el primer mes.", "Propuesta para arrancar"),
  seccion("funciona", "Lo que te funciona", "por_confirmar", "- Los martes en la noche hacen más vistas.\n- Lo que más guardan son las listas.", "Iris lo leyó en tus números"),
  seccion("limites", "Lo que no haces", "confirmado", "- Nada se publica ni se responde sin tu aprobación.\n- No copias frases ni diseños de otras cuentas.\n- No das cifras que no puedas mostrar.", "Lo pediste tú"),
];

const carruseles = (): Carrusel[] => [
  { id: 1, titulo: "Cinco atajos que nadie te cuenta", guion_id: null, estilo: "marfil", texto: "Guárdalo: el tercero es el que más uso. #atajos #productividad", medios: [], estado: "borrador", autor: "Tomás", creado: antes(2 * D), actualizado: antes(6 * H), laminas: [{ tipo: "portada", titulo: "Cinco atajos que nadie te cuenta", texto: "" }, { tipo: "idea", titulo: "Reabre lo que cerraste", texto: "Control, mayúscula y T. La pestaña vuelve como si nada." }, { tipo: "idea", titulo: "Captura solo un pedazo", texto: "Windows, mayúscula y S. Encierras lo que quieres y listo." }, { tipo: "idea", titulo: "Pega sin formato", texto: "Control, mayúscula y V. Se acabaron las letras raras." }, { tipo: "idea", titulo: "Busca en la página", texto: "Control y F. Funciona en casi todo." }, { tipo: "cierre", titulo: "¿Cuál no conocías?", texto: "Cuéntamelo abajo." }] },
  { id: 2, titulo: "Diez agentes, un oficio cada uno", guion_id: 1, estilo: "rosado", texto: "Así reparto el trabajo. #ia", medios: [], estado: "borrador", autor: "Tomás", creado: antes(3 * D), actualizado: antes(30 * H), laminas: [{ tipo: "portada", titulo: "Diez agentes, un oficio cada uno", texto: "" }, { tipo: "idea", titulo: "Con dos tareas, hacen mal las dos", texto: "Por eso cada quien hace una sola cosa." }, { tipo: "idea", titulo: "Ninguno publica", texto: "Dejan el borrador y esperan mi visto bueno." }, { tipo: "cierre", titulo: "¿Qué tarea le darías al primero?", texto: "" }] },
];

const CLIPS: [string, string, string, string, number | null][] = [["Presento al equipo", "hablando", "equipo.mp4", "equipo", 2], ["Repito el cierre", "hablando", "burbujas.mp4", "burbujas", 2], ["El chat en pantalla", "pantalla", "portatil.mp4", "portatil", 2], ["El clic final", "pantalla", "cursor.mp4", "cursor", 2], ["El celular gira", "apoyo", "celular.mp4", "celular", 2], ["Café y cuaderno", "fotos", "cafe.webp", "", null], ["Aro de luz", "fotos", "aro.webp", "", null], ["Micrófono", "fotos", "microfono.webp", "", null], ["Lámpara de noche", "apoyo", "lampara.webp", "", null], ["Teclas de cerca", "manos", "teclado.webp", "", null], ["Carpetas", "manos", "carpetas.webp", "", null], ["Cámara", "fotos", "camara.webp", "", null], ["Cuando se desconecta", "memes", "enchufe.webp", "", null], ["Audífonos", "fotos", "audifonos.webp", "", null], ["Base suave", "sonidos", "base.mp3", "", 14.4]];
const material = (): Clip[] => CLIPS.map(([nombre, carpeta, archivo, foto, duracion], i) => ({ id: i + 1, archivo, nombre, carpeta, sugerida: carpeta, duracion, ancho: 1080, alto: 1920, portada: foto ? `${foto}.webp` : "", guion_id: i < 4 ? 1 : null, notas: i === 1 ? "La segunda toma quedó mejor." : "", creado: antes(i * 5 * H) }));

const encargo = (id: number, tipo: string, titulo: string, estado: Encargo["estado"], horas: number, resultado = "", enlace = ""): Encargo => ({ id, tipo, agente: ENCARGO[tipo], titulo, pedido: titulo, estado, resultado, enlace, creado: antes((horas + 1) * H), cerrado: estado === "hecho" || estado === "cancelado" ? antes(horas * H) : null });

export interface Memoria {
  guiones: Guion[]; referencias: Referencia[]; cuentas: Cuenta[]; piezas: Pieza[]; comentarios: Comentario[]; radar: Novedad[]; cerebro: Seccion[]; carruseles: Carrusel[]; material: Clip[]; metricas: Metrica[]; encargos: Encargo[];
  seguidores: ReturnType<typeof seguidores>; cambios: Todo["cambios"]; notificaciones: Todo["notificaciones"]; ajustes: Todo["ajustes"]; voz: Todo["voz"]; palabras: Todo["palabras"]; lecturas: Todo["lecturas"]; busquedas: Todo["radarEstado"]["busquedas"]; motor: boolean;
}
// Como se ve el panel el primer día: el equipo ya está, pero no hay nada escrito.
const nada = (): Memoria => ({
  guiones: [], referencias: [], cuentas: [], piezas: [], comentarios: [], radar: [], carruseles: [], material: [], metricas: [], seguidores: [], encargos: [], cambios: [], notificaciones: [], palabras: [], lecturas: [],
  cerebro: cerebro().map((s) => ({ ...s, estado: "vacio", contenido: "", origen: "" })), ajustes: { ...lleno().ajustes, nombre: "", usuario: "", ideas: false }, voz: null, busquedas: lleno().busquedas, motor: false,
});
export const memoria = (vacia: boolean): Memoria => (vacia ? nada() : lleno());
const lleno = (): Memoria => ({
  guiones: guiones(), referencias: referencias(), cuentas: cuentas(), piezas: piezas(), comentarios: comentarios(), radar: radar(), cerebro: cerebro(), carruseles: carruseles(), material: material(), metricas: metricas(), seguidores: seguidores(),
  encargos: [encargo(1, "edicion", "Marcar cómo editar el guion del formulario", "en_curso", 0), encargo(2, "historias", "Dos historias para mañana", "pendiente", 0), encargo(3, "guion", "Guion: cuatro herramientas que abro todos los días", "hecho", 5, "Quedó con tres primeras frases para elegir.", "#/guiones/3"), encargo(4, "metricas", "Leer los números de la semana", "hecho", 22, "Los martes en la noche hacen más vistas que cualquier otro día.", "#/estadisticas"), encargo(5, "referencia", "Desarmar el video del equipo", "hecho", 47, "Cambia de imagen cada dos segundos y medio.", "#/referentes/1")],
  cambios: [{ id: 1, seccion: "funciona", autor: "iris", creado: antes(22 * H), motivo: "Salió de tus últimos videos", antes: "- Los martes en la noche hacen más vistas.", despues: "- Los martes en la noche hacen más vistas.\n- Lo que más guardan son las listas." }, { id: 2, seccion: "voz", autor: "tú", creado: antes(3 * D), motivo: "Resultado del comparador de voz", antes: "- Hablas de tú.", despues: "- Hablas de tú.\n- Frases cortas: una idea por frase." }],
  notificaciones: [{ id: 1, tipo: "guion", agente: "tomas", titulo: "Guion nuevo: cuatro herramientas que abro todos los días", detalle: "Elige una de las tres primeras frases.", enlace: "#/guiones/3", leida: 0, creado: antes(5 * H) }, { id: 2, tipo: "comentario", agente: "pipe", titulo: "Cuatro respuestas listas para revisar", detalle: "Hay una pregunta que da para un video.", enlace: "#/comentarios", leida: 0, creado: antes(6 * H) }, { id: 3, tipo: "metricas", agente: "iris", titulo: "Los martes van ganando", detalle: "Tus videos de martes hacen más vistas que los demás.", enlace: "#/estadisticas", leida: 0, creado: antes(22 * H) }, { id: 4, tipo: "radar", agente: "simon", titulo: "Una novedad que se puede mostrar en pantalla", detalle: "Subtítulos que se mueven con la voz.", enlace: "#/radar", leida: 1, creado: antes(27 * H) }, { id: 5, tipo: "salida", agente: "abril", titulo: "Publicada en Instagram: detrás de cámaras", detalle: "", enlace: "#/historias/11", leida: 1, creado: antes(2 * D) }],
  ajustes: { nombre: "Mariana", usuario: "tu_usuario", ideas: true, salida: { linkedin: "ok", instagram: "ok", tiktok: "ok", historias: "ok", comentarios: "ok", espera: 30 }, reglas: { video: true, hito: true, viernes: false }, rutinas: [{ id: "semana", nombre: "Armar la semana", detalle: "Abril propone los videos de la semana según el radar y tus números.", agente: "abril", dia: 0, hora: 18, encendida: true }, { id: "historias", nombre: "Historias de mañana", detalle: "Luna deja listas dos historias para el día siguiente.", agente: "luna", dia: null, hora: 17, encendida: true }, { id: "viernes", nombre: "Resumen para LinkedIn", detalle: "Julia cuenta lo que hiciste en la semana.", agente: "julia", dia: 5, hora: 9, encendida: false }, { id: "numeros", nombre: "Lectura de números", detalle: "Iris explica qué funcionó y qué repetir.", agente: "iris", dia: 0, hora: 17, encendida: true }] },
  voz: { ejes: { cercania: 2, ritmo: 1, entrada: -1, prueba: 2, humor: 0 }, cuando: antes(3 * D) }, palabras: [{ palabra: "EQUIPO", respuestas: ["¡Va! La lista está en el enlace de mi perfil.", "Listo, te la dejé en el enlace de mi perfil."], usos: 7 }, { palabra: "ATAJOS", respuestas: ["Están todos en el carrusel fijado."], usos: 3 }],
  lecturas: [{ quien: "tomas", cuando: antes(12 * 6e4) }, { quien: "julia", cuando: antes(3 * H) }, { quien: "luna", cuando: antes(7 * H) }, { quien: "Un chat de Claude", cuando: antes(26 * H) }],
  busquedas: [{ tema: "IA", busca: "herramientas de IA", palabras: ["ia", "inteligencia artificial"] }, { tema: "SEO", busca: "novedades de Google", palabras: ["seo", "google"] }, { tema: "Redes", busca: "cambios en Instagram y TikTok", palabras: ["instagram", "tiktok"] }],
  motor: false,
});
