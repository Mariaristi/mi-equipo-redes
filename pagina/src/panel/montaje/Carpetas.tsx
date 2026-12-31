"use client";
// Tus clips volando a su carpeta: primero sueltos sobre la seda, después cada uno en su sitio y con nombre.
import { AnimatePresence, motion } from "motion/react";
import { Folder, Music2, X } from "lucide-react";
import { useMemo } from "react";
import type { ClipEd } from "../edicion/linea";
import { usePanel } from "../estado";
import { cx, decimal, plural, quieto } from "../util";
import { cuadroDe, paraCuadro } from "./tira";

export const CARPETAS: [string, string, string][] = [["hablando", "Hablando", "Donde sales tú, con voz"], ["pantalla", "Pantalla", "Tu computador o tu celular"], ["apoyo", "Planos de apoyo", "Lo que se ve mientras hablas"], ["manos", "Manos y objetos", "Detalles de cerca"], ["memes", "Memes", "Clips de uno o dos segundos"], ["fotos", "Fotos", "Imágenes y capturas"], ["sonidos", "Sonidos", "Tu música y tus audios"]];
export const nombreDe = (c: { etiqueta?: string; nombre: string }) => c.etiqueta || c.nombre;

/** Un clip como tira corta de contactos: se ve qué pasa sin abrirlo. */
function Contactos({ c, n, alto }: { c: ClipEd; n: number; alto: number }) {
  // Suelto es una sola barra corta, del ancho de los demás clips; en su carpeta se alcanza a ver la onda.
  const { medio } = usePanel(); const f = paraCuadro(c); const dura = c.duracion || 0;
  if (c.carpeta === "sonidos") return <span className={cx("flex items-center gap-[3px] rounded-md bg-white/85", n > 1 ? "px-2.5" : "justify-center")} style={{ height: alto, ...(n > 1 ? {} : { width: Math.round((alto * 9) / 16) }) }}>{n > 1 && <Music2 size={15} className="mr-1 text-rosa-fuerte" />}{Array.from({ length: n > 1 ? 16 : 7 }, (_, i) => <i key={i} className="w-[2.5px] rounded-full bg-rosa" style={{ height: `${14 + (c.analisis?.ondas[Math.floor((i / (n > 1 ? 16 : 7)) * (c.analisis.ondas.length || 1))] || 30) * 0.7}%` }} />)}</span>;
  return <span className="flex gap-[2px]">{Array.from({ length: dura ? n : 1 }, (_, i) => <span key={i} className="rounded-[4px] bg-white/50" style={cuadroDe(f, ((i + 0.5) / n) * dura, alto, medio)} />)}</span>;
}
const ESTADO = (c: ClipEd) => (!c.analisis ? "midiendo" : c.analisis.oido === "falta" ? "en fila" : c.analisis.oido === "oyendo" ? "oyéndolo" : c.analisis.error ? "no se pudo leer" : "");

export function Carpetas({ clips, ordenados, alQuitar, usados }: { clips: ClipEd[]; ordenados: Set<number>; alQuitar?: (id: number) => void; usados: Set<number> }) {
  const sueltos = clips.filter((c) => !ordenados.has(c.id)); const enSuSitio = clips.filter((c) => ordenados.has(c.id)); const poco = quieto();
  const cajas = useMemo(() => CARPETAS.filter(([k]) => k !== "sonidos" || clips.some((c) => c.carpeta === "sonidos")), [clips]); const vuela = poco ? { duration: 0 } : { type: "spring" as const, duration: 0.85, bounce: 0.14 };
  return (
    <div className="carpetas">
      <AnimatePresence>{sueltos.length > 0 && (
        <motion.ul key="sueltos" className="sueltos" exit={{ opacity: 0 }}>
          {sueltos.map((c, i) => <li key={c.id} style={{ rotate: `${((i * 37) % 11) - 5}deg` }}><motion.span layoutId={`clip-${c.id}`} transition={vuela} className="suelto"><Contactos c={c} n={1} alto={96} /></motion.span><span className="bajo-clip">{ESTADO(c) || (c.duracion ? `${decimal(c.duracion)} s` : "foto")}</span>{alQuitar && !usados.has(c.id) && <button type="button" aria-label={`Quitar ${nombreDe(c)} de este video`} className="quitar-clip" onClick={() => alQuitar(c.id)}><X size={13} strokeWidth={2.6} /></button>}</li>)}
        </motion.ul>
      )}</AnimatePresence>
      <div className="cajones" data-hay={enSuSitio.length > 0 || undefined}>
        {cajas.map(([k, n, de]) => { const l = enSuSitio.filter((c) => c.carpeta === k);
          return <section key={k} className={cx("carpeta", !l.length && "vacia")} aria-label={`${n}, ${plural(l.length, "clip", "clips")}`}><h3 title={de}><Folder size={14} strokeWidth={2} fill="rgba(255,255,255,.5)" />{n}<b>{l.length}</b></h3>
            <ul>{l.map((c, i) => <li key={c.id}><motion.span layoutId={`clip-${c.id}`} transition={{ ...vuela, delay: poco ? 0 : i * 0.05 }} className="puesto-clip"><Contactos c={c} n={4} alto={58} /></motion.span><span className="nombre-clip" title={c.notas || undefined}>{nombreDe(c)}</span></li>)}</ul></section>; })}
      </div>
    </div>
  );
}
