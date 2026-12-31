"use client";
// Para lo que se arregla más rápido a mano: correr un borde, corregir una letra, sacar un pedazo.
import { ArrowLeft, ArrowRight, Trash2, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import TrimRange, { type TrimPoints } from "@/components/TrimRange";
import type { Capa, EstiloTexto, Linea, RedVideo } from "../edicion/linea";
import type { DetalleEdicion } from "../edicion/tipos";
import { Boton } from "../ui";
import { decimal, segundos } from "../util";
import { nombreDe } from "./Carpetas";

const ESTILOS: [EstiloTexto, string][] = [["gancho", "Título"], ["cinta", "Cinta"], ["etiqueta", "Etiqueta"], ["impacto", "Impacto"], ["numero", "Número"], ["aviso", "Aviso"]];
const MODOS: [Capa["modo"], string][] = [["completo", "Entero, con fondo suave"], ["lleno", "Llena la pantalla"], ["arriba", "Mitad y mitad contigo"], ["tarjeta", "Flotando en una tarjeta"]];
const decimas = (x: number) => segundos(Math.round(x * 10) / 10);

export function Retoque({ e, l, red, sel, tocar, cerrar }: { e: DetalleEdicion; l: Linea; red: RedVideo; sel: string; tocar: (que: string, x: Record<string, unknown>) => Promise<void>; cerrar: () => void }) {
  const corte = e.plan.cortes.find((c) => c.id === sel); const capa = e.plan.capas.find((c) => c.id === sel); const texto = l.textos.find((x) => x.id === sel); const clip = e.clips.find((c) => c.id === (corte?.clip ?? capa?.clip)); const propio = e.versiones[red].agregar.some((x) => x.id === sel);
  const [puntos, setPuntos] = useState<TrimPoints | null>(null); const [t, setT] = useState(texto?.texto || ""); const [clave, setClave] = useState(texto?.clave || ""); const i = corte ? e.plan.cortes.indexOf(corte) : -1; const nombre = red === "tiktok" ? "TikTok" : "Instagram"; const otra = red === "tiktok" ? "Instagram" : "TikTok";
  useEffect(() => { const k = (x: KeyboardEvent) => { if (x.key === "Escape" && !document.querySelector("dialog[open]")) cerrar(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [cerrar]);
  if (!corte && !capa && !texto) return null;
  const caja = (titulo: string, detalle: string, dentro: ReactNode) => (
    <section className="retoque" aria-label="Arreglar a mano"><header><div className="min-w-0 flex-1"><h2 className="t-4 truncate">{titulo}</h2><p className="menor !text-[13px]">{detalle}</p></div><button type="button" className="redondo chico quieto" aria-label="Cerrar" onClick={cerrar}><X size={16} /></button></header>{dentro}</section>
  );
  if (corte && clip) {
    const [de, a] = puntos || [corte.desde, corte.hasta]; const movido = Math.abs(de - corte.desde) > 0.02 || Math.abs(a - corte.hasta) > 0.02; const sePuede = Boolean(clip.duracion && clip.duracion > 0.6);
    return caja(nombreDe(clip), sePuede ? `De ${decimas(de)} a ${decimas(a)} de tu clip` : `${decimal((corte.hasta - corte.desde) / corte.vel)} s en el video`, <>
      {sePuede && <TrimRange key={`${corte.id}-${corte.desde}-${corte.hasta}`} samples={clip.analisis?.ondas.some((x) => x > 0) ? clip.analisis.ondas.map((x) => Math.max(0.05, x / 100)) : [0.22, 0.22]} duration={clip.duracion!} defaultValue={[corte.desde, corte.hasta]} minLength={0.3} step={0.05} onChange={setPuntos} height={38} bars={54} accentColor="#8e2644" mutedColor="#dccece" inkColor="#24151a" surfaceColor="#f8f5f1" trackColor="#ffffff" showTimes={false} showRuler={false} showPreview={false} ariaLabel="Dónde empieza y dónde termina" />}
      {movido ? <div className="flex gap-1.5"><Boton tipo="fuerte chico" className="flex-1" alHacer={() => tocar("ajustar_corte", { corte: corte.id, desde: de, hasta: a })}>Dejarlo así</Boton><button type="button" className="boton chico" onClick={cerrar}>No cambiar</button></div>
        : <div className="flex flex-wrap items-center gap-1.5"><select className="entrada" aria-label="Velocidad" title="Velocidad" value={String(corte.vel)} onChange={(x) => void tocar("ajustar_corte", { corte: corte.id, vel: Number(x.target.value) })}>{[...new Set([0.5, 1, 1.25, 1.5, 2, 3, corte.vel])].sort((x, y) => x - y).map((x) => <option key={x} value={x}>{x === 1 ? "Normal" : `${decimal(x, 2)}×`}</option>)}</select><Boton tipo="chico" className="!px-2.5" aria-label="Moverlo antes" disabled={i <= 0} espera="…" alHacer={() => tocar("ajustar_corte", { corte: corte.id, mover_a: i - 1 })}><ArrowLeft size={15} /></Boton><Boton tipo="chico" className="!px-2.5" aria-label="Moverlo después" disabled={i >= e.plan.cortes.length - 1} espera="…" alHacer={() => tocar("ajustar_corte", { corte: corte.id, mover_a: i + 1 })}><ArrowRight size={15} /></Boton><Boton tipo="chico" className="ml-auto !px-2.5" aria-label="Sacarlo del video" espera="…" disabled={e.plan.cortes.length < 2} alHacer={async () => { await tocar("ajustar_corte", { corte: corte.id, eliminar: true }); cerrar(); }}><Trash2 size={15} /></Boton></div>}
    </>);
  }
  if (capa && clip) return caja(nombreDe(clip), `Va encima ${decimal(capa.dura)} s`, <div className="flex items-center gap-1.5"><select className="entrada flex-1" aria-label="Cómo se ve" value={capa.modo} onChange={(x) => void tocar("poner_capa", { id: capa.id, modo: x.target.value })}>{MODOS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select><Boton tipo="chico" className="!px-2.5" aria-label="Quitarlo" espera="…" alHacer={async () => { await tocar("quitar_de_edicion", { ids: [capa.id] }); cerrar(); }}><Trash2 size={15} /></Boton></div>);
  if (texto) return caja("Este letrero", `Cambia solo en ${nombre}. En ${otra} sigue igual.`, <>
    <input className="entrada" aria-label="Qué dice" value={t} maxLength={120} onChange={(x) => setT(x.target.value)} />
    <label className="flex items-center gap-2 text-[13.5px]">Destaca<input className="entrada flex-1" value={clave} maxLength={40} placeholder="Una o dos palabras" onChange={(x) => setClave(x.target.value)} /></label>
    <div className="flex items-center gap-1.5"><select className="entrada flex-1" aria-label="Estilo" value={texto.estilo} onChange={(x) => void tocar("poner_texto", { id: texto.id, estilo: x.target.value, ...(propio ? { red } : {}) })}>{ESTILOS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>{(t !== texto.texto || clave !== texto.clave) && <Boton tipo="fuerte chico" disabled={!t.trim()} alHacer={() => tocar("poner_texto", { id: texto.id, texto: t, clave, red })}>Guardar</Boton>}<Boton tipo="chico" className="!px-2.5" aria-label="Quitarlo" espera="…" alHacer={async () => { await tocar("quitar_de_edicion", { ids: [texto.id], red }); cerrar(); }}><Trash2 size={15} /></Boton></div>
  </>);
  return null;
}
