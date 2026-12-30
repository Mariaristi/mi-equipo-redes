"use client";
// Tendencias: qué está pasando y cuál noticia sirve para un video.
import { ArrowUp, Bookmark, Music2, Plus, X } from "lucide-react";
import { useState } from "react";
import { ElegirAudio } from "../Audios";
import { usePanel } from "../estado";
import type { Novedad } from "../tipos";
import { Boton, Cabecera, Vacio, Ventana } from "../ui";
import { cx, enLista, hace, plural } from "../util";

function Temas({ alCerrar }: { alCerrar: () => void }) {
  const { d, api, avisar } = usePanel(); const [l, setL] = useState(() => d.radarEstado.busquedas.map((x) => ({ ...x, palabras: (x.palabras || []).join(", ") }))); const poner = (i: number, x: Partial<(typeof l)[number]>) => setL(l.map((y, k) => (k === i ? { ...y, ...x } : y)));
  return (
    <Ventana titulo="Qué vigila Simón" ancho={660} alCerrar={alCerrar} pie={<><button type="button" className="boton chico" onClick={() => setL([...l, { tema: "", busca: "", palabras: "" }])}><Plus size={15} />Agregar tema</button><Boton tipo="fuerte" className="ml-auto" alHacer={async () => { await api("/radar/busquedas", { busquedas: l.map((x) => ({ ...x, palabras: x.palabras.split(",") })) }); alCerrar(); avisar("Guardado. Simón vuelve a leer con esto."); api("/radar/actualizar", {}).catch(() => {}); }}>Guardar</Boton></>}>
      <p className="text-humo">Cada tema es una búsqueda en Google Noticias. Escríbela como la escribirías tú.</p>
      <div className="mt-5 grid gap-2.5">{l.map((x, i) => <div key={i} className="grid grid-cols-[160px_minmax(0,1fr)_34px] items-center gap-2.5 max-sm:grid-cols-[minmax(0,1fr)_34px]"><input className="entrada" aria-label="Tema" placeholder="Tema" value={x.tema} onChange={(e) => poner(i, { tema: e.target.value })} /><input className="entrada max-sm:col-span-2 max-sm:row-start-2" aria-label="Búsqueda" placeholder="Búsqueda" value={x.busca} onChange={(e) => poner(i, { busca: e.target.value })} /><button type="button" className="redondo chico quieto" aria-label={`Quitar ${x.tema}`} onClick={() => setL(l.filter((_, k) => k !== i))}><X size={16} /></button></div>)}</div>
    </Ventana>
  );
}
const Puntaje = ({ n }: { n: number }) => <span className="relative grid size-11 flex-none place-items-center text-[13.5px] font-semibold tabular-nums" title="De 0 a 100: qué tan reciente es, cuántos medios la cuentan y si encaja con tus temas"><svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90" aria-hidden="true"><circle cx="22" cy="22" r="19" fill="none" stroke="rgba(42,23,34,.08)" strokeWidth="3" /><circle cx="22" cy="22" r="19" fill="none" stroke="#ec5594" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(n / 100) * 119.4} 200`} /></svg><span className="sr-only">Puntaje </span>{n}</span>;

function Novedad_({ r, guardada, grande }: { r: Novedad; guardada?: boolean; grande?: boolean }) {
  const { api, pedir, recargar, avisar } = usePanel(); const marcar = async (estado: string) => { try { await api(`/radar/${r.id}`, { estado }); await recargar(); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } };
  return (
    <article className={cx("tarjeta break-inside-avoid", grande ? "seda p-7 max-sm:p-6" : "relleno mb-4")}>
      <div className="flex items-start gap-3.5">{!grande && <Puntaje n={r.puntaje} />}<div className="min-w-0 flex-1">
        <p className={cx("text-[13.5px]", grande ? "sombra-texto" : "text-humo")}>{r.fuente}, {hace(r.publicado)}</p>
        <h3 className={cx("mt-1.5", grande ? "sombra-texto max-w-[24ch] text-[clamp(25px,2.6vw,38px)] !font-medium !leading-[1.1] !tracking-[-.028em]" : "t-3 !text-[17.5px]")}><a href={r.url} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline">{r.titulo}</a></h3>
        {r.resumen && <p className={cx("mt-2.5 text-[14.5px] leading-[1.5]", grande ? "sombra-texto line-clamp-3 max-w-[62ch]" : "line-clamp-4 text-humo")}>{r.resumen}</p>}
        <p className={cx("mt-2.5 text-[13.5px] font-medium", grande && "sombra-texto")}>{r.motivo}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Boton tipo={grande ? "fuerte" : "chico"} alHacer={async () => { await api(`/radar/${r.id}`, { estado: "usado" }); await pedir("guion", `Escribe un guion sobre esta novedad: "${r.titulo}" (${r.fuente}, ${r.url}). Verifica el dato en la fuente antes de afirmarlo y dime qué tengo que probar yo.`, { titulo: `Guion: ${r.titulo}`, datos: { radar_id: r.id } }); }}>Pedir guion</Boton>
          <button type="button" className={cx("redondo", grande ? "border-0 bg-white/90" : "chico quieto")} aria-pressed={Boolean(guardada)} aria-label={guardada ? "Quitar de guardadas" : "Guardar para después"} title={guardada ? "Quitar de guardadas" : "Guardar para después"} onClick={() => void marcar(guardada ? "nuevo" : "guardado")}><Bookmark size={16} fill={guardada ? "currentColor" : "none"} /></button>
          {!guardada && <button type="button" className={cx("redondo", grande ? "border-0 bg-white/90" : "chico quieto")} aria-label={`Descartar: ${r.titulo}`} title="No me interesa" onClick={() => void marcar("descartado")}><X size={16} /></button>}
        </div></div></div>
    </article>
  );
}

export function Radar() {
  const { d, modo, api, avisar, recargar, pedir } = usePanel(); const [tema, setTema] = useState("todos"); const [q, setQ] = useState(""); const [busca, setBusca] = useState(false); const [todas, setTodas] = useState(false); const [abre, setAbre] = useState<"" | "temas" | "audios">("");
  const temas = [...new Set(d.radar.map((r) => r.tema))]; const cual = temas.includes(tema) ? tema : "todos"; const l = d.radar.filter((r) => cual === "todos" || r.tema === cual); const caidas = d.radarEstado.salud.filter((s) => !s.ok); const conPlex = d.conexiones.perplexity.lista; const ver = l.slice(1, todas ? 200 : 13);
  const investigar = async () => { const x = q.trim(); if (!x) return; setBusca(true); try { if (conPlex) { const r = await api("/radar/investigar", { pregunta: x }); avisar(`${plural(r.nuevas ?? r.length ?? 0, "resultado nuevo", "resultados nuevos")} en tendencias.`); setTema("todos"); await recargar(); } else await pedir("radar", x, { titulo: `Investigar: ${x}` }); setQ(""); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } finally { setBusca(false); } };
  return (
    <>
      <Cabecera titulo={<>Qué está <b>pasando</b></>} sub={`Simón lee ${d.radarEstado.salud.length ? plural(d.radarEstado.salud.length, "fuente", "fuentes") : "las noticias"} cada tres horas, mientras el panel esté abierto, y junta la misma noticia cuando la cuentan varios medios.${d.radarEstado.ultima ? ` Última lectura: ${hace(d.radarEstado.ultima)}.` : ""}`}>
        <Boton espera="Leyendo…" alHacer={async () => { const r = await api("/radar/actualizar", {}); avisar(r?.nuevas ? `${plural(r.nuevas, "novedad", "novedades")} en tendencias.` : "Todo leído."); await recargar(); }}>Leer ahora</Boton>
        {Boolean(d.conexiones.buffer.canales?.some((c) => c.red === "instagram")) && <button type="button" className="boton" onClick={() => setAbre("audios")}><Music2 size={16} />Audios en tendencia</button>}<button type="button" className="boton quieto" onClick={() => setAbre("temas")}>Cambiar temas</button>
      </Cabecera>
      <form className="mb-2 flex max-w-[760px] items-center gap-2 rounded-full bg-white p-2 pl-6 shadow-[var(--sombra-alta)]" onSubmit={(e) => { e.preventDefault(); void investigar(); }}><input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} aria-label="Investigar un tema" placeholder={conPlex ? "Pregúntale a Perplexity qué cambió esta semana en CapCut" : "Qué cambió en CapCut esta semana"} className="min-w-0 flex-1 bg-transparent py-2 text-[16.5px] outline-none placeholder:text-[#8f7a86]" /><button type="submit" className="redondo fuerte !size-[44px]" aria-label={conPlex ? "Buscar en Perplexity" : "Pedírselo a Simón"} disabled={!q.trim() || busca}><ArrowUp size={18} strokeWidth={2.1} /></button></form>
      <p className="menor mb-7 pl-3">{conPlex ? "Busca en Perplexity y trae las fuentes." : <>Se lo paso a Simón. Si conectas Perplexity, la respuesta llega aquí mismo. <a className="liga" href="#/conexiones?ver=perplexity">Conectarlo</a></>}</p>
      {temas.length > 1 && <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Tema">{["todos", ...temas].map((x) => <button key={x} type="button" className="chip" aria-pressed={cual === x} onClick={() => setTema(x)}>{x === "todos" ? "Todo" : x}</button>)}</div>}
      {l.length ? <><Novedad_ r={l[0]} grande /><div className="mt-4 columns-2 gap-4 max-lg:columns-1">{ver.map((r) => <Novedad_ key={r.id} r={r} />)}</div>{l.length > 13 && !todas && <button type="button" className="boton mt-2" onClick={() => setTodas(true)}>Ver las {l.length}</button>}</> : <Vacio sala="radar" titulo={d.radarEstado.ultima ? "Nada nuevo por aquí" : "Todavía no hay novedades"} detalle={d.radarEstado.ultima ? "Descartaste todo o no hay noticias de tus temas. Simón vuelve a leer en un rato." : modo === "panel" ? "La primera lectura tarda unos segundos." : "En el panel de tu computador, Simón las deja aquí con su fuente."} />}
      {d.guardados.length > 0 && <section className="mt-10"><h2 className="t-2 mb-4 !text-[25px]">Las que <b>guardaste</b></h2><div className="columns-2 gap-4 max-lg:columns-1">{d.guardados.map((r) => <Novedad_ key={r.id} r={r} guardada />)}</div></section>}
      {caidas.length > 0 && <p className="menor mt-6">Hoy no respondieron: {enLista(caidas.map((s) => s.fuente))}.</p>}
      {abre === "temas" && <Temas alCerrar={() => setAbre("")} />}{abre === "audios" && <ElegirAudio alCerrar={() => setAbre("")} />}
    </>
  );
}
