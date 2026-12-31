// La forma de los datos que entrega el panel. Es la misma con datos reales y con los de ejemplo.
export type Red = "instagram" | "tiktok" | "linkedin";
export interface Agente { id: string; nombre: string; oficio: string; hace: string; vista: string; color: string; frase: string; trabaja: boolean; encola: number; cantidad: number }
export interface Pendiente { clase: "pieza" | "a_mano"; id: number; titulo: string; detalle: string; red: Red; tipo: string; fecha: string | null; sale_solo: string | null; mal?: boolean; listo?: boolean; enlace: string }
export interface Encargo { id: number; tipo: string; agente: string; titulo: string; pedido: string; estado: "pendiente" | "en_curso" | "error" | "hecho" | "cancelado"; resultado: string; enlace: string; creado: string; cerrado?: string | null; datos?: { edicion_id?: number } }
export interface Gancho { texto: string; porque: string; aprobado?: boolean; video?: string }
export interface RefToma { id: number; desde: number; hasta: number; que: string }
export interface Toma { desde: number; hasta: number; dices: string; pantalla: string; texto: string; editar: string; refs: RefToma[] }
export interface PuntoRevision { nivel: "bien" | "aviso" | "mal" | "dato"; que: string; detalle: string }
export interface Revision { cuando?: string; datos?: { duracion: number; ancho: number; alto: number; fps: number; audio: boolean; peso: number }; cortes?: number[]; lufs?: number | null; puntos?: PuntoRevision[] }
export interface Guion { id: number; titulo: string; formato: string; porque: string; duracion: number | null; estado: string; gancho: number; ganchos: Gancho[]; tomas: Toma[]; descripcion: string; redes: Red[]; fecha: string | null; fuentes: { titulo: string; url: string; fecha: string }[]; avisos: string[]; video: string; portada?: string; revision: Revision; autor: string; creado: string; actualizado: string }
export interface Bloque { desde: number; hasta: number; funcion: string; dice: string; pantalla: string; truco: string }
export interface Referencia { id: number; titulo: string; autor: string; red: string; url: string; archivo: string; portada: string; hoja: string; duracion: number | null; cortes: number[]; desglose: Bloque[]; leccion: string; transcripcion: string; datos: { codigo?: string; nota?: string; notas?: string; error?: string }; estado: string; publicado: string | null; creado: string }
export interface Destacado { id: string; texto: string; url: string; fecha: string; me_gusta: number | null; vistas: number | null; veces: number | null }
export interface Cuenta { id: number; usuario: string; red: string; motivo: string; datos: { seguidores?: number; publicaciones?: number; medida?: string; tipica?: number; destacados?: Destacado[] }; revisado: string | null; creado: string }
export interface Audio { id: string; titulo: string; artista: string; tipo: string; duracion: number; volumen: number; portada?: string; muestra?: string }
export interface Diseno { plantilla?: string; titulo?: string; detalle?: string; puntos?: string[]; fondo?: string; quien?: string; sticker?: string; foto?: string; audio?: Audio | null; medios?: string[]; carrusel?: number }
export interface Pieza { id: number; tipo: string; red: Red; titulo: string; texto: string; medio: string; enlace: string; diseno: Diseno; guion_id: number | null; estado: string; envio: string; fecha: string | null; sale_solo: string | null; frenada: number; via: string; externo_id: string; externo_url: string; error: string; autor: string; creado: string; actualizado: string; problemas: string[] }
export interface Comentario { id: number; red: Red; externo_id: string; via: string; video: string; autor: string; texto: string; url: string; publicado: string | null; respuesta: string; mia: number; estado: string; sale_solo: string | null; error: string; creado: string; actualizado: string }
export interface Novedad { id: number; titulo: string; url: string; fuente: string; tema: string; resumen: string; publicado: string; puntaje: number; motivo: string; medios: number; estado: string }
export interface Seccion { seccion: string; titulo: string; contenido: string; estado: "confirmado" | "por_confirmar" | "vacio"; origen: string; actualizado?: string }
export interface Cambio { id: number; seccion: string; autor: string; creado: string; motivo: string; antes: string; despues: string }
export interface Aviso { id: number; tipo: string; agente: string; titulo: string; detalle: string; enlace: string; leida: number; creado: string }
export interface Rutina { id: string; nombre: string; detalle: string; agente: string; dia: number | null; hora: number; encendida: boolean }
export interface Propuesta { tipo: string; titulo: string; porque: string; pedido: string; referencia?: number | null; url?: string; radar_id?: number }
export interface Lamina { tipo: "portada" | "idea" | "cierre"; titulo: string; texto: string }
export interface Carrusel { id: number; titulo: string; guion_id: number | null; laminas: Lamina[]; estilo: string; texto: string; medios: string[]; estado: string; autor: string; creado: string; actualizado: string }
export interface Clip { id: number; archivo: string; nombre: string; carpeta: string; sugerida: string; duracion: number | null; ancho: number | null; alto: number | null; portada: string; guion_id: number | null; notas: string; creado: string }
export interface Lectura { quien: string; cuando: string }
export interface Salida { linkedin: "ok" | "solo"; instagram: "ok" | "solo"; tiktok: "ok" | "solo"; historias: "ok" | "solo"; comentarios: "ok" | "solo"; espera: number }
export interface Conexiones {
  buffer: { lista: boolean; canales: { red: Red; nombre: string; activo: boolean; avisaAlCelular?: boolean }[] | null; cupo: { quedan: number | null; de: number | null; vuelve: string | null } | null };
  instagram: { lista: boolean; vence: string | null; otrasCuentas: boolean };
  linkedin: { lista: boolean; conApp: boolean; vence: string | null; vuelta: string };
  perplexity: { lista: boolean };
  motor: { instalado: boolean; conSesion: boolean; encendido: boolean; ocupado: boolean };
}
export interface Todo {
  prueba: boolean; apartados: { guiones: number; piezas: number } | null;
  estado: { cuenta: { aprobar: number; comentarios: number; respuestasListas: number; porGrabar: number; radar: number; estilo: number; linkedin: number; historias: number; referencias: number; videos: number; semana: number; sinLeer: number }; nombre: string; equipo: Agente[]; pendientes: Pendiente[]; encargos: Encargo[] };
  propuestas: Propuesta[]; guiones: Guion[]; referencias: Referencia[]; cuentas: Cuenta[]; piezas: Pieza[]; comentarios: Comentario[];
  radar: Novedad[]; guardados: Novedad[]; radarEstado: { busquedas: { tema: string; busca: string; palabras: string[] }[]; salud: { fuente: string; ok: boolean }[]; ultima: string | null };
  cerebro: Seccion[]; cambios: Cambio[]; correcciones: number; voz: { ejes: Record<string, number>; cuando: string } | null; notificaciones: Aviso[];
  ajustes: { nombre: string; usuario: string; ideas: boolean; salida: Salida; reglas: { video: boolean; hito: boolean; viernes: boolean }; rutinas: Rutina[] };
  conexiones: Conexiones; limites: Record<Red, number>; palabras: { palabra: string; respuestas: string[]; usos: number }[]; hechos: Encargo[]; vistas: number[];
  carruseles: Carrusel[]; material: Clip[]; lecturas: Lectura[];
}
export interface Metrica { id: number; red: Red; externo_id: string; titulo: string; url: string; portada: string; publicado: string; duracion: number | null; vistas: number | null; alcance: number | null; me_gusta: number | null; comentarios: number | null; compartidos: number | null; guardados: number | null; seg_vistos: number | null; origen: string; formato?: string; veces?: number | null; interaccion?: number | null; retencion?: number | null }
export interface Totales { vistas: number | null; me_gusta: number | null; comentarios: number | null; compartidos: number | null; guardados: number | null }
export interface Resumen {
  n: number; tipica: number | null; totales: Totales; antes: { n: number; tipica: number | null; totales: Totales } | null;
  videos: Metrica[]; ranking: Metrica[]; duraciones: { nombre: string; n: number; vistas: number }[]; formatos: { nombre: string; n: number; vistas: number; mejor: number }[];
  mapa: { dia: number; franja: number; n: number; vistas: number }[]; seguidores: { red: Red; dia: string; seguidores: number }[]; lecturas: { firme: boolean; texto: string; video?: number }[];
}
export interface Ruta { vista: string; id: string; sub: string; q: URLSearchParams }
