"use client";
// Historias: Luna las propone, el panel las dibuja y tú decides cuáles salen.
import { Download, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { archivoHistoria, dibujarHistoria, FONDOS, PLANTILLAS } from "../dibujo/historia";
import { descargar } from "../dibujo/lienzo";
import { guardarImagen, yaDibujada } from "../dibujo/useDisenos";
import { usePanel } from "../estado";
import { CambioAfuera, conectada, useFreno } from "../piezas";
import type { Diseno, Pieza } from "../tipos";
import { Boton, Cabecera, Campo, Estado, estadoPieza, IMAGENES, Interruptor, Marca, Medio, Opciones, SoltarArchivos, Vacio } from "../ui";
import { aLas, cuando, cx, deCampo, duracion, esVideo, fechaLarga, hora, paraCampo } from "../util";

const EJEMPLO: Record<string, Diseno> = { titular: { titulo: "Hoy terminé algo", detalle: "Te lo muestro mañana." }, pregunta: { titulo: "¿Qué quieres que pruebe?", detalle: "Elijo una y la grabo." }, lista: { titulo: "Tres cosas que uso a diario", puntos: ["", "", ""] }, foto: { titulo: "Así quedó", detalle: "" }, oficina: { titulo: "Así va mi equipo hoy", detalle: "" } };

function Lienzo({ dis, className }: { dis: Diseno; className?: string }) {
  const { d, medio, avisar } = usePanel(); const ref = useRef<HTMLCanvasElement>(null); const firma = JSON.stringify(dis); const datos = useRef(d); useEffect(() => { datos.current = d; }, [d]);
  useEffect(() => { const t = setTimeout(() => { if (ref.current) dibujarHistoria(ref.current, JSON.parse(firma), datos.current, medio).catch((e) => avisar(e.message, { tipo: "mal" })); }, 70); return () => clearTimeout(t); }, [firma, medio, avisar]);
  return <canvas ref={ref} width={1080} height={1920} role="img" aria-label={dis.titulo || "Historia"} className={cx("block h-auto w-full", className)} />;
}
function Mini({ p }: { p: Pieza }) {
  return <li><a href={`#/historias/${p.id}`} className="group block no-underline"><span className="marco-9-16 alza block shadow-[var(--sombra)]">{p.medio && !esVideo(p.medio) ? <Medio nombre={p.medio} titulo={p.titulo} /> : <span className="absolute inset-0"><Lienzo dis={p.diseno} /></span>}</span><strong className="mt-3 line-clamp-1 text-[14.5px] font-semibold">{p.titulo}</strong><span className="mt-1.5 flex flex-wrap items-center gap-2"><Estado estado={estadoPieza(p)} /><span className="menor">{p.fecha ? hora(p.fecha) : "Sin hora"}</span></span></a></li>;
}

const completar = (x: Diseno): Diseno => { const pl = x.plantilla || "titular"; return { ...x, plantilla: pl, puntos: [...(x.puntos?.length ? x.puntos : pl === "lista" ? ["", "", ""] : [])] }; };
function Editor({ p }: { p: Pieza }) {
  const { d, api, subir, medio, ir, recargar, avisar } = usePanel(); const frenar = useFreno(); const nueva = !p.id; const [dis, setDis] = useState<Diseno>(() => completar(nueva ? { ...EJEMPLO[p.diseno.plantilla || "titular"], ...p.diseno } : p.diseno)); const [fecha, setFecha] = useState(paraCampo(p.fecha)); const [envio, setEnvio] = useState(p.envio || "recordatorio");
  const [base, setBase] = useState(JSON.stringify(p.diseno)); const [otra, setOtra] = useState(false); const [tocada, setTocada] = useState(false); const [quiere, setQuiere] = useState(false); const suya = JSON.stringify(p.diseno);
  if (!nueva && suya !== base) { setBase(suya); if (!tocada) setDis(completar(p.diseno)); else if (!quiere) setOtra(true); }
  const cambiar = useCallback((x: Partial<Diseno>) => { setDis((v) => ({ ...v, ...x })); setTocada(true); if (p.id) frenar("piezas", p); }, [p, frenar]);
  const editable = nueva || ["por_aprobar", "aprobada", "error"].includes(p.estado); const vencida = Boolean(fecha && new Date(fecha) < new Date()); const conRed = conectada(d, "instagram"); const faltaFoto = dis.plantilla === "foto" && !dis.foto;
  const guardar = async () => {
    const limpio = { ...dis, puntos: (dis.puntos || []).filter((x) => x.trim()) }; setQuiere(true);
    try { const r = await api<Pieza>("/piezas", { ...(p.id ? { id: p.id } : { tipo: "historia", red: "instagram" }), titulo: dis.titulo, diseno: limpio, fecha: deCampo(fecha), envio }); yaDibujada(r); const f = await guardarImagen({ api, subir, d, medio }, r, limpio); setBase(JSON.stringify(f.diseno)); setTocada(false); return f; } finally { setQuiere(false); }
  };
  const terminar = async (id: number) => { await recargar(); if (nueva) ir(`#/historias/${id}`); };
  const puntos = dis.puntos?.length ? dis.puntos : [""];
  return (
    <>
      <Cabecera volver={{ href: "#/historias", texto: "Todas las historias" }} titulo={nueva ? <>Historia <b>nueva</b></> : p.titulo}>{!nueva && <Estado estado={estadoPieza(p)} />}{p.sale_solo && <Marca tono="crema">Se aprueba sola {aLas(p.sale_solo)}</Marca>}</Cabecera>
      <div className="grid grid-cols-[minmax(240px,360px)_minmax(0,1fr)] items-start gap-8 max-md:grid-cols-1">
        <div className="sticky top-6 max-md:static max-md:mx-auto max-md:w-full max-md:max-w-[300px]"><div className="rounded-[38px] bg-white p-2.5 shadow-[var(--sombra-alta)]"><div className="relative overflow-hidden rounded-[29px]"><Lienzo dis={dis} />{dis.sticker && <span className={cx("absolute left-[8%] right-[34%] grid min-h-[9%] place-items-center rounded-2xl border-2 border-dashed border-white/80 bg-black/30 px-3 py-2 text-center text-[12.5px] font-semibold text-white", dis.plantilla === "lista" ? "bottom-[9%]" : "bottom-[24%]")}>{dis.sticker}</span>}</div></div></div>
        <div className="tarjeta lisa grid gap-6 p-7 max-sm:p-5">
          {p.error && <p className="nota mal">{p.error}</p>}{otra && <CambioAfuera alVer={() => { setDis(completar(p.diseno)); setOtra(false); setTocada(false); }} />}
          {editable && <>
            <div className="campo"><span>Plantilla</span><Opciones nombre="Plantilla" valor={dis.plantilla || "titular"} lista={Object.entries(PLANTILLAS)} chico cambiar={(v) => cambiar({ ...(nueva && !tocada ? EJEMPLO[v] : {}), plantilla: v, puntos: dis.puntos?.length ? dis.puntos : EJEMPLO[v].puntos || [] })} /></div>
            <Campo nombre="Texto grande"><textarea className="entrada !text-[17px]" rows={2} maxLength={160} value={dis.titulo || ""} onChange={(e) => cambiar({ titulo: e.target.value })} /></Campo>
            {dis.plantilla === "lista" ? <div className="campo"><span>Puntos</span><div className="grid gap-2">{puntos.map((x, i) => <input key={i} className="entrada" maxLength={90} aria-label={`Punto ${i + 1}`} value={x} onChange={(e) => cambiar({ puntos: puntos.map((y, k) => (k === i ? e.target.value : y)) })} />)}</div>{puntos.length < 5 && <button type="button" className="boton quieto chico -ml-2 w-fit" onClick={() => cambiar({ puntos: [...puntos, ""] })}><Plus size={15} />Otro punto</button>}</div> : <Campo nombre="Texto pequeño"><input className="entrada" maxLength={120} value={dis.detalle || ""} onChange={(e) => cambiar({ detalle: e.target.value })} /></Campo>}
            {dis.plantilla === "foto" && <div className="campo"><span>Tu foto</span><SoltarArchivos aceptar={IMAGENES} className="hueco px-5 py-5 text-[14.5px] hover:bg-white data-encima:bg-petalo" alElegir={async (f) => { try { cambiar({ foto: (await subir(f[0])).nombre }); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } }}><strong className="font-semibold">{dis.foto ? "Cambiar la foto" : "Suelta aquí tu foto"}</strong><span className="menor block">Una captura de tu pantalla o una foto vertical.</span></SoltarArchivos></div>}
            <div className="flex flex-wrap items-end gap-x-8 gap-y-5"><div className="campo"><span>Color</span><div role="radiogroup" aria-label="Color" className="flex flex-wrap gap-2">{Object.entries(FONDOS).filter(([k, f]) => !f.antes || dis.fondo === k).map(([k, f]) => <button key={k} type="button" role="radio" aria-checked={dis.fondo === k} aria-label={f.nombre} title={f.nombre} onClick={() => cambiar({ fondo: k })} className="size-10 rounded-full border border-linea transition-transform aria-checked:scale-110 aria-checked:shadow-[0_0_0_2.5px_#fff,0_0_0_5px_#5b1227]" style={{ background: f.seda === "vino" ? "var(--seda)" : f.fondo }} />)}</div></div>
              {["titular", "pregunta"].includes(dis.plantilla || "") && <Campo nombre="Quién aparece"><select className="entrada !min-w-[170px]" value={dis.quien || (dis.plantilla === "pregunta" ? "pipe" : "luna")} onChange={(e) => cambiar({ quien: e.target.value })}>{d.estado.equipo.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></Campo>}</div>
            <Campo nombre="Sticker que vas a poner" ayuda="Instagram no deja poner stickers desde afuera. El recuadro te muestra dónde va; no sale en la imagen."><input className="entrada" maxLength={90} placeholder="Encuesta, caja de preguntas, enlace…" value={dis.sticker || ""} onChange={(e) => { cambiar({ sticker: e.target.value }); if (e.target.value) setEnvio("recordatorio"); }} /></Campo>
            <div className="grid grid-cols-2 gap-5 max-lg:grid-cols-1"><Campo nombre="Cuándo sale" ayuda={vencida ? <span className="font-semibold text-rojo">Esa hora ya pasó.</span> : undefined}><input className="entrada" type="datetime-local" value={fecha} onChange={(e) => { setFecha(e.target.value); if (p.id) frenar("piezas", p); }} /></Campo><div className="campo"><span>Cómo sale</span><Opciones nombre="Cómo sale" valor={envio} lista={[["recordatorio", "Me avisa y la subo yo"], ["automatico", "Sola"]]} chico cambiar={(v) => { setEnvio(v); if (p.id) frenar("piezas", p); }} />{dis.sticker && envio === "automatico" && <small className="!text-[#7a5a22]">Si sale sola, va sin el sticker.</small>}</div></div>
            {faltaFoto && <p className="nota">Falta tu foto.</p>}{!conRed && <p className="nota fria">Instagram no está conectado. Al aprobarla te dejo la imagen lista para descargar y subir. <a href="#/conexiones" className="liga">Conectarlo</a></p>}
          </>}
          <div className="flex flex-wrap gap-2 border-t border-linea pt-5">
            {editable && p.estado !== "aprobada" && <Boton tipo="fuerte" espera="Preparando…" disabled={!fecha || vencida || faltaFoto || !dis.titulo?.trim()} alHacer={async () => { const { id, actualizado: visto } = await guardar(); const r = await api(`/piezas/${id}/aprobar`, { cuando: deCampo(fecha), visto }); avisar(r.aviso || "Programada."); await terminar(id); }}>{fecha && !vencida ? `Aprobar para ${cuando(deCampo(fecha)).toLowerCase()}` : "Elige una hora"}</Boton>}
            {editable && <Boton disabled={!dis.titulo?.trim()} alHacer={async () => { const { id } = await guardar(); avisar("Guardada."); await terminar(id); }}>Guardar</Boton>}
            <Boton icono={<Download size={16} />} alHacer={async () => descargar(await archivoHistoria(dis, d, medio, "historia"), `historia-${p.id || "nueva"}.jpg`)}>Descargar</Boton>
            {p.estado === "aprobada" && <Boton tipo="fuerte" alHacer={async () => { await api(`/piezas/${p.id}/publicada`, {}); await recargar(); avisar("Marcada como publicada."); }}>Ya la subí</Boton>}
            {(p.sale_solo || p.estado === "programada") && <Boton alHacer={async () => { await api(`/piezas/${p.id}/detener`, {}); await recargar(); }}>{p.sale_solo ? "Que espere mi OK" : "Detener"}</Boton>}
            {!nueva && editable && <Boton tipo="quieto" className="ml-auto" confirmar={{ titulo: "¿Descartar esta historia?", detalle: "Sale de tus listas.", si: "Descartar", peligro: true }} alHacer={async () => { await api(`/piezas/${p.id}/rechazar`, {}); ir("#/historias"); await recargar(); }}>Descartar</Boton>}
          </div>
        </div>
      </div>
    </>
  );
}
const enUnaHora = () => { const f = new Date(); f.setHours(f.getHours() + 1, 0, 0, 0); return f.toISOString(); };
function Nueva({ plantilla }: { plantilla: string }) { const [p] = useState(() => ({ id: 0, tipo: "historia", red: "instagram", titulo: "", texto: "", medio: "", enlace: "", diseno: { plantilla, fondo: "marfil" }, guion_id: null, estado: "nueva", envio: "recordatorio", fecha: enUnaHora(), sale_solo: null, frenada: 0, via: "", externo_id: "", externo_url: "", error: "", autor: "", creado: "", actualizado: "", problemas: [] }) as Pieza); return <Editor p={p} />; }

const DE_ANTES = Object.keys(FONDOS).filter((k) => FONDOS[k].antes); const TUYOS = Object.keys(FONDOS).filter((k) => !FONDOS[k].antes);
export function Historias() {
  const { d, ruta, api, subir, medio, recargar, avisar, pedir } = usePanel();
  if (ruta.id === "nueva") { const pl = ruta.q.get("plantilla") || ""; return <Nueva plantilla={PLANTILLAS[pl] ? pl : "titular"} />; }
  if (ruta.id) { const p = d.piezas.find((x) => x.id === Number(ruta.id) && x.tipo === "historia"); return p ? <Editor key={p.id} p={p} /> : <Vacio titulo="Esa historia ya no está"><a className="boton" href="#/historias">Ver las demás</a></Vacio>; }
  const l = d.piezas.filter((p) => p.tipo === "historia"); const vivas = l.filter((p) => p.estado !== "publicada").sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9")); const hechas = l.filter((p) => p.estado === "publicada"); const dias = [...new Set(vivas.map((p) => (p.fecha ? new Date(p.fecha).toDateString() : "")))]; const diaria = d.ajustes.rutinas.find((r) => r.id === "historias"); const s = d.ajustes.salida;
  const viejas = vivas.filter((p) => p.estado === "por_aprobar" && DE_ANTES.includes(p.diseno?.fondo || ""));
  const recolorear = async () => { let i = 0; for (const p of viejas) { const dis = { ...p.diseno, fondo: TUYOS[i++ % TUYOS.length] }; const r = await api<Pieza>("/piezas", { id: p.id, diseno: dis }); yaDibujada(r); await guardarImagen({ api, subir, d, medio }, r, dis); } await recargar(); avisar("Listas con tus colores. Siguen esperando tu OK."); };
  const ajustar = async (c: Record<string, unknown>) => { try { await api("/ajustes", c); await recargar(); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } };
  return (
    <>
      <Cabecera titulo={<>Tus <b>historias</b></>} sub="Luna mantiene viva la cuenta los días en que no hay video: anuncia, pregunta y muestra lo que haces."><Boton alHacer={() => pedir("historias", "Prepara dos historias para mañana que continúen lo último que se publicó o lo que está por salir.", { titulo: "Dos historias para mañana" })}>Que Luna prepare dos</Boton><a className="boton fuerte" href="#/historias/nueva"><Plus size={17} />Historia nueva</a></Cabecera>
      <div className="grid grid-cols-[minmax(0,1fr)_310px] items-start gap-7 max-lg:grid-cols-1">
        <div>{vivas.length ? <div className="grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-x-4 gap-y-8 max-sm:grid-cols-2">{dias.map((x) => vivas.filter((p) => (p.fecha ? new Date(p.fecha).toDateString() : "") === x).map((p, i) => <div key={p.id} className="list-none"><h2 className={cx("mb-3 text-[14.5px] font-semibold", i > 0 && "invisible")} aria-hidden={i > 0 || undefined}>{x ? fechaLarga(x) : "Sin fecha"}</h2><Mini p={p} /></div>))}</div>
          : <Vacio sala="historias" titulo="Sin historias preparadas" detalle="Elige una plantilla o pídele a Luna que las prepare.">{Object.entries(PLANTILLAS).map(([k, v]) => <a key={k} className="boton chico" href={`#/historias/nueva?plantilla=${k}`}>{v}</a>)}</Vacio>}
          {hechas.length > 0 && <section className="mt-10"><h2 className="t-3 mb-4">Ya salieron</h2><ul className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-4">{hechas.slice(-12).reverse().map((p) => <Mini key={p.id} p={p} />)}</ul></section>}</div>
        <aside className="grid gap-4">{viejas.length > 0 && <section className="tarjeta crema relleno"><h2 className="t-3">Ponles tus colores</h2><p className="mb-4 mt-1.5 text-[14.5px] text-[#5c4426]">{viejas.length === 1 ? "Hay una historia" : `Hay ${viejas.length} historias`} con los colores de antes. Las paso a vinotinto y rosado suave; el texto y la hora no cambian.</p><Boton tipo="fuerte chico" espera="Dibujando…" alHacer={recolorear}>Cambiar colores</Boton></section>}<section className="tarjeta relleno"><h2 className="t-3 mb-2">Cada tarde</h2>{diaria && <Interruptor texto="Preparar las de mañana" detalle="A las 5:00 p. m. Luna deja dos borradores." valor={diaria.encendida} cambiar={(v) => void ajustar({ rutina: { id: "historias", encendida: v } })} />}<h3 className="t-4 mb-2.5 mt-5">Cuando estén listas</h3><Opciones nombre="Cómo salen las historias" valor={s.historias} lista={[["ok", "Con mi OK"], ["solo", "Solas, con freno"]]} chico cambiar={(v) => void ajustar({ salida: { historias: v } })} /><p className="menor mt-3">{s.historias === "solo" ? `Te aviso, espero ${duracion(s.espera)} y las apruebo por ti si no las detienes.` : "Esperan a que las apruebes."}</p></section></aside>
      </div>
    </>
  );
}
