"use client";
import { useState } from "react";
import { QUIEN, tipoDePedido, usePanel } from "./estado";
import { usePedirGuion } from "./piezas";
import { Boton, Cara, Ventana } from "./ui";

const CARA: Record<string, string> = { linkedin: "julia", historias: "luna", respuestas: "pipe", guion: "tomas", edicion: "vera", semana: "abril", metricas: "iris", radar: "simon", referencia: "greta", estilo: "olmo", libre: "abril" };
const TIPOS: [string, string][] = [["guion", "Un guion"], ["semana", "Mi semana"], ["historias", "Historias"], ["linkedin", "LinkedIn"], ["radar", "Investigar"]];
export function NuevaIdea() {
  const { d, idea, abrirIdea, pedir, api, recargar } = usePanel(); const guionDe = usePedirGuion(); const [t, setT] = useState(idea?.texto || ""); const [fijo, setFijo] = useState(""); const cerrar = () => abrirIdea(null);
  const tipo = fijo || (t.trim() ? tipoDePedido(t) : "libre"); const listo = d.conexiones.motor.instalado && d.conexiones.motor.conSesion;
  const enviar = async (tp: string, texto: string, extra?: { titulo?: string; datos?: Record<string, unknown> }) => { await pedir(tp, texto, extra); cerrar(); };
  return (
    <Ventana titulo="¿Qué tienes en mente?" ancho={640} alCerrar={cerrar} pie={<><Cara id={CARA[tipo]} tam={34} /><p className="menor min-w-0 flex-1">{t.trim() ? `Se lo paso a ${QUIEN[tipo]}.` : "Escríbelo como se lo dirías a alguien."}{!listo && " Queda anotado hasta que abras Claude y escribas /atender."}</p><Boton tipo="fuerte" disabled={!t.trim()} alHacer={() => enviar(tipo, t.trim())} espera="Pasándola…">Pasársela</Boton></>}>
      <textarea autoFocus rows={4} maxLength={600} value={t} onChange={(e) => setT(e.target.value)} aria-label="Tu idea" placeholder="Un guion sobre cómo ordeno mis carpetas, algo para LinkedIn, qué está pegando esta semana…" className="entrada !min-h-[130px] !rounded-[22px] !text-[18px]" onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && t.trim()) void enviar(tipo, t.trim()); }} />
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Qué quieres que salga">{TIPOS.map(([v, n]) => <button key={v} type="button" className="chip !bg-rubor aria-pressed:!bg-noche" aria-pressed={tipo === v} onClick={() => setFijo(fijo === v ? "" : v)}>{n}</button>)}</div>
      {d.propuestas.length > 0 && <div className="mt-7"><h3 className="t-4 mb-1">Tu equipo ya encontró estas</h3><ul>{d.propuestas.slice(0, 4).map((p) => <li key={p.titulo} className="flex items-center gap-4 border-t border-linea py-3 first:border-0"><div className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold leading-snug">{p.titulo}</strong><span className="menor">{p.porque}</span></div><Boton tipo="chico" alHacer={async () => { await guionDe(p); cerrar(); }}>Hacer guion</Boton></li>)}</ul></div>}
      {!d.ajustes.ideas && !t.trim() && <p className="menor mt-6">¿En blanco? <button type="button" className="liga" onClick={async () => { await api("/ajustes", { ideas: true }); await recargar(); }}>Que el equipo me proponga ideas</button></p>}
    </Ventana>
  );
}
