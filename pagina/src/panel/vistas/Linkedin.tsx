"use client";
// LinkedIn: lo que haces se vuelve publicación. Julia escribe, tú apruebas.
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { usePanel } from "../estado";
import type { Pieza } from "../tipos";
import { Boton, Cabecera, Cara, Estado, estadoPieza, Interruptor, Opciones, Vacio } from "../ui";
import { cuando, cx, duracion, plural, proximaManana } from "../util";

export function Linkedin() {
  const { d, api, recargar, avisar, pedir, abrirPieza } = usePanel(); const [que, setQue] = useState(""); const [enlace, setEnlace] = useState("");
  const l = d.piezas.filter((p) => p.red === "linkedin"); const vivas = l.filter((p) => p.estado !== "publicada").sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9")); const hechas = l.filter((p) => p.estado === "publicada").reverse(); const s = d.ajustes.salida; const rg = d.ajustes.reglas; const viernes = d.ajustes.rutinas.find((r) => r.id === "viernes");
  const ajustar = async (c: Record<string, unknown>) => { try { await api("/ajustes", c); await recargar(); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } }; const limpiar = () => { setQue(""); setEnlace(""); };
  return (
    <>
      <Cabecera titulo={<>Cuéntalo en <b>LinkedIn</b></>} sub="Di qué hiciste, en una frase y sin adornos. Julia lo escribe con tu voz y queda esperando tu OK." />
      <div className="grid grid-cols-[minmax(0,1fr)_320px] items-start gap-6 max-lg:grid-cols-1">
        <div className="grid min-w-0 gap-6">
          <section className="tarjeta lisa p-6"><div className="flex gap-3.5"><Cara id="julia" tam={42} /><div className="min-w-0 flex-1"><textarea value={que} onChange={(e) => setQue(e.target.value)} rows={3} aria-label="¿Qué hiciste?" placeholder="Conecté un formulario con WhatsApp para que un negocio responda pedidos en un minuto" className="w-full resize-none bg-transparent text-[20px] font-medium leading-[1.4] tracking-[-.012em] outline-none placeholder:text-[#a89a98]" />
            <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-linea pt-4"><input type="url" value={enlace} onChange={(e) => setEnlace(e.target.value)} aria-label="Enlace (opcional)" placeholder="Enlace, si tienes" className="min-w-[180px] flex-1 rounded-full bg-rubor px-4 py-2.5 text-[14.5px] outline-none placeholder:text-[#82736f] focus-visible:shadow-[inset_0_0_0_1.5px_var(--rosa)]" />
              <Boton disabled={!que.trim()} alHacer={async () => { const p = await api<Pieza>("/piezas", { tipo: "post", red: "linkedin", titulo: que.trim().split("\n")[0].slice(0, 70), texto: que.trim(), enlace, fecha: proximaManana() }); limpiar(); await recargar(); abrirPieza(p.id); }}>Escribirlo yo</Boton>
              <Boton tipo="fuerte" disabled={!que.trim()} alHacer={async () => { await pedir("linkedin", `${que.trim()}. Escribe la publicación: qué hice, qué aprendí y a quién le sirve.`, { titulo: `Contar: ${que.trim()}`, datos: { enlace } }); limpiar(); }}>Que Julia lo escriba</Boton></div></div></div></section>
          <section><h2 className="t-3 mb-3">Por salir</h2>{vivas.length ? <ul className="grid grid-cols-2 gap-4 max-xl:grid-cols-1">{vivas.map((p) => <li key={p.id}><button type="button" onClick={() => abrirPieza(p.id)} className="tarjeta lisa alza flex h-full w-full flex-col p-5 text-left"><span className="flex w-full items-center justify-between gap-3"><Estado estado={estadoPieza(p)} /><span className="menor">{cuando(p.fecha)}</span></span><strong className="t-3 mt-4 block">{p.titulo}</strong><span className="mt-2 line-clamp-5 whitespace-pre-line text-[14.5px] leading-[1.5] text-humo">{p.texto}</span>{p.estado === "por_aprobar" && p.problemas[0] && <span className="nota mt-4 w-full !py-2 !text-[13.5px]">{p.problemas[0]}</span>}{p.error && <span className="nota mal mt-4 w-full !py-2">{p.error}</span>}<span className={cx("boton chico mt-5", p.estado === "por_aprobar" && !p.problemas.length && "fuerte")}>{p.estado === "por_aprobar" ? (p.problemas.length ? "Completar" : "Revisar") : "Ver"}</span></button></li>)}</ul> : <Vacio sala="linkedin" titulo="Nada por salir" detalle="Escribe arriba qué hiciste esta semana." />}</section>
          {hechas.length > 0 && <section className="tarjeta relleno"><h2 className="t-3 mb-2">Publicadas</h2><p className="menor mb-1">{plural(hechas.length, "publicación", "publicaciones")}</p><ul>{hechas.slice(0, 10).map((p) => <li key={p.id} className="flex items-center gap-3 border-t border-linea py-3"><span className="min-w-0 flex-1"><strong className="block truncate text-[15px] font-semibold">{p.titulo}</strong><span className="menor">{cuando(p.fecha)}</span></span>{p.externo_url && <a className="boton chico" href={p.externo_url} target="_blank" rel="noopener noreferrer">Ver<ExternalLink size={14} /></a>}</li>)}</ul></section>}
        </div>
        <aside className="tarjeta petalo relleno"><h2 className="t-3 mb-2">Que se escriba sola</h2>
          <Interruptor texto="Cuando publique un video" detalle="Julia cuenta qué hiciste y pone el enlace." valor={rg.video} cambiar={(v) => void ajustar({ reglas: { video: v } })} />
          <Interruptor texto="Cuando llegue a una meta" detalle="100, 500, 1.000 seguidores…" valor={rg.hito} cambiar={(v) => void ajustar({ reglas: { hito: v } })} />
          {viernes && <Interruptor texto="Resumen de los viernes" detalle="A las 9:00 a. m., con lo que de verdad hiciste." valor={viernes.encendida} cambiar={(v) => void ajustar({ rutina: { id: "viernes", encendida: v } })} />}
          <h3 className="t-4 mb-2.5 mt-5">Cuando esté escrita</h3><Opciones nombre="Cómo salen en LinkedIn" valor={s.linkedin} lista={[["ok", "Con mi OK"], ["solo", "Sola, con freno"]]} chico cambiar={(v) => void ajustar({ salida: { linkedin: v } })} /><p className="mt-3 text-[13.5px] leading-snug text-[#6e3a47]">{s.linkedin === "solo" ? `Te avisa, espera ${duracion(s.espera)} y la aprueba por ti si no la detienes.` : "Espera a que la apruebes."}</p>
          <p className="mt-4 text-[13.5px] leading-snug text-[#6e3a47]">También desde otro chat: di &quot;registra este logro en mi equipo&quot; y aparece aquí.</p></aside>
      </div>
    </>
  );
}
