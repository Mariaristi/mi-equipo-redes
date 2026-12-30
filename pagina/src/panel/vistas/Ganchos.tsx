"use client";
// Ganchos: el mismo video con tres primeras frases. Apruebas las que te gustan y publicas cada una en un día distinto.
import { Check, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { usePanel } from "../estado";
import type { Gancho, Guion, Pieza } from "../tipos";
import { Boton, Cabecera, Cara, Portada, SoltarArchivos, Vacio, VIDEOS } from "../ui";
import { cuando, cx, enLista, fecha, hora, plural, RED } from "../util";

function Marco({ g, x, i, alCambiar }: { g: Guion; x: Gancho; i: number; alCambiar: (i: number, c: { aprobado?: boolean; video?: string }) => Promise<void> }) {
  const { d, medio, subir, avisar, abrirPieza, api, recargar } = usePanel(); const [sube, setSube] = useState(0); const video = x.video || (i === g.gancho ? g.video : ""); const suyas = d.piezas.filter((p) => p.guion_id === g.id && (x.video ? p.medio === x.video : i === g.gancho && p.medio && p.medio === g.video));
  const cuando_ = useMemo(() => { const b = new Date(g.fecha || 0); const f = +b > Date.now() ? b : new Date(new Date().setHours(18, 0, 0, 0)); f.setDate(f.getDate() + (+b > Date.now() ? 0 : 1) + i * 2); return f; }, [g.fecha, i]);
  return (
    <li className="min-w-0">
      <div className={cx("rounded-[30px] p-2 transition-[background,box-shadow] duration-300", x.aprobado ? "bg-noche shadow-[var(--sombra-alta)]" : "bg-white shadow-[var(--sombra)]")}>
        <Portada className="!rounded-[23px]" video={video ? medio(video) : undefined} imagen={!video && g.portada ? medio(g.portada) : undefined} texto={x.texto} tono={(g.id - 1 + i * 2) % 6} reproducir>{x.aprobado && <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-mantequilla text-tinta [animation:entrar_.3s_var(--salida)]"><Check size={18} strokeWidth={2.6} /></span>}</Portada>
        <div className="flex items-center justify-between gap-2 px-2 pb-1 pt-2.5"><span className={cx("text-[13.5px] font-semibold", x.aprobado && "text-white")}>{fecha(cuando_)}<span className={cx("block text-[12.5px] font-medium", x.aprobado ? "text-white/70" : "text-humo")}>{hora(cuando_)}</span></span><Boton tipo={x.aprobado ? "vidrio-b chico" : "fuerte chico"} alHacer={() => alCambiar(i, { aprobado: !x.aprobado })}>{x.aprobado ? "Quitar" : "Aprobar"}</Boton></div>
      </div>
      <p className="menor mt-3 px-1">{x.porque}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1">
        {suyas.length ? suyas.map((p) => <button key={p.id} type="button" className="chip !min-h-8 !px-3 !text-[13px]" onClick={() => abrirPieza(p.id)}>{RED[p.red]}, {p.fecha ? cuando(p.fecha).toLowerCase() : "sin fecha"}</button>) : video && x.aprobado ? <Boton tipo="chico" alHacer={async () => { const r = await api<Pieza[]>(`/guiones/${g.id}/ganchos/${i}/salida`, { fecha: cuando_.toISOString() }); await recargar(); avisar(`Lista para tu OK en ${enLista(r.map((p) => RED[p.red]))}.`, { enlace: "#/calendario" }); }}>Preparar para publicar</Boton> : null}
        <SoltarArchivos aceptar={VIDEOS} disabled={sube > 0} className="chip !min-h-8 !px-3 !text-[13px]" alElegir={async (f) => { setSube(0.01); try { const r = await subir(f[0], setSube); await alCambiar(i, { video: r.nombre }); avisar("Versión guardada."); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } finally { setSube(0); } }}><span className="inline-flex items-center gap-1.5"><Upload size={13} />{sube ? `${Math.round(sube * 100)} %` : x.video ? "Cambiar versión" : "Subir esta versión"}</span></SoltarArchivos>
      </div>
    </li>
  );
}
export function Ganchos() {
  const { d, ruta, api, recargar, avisar, medio, pedir } = usePanel(); const lista = useMemo(() => d.guiones.filter((g) => g.ganchos.length > 1 && !["archivado", "publicado"].includes(g.estado)).sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9")), [d.guiones]);
  const g = ruta.id ? d.guiones.find((x) => x.id === Number(ruta.id)) : lista[0]; const listos = (x: Guion) => x.ganchos.filter((k) => k.aprobado).length; const total = lista.reduce((a, x) => a + x.ganchos.length, 0); const ok = lista.reduce((a, x) => a + listos(x), 0);
  const cambiar = async (i: number, c: { aprobado?: boolean; video?: string }) => { await api(`/guiones/${g!.id}/ganchos/${i}`, c); await recargar(); };
  return (
    <>
      <Cabecera titulo={<>Un video, <b>tres comienzos</b></>} sub="La primera frase decide si se quedan. Aprueba las que te gusten, publícalas en días distintos y quédate con la que mejor funcione.">{g && listos(g) < g.ganchos.length && <Boton tipo="fuerte" alHacer={async () => { for (let i = 0; i < g.ganchos.length; i++) if (!g.ganchos[i].aprobado) await api(`/guiones/${g.id}/ganchos/${i}`, { aprobado: true }); await recargar(); avisar(g.ganchos.length === 3 ? "Los tres quedaron aprobados." : "Todos quedaron aprobados."); }}>{g.ganchos.length === 3 ? "Aprobar los tres" : "Aprobar todos"}</Boton>}</Cabecera>
      {!g ? <Vacio sala={ruta.id ? undefined : "guiones"} titulo={ruta.id ? "Ese guion ya no está" : "Todavía no hay ganchos para elegir"} detalle="Cada guion llega con tres primeras frases distintas."><a className="boton fuerte" href="#/guiones">Ir a Guionista</a></Vacio> : (
        <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-7 max-lg:grid-cols-1">
          <div><h2 className="t-3 mb-4">{g.titulo}</h2><ol className="relative grid grid-cols-3 gap-4 max-md:grid-flow-col max-md:auto-cols-[74%] max-md:grid-cols-none max-md:overflow-x-auto max-md:pb-3">{g.ganchos.map((x, i) => <Marco key={i} g={g} x={x} i={i} alCambiar={cambiar} />)}</ol>
            <div className="mt-7 flex flex-wrap items-center gap-3 rounded-[24px] bg-white/70 py-3 pl-3 pr-4"><Cara id="tomas" tam={36} /><p className="min-w-0 flex-1 text-[14.5px]">¿Ninguna te convence? Tomás te escribe otras tres.</p><Boton tipo="chico" alHacer={() => pedir("guion", `Escribe tres ganchos nuevos para el guion ${g.id} ("${g.titulo}"), distintos a los que ya tiene. Actualízalo con guardar_guion usando el mismo id y conserva las tomas.`, { titulo: `Otros ganchos: ${g.titulo}`, datos: { guion_id: g.id } })}>Pedirle otros</Boton></div></div>
          <aside className="tarjeta relleno"><h2 className="t-3">{plural(total, "comienzo", "comienzos")}</h2><p className="menor mb-3 mt-1">{ok ? `${ok} de ${total} con tu OK` : "Ninguno aprobado todavía"}</p>
            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-petalo"><i className="block h-full rounded-full bg-rosa transition-[width] duration-500" style={{ width: `${total ? (ok / total) * 100 : 0}%` }} /></div>
            <ul className="grid gap-1">{lista.map((x) => <li key={x.id}><a href={`#/ganchos/${x.id}`} aria-current={x.id === g.id ? "true" : undefined} className={cx("flex items-center gap-3 rounded-[18px] p-2 no-underline transition-colors", x.id === g.id ? "bg-rubor" : "hover:bg-rubor/60")}><Portada className="!w-[38px] flex-none !rounded-[10px]" imagen={x.portada ? medio(x.portada) : undefined} texto={x.ganchos[x.gancho]?.texto} tono={x.id - 1} sinTexto /><span className="min-w-0"><strong className="line-clamp-2 text-[14px] font-semibold leading-tight">{x.titulo}</strong><span className="menor !text-[12.5px]">{listos(x) ? `${listos(x)} de ${x.ganchos.length} aprobados` : plural(x.ganchos.length, "comienzo", "comienzos")}</span></span></a></li>)}</ul></aside>
        </div>
      )}
    </>
  );
}
