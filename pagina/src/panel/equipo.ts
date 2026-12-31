// Lo que hace cada quien, en el orden en que se hace un video: es el mismo recorrido de la línea vinotinto de la oficina.
// Aquí solo va lo que pasa de verdad. Si cambia una rutina o un permiso en el servidor, se cambia también aquí.
import type { Todo } from "./tipos";
import { plural } from "./util";

export interface Puesto {
  sala: string; agente?: string; nombre: string; oficio: string;
  corto: string; camara: string; hace: string; necesita: string; deja: string; cuando: string;
  tipo?: string; pide?: string; ir: [string, string];
}

export const PUESTOS: Puesto[] = [
  { sala: "radar", agente: "simon", nombre: "Simón", oficio: "Radar", corto: "Busca lo nuevo", camara: "Simón busca lo nuevo",
    hace: "Lee noticias de herramientas, IA y redes, comprueba cuáles son ciertas y te trae máximo tres que puedas mostrar en pantalla.",
    necesita: "Nada. Si un tema te da curiosidad, pídeselo.", deja: "Novedades comprobadas, con su fuente.", cuando: "El panel lee las noticias cada tres horas, mientras esté abierto.",
    tipo: "radar", pide: "Averigua qué cambió en Instagram esta semana", ir: ["#/radar", "Ver las novedades"] },
  { sala: "referentes", agente: "greta", nombre: "Greta", oficio: "Referentes", corto: "Estudia tus referentes", camara: "Greta estudia mis referentes",
    hace: "Desarma toma por toma los videos que te gustan y saca la técnica, sin copiar frases ni personajes.",
    necesita: "Videos que te gusten.", deja: "Qué hace cada toma y cómo repetir la técnica.", cuando: "Cada vez que le llevas un video.",
    tipo: "referencia", pide: "Compara los videos que más me gustan", ir: ["#/referentes", "Ver tus referentes"] },
  { sala: "estadisticas", agente: "iris", nombre: "Iris", oficio: "Estadísticas", corto: "Lee tus números", camara: "Iris lee mis números",
    hace: "Mira qué videos funcionaron y por qué, y te dice qué repetir y qué probar.",
    necesita: "Cinco videos publicados. Con menos, no saca conclusiones.", deja: "Una recomendación para tu próximo video.", cuando: "Los domingos a las 5 p. m., o cuando se lo pidas.",
    tipo: "metricas", pide: "Qué funcionó este mes y qué pruebo", ir: ["#/estadisticas", "Ver tus números"] },
  { sala: "direccion", agente: "abril", nombre: "Abril", oficio: "Dirección", corto: "Organiza tu semana", camara: "Abril organiza mi semana",
    hace: "Junta lo que encontraron los demás, decide qué video va cada día y por qué, y reparte el trabajo.",
    necesita: "Saber cuántos videos quieres por semana. Si no le dices, arma tres.", deja: "Tu semana lista en el calendario.", cuando: "Los domingos a las 6 p. m., o cuando se lo pidas.",
    tipo: "semana", pide: "Arma mi semana con dos videos", ir: ["#/calendario", "Ver el calendario"] },
  { sala: "estilo", agente: "olmo", nombre: "Olmo", oficio: "Estilo", corto: "Cuida que suene a ti", camara: "Olmo cuida que suene a mí",
    hace: "Aprende cómo hablas con tus textos y con lo que corriges, y lo anota en tu libreta. Los demás lo leen antes de escribir.",
    necesita: "Dos minutos para elegir cómo dirías las cosas.", deja: "Cambios a tu libreta, siempre a lápiz hasta que los selles.", cuando: "Cuando se lo pides. Mientras tanto, el panel guarda lo que corriges.",
    tipo: "estilo", pide: "Esto no suena a mí: hazlo más corto", ir: ["#/estilo", "Ver tu libreta"] },
  { sala: "guiones", agente: "tomas", nombre: "Tomás", oficio: "Guiones", corto: "Escribe tus guiones", camara: "Tomás escribe mis guiones",
    hace: "Escribe guiones de 12 a 35 segundos con tu voz. Trae tres primeras frases para elegir y, en cada toma, el video que muestra cómo editarla.",
    necesita: "Un tema o una idea.", deja: "Un guion listo para leer en el teleprompter.", cuando: "Cuando se lo pides.",
    tipo: "guion", pide: "Un guion de 20 segundos sobre una app que uso todos los días", ir: ["#/guiones", "Ver los guiones"] },
  { sala: "set", nombre: "Tú", oficio: "Tu set", corto: "Grabas", camara: "Yo grabo",
    hace: "Grabas con tu celular mientras el panel te pasa el guion en el teleprompter, toma por toma.",
    necesita: "Un guion y buena luz.", deja: "Tus clips en Material, cada uno en su carpeta.", cuando: "El día que tú quieras.", ir: ["#/material", "Ir a tu material"] },
  { sala: "edicion", agente: "vera", nombre: "Vera", oficio: "Edición", corto: "Edita tus clips", camara: "Vera edita mis clips",
    hace: "Edita mientras miras: ordena tus clips, corta, escribe encima y pone los subtítulos. De un solo video saca la versión de Instagram y la de TikTok.",
    necesita: "Tus clips, tal como salieron del celular.", deja: "Dos videos armados que esperan tu OK.", cuando: "Cuando sueltas tus clips y le dices qué quieres.",
    tipo: "edicion", pide: "Dime cómo editar el guion que voy a grabar", ir: ["#/montaje", "Entrar a la sala de edición"] },
  { sala: "salida", nombre: "Tú", oficio: "Tu OK", corto: "Apruebas lo que sale", camara: "Yo apruebo lo que sale",
    hace: "Revisas cada video, historia, publicación y respuesta. Nada sale sin tu clic, a menos que tú lo cambies en Conexiones.",
    necesita: "Tu opinión: si algo no suena a ti, lo corriges ahí mismo.", deja: "Lo aprobado, publicado o programado.", cuando: "Cuando haya algo esperando.", ir: ["#/calendario", "Ver qué viene"] },
  { sala: "historias", agente: "luna", nombre: "Luna", oficio: "Historias", corto: "Prepara tus historias", camara: "Luna prepara mis historias",
    hace: "Diseña dos historias por día que anuncian, preguntan o muestran cómo trabajas.",
    necesita: "Que pongas el sticker en la app: Instagram no deja hacerlo desde afuera.", deja: "Las historias listas para aprobar.", cuando: "Cuando se lo pides. También puede hacerlo todos los días a las 5 p. m., si lo activas.",
    tipo: "historias", pide: "Dos historias para mañana", ir: ["#/historias", "Ver las historias"] },
  { sala: "linkedin", agente: "julia", nombre: "Julia", oficio: "LinkedIn", corto: "Lo cuenta en LinkedIn", camara: "Julia lo cuenta en LinkedIn",
    hace: "Convierte lo que hiciste, un video, una automatización o un error, en una publicación que suena a ti.",
    necesita: "Una frase con lo que hiciste.", deja: "Un borrador con el enlace puesto.", cuando: "Cuando publicas un video o le cuentas algo.",
    tipo: "linkedin", pide: "Cuenta que abrí mi oficina virtual", ir: ["#/linkedin", "Ir a LinkedIn"] },
  { sala: "comunidad", agente: "pipe", nombre: "Pipe", oficio: "Comunidad", corto: "Propone respuestas", camara: "Pipe propone respuestas",
    hace: "Lee los comentarios que llegan, propone qué responder con tu voz y te avisa cuáles dan para un video.",
    necesita: "Tus redes conectadas en Buffer.", deja: "Una respuesta lista para aprobar. Nunca la envía por su cuenta.", cuando: "Cada vez que llega un comentario.",
    tipo: "respuestas", pide: "Propón respuestas a lo que falta", ir: ["#/comentarios", "Ver los comentarios"] },
];

// Las tres partes del trabajo, como están repartidas en la oficina
export const GRUPOS: { titulo: string; detalle: string; salas: string[] }[] = [
  { titulo: "Primero buscan y deciden", detalle: "Antes de grabar, alguien ya miró qué vale la pena.", salas: ["radar", "referentes", "estadisticas", "direccion"] },
  { titulo: "Después preparan el video", detalle: "Lo escriben como hablas tú, lo grabas y lo editan mientras miras.", salas: ["estilo", "guiones", "set", "edicion"] },
  { titulo: "Y al final lo mueven", detalle: "Tú apruebas, y ellos se encargan de que la gente se entere y responda.", salas: ["salida", "historias", "linkedin", "comunidad"] },
];
export const puesto = (id: string) => PUESTOS.find((p) => p.sala === id || p.agente === id);

// Lo que pasa ahora mismo en cada puesto, sacado de tu panel. "n" es lo que espera por ti.
export interface Ahora { texto: string; vivo: "" | "trabaja" | "espera" | "mal"; n: number }
export function ahoraDe(d: Todo, p: Puesto): Ahora {
  const c = d.estado.cuenta; const suyos = d.estado.encargos.filter((e) => e.agente === p.agente); const con = (estado: string) => suyos.find((e) => e.estado === estado);
  if (p.sala === "set") return { texto: c.porGrabar ? plural(c.porGrabar, "guion te espera", "guiones te esperan") : "Todavía no hay nada que grabar", vivo: "", n: c.porGrabar };
  if (p.sala === "salida") return { texto: c.aprobar ? plural(c.aprobar, "cosa espera tu OK", "cosas esperan tu OK") : "Nada espera tu OK", vivo: "", n: c.aprobar };
  const e = con("en_curso") || con("pendiente") || con("error");
  if (e) return { texto: e.titulo, vivo: e.estado === "en_curso" ? "trabaja" : e.estado === "pendiente" ? "espera" : "mal", n: 0 };
  return { texto: d.estado.equipo.find((a) => a.id === p.agente)?.frase || p.corto, vivo: "", n: p.sala === "comunidad" ? c.respuestasListas : 0 };
}

// Lo que más conviene hacer ahora. Una sola cosa, para que nadie tenga que adivinar por dónde empezar.
export interface Siguiente { quien: string; titulo: string; detalle: string; boton: string; ir?: string; idea?: string }
export function siguiente(d: Todo): Siguiente {
  const c = d.estado.cuenta; const conRed = Boolean(d.conexiones.buffer.canales?.length) || d.conexiones.instagram.lista;
  if (c.aprobar) return { quien: "tu", titulo: plural(c.aprobar, "cosa espera tu OK", "cosas esperan tu OK"), detalle: "Nada sale hasta que tú lo apruebes.", boton: "Revisar", ir: "#/inicio" };
  if (!d.voz) return { quien: "olmo", titulo: "Empieza por Olmo", detalle: "Eliges entre pares de frases y, en dos minutos, el equipo sabe cómo hablas.", boton: "Hacerlo ahora", ir: "#/estilo/voz" };
  if (!conRed) return { quien: "pipe", titulo: "Conecta tus redes", detalle: "Así puedes programar desde aquí y los comentarios le llegan a Pipe.", boton: "Ver cómo", ir: "#/conexiones" };
  if (c.porGrabar) return { quien: "tu", titulo: plural(c.porGrabar, "guion por grabar", "guiones por grabar"), detalle: "Ábrelo en el teleprompter y grábalo con tu celular.", boton: "Ver el guion", ir: "#/guiones" };
  if (!d.guiones.length) return { quien: "tomas", titulo: "Pide tu primer guion", detalle: "Cuéntale la idea a Tomás como se la dirías a alguien.", boton: "Contarle la idea", idea: "Un guion sobre " };
  return { quien: "abril", titulo: "Arma tu semana", detalle: "Abril mira lo que hay y te propone qué grabar cada día.", boton: "Pedírselo", idea: "Arma mi semana" };
}
