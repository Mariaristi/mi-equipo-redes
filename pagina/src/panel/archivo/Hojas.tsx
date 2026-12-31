"use client";
// Las páginas de tu libreta: cada parte de tu archivo, la tapa, el índice, los cambios y el cupón del final.
import { Pencil, Plus, Stamp } from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import RewriteDiff from "@/components/RewriteDiff";
import { compare } from "@/lib/comparar";
import Signature from "@/components/signature";
import TearTicket from "@/components/TearTicket";
import { usePanel } from "../estado";
import type { Cambio, Seccion } from "../tipos";
import { AreaCreciente, Boton, Cara, useAncho, Ventana } from "../ui";
import { cuando, fecha, hace, plural } from "../util";

export interface Borrador { abre: "" | "todo" | "linea"; t: string }
const GUIA: Record<string, string> = {
  historias: "Responde aunque sea una:\n- ¿Qué te pasó para que empezaras con la IA?\n- ¿Qué te salió mal y hoy te da risa?\n- ¿Qué te preguntan siempre cuando cuentas a qué te dedicas?\n- ¿Qué trabajo te habría gustado no hacer nunca más?",
  funciona: "Se llena con tus números. También puedes escribir lo que ya sabes que le gusta a tu gente.", quien: "¿Qué haces, desde cuándo y para quién?", limites: "¿De qué no hablas? ¿Qué palabras no usarías nunca?",
  temas: "¿De qué podrías hablar una hora sin aburrirte?", audiencia: "¿Quién te gustaría que te viera? Piensa en alguien que conoces.", voz: "¿Cómo le hablas a alguien de confianza? Hay un juego corto que te ayuda a descubrirlo.", edicion: "¿Rápido o con calma? ¿Qué colores, qué letras, cuántos memes?", gustos: "¿Qué cuentas sigues sin saltarte un video? ¿Qué hacen bien?", metas: "¿Cuántos videos por semana puedes sostener de verdad?",
};
const dia = (x?: string) => (x ? fecha(x, { day: "numeric", month: "short" }) : "");
/** Los renglones de una parte. Los que empiezan con guion van con su raya rosada. */
function Texto({ t, recien, letra }: { t: string; recien?: string; letra?: string }) {
  const g: { lista: boolean; l: string[] }[] = []; for (const x of t.split("\n")) { if (!x.trim()) { if (g.at(-1)?.l.length) g.push({ lista: false, l: [] }); continue; } const li = /^\s*[-•]\s+/.test(x); const y = x.replace(/^\s*[-•]\s+/, ""); const u = g.at(-1); if (u && u.l.length && u.lista === li) u.l.push(y); else g.push({ lista: li, l: [y] }); }
  let n = 0; const pinta = (y: string) => { const x = letra ? <span className={letra} style={letra === "lib-entinta" ? { animationDelay: `${0.15 + n++ * 0.09}s` } : undefined}>{y}</span> : y; return recien && y === recien ? <span className="lib-recien">{x}</span> : x; };
  return <>{g.map((x, i) => (!x.l.length ? <br key={i} /> : x.lista ? <ul key={i}>{x.l.map((y, k) => <li key={k}>{pinta(y)}</li>)}</ul> : <p key={i}>{x.l.map((y, k) => <span key={k} className="block">{pinta(y)}</span>)}</p>))}</>;
}
const sumar = (s: Seccion, x: string) => ({ contenido: `${s.contenido.trimEnd()}${s.contenido.trim() ? "\n" : ""}- ${x}`, estado: s.estado === "por_confirmar" ? "por_confirmar" : "confirmado" });

// ————— Una parte de tu archivo —————
export function Parte({ s, b, poner, recien, alSumar }: { s: Seccion; b?: Borrador; poner: (b: Borrador | null) => void; recien?: string; alSumar: (x: string) => void }) {
  const { d, api, recargar, avisar } = usePanel(); const [golpe, setGolpe] = useState(false); const [ver, setVer] = useState(false); const abre = b?.abre || ""; const t = b?.t || ""; const sellada = s.estado === "confirmado" || (golpe && s.estado !== "vacio");
  const ultimo = d.cambios.find((c) => c.seccion === s.seccion); const deQuien = ultimo && ultimo.autor !== "tú" && ultimo.antes && ultimo.despues === s.contenido ? d.estado.equipo.find((a) => a.id === ultimo.autor)?.nombre || ultimo.autor : "";
  const guardar = async (c: Record<string, unknown>, dicho: string) => { await api(`/cerebro/${s.seccion}`, c); poner(null); await recargar(); avisar(dicho); };
  const sellar = async () => { setGolpe(true); try { await api(`/cerebro/${s.seccion}`, { estado: "confirmado" }); await recargar(); } catch (e) { setGolpe(false); throw e; } };
  const anotar = async () => { const x = t.trim(); await guardar(sumar(s, x), s.estado === "por_confirmar" ? "Agregada. Esta página sigue a lápiz hasta que la selles." : "Agregada. Desde ahora la usan todos."); alSumar(x); };
  return (
    <>
      <header className="lib-cabeza"><h2 className="gancho">{s.titulo}</h2>
        {sellada ? <span className="lib-sello" data-golpe={golpe || undefined} role="img" aria-label="Confirmado por ti">Así es{(golpe || s.actualizado) && <small>{golpe ? dia(new Date().toISOString()) : dia(s.actualizado)}</small>}</span> : s.estado === "por_confirmar" && abre !== "todo" && <button type="button" className="lib-porsellar letra-mano" onClick={() => void sellar().catch((e: Error) => avisar(e.message, { tipo: "mal" }))}>¿Así es?</button>}
      </header>
      {abre === "todo" ? <textarea autoFocus className="lib-renglones" aria-label={s.titulo} placeholder={GUIA[s.seccion]} value={t} onChange={(e) => poner({ abre, t: e.target.value })} />
        : s.contenido ? <div className="lib-renglones" tabIndex={-1}><Texto t={s.contenido} recien={recien} letra={golpe ? "lib-entinta" : sellada ? undefined : "lib-lapiz"} />
          {abre === "linea" && <form className="lib-linea" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void anotar(); }}><Pencil size={15} className="mt-[7px] flex-none text-rosa" aria-hidden="true" /><AreaCreciente autoFocus valor={t} cambiar={(x) => poner({ abre, t: x.replace(/\n/g, " ") })} maxLength={400} aria-label={`Línea nueva en ${s.titulo}`} placeholder="Escríbela como la dirías" /></form>}
          {!abre && s.origen && <p className="lib-autor letra-mano">{s.origen}</p>}</div>
          : <button type="button" className="lib-renglones" aria-label={`Escribir ${s.titulo}`} onClick={() => poner({ abre: "todo", t: "" })}><Texto t={GUIA[s.seccion] || "Esta página está en blanco."} letra="lib-lapiz" /></button>}
      <footer className="lib-pie">
        {abre === "todo" ? <><Boton tipo="fuerte chico" alHacer={() => guardar({ contenido: t, estado: "confirmado" }, "Guardado con tu sello. Desde ahora lo usan todos.")}>Guardar</Boton><button type="button" className="liga" onClick={() => poner(null)}>Dejarlo como estaba</button></>
          : abre === "linea" ? <><Boton tipo="fuerte chico" disabled={!t.trim()} alHacer={anotar}>Agregar</Boton><button type="button" className="liga" onClick={() => poner(null)}>Cancelar</button></>
          : <>{!sellada && s.estado === "por_confirmar" && <Boton tipo="fuerte chico" espera="Sellando…" icono={<Stamp size={15} />} alHacer={sellar}>Así es</Boton>}{s.estado === "vacio" ? <button type="button" className="boton fuerte chico" onClick={() => poner({ abre: "todo", t: "" })}>Escribirla</button> : <><button type="button" className="liga" onClick={() => poner({ abre: "todo", t: s.contenido })}>Cambiar</button><button type="button" className="liga" onClick={() => poner({ abre: "linea", t: "" })}>Agregar una línea</button></>}
            {s.seccion === "voz" && <a className="liga" href="#/estilo/voz">{d.voz ? "Repetir el juego de la voz" : "Descubrir cómo sueno"}</a>}{deQuien && !sellada && <button type="button" className="liga" onClick={() => setVer(true)}>Ver qué cambió {deQuien}</button>}</>}
      </footer>
      {ver && ultimo && <Revisar c={ultimo} titulo={s.titulo} cerrar={() => setVer(false)} />}
    </>
  );
}

/** Lo que propuso alguien del equipo, palabra por palabra: te quedas con lo que suene a ti. */
function Revisar({ c, titulo, cerrar }: { c: Cambio; titulo: string; cerrar: () => void }) {
  const { d, api, recargar, avisar } = usePanel(); const [fin, setFin] = useState<string | null>(null); const [caja, ancho] = useAncho<HTMLDivElement>(); const quien = d.estado.equipo.find((a) => a.id === c.autor)?.nombre || c.autor;
  return (
    <Ventana titulo={titulo} ancho={620} alCerrar={cerrar} encabezado={<p className="menor mt-1">Lo cambió {quien}, {hace(c.creado)}.{c.motivo && ` ${c.motivo}.`}</p>} pie={<><Boton tipo="fuerte" disabled={fin === null} alHacer={async () => { await api(`/cerebro/${c.seccion}`, { contenido: fin, estado: "confirmado" }); await recargar(); avisar("Quedó con tu sello."); cerrar(); }}>Guardar así</Boton><span className="menor">{fin === null ? "Decide cada cambio para poder guardar." : "Así queda. Léelo una vez más."}</span></>}>
      <div ref={caja}>{ancho > 0 && <RewriteDiff original={c.antes} suggestion={c.despues} title="Decide cada cambio" onChange={(_, faltan) => { if (faltan) setFin(null); }} onComplete={setFin} width={ancho} fontSize={16.5} radius={20} addedColor="#8e2644" removedColor="#7c6c6b" surfaceColor="#f5eceb" color="#24151a" />}</div>
    </Ventana>
  );
}

// ————— La tapa por dentro: de quién es y quién la ha leído —————
type Trazos = { x: number; y: number; t?: number; p?: number }[][];
const oirFirma = (f: () => void) => { addEventListener("firma", f); return () => removeEventListener("firma", f); };
const leerFirma = () => { try { return localStorage.getItem("firma") || ""; } catch { return ""; } };
function Firma() {
  const guardada = useSyncExternalStore(oirFirma, leerFirma, () => ""); const [firmando, setFirmando] = useState(false); const [trazos, setTrazos] = useState<Trazos>([]); let puesta: Trazos | null = null; try { puesta = guardada ? (JSON.parse(guardada) as Trazos) : null; } catch { /* no se pudo leer */ }
  const guardar = (x: Trazos | null) => { try { if (x) localStorage.setItem("firma", JSON.stringify(x)); else localStorage.removeItem("firma"); } catch { /* sin espacio */ } dispatchEvent(new Event("firma")); setFirmando(false); };
  const comun = { pen: "fountain" as const, frame: false, theme: "light" as const, inkColor: "#8e2644", aspect: 2.9, intro: false, className: "!max-w-none" };
  if (puesta && !firmando) return <div className="relative -mb-3"><Signature key="hecha" {...comun} mode="play" strokes={puesta} line /><button type="button" className="liga absolute right-0 top-[-24px] !text-[13px]" onClick={() => { setTrazos([]); setFirmando(true); }}>Firmar otra vez</button></div>;
  return <div className="relative transition-[margin] duration-300" style={{ marginBottom: trazos.length ? 0 : -34 }}><Signature key="nueva" {...comun} mode="sign" placeholder="Firma aquí" onChange={(x: Trazos) => setTrazos(x)} />{trazos.length > 0 && <button type="button" className="boton fuerte chico absolute bottom-0 left-0" onClick={() => guardar(trazos)}>Dejar esta firma</button>}</div>;
}
export function TapaAdentro() {
  const { d } = usePanel(); const lecturas = d.lecturas || []; const { nombre, usuario } = d.ajustes;
  return (
    <>
      <div className="lib-etiqueta"><p className="letra-mano">Esta libreta es de</p><Firma /><p className="mt-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[15.5px] font-semibold">{nombre || <a className="liga" href="#/conexiones">Escribe tu nombre</a>}{usuario && <span className="font-medium text-humo">@{usuario.replace(/^@/, "")}</span>}</p></div>
      <div className="lib-prestamo"><div className="lib-ficha"><h3 className="t-4 mb-1">Quién la ha leído</h3>{lecturas.length ? <ul>{lecturas.slice(0, 5).map((l) => { const a = d.estado.equipo.find((x) => x.id === l.quien); return <li key={l.quien + l.cuando}><Cara id={a?.id || "olmo"} tam={23} fondo={a ? undefined : "#e8edf2"} />{a?.nombre || l.quien}<span className="letra-mano">{cuando(l.cuando).toLowerCase()}</span></li>; })}</ul> : <p className="menor py-1.5">Todavía nadie. Tu equipo la lee antes de escribir y queda anotado aquí.</p>}</div><div className="lib-sobre" /></div>
    </>
  );
}

// ————— El índice, con una nota para lo que se te ocurra —————
export function Indice({ ir, contar }: { ir: (seccion: string) => void; contar: (x: string, donde: string) => Promise<void> }) {
  const { d } = usePanel(); const ok = d.cerebro.filter((s) => s.estado === "confirmado").length;
  return (
    <>
      <header className="lib-cabeza !min-h-[60px]"><h2 className="gancho whitespace-nowrap">Qué hay aquí</h2><span className="letra-mano mt-3 rotate-[-3deg] text-balance text-right text-[18px] text-[#67343d]">{ok === d.cerebro.length ? "todo con tu sello" : `${ok} de ${d.cerebro.length} con tu sello`}</span></header>
      <ol className="lib-indice">{d.cerebro.map((s) => <li key={s.seccion}><button type="button" onClick={() => ir(s.seccion)}><span>{s.titulo}</span><i /><span className="letra-mano" data-sello={s.estado === "confirmado" || undefined}>{s.estado === "confirmado" ? "con tu sello" : s.estado === "vacio" ? "en blanco" : "a lápiz"}</span></button></li>)}</ol>
      <Nota contar={contar} />
    </>
  );
}
function Nota({ contar }: { contar: (x: string, donde: string) => Promise<void> }) {
  const { d } = usePanel(); const [t, setT] = useState(""); const [donde, setDonde] = useState("olmo");
  return <div className="lib-nota"><AreaCreciente valor={t} cambiar={setT} min={2} maxLength={400} aria-label="Cuéntale algo nuevo sobre ti" placeholder="¿Algo nuevo sobre ti? Escríbelo aquí y lo pego donde va." /><div className="flex flex-wrap items-center gap-2"><select className="entrada" aria-label="En qué página" value={donde} onChange={(e) => setDonde(e.target.value)}><option value="olmo">Que Olmo decida</option>{d.cerebro.map((s) => <option key={s.seccion} value={s.seccion}>{s.titulo}</option>)}</select><Boton tipo="fuerte chico" className="ml-auto" disabled={!t.trim()} icono={<Plus size={14} />} alHacer={async () => { await contar(t.trim(), donde); setT(""); }}>Pegarla</Boton></div></div>;
}

// ————— Lo que ha cambiado —————
const sinGuion = (t: string) => t.replace(/^\s*[-•]\s+/gm, "");
const recorta = (t: string, i: number, n: number) => { const p = t.split(/\s+/).filter(Boolean); if (p.length <= 9) return t; if (i === 0) return `… ${p.slice(-6).join(" ")} `; if (i === n - 1) return ` ${p.slice(0, 5).join(" ")} …`; return ` ${p.slice(0, 4).join(" ")} … ${p.slice(-4).join(" ")} `; };
export function Cambios() {
  const { d, api, recargar, avisar } = usePanel(); const vistos = new Set<string>();
  const lista = d.cambios.slice(0, 6).map((c) => { const s = d.cerebro.find((x) => x.seccion === c.seccion); const vigente = !vistos.has(c.seccion) && s?.contenido === c.despues; vistos.add(c.seccion); return { c, s, vigente }; });
  return (
    <>
      <header className="lib-cabeza"><h2 className="gancho">Qué cambió</h2></header>
      <div className="lib-renglones">{!lista.length && <p className="lib-lapiz">Aquí queda anotado cada cambio, con lo que decía antes. Así siempre puedes volver.</p>}
        {lista.map(({ c, s, vigente }) => { const { parts } = compare(sinGuion(c.antes), sinGuion(c.despues)); return (
          <article key={c.id} className="lib-cambio"><h3 className="truncate text-[16.5px] font-semibold leading-[28px]">{s?.titulo || c.seccion}<span className="ml-2 text-[14px] font-medium text-humo">{c.autor === "tú" ? "tú" : d.estado.equipo.find((a) => a.id === c.autor)?.nombre || c.autor}, {hace(c.creado)}</span></h3>
            <p className="whitespace-pre-line">{!c.antes ? <ins>{recorta(sinGuion(c.despues), 0, 2).replace(/^… /, "")}</ins> : parts.map((p, i) => (p.id < 0 ? <span key={i}>{recorta(p.before, i, parts.length)}</span> : <span key={i}>{p.before.trim() && <del>{p.before.trim()}</del>} {p.after.trim() && <ins>{p.after.trim()}</ins>}</span>))}</p>
            {vigente && c.antes && c.antes !== c.despues && <Boton tipo="quieto chico" className="!min-h-[28px] !px-0 !text-[14px] underline decoration-rosa decoration-[1.5px] underline-offset-4" alHacer={async () => { await api(`/cerebro/${c.seccion}`, { contenido: c.antes }); await recargar(); avisar("Volvió a como estaba."); }}>Volver a como estaba</Boton>}</article>); })}</div>
      <footer className="lib-pie"><p className="menor pr-2">{d.correcciones ? `Has corregido ${plural(d.correcciones, "texto", "textos")}. Olmo compara lo que te propusieron con lo que dejaste.` : "Cuando corriges un texto, Olmo guarda el antes y el después. Así aprende cómo hablas."}</p></footer>
    </>
  );
}

// ————— La tapa de atrás: un cupón para no repetirte —————
const ORDEN = 'Lee mi chat "[nombre del chat]" y propón en mi equipo lo que aprendas de mi estilo';
export function TapaAtras() {
  const { copiar } = usePanel(); const [caja, ancho] = useAncho<HTMLDivElement>(); const [roto, setRoto] = useState(false); const w = Math.min(430, Math.round(ancho));
  return (
    <div ref={caja} className="relative z-[4] m-auto w-full max-w-[430px]">
      {w > 0 && <div className="[filter:drop-shadow(0_18px_18px_rgba(64,22,32,.28))]"><TearTicket width={w} height={250} stubSize={78} orientation="vertical" background="#faf9f8" stubBackground="#ebd8bc" color="#24151a" radius={12} notch={9} holes={13} holeSize={5} tilt={false} rotate={-1.5} torn={roto} onTear={() => { setRoto(true); void copiar(ORDEN, "Copiado. Pégalo en un chat de Claude abierto en esta carpeta."); }} ariaLabel="Arrancar el cupón y copiar lo que dice"
        stub={<span className="flex size-full items-center justify-center text-[16px] font-semibold">Arráncalo para copiarlo</span>}>
        <div className="grid h-full content-center gap-2 px-7"><p className="gancho text-[29px]">Vale por no repetirte</p><p className="text-[15px] leading-[1.42]">Si ya le contaste algo a Claude en otro chat, Olmo lo lee y lo trae a esta libreta.</p></div></TearTicket></div>}
      {roto && <div className="mt-2 rounded-[10px] bg-[#faf9f8] px-5 py-4 shadow-[0_10px_20px_-14px_rgba(64,22,32,.6)]"><p className="text-[14.5px] leading-snug">Abre un chat en esta carpeta, pega esto y cambia el nombre del chat:</p><p className="mt-2 text-[15px] font-semibold leading-snug">{ORDEN}</p><p className="mt-2.5 flex gap-4 text-[14px]"><button type="button" className="liga" onClick={() => void copiar(ORDEN)}>Copiarlo otra vez</button><button type="button" className="liga" onClick={() => setRoto(false)}>Otro cupón</button></p></div>}
    </div>
  );
}
export const enBlanco: ReactNode = <p className="lib-lapiz relative z-[2] m-auto text-[16px]">Esta página queda para después.</p>;
