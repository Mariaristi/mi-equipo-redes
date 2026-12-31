"use client";
// Los clips como lo que son: película. Un cuadro suelto o una tira completa.
import type { CSSProperties } from "react";
import type { ClipEd, Tira } from "../edicion/linea";
import { cx } from "../util";

type Medio = (n: string) => string;
/** El cuadro de un clip en un segundo dado, recortado de su tira. */
export function cuadroDe(c: { tira: Tira | null | undefined; foto: string }, s: number, alto: number, medio: Medio): CSSProperties {
  const t = c.tira; if (!t) return { width: Math.round((alto * 9) / 16), height: alto, ...(c.foto ? { backgroundImage: `url("${medio(c.foto)}")`, backgroundSize: "cover", backgroundPosition: "center" } : {}) };
  const i = Math.min(t.n - 1, Math.max(0, Math.floor(s / t.cada))); const w = (alto * t.ancho) / t.alto; const filas = Math.ceil(t.n / t.col); return { width: w, height: alto, backgroundImage: `url("${medio(t.archivo)}")`, backgroundSize: `${w * t.col}px ${alto * filas}px`, backgroundPosition: `${-(i % t.col) * w}px ${-Math.floor(i / t.col) * alto}px` };
}
/** El mismo cuadro, llenando la caja donde lo pongas: es lo que se ve mientras carga el video. */
export function cuadroLleno(c: { tira: Tira | null | undefined; foto: string }, s: number, medio: Medio): CSSProperties {
  const t = c.tira; if (!t) return c.foto ? { backgroundImage: `url("${medio(c.foto)}")`, backgroundSize: "cover", backgroundPosition: "center" } : {};
  const i = Math.min(t.n - 1, Math.max(0, Math.floor(s / t.cada))); const filas = Math.ceil(t.n / t.col); return { backgroundImage: `url("${medio(t.archivo)}")`, backgroundSize: `${t.col * 100}% ${filas * 100}%`, backgroundPosition: `${t.col > 1 ? ((i % t.col) / (t.col - 1)) * 100 : 0}% ${filas > 1 ? (Math.floor(i / t.col) / (filas - 1)) * 100 : 0}%` };
}
export const paraCuadro = (c: ClipEd) => ({ tira: c.analisis?.tira, foto: c.portada || (c.duracion === null ? c.archivo : "") });
/** Los cuadros que caben en un ancho, uno detrás de otro. */
export function Cuadros({ clip, desde, vel = 1, segundos, ancho, alto, medio, className }: { clip: ClipEd; desde: number; vel?: number; segundos: number; ancho: number; alto: number; medio: Medio; className?: string }) {
  const f = paraCuadro(clip); const w = f.tira ? (alto * f.tira.ancho) / f.tira.alto : (alto * 9) / 16; const n = Math.max(1, Math.min(80, Math.ceil(ancho / Math.max(12, w))));
  return <span className={cx("flex h-full overflow-hidden", className)} aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} className="flex-none bg-petalo-2" style={cuadroDe(f, desde + ((i + 0.5) / n) * segundos * vel, alto, medio)} />)}</span>;
}
