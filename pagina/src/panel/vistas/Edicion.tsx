"use client";
// Editor: sueltas el corte, Vera lo mide y ves tu video al lado de la referencia, toma por toma.
import { Check, Clock3, TriangleAlert, Upload, X } from "lucide-react";
import { useMemo, useState } from "react";
import ChapterRail from "@/components/ChapterRail";
import { Ensayo } from "../Ensayo";
import { usePanel } from "../estado";
import { portadaDe, Reproductor } from "../Reproductor";
import type { Guion, PuntoRevision } from "../tipos";
import { Boton, Cabecera, Cara, Estado, estadoPieza, Marca, Portada, SoltarArchivos, Vacio, VIDEOS } from "../ui";
import { cuando, cx, decimal, duracion, enLista, ESTADO_GUION, hace, plural, RED, segundos } from "../util";
import { ganchoDe } from "./Inicio";

const SENAL = { bien: ["bg-menta text-menta-fuerte", <Check key="i" size={15} strokeWidth={2.6} />, "Bien"], aviso: ["bg-[#ffedaa] text-[#5f4500]", <TriangleAlert key="i" size={14} strokeWidth={2.2} />, "Ojo"], mal: ["bg-rojo-claro text-rojo", <X key="i" size={15} strokeWidth={2.6} />, "Arreglar"], dato: ["bg-cielo text-cielo-fuerte", <Clock3 key="i" size={14} strokeWidth={2.2} />, "Dato"] } as const;
const Punto = ({ p }: { p: PuntoRevision }) => <li className="flex gap-3 border-t border-linea py-3 first:border-0"><span role="img" aria-label={SENAL[p.nivel][2]} className={cx("mt-0.5 grid size-7 flex-none place-items-center rounded-full", SENAL[p.nivel][0])}>{SENAL[p.nivel][1]}</span><span className="min-w-0"><strong className="block text-[15px] font-semibold leading-snug">{p.que}</strong><span className="menor">{p.detalle}</span></span></li>;
function Cortes({ nombre, cortes, total, color, detalle }: { nombre: string; cortes: number[]; total: number; color: string; detalle: string }) {
  const puntos = [0, ...cortes.filter((x) => x > 0.05 && x < total), total];
  return <div><div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13.5px]"><strong className="font-semibold">{nombre}</strong><span className="menor">{detalle}</span></div><div className="flex h-7 gap-[2px]" role="img" aria-label={`${nombre}: ${detalle}`}>{puntos.slice(1).map((x, i) => <i key={i} className="rounded-[5px]" style={{ flex: Math.max(0.05, x - puntos[i]), background: color }} />)}</div></div>;
}

export function useSubirVideo() {
  const { subir, api, recargar, avisar } = usePanel(); const [sube, setSube] = useState<{ id: number; avance: number; midiendo?: boolean } | null>(null);
  const recibir = async (g: Guion, archivo?: File) => {
    if (!archivo) return; setSube({ id: g.id, avance: 0.01 });
    try { const f = await subir(archivo, (x) => setSube({ id: g.id, avance: x })); setSube({ id: g.id, avance: 1, midiendo: true }); await api(`/guiones/${g.id}/video`, { nombre: f.nombre }); avisar("Vera ya lo revisó."); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } finally { setSube(null); await recargar(); }
  };
  return { sube, recibir };
}

function Mesa({ g }: { g: Guion }) {
  const { d, api, recargar, avisar, abrirPieza, medio } = usePanel(); const { sube, recibir } = useSubirVideo(); const [t, setT] = useState(0); const [k, setK] = useState(0);
  const toma = Math.max(0, g.tomas.findIndex((x) => t >= x.desde && t < x.hasta)); const x = g.tomas[toma]; const cual = x?.refs[Math.min(k, (x?.refs.length || 1) - 1)]; const ref = cual && d.referencias.find((r) => r.id === cual.id);
  const puntos = [...(g.revision?.puntos || [])].sort((a, b) => "mal aviso bien dato".indexOf(a.nivel) - "mal aviso bien dato".indexOf(b.nivel)); const piezas = d.piezas.filter((p) => p.guion_id === g.id && p.tipo !== "post"); const total = g.revision?.datos?.duracion || g.tomas.at(-1)?.hasta || g.duracion || 1; const rc = g.revision?.cortes || [];
  const ref1 = d.referencias.find((r) => r.id === g.tomas.flatMap((y) => y.refs)[0]?.id); const cap = useMemo(() => g.tomas.map((y, i) => ({ title: `${i + 1}. ${(y.dices || y.texto || y.pantalla).slice(0, 34)}`, start: y.desde })), [g.tomas]);
  const arreglar = puntos.filter((p) => p.nivel === "mal").length; const ojo = puntos.filter((p) => p.nivel === "aviso").length;
  const suelta = sube ? (
    <div className="hueco grid gap-3 px-6 py-8 text-center" role="status"><strong className="t-3">{sube.midiendo ? "Vera lo está midiendo…" : `Subiendo, ${Math.round(sube.avance * 100)} %`}</strong><progress className="h-2 w-full overflow-hidden rounded-full accent-[#ec5594]" max={1} value={sube.midiendo ? undefined : sube.avance} aria-label="Avance" /></div>
  ) : (
    <SoltarArchivos aceptar={VIDEOS} alElegir={(f) => void recibir(g, f[0])} className={cx("hueco flex items-center gap-4 px-6 hover:bg-white data-encima:bg-petalo", g.video ? "py-4" : "py-9")}><span className="grid size-12 flex-none place-items-center rounded-full bg-petalo text-[#8d1c4c]"><Upload size={20} /></span><span><strong className="block text-[15.5px] font-semibold">{g.video ? "Cambiar por otra versión" : "Suelta aquí tu video editado"}</strong><span className="menor">{g.video ? "Vera lo vuelve a medir." : "Vera mide formato, volumen, silencios y ritmo contra la referencia. No sale de tu computador."}</span></span></SoltarArchivos>
  );
  return (
    <div className="grid grid-cols-[minmax(230px,330px)_minmax(0,1fr)] items-start gap-6 max-md:grid-cols-1">
      <div className="sticky top-6 max-md:static max-md:mx-auto max-md:w-full max-md:max-w-[320px]"><div className="rounded-[36px] bg-white p-2.5 shadow-[var(--sombra-alta)]"><Ensayo g={g} tiempo={t} alTiempo={setT} className="!rounded-[28px]" /></div><p className="menor mt-3 text-center">{g.video ? `Tu corte, ${segundos(Math.round(total))}` : "Ensayo del guion. Todavía falta tu video."}</p></div>
      <div className="grid min-w-0 gap-4">
        <section className="tarjeta lisa relleno">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="t-2">{g.titulo}</h2><p className="menor mt-1.5">{ESTADO_GUION[g.estado]}{g.revision?.cuando ? `, revisado ${hace(g.revision.cuando)}` : ""}</p></div><a className="boton chico" href={`#/guiones/${g.id}`}>Abrir el guion</a></div>
          <div className="mt-5"><ChapterRail chapters={cap} duration={total} value={Math.min(t, total)} onChange={(s) => setT(s)} accentColor="#ec5594" surfaceColor="#fce4ee" inkColor="#2a1722" height={9} thumbSize={18} ariaLabel="Recorrer el video por tomas" /></div>
          <div className="mt-5 grid grid-cols-[minmax(0,1fr)_132px] gap-5 rounded-[24px] bg-rubor p-4 max-sm:grid-cols-[minmax(0,1fr)_96px]">
            <div className="min-w-0"><p className="menor">Toma {toma + 1} de {g.tomas.length}, del {segundos(x?.desde)} al {segundos(x?.hasta)}</p><p className="mt-1.5 text-[18px] font-medium leading-[1.34] tracking-[-.01em]">{x?.dices || x?.texto || x?.pantalla}</p><p className="mt-3 text-[14.5px] leading-snug"><strong className="font-semibold">Cómo se edita:</strong> {x?.editar || "Sin indicaciones."}</p>
              {(x?.refs.length || 0) > 1 && <div className="mt-3 flex flex-wrap gap-1.5">{x.refs.map((_, i) => <button key={i} type="button" className="chip !min-h-8 !px-3 !text-[13px]" aria-pressed={i === k} onClick={() => setK(i)}>Referencia {i + 1}</button>)}</div>}</div>
            {ref ? <a href={`#/referentes/${ref.id}`} title={cual?.que} className="block no-underline"><Reproductor key={`${ref.id}-${cual!.desde}`} r={ref} desde={cual!.desde} hasta={cual!.hasta} className="!rounded-[16px]" /></a> : <Portada tono={2} className="!rounded-[16px]" />}
          </div>
        </section>
        {puntos.length > 0 && <section className="tarjeta relleno"><div className="mb-2 flex flex-wrap items-center gap-3"><Cara id="vera" tam={38} /><h3 className="t-3">{arreglar ? `${plural(arreglar, "cosa por arreglar", "cosas por arreglar")}` : ojo ? `Está casi listo: ${plural(ojo, "detalle por mirar", "detalles por mirar")}` : "Está listo para salir"}</h3></div><ul>{puntos.map((p, i) => <Punto key={i} p={p} />)}</ul></section>}
        {g.video && rc.length > 0 && <section className="tarjeta relleno grid gap-4"><h3 className="t-3">Tu ritmo frente al de la referencia</h3><Cortes nombre="Tu video" cortes={rc} total={total} color="#ec5594" detalle={`${plural(rc.length, "corte", "cortes")}, uno cada ${decimal(total / (rc.length + 1))} s`} />{ref1 && ref1.cortes?.length > 0 && ref1.duracion ? <Cortes nombre={ref1.autor || ref1.titulo} cortes={ref1.cortes} total={ref1.duracion} color="#c9b4bf" detalle={`${plural(ref1.cortes.length, "corte", "cortes")}, uno cada ${decimal(ref1.duracion / (ref1.cortes.length + 1))} s`} /> : null}</section>}
        {g.video && <section className="tarjeta relleno"><h3 className="t-3 mb-2">A dónde va</h3>
          {piezas.length > 0 && <ul>{piezas.map((p) => <li key={p.id} className="flex flex-wrap items-center gap-3 border-t border-linea py-3 first:border-0"><span className="min-w-[150px] flex-1"><strong className="block text-[15px] font-semibold">{RED[p.red]}</strong><span className="menor">{p.fecha ? cuando(p.fecha) : "Sin fecha"}</span></span><Estado estado={estadoPieza(p)} /><button type="button" className={cx("boton chico", p.estado === "por_aprobar" && "fuerte")} onClick={() => abrirPieza(p.id)}>{p.estado === "por_aprobar" ? "Revisar y aprobar" : "Ver"}</button></li>)}</ul>}
          {piezas.length < g.redes.length && <Boton tipo="fuerte" className="mt-2" alHacer={async () => { const r = await api(`/guiones/${g.id}/salidas`, { envio: g.avisos.some((a) => /audio|recordatorio/i.test(a)) ? "recordatorio" : "automatico" }); await recargar(); const solas = (r as { sale_solo: string | null; red: string }[]).filter((p) => p.sale_solo).map((p) => RED[p.red]); avisar(solas.length ? `Lo de ${enLista(solas)} se aprueba solo en ${duracion(d.ajustes.salida.espera)} si no lo detienes.` : "Listas para tu OK."); }}>{piezas.length ? "Preparar la que falta" : `Preparar para ${enLista(g.redes.map((r) => RED[r]))}`}</Boton>}</section>}
        {suelta}
        {ref1 && !g.video && <a href={`#/referentes/${ref1.id}`} className="tarjeta relleno alza flex items-center gap-4 no-underline"><Portada className="!w-[54px] flex-none !rounded-[12px]" imagen={portadaDe(ref1, medio) || undefined} /><span><strong className="block text-[15px] font-semibold">Se edita como: {ref1.titulo}</strong><span className="menor line-clamp-2">{ref1.leccion}</span></span></a>}
      </div>
    </div>
  );
}

export function Edicion() {
  const { d, ruta, medio } = usePanel(); const lista = useMemo(() => d.guiones.filter((g) => g.estado !== "archivado").sort((a, b) => Number(Boolean(b.video)) - Number(Boolean(a.video)) || (a.fecha || "9").localeCompare(b.fecha || "9")), [d.guiones]); const conVideo = lista.filter((g) => g.video).length;
  const g = ruta.id ? d.guiones.find((x) => x.id === Number(ruta.id)) : lista[0];
  return (
    <>
      <Cabecera titulo={<>La mesa de <b>edición</b></>} sub={conVideo ? `${plural(conVideo, "corte revisado", "cortes revisados")}. Mira tu video al lado de la referencia y arregla solo lo que hace falta.` : "Graba, edita y suelta aquí tu corte. Vera te dice si el volumen, los silencios y el ritmo están bien."} />
      {!lista.length ? <Vacio sala="edicion" titulo="Todavía no hay nada por editar" detalle="Primero necesitas un guion."><a className="boton fuerte" href="#/guiones">Ir a Guionista</a></Vacio> : (
        <div className="grid grid-cols-[76px_minmax(0,1fr)] items-start gap-6 max-xl:grid-cols-1 max-xl:gap-4">
          <nav aria-label="Tus cortes" className="sticky top-6 max-xl:static"><ul className="grid gap-3 max-xl:-mx-1.5 max-xl:flex max-xl:overflow-x-auto max-xl:px-1.5 max-xl:pb-1.5 max-xl:pt-1.5">{lista.map((x) => <li key={x.id} className="flex-none"><a href={`#/edicion/${x.id}`} title={x.titulo} aria-label={`${x.titulo}, ${ESTADO_GUION[x.estado].toLowerCase()}`} aria-current={x.id === g?.id ? "true" : undefined} className={cx("relative block w-[66px] rounded-[17px] p-[3px] transition-shadow", x.id === g?.id ? "shadow-[0_0_0_2.5px_#1e1219]" : "opacity-75 hover:opacity-100")}><Portada className="!rounded-[14px]" imagen={x.portada ? medio(x.portada) : undefined} texto={ganchoDe(x)} tono={x.id - 1} sinTexto={Boolean(x.portada)} />{x.video && <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-menta-fuerte text-white"><Check size={12} strokeWidth={3} /></span>}</a></li>)}</ul></nav>
          {g ? <Mesa key={g.id} g={g} /> : <Vacio titulo="Ese video ya no está"><a className="boton" href="#/edicion">Ver los demás</a></Vacio>}
        </div>
      )}
    </>
  );
}
export { Marca };
