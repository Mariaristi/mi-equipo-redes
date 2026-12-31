// La forma de una edición: la misma en la pantalla, en el servidor y en las herramientas de Claude.
import type { ClipEd, Plan, RedVideo, Version } from "./linea.ts";

export type EstadoEdicion = "juntando" | "lista" | "editando" | "armando" | "por_aprobar" | "aprobada" | "error";
/** Algo que dejaste escrito para que Claude lo cambie, en un segundo del video o en general. */
export interface Apunte { id: number; red: RedVideo | null; en: number | null; texto: string; estado: "abierto" | "hecho"; respuesta: string; creado: string }
/** Una versión anterior del corte, por si te gustaba más. */
export interface Vuelta { n: number; cuando: string; plan: Plan; versiones: Record<RedVideo, Version>; dura: number }
export interface Salida { video: string; portada: string; dura: number; rev: number; lufs: number | null; pieza: number | null }
export interface Paso {
  id: number; edicion_id: number; quien: "claude" | "panel" | "tú"; herramienta: string; texto: string; estado: "en_curso" | "hecho" | "error"; creado: string; cerrado: string | null;
  /** Qué tocó y dónde: con eso la pantalla mueve el cursor de Claude. */
  datos: { toca?: string[]; de?: number; a?: number; red?: RedVideo; imagen?: string; clips?: number[]; nota?: string };
}
export interface Edicion {
  id: number; titulo: string; guion_id: number | null; pedido: string; estado: EstadoEdicion; clips_ids: number[]; plan: Plan; versiones: Record<RedVideo, Version>; apuntes: Apunte[]; salidas: Partial<Record<RedVideo, Salida>>;
  vueltas: Vuelta[]; avance: string; error: string; rev: number; creado: string; actualizado: string;
}
export interface DetalleEdicion extends Edicion { clips: ClipEd[]; pasos: Paso[] }
/** Lo justo para la lista de proyectos. */
export interface ResumenEdicion { id: number; titulo: string; estado: EstadoEdicion; guion_id: number | null; dura: number; clips: number; notas: number; cuadros: { clip: number; en: number }[]; tiras: Record<number, { archivo: string; n: number; col: number; ancho: number; alto: number; cada: number } | null>; portadas: Record<number, string>; creado: string; actualizado: string }

/** Las etapas de una edición, en orden, y las herramientas de cada una. */
export const ETAPAS: [string, string, string[]][] = [
  ["ordenar", "Ordenar", ["mirar_clip", "ordenar_clips"]], ["cortar", "Cortar", ["montar", "ajustar_corte", "poner_capa"]], ["texto", "Títulos", ["poner_texto"]], ["subtitulos", "Subtítulos", ["poner_subtitulos", "poner_enfasis"]],
  ["sonido", "Sonido", ["poner_sonido"]], ["redes", "Versiones", ["que_funciona", "adaptar_red"]], ["revisar", "Revisar", ["mirar_edicion", "entregar_edicion"]],
];
/** Cómo se llama cada herramienta en la pantalla. */
export const HERRAMIENTA: Record<string, string> = {
  ver_edicion: "Leer", mirar_clip: "Mirar", ordenar_clips: "Ordenar", montar: "Cortar", ajustar_corte: "Cortar", poner_capa: "Encimar", poner_texto: "Escribir", poner_subtitulos: "Subtitular", poner_enfasis: "Acercar", poner_sonido: "Sonar", quitar_de_edicion: "Quitar",
  que_funciona: "Comparar", adaptar_red: "Adaptar", mirar_edicion: "Revisar", atender_nota: "Responder", contar_avance: "Contar", entregar_edicion: "Entregar", armar: "Armar", oir: "Escuchar", medir: "Medir",
};
