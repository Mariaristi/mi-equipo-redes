import type { Agente, Todo } from "../tipos";
export const AGENTES_COLOR: Record<string, string>;
export const VISTA: string;
export const salas: { id: string; agente?: string; nombre: string; vista: string }[];
export function caraSvg(id: string): string;
export function munecoSuelto(id: string, noche: boolean): string;
export function datosOficina(d: Todo): Record<string, unknown>;
export function dibujar(x: { equipo: Agente[]; datos: Record<string, unknown>; noche?: boolean; letras?: boolean; enlaces?: boolean }): string;
export function centroDeSala(id: string, z?: number): [number, number];
