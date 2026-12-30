"use client";
import { motion } from "motion/react";
import { ArrowRight, ArrowUp, Check, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useMemo, useState } from "react";
import SplitText from "@/components/SplitText";
import StatusMark from "@/components/StatusMark";
import TiltedTiles from "@/components/tilted-tiles";
import { tipoDePedido, usePanel } from "../estado";
import { Reproductor, portadaDe } from "../Reproductor";
import type { Guion, Todo } from "../tipos";
import { Boton, Campo, Cara, LogoRed, Medio, Portada, useAncho, Ventana } from "../ui";
import { arroba, corto, cuando, cx, esVideo, fecha, hace, oficio, partirGancho, plural, quieto, saludo } from "../util";

let yaSaludo = false;
export const ganchoDe = (g: Guion) => g.ganchos[g.gancho]?.texto || g.tomas[0]?.dices || g.tomas[0]?.texto || g.titulo;
const porFecha = (a: { fecha: string | null }, b: { fecha: string | null }) => (a.fecha || "9999").localeCompare(b.fecha || "9999");

function pendientes(d: Todo): [string, string][] {
  const ok = d.piezas.filter((p) => p.estado === "por_aprobar"); const h = ok.filter((p) => p.tipo === "historia").length; const l = ok.filter((p) => p.red === "linkedin").length; const v = ok.length - h - l; const c = d.estado.cuenta; const x: [string, string][] = [];
  if (v) x.push([plural(v, "video por aprobar", "videos por aprobar"), "#/calendario"]); if (h) x.push([plural(h, "historia por aprobar", "historias por aprobar"), "#/historias"]); if (l) x.push([plural(l, "publicación de LinkedIn", "publicaciones de LinkedIn"), "#/linkedin"]);
  if (c.porGrabar) x.push([plural(c.porGrabar, "guion por grabar", "guiones por grabar"), "#/guiones"]); if (c.comentarios) x.push([plural(c.comentarios, "persona por responder", "personas por responder"), "#/comentarios"]);
  return x.slice(0, 4);
}

function Saludo() {
  const { d } = usePanel(); const [pide, setPide] = useState(false); const nombre = (d.estado.nombre || "").split(" ")[0]; const x = pendientes(d); const [primera] = useState(() => { const v = !yaSaludo && !quieto(); yaSaludo = true; return v; });
  const s = saludo() + (nombre ? "," : "");
  return (
    <header className="pb-7 pt-1">
      <h1 className="t-1" aria-label={`${s} ${nombre}`}>
        {primera ? <><SplitText tag="span" text={s} splitType="chars" delay={16} duration={0.7} from={{ opacity: 0, y: 26 }} to={{ opacity: 1, y: 0 }} trigger="load" textAlign="left" /> <b><SplitText tag="span" text={nombre} splitType="chars" delay={26} duration={0.8} from={{ opacity: 0, y: 30 }} to={{ opacity: 1, y: 0 }} trigger="load" textAlign="left" /></b></> : <>{s} <b>{nombre}</b></>}
      </h1>
      <p className="mt-4 max-w-[70ch] text-[17px] leading-[1.6]">
        {x.length ? <>Tienes {x.map(([t, a], i) => <span key={a}>{i > 0 && (i === x.length - 1 ? " y " : ", ")}<a className="liga" href={a}>{t}</a></span>)}.</> : d.guiones.length || d.piezas.length ? "Todo al día. Buen momento para grabar algo." : "Empiezas de cero: todavía no hay guiones ni publicaciones. Lo primero que pidas queda aquí."}
        {!nombre && <> <button type="button" className="liga" onClick={() => setPide(true)}>Dime cómo te llamas</button></>}
      </p>
      {pide && <PedirNombre alCerrar={() => setPide(false)} />}
    </header>
  );
}
export function PedirNombre({ alCerrar }: { alCerrar: () => void }) {
  const { d, api, recargar } = usePanel(); const [nombre, setNombre] = useState(d.ajustes.nombre); const [usuario, setUsuario] = useState(d.ajustes.usuario);
  return (
    <Ventana titulo="¿Cómo te llamas?" ancho={440} alCerrar={alCerrar}>
      <div className="grid gap-5"><Campo nombre="Tu nombre" ayuda="Aparece en el saludo y en la vista previa de LinkedIn. Se queda en este computador."><input className="entrada" value={nombre} maxLength={60} autoComplete="off" onChange={(e) => setNombre(e.target.value)} /></Campo>
        <Campo nombre="Tu usuario en Instagram y TikTok"><input className="entrada" value={usuario} maxLength={60} autoComplete="off" placeholder="@" onChange={(e) => setUsuario(e.target.value)} /></Campo>
        <div className="flex justify-end"><Boton tipo="fuerte" alHacer={async () => { await api("/ajustes", { nombre, usuario }); await recargar(); alCerrar(); }}>Guardar</Boton></div></div>
    </Ventana>
  );
}

function Pedir() {
  const { pedir, abrirIdea, ir } = usePanel(); const [t, setT] = useState("");
  const CHIPS: [string, () => unknown][] = [["Arma mi semana", () => pedir("semana", "Arma mi semana: qué grabar, qué día y por qué.", { titulo: "Armar la semana" })], ["Un guion nuevo", () => abrirIdea({ texto: "Un guion sobre " })], ["Historias para mañana", () => pedir("historias", "Prepara las historias de mañana.", { titulo: "Historias para mañana" })], ["Algo para LinkedIn", () => abrirIdea({ texto: "Cuenta en LinkedIn que " })], ["Qué está pegando", () => ir("#/radar")]];
  return (
    <section aria-label="Pídele algo a tu equipo" className="mb-9">
      <form className="flex max-w-[860px] items-center gap-2 rounded-full bg-white p-2 pl-6 shadow-[var(--sombra-alta)] max-sm:pl-5" onSubmit={async (e) => { e.preventDefault(); const x = t.trim(); if (!x) return; setT(""); await pedir(tipoDePedido(x), x).catch(() => setT(x)); }}>
        <input value={t} onChange={(e) => setT(e.target.value)} maxLength={600} aria-label="Pídele algo a tu equipo" placeholder="Pídele algo a tu equipo" className="min-w-0 flex-1 bg-transparent py-2 text-[17px] outline-none placeholder:text-[#8f7a86]" />
        <button type="submit" className="redondo fuerte !size-[46px]" aria-label="Pedir" disabled={!t.trim()}><ArrowUp size={19} strokeWidth={2.1} /></button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2 pl-2">{CHIPS.map(([n, f]) => <button key={n} type="button" className="chip" onClick={() => void f()}>{n}</button>)}</div>
    </section>
  );
}

function Arranque() {
  const { d } = usePanel();
  const pasos: [string, boolean, string, string][] = [
    ["Dime cómo suenas", Boolean(d.voz), "#/estilo/voz", "Diez pares de frases, dos minutos"], ["Trae tus referentes", d.cuentas.length > 0 || d.referencias.length > 5, "#/referentes", "Pega enlaces de videos que te gustan"],
    ["Conecta tus redes", Boolean(d.conexiones.buffer.canales?.length) || d.conexiones.instagram.lista, "#/conexiones", "Gratis, unos diez minutos"], d.guiones.length ? ["Graba el primero", d.guiones.some((g) => ["grabado", "editado", "publicado"].includes(g.estado)), `#/guiones/${d.guiones[0].id}`, "Con el teleprompter y tu celular"] : ["Pide tu primer guion", false, "#/guiones", "Cuéntale la idea a Tomás"],
  ];
  if (pasos.every((p) => p[1])) return null; const sigue = pasos.findIndex((p) => !p[1]);
  return (
    <section aria-label="Para arrancar" className="mb-9">
      <h2 className="t-4 mb-3">Para arrancar, te {pasos.filter((p) => !p[1]).length === 1 ? "falta un paso" : `faltan ${pasos.filter((p) => !p[1]).length} pasos`}</h2>
      <ol className="grid grid-cols-4 gap-2.5 max-lg:grid-cols-2 max-sm:grid-cols-1">{pasos.map(([t, hecho, a, det], i) => <li key={t}><a href={a} className={cx("flex h-full items-center gap-3 rounded-[22px] p-3 pr-4 no-underline transition-colors", hecho ? "bg-white/50" : i === sigue ? "bg-white shadow-[var(--sombra)]" : "bg-white/70 hover:bg-white")}>
        <span className={cx("grid size-10 flex-none place-items-center rounded-full text-[15px] font-semibold", hecho ? "bg-menta text-menta-fuerte" : i === sigue ? "bg-noche text-white" : "bg-petalo text-[#8d1c4c]")}>{hecho ? <Check size={17} strokeWidth={2.4} /> : i + 1}</span>
        <span className="min-w-0 leading-snug"><strong className={cx("block text-[14.5px] font-semibold", hecho && "text-humo")}>{t}</strong><span className="menor block !text-[13px]">{hecho ? "Listo" : det}</span></span></a></li>)}</ol>
    </section>
  );
}

function TocaGrabar({ g }: { g?: Guion }) {
  const { d, medio, abrirIdea } = usePanel();
  if (!g) return <section className="tarjeta seda relleno col-span-7 grid min-h-[380px] content-end gap-4 max-xl:col-span-12"><h2 className="t-2 max-w-[16ch] sombra-texto">No hay nada por grabar</h2><div><button type="button" className="boton vidrio-b" onClick={() => abrirIdea({ texto: "Un guion sobre " })}>Pedir un guion</button></div></section>;
  const [a, b] = partirGancho(ganchoDe(g)); const ref = g.tomas.flatMap((t) => t.refs)[0]; const r = d.referencias.find((x) => x.id === ref?.id);
  return (
    <section className="tarjeta seda col-span-7 flex min-h-[410px] overflow-hidden max-xl:col-span-12 max-sm:min-h-[520px]" aria-label="Te toca grabar">
      <div className="relative z-10 flex min-w-0 flex-1 flex-col p-7 max-sm:p-6">
        <p className="text-[15px] font-semibold">Te toca grabar{g.fecha && <span className="font-medium">, sale el {fecha(g.fecha, { weekday: "long", day: "numeric", month: "long" })}</span>}</p>
        <h2 className="sombra-texto mt-auto max-w-[560px] pt-8 max-sm:max-w-none"><span className="block text-[clamp(20px,1.9vw,27px)] font-medium leading-[1.16] tracking-[-.02em]">{a}</span><span className="gancho mt-1 block text-[clamp(46px,5.2vw,78px)]">{b}</span></h2>
        <div className="mt-7 flex flex-wrap gap-2"><a href={`#/guiones/${g.id}`} className="boton fuerte">Abrir el guion</a><a href={`#/guiones/${g.id}?ver=teleprompter`} className="boton vidrio-b"><Play size={15} fill="currentColor" />Teleprompter</a></div>
      </div>
      <div className="relative w-[36%] flex-none max-sm:absolute max-sm:-right-16 max-sm:top-14 max-sm:w-[210px] max-sm:opacity-95">
        <div className="absolute left-2 top-9 w-[86%] max-w-[270px] rotate-[5deg] rounded-[26px] bg-white/35 p-1.5 shadow-[0_40px_80px_-30px_rgba(80,10,40,.7)] max-sm:left-0 max-sm:top-0 max-sm:w-full">
          {g.video ? <Portada video={medio(g.video)} imagen={g.portada ? medio(g.portada) : undefined} reproducir /> : g.portada ? <Portada imagen={medio(g.portada)} /> : r?.archivo ? <Reproductor r={r} desde={ref!.desde} hasta={ref!.hasta} className="!rounded-[20px]" /> : <Portada texto={ganchoDe(g)} tono={5} />}
        </div>
        <div className="vidrio absolute -left-9 bottom-8 px-4 py-3 leading-tight max-sm:hidden"><span className="cifra block text-[34px]">{g.duracion || "—"}<span className="text-[17px] tracking-normal"> s</span></span><span className="menor !text-[13px]">{plural(g.tomas.length, "toma", "tomas")}</span></div>
      </div>
    </section>
  );
}

function EligeGancho({ lista }: { lista: Guion[] }) {
  const { api, recargar, avisar } = usePanel(); const [i, setI] = useState(0);
  const todos = useMemo(() => lista.flatMap((g) => g.ganchos.map((x, n) => ({ g, n, x }))), [lista]);
  if (!todos.length) return <section className="tarjeta crema relleno flex flex-col gap-3"><h2 className="t-4">Elige un gancho</h2><p className="menor mt-auto !text-[#6d5a1e]">Cada guion llega con tres primeras frases. Cuando haya uno nuevo, lo decides aquí.</p></section>;
  const { g, n, x } = todos[i % todos.length]; const mover = (k: number) => setI((i + k + todos.length) % todos.length); const elegido = g.gancho === n && g.ganchos.some((k) => k.aprobado);
  return (
    <section className="tarjeta crema relleno flex min-h-[214px] flex-col" aria-label="Elige un gancho">
      <div className="flex items-center justify-between gap-2"><h2 className="t-4">Elige un gancho</h2><div className="flex items-center gap-1"><button type="button" className="redondo chico quieto" aria-label="Anterior" onClick={() => mover(-1)}><ChevronLeft size={17} /></button><span className="text-[13px] font-semibold tabular-nums">{n + 1} de {g.ganchos.length}</span><button type="button" className="redondo chico quieto" aria-label="Siguiente" onClick={() => mover(1)}><ChevronRight size={17} /></button></div></div>
      <motion.p key={`${g.id}-${n}`} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }} className="gancho my-auto py-3 text-[clamp(23px,1.9vw,29px)] !leading-[1.1]">{x.texto}</motion.p>
      <div className="flex items-center gap-2"><Boton tipo="fuerte chico" disabled={elegido} alHacer={async () => { await api("/guiones", { id: g.id, gancho: n, ganchos: g.ganchos.map((k, j) => ({ ...k, aprobado: j === n || k.aprobado })) }); await recargar(); avisar("Gancho elegido. Quedó de primera en el guion."); }}>{elegido ? "Elegido" : "Usar este"}</Boton><a className="menor min-w-0 truncate no-underline hover:underline" href={`#/ganchos/${g.id}`}>{g.titulo}</a></div>
    </section>
  );
}

function Responder() {
  const { d, api, recargar, avisar } = usePanel(); const c = d.comentarios.find((x) => x.estado === "propuesto") || d.comentarios.find((x) => x.estado === "nuevo"); const conRed = Boolean(d.conexiones.buffer.canales?.length) || d.conexiones.instagram.lista;
  if (!c) return <section className="tarjeta relleno flex min-h-[180px] flex-col gap-2"><h2 className="t-4">Tu comunidad</h2><p className="menor">{conRed ? "Nadie espera respuesta. Cuando alguien comente, aparece aquí con una respuesta propuesta." : "Cuando conectes tus redes, los comentarios llegan aquí con una respuesta propuesta."}</p><a href={conRed ? "#/comentarios" : "#/conexiones"} className="boton chico mt-auto w-fit">{conRed ? "Abrir comunidad" : "Conectar mis redes"}</a></section>;
  return (
    <section className="tarjeta lisa relleno flex min-h-[180px] flex-col gap-3" aria-label="Por responder">
      <div className="flex items-center gap-2.5"><span className="grid size-8 flex-none place-items-center rounded-full bg-petalo text-[#8d1c4c]"><LogoRed red={c.red} tam={15} /></span><strong className="min-w-0 truncate text-[14.5px] font-semibold">{arroba(c.autor, c.red)}</strong><span className="menor ml-auto flex-none !text-[13px]">{hace(c.publicado || c.creado)}</span></div>
      <p className="line-clamp-3 text-[16px] leading-snug">{c.texto}</p>
      {c.respuesta && <p className="line-clamp-3 rounded-[18px] rounded-tl-md bg-rubor px-4 py-3 text-[14.5px] leading-snug">{c.respuesta}</p>}
      <div className="mt-auto flex gap-2">{c.respuesta && c.via !== "pegado" ? <Boton tipo="fuerte chico" espera="Enviando…" alHacer={async () => { await api(`/comentarios/${c.id}/enviar`, { visto: c.respuesta }); await recargar(); avisar("Respuesta enviada."); }}>Enviar</Boton> : null}<a href="#/comentarios" className="boton chico">{c.respuesta ? "Decirlo distinto" : "Responder"}</a></div>
    </section>
  );
}

function PorAprobar({ ancho }: { ancho: string }) {
  const { d, abrirPieza, ir } = usePanel(); const p = [...d.estado.pendientes].sort(porFecha); const conFoto = d.piezas.filter((x) => x.estado === "por_aprobar" && x.medio).slice(0, 3);
  const abrir = (x: (typeof p)[number]) => (x.tipo === "historia" && x.clase === "pieza" ? ir(`#/historias/${x.id}`) : abrirPieza(x.id));
  return (
    <section className={cx("tarjeta relleno flex flex-col", ancho)} aria-label="Espera tu OK">
      <div className="flex items-start justify-between gap-4"><div><h2 className="t-3">Espera tu OK</h2><p className="menor mt-1">{p.length ? "Nada sale hasta que tú lo apruebes." : "No hay nada pendiente."}</p></div>
        {conFoto.length > 0 && <div className="relative -mb-10 mr-7 h-[104px] w-[70px] flex-none max-sm:mb-1 max-sm:h-[84px] max-sm:w-[56px]" aria-hidden="true">{conFoto.map((x, i) => <div key={x.id} className="absolute inset-0 overflow-hidden rounded-[12px] border-[3px] border-white bg-petalo shadow-[0_14px_30px_-14px_rgba(90,16,50,.6)] transition-transform" style={{ transform: `translateX(${(i - 1) * 25}px) rotate(${(i - 1) * 9}deg)`, zIndex: i === 1 ? 2 : 1 }}><Medio nombre={x.medio} className="size-full object-cover" /></div>)}</div>}</div>
      <ul className="mt-4 grid">{p.slice(0, 4).map((x) => <li key={`${x.clase}-${x.id}`} className="border-t border-linea first:border-0"><button type="button" onClick={() => abrir(x)} className="group flex w-full items-center gap-3.5 border-0 bg-transparent py-3 text-left">
        <span className="grid size-10 flex-none place-items-center rounded-full bg-rubor text-[#8d1c4c]"><LogoRed red={x.red} tam={17} /></span><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{x.titulo}</span><span className={cx("menor block truncate !text-[13px]", x.mal && "!text-rojo")}>{x.detalle || (x.fecha ? cuando(x.fecha) : "Sin fecha")}</span></span><ArrowRight size={17} className="flex-none text-humo transition-transform group-hover:translate-x-1" /></button></li>)}</ul>
      {p.length > 4 && <a href="#/calendario" className="liga mt-3 w-fit text-[14px]">Ver las {p.length}</a>}
    </section>
  );
}

// Con menos de tres imágenes el muro se ve vacío: mejor no mostrarlo.
function useFotos() {
  const { d, medio } = usePanel();
  return useMemo(() => { const x = [...d.piezas.filter((p) => p.medio && !esVideo(p.medio)).map((p) => medio(p.medio)), ...d.guiones.filter((g) => g.portada).map((g) => medio(g.portada!)), ...d.referencias.map((r) => portadaDe(r, medio)), ...d.material.map((c) => (c.portada ? medio(c.portada) : esVideo(c.archivo) ? "" : medio(c.archivo)))].filter(Boolean); const u = [...new Set(x)]; return u.length < 3 ? [] : u.length < 6 ? [...u, ...u] : u; }, [d, medio]);
}
function Muro({ lista, angosto }: { lista: string[]; angosto: boolean }) {
  const { d } = usePanel(); const [ref, ancho] = useAncho<HTMLDivElement>(); const suma = d.vistas.reduce((a, x) => a + x, 0);
  return (
    <section ref={ref} className={cx("tarjeta relative min-h-[330px] overflow-hidden max-lg:col-span-12", angosto ? "col-span-5 max-xl:col-span-8 max-lg:col-span-8 max-sm:col-span-12" : "col-span-7 max-xl:col-span-6")} aria-label="Tu muro">
      <div className="absolute inset-0" aria-hidden="true">{ancho > 0 && <TiltedTiles images={lista} columns={Math.max(4, Math.round(ancho / 95))} tilesPerColumn={5} tileAspect={9 / 16} rowGap={12} columnGap={12} borderRadius={14} rotateX={30} rotateY={0} rotateZ={-18} offsetX={0} planeWidth={150} planeHeight={230} duration={60} fadeTop={0} theme="light" />}</div>
      <a href="#/estadisticas" className="vidrio alza absolute bottom-5 left-5 flex items-center gap-4 py-3 pl-5 pr-4 no-underline"><span className="leading-tight"><strong className="block text-[17px] font-semibold tracking-[-.01em]">{suma ? `${plural(d.vistas.length, "video", "videos")}, ${corto(suma)} vistas` : "Lo que vas armando"}</strong><span className="menor !text-[13px]">{suma ? "Los últimos que publicaste" : d.piezas.length ? "Tus historias y los videos que te gustan" : "Los videos que te gustan"}</span></span><ArrowRight size={18} /></a>
    </section>
  );
}

// El video que ya grabaste y todavía no sale: el que se está editando.
function EnCorte({ g }: { g: Guion }) {
  const { medio } = usePanel();
  return (
    <a href={`#/edicion/${g.id}`} className="tarjeta noche alza relative col-span-2 flex min-h-[330px] flex-col justify-between overflow-hidden no-underline max-xl:col-span-4 max-sm:col-span-12 max-sm:min-h-[420px]" aria-label={`Se está editando: ${g.titulo}`}>
      {g.video ? <video src={medio(g.video)} poster={g.portada ? medio(g.portada) : undefined} muted loop playsInline autoPlay={!quieto()} preload="metadata" className="absolute inset-0 size-full object-cover" /> : g.portada ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={medio(g.portada)} alt="" className="absolute inset-0 size-full object-cover" /> : null}
      <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(26,15,21,.5),transparent_32%,transparent_52%,rgba(26,15,21,.82))]" aria-hidden="true" />
      <span className="relative p-4 text-[14px] font-semibold text-white">{g.estado === "editado" ? "Listo para salir" : "Se está editando"}</span>
      <span className="gancho relative p-4 text-[21px] !leading-[1.08] text-white">{ganchoDe(g)}</span>
    </a>
  );
}

function Camino() {
  const { d, medio } = usePanel(); const [ref, w] = useAncho<HTMLDivElement>(); const g = d.guiones; const cuantos = (e: string) => g.filter((x) => x.estado === e).length;
  const PASOS: [string, number, string][] = [["Idea", d.propuestas.length + cuantos("idea"), "#/calendario"], ["Guion", cuantos("listo"), "#/guiones"], ["Material", cuantos("grabado"), "#/material"], ["Corte", cuantos("editado"), "#/edicion"], ["Por salir", d.piezas.filter((p) => ["por_aprobar", "aprobada", "programada"].includes(p.estado)).length, "#/calendario"], ["Publicado", d.piezas.filter((p) => p.estado === "publicada").length, "#/estadisticas"]];
  const H = 88; const n = PASOS.length; const x = (i: number) => (w / n) * (i + 0.5); const y = (i: number) => 40 + (i % 2 ? 11 : -11);
  const linea = w ? PASOS.map((_, i) => (i ? `C ${x(i - 1) + w / n / 2} ${y(i - 1)}, ${x(i) - w / n / 2} ${y(i)}, ${x(i)} ${y(i)}` : `M ${x(0)} ${y(0)}`)).join(" ") : "";
  const viaja = g.find((k) => k.portada) || g[0]; const foto = viaja?.portada ? medio(viaja.portada) : "";
  return (
    <section className="tarjeta relleno col-span-12" aria-label="El camino de cada video">
      <h2 className="t-3">El camino de cada video</h2>
      <div ref={ref} className="relative mt-3 max-md:hidden" style={{ height: H }} aria-hidden="true">
        {w > 0 && <><svg width={w} height={H} className="absolute inset-0 overflow-visible"><path d={linea} fill="none" stroke="#f9cfe0" strokeWidth="3" strokeLinecap="round" />{PASOS.map((p, i) => <circle key={p[0]} cx={x(i)} cy={y(i)} r="7" fill="#fff" stroke={p[1] ? "#ec5594" : "#f3c1d5"} strokeWidth="3.500" />)}</svg>
          {viaja && <motion.div className="absolute left-0 top-0 h-[54px] w-[31px] overflow-hidden rounded-[9px] border-2 border-white shadow-[0_12px_24px_-10px_rgba(90,16,50,.7)]" style={{ offsetPath: `path("${linea}")`, offsetRotate: "0deg" }} animate={quieto() ? { offsetDistance: "20%" } : { offsetDistance: ["0%", "20%", "20%", "40%", "40%", "60%", "60%", "80%", "80%", "100%", "100%"] }} transition={{ duration: 17, times: [0, 0.08, 0.2, 0.28, 0.4, 0.48, 0.6, 0.68, 0.8, 0.88, 1], repeat: Infinity, ease: "easeInOut" }}><Portada imagen={foto || undefined} texto={viaja ? ganchoDe(viaja) : ""} sinTexto className="!h-full !rounded-none" tono={0} /></motion.div>}</>}
      </div>
      <ol className="grid grid-cols-6 max-md:mt-4 max-md:grid-cols-3 max-md:gap-y-4">{PASOS.map(([t, c, a]) => <li key={t} className="text-center"><a href={a} className="inline-block rounded-2xl px-3 py-1 no-underline hover:bg-rubor"><span className="cifra block text-[30px]">{c}</span><span className="menor">{t}</span></a></li>)}</ol>
    </section>
  );
}

function EquipoAhora() {
  const { d } = usePanel(); const e = [...d.estado.equipo].sort((a, b) => Number(b.trabaja) - Number(a.trabaja) || b.encola - a.encola || b.cantidad - a.cantidad).slice(0, 5);
  return (
    <section className="tarjeta relleno col-span-7 max-xl:col-span-12" aria-label="Tu equipo ahora">
      <div className="mb-2 flex items-baseline justify-between"><h2 className="t-3">Tu equipo ahora</h2><a href="#/oficina" className="liga text-[14px]">Ver la oficina</a></div>
      <ul className="grid">{e.map((a) => <li key={a.id} className="flex items-center gap-3.5 border-t border-linea py-2.5 first:border-0"><Cara id={a.id} tam={40} /><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">{a.nombre}<span className="font-medium text-humo">, {oficio(a.oficio)}</span></strong><span className="menor block truncate">{a.frase}</span></span>{a.trabaja || a.encola ? <StatusMark status={a.trabaja ? "running" : "pending"} label={a.trabaja ? "Trabajando" : "En cola"} strike={false} size={17} fontSize={13.5} color="#75606d" doneColor="#1c7148" /> : <span className="menor flex-none !text-[13.5px]">Libre</span>}</li>)}</ul>
    </section>
  );
}
function LoNuevo() {
  const { d } = usePanel(); const x = d.radar.slice(0, 3);
  return (
    <section className="tarjeta petalo relleno col-span-5 flex flex-col max-xl:col-span-12" aria-label="Lo nuevo">
      <div className="mb-1 flex items-baseline justify-between"><h2 className="t-3">Lo nuevo</h2><a href="#/radar" className="liga text-[14px]">Ver todo</a></div>
      {x.length ? <ul>{x.map((r) => <li key={r.id} className="border-t border-[rgba(141,28,76,.14)] py-3 first:border-0"><a href={r.url} target="_blank" rel="noopener noreferrer" className="block text-[15.5px] font-semibold leading-snug no-underline hover:underline">{r.titulo}</a><span className="text-[13px] text-[#7a3b57]">{r.fuente}, {hace(r.publicado)}</span></li>)}</ul> : <p className="menor mt-2">Simón deja aquí lo que encuentra cuando lee las noticias.</p>}
    </section>
  );
}

export function Inicio() {
  const { d } = usePanel(); const fotos = useFotos(); const corte = d.guiones.find((g) => g.estado === "grabado" && (g.video || g.portada)) || d.guiones.find((g) => g.estado === "editado" && g.video); const vivos = useMemo(() => d.guiones.filter((g) => g.estado === "listo").sort(porFecha), [d.guiones]); const sinElegir = useMemo(() => { const x = vivos.filter((g) => g.ganchos.length > 1 && !g.ganchos.some((k) => k.aprobado)); return x.length ? x : vivos.filter((g) => g.ganchos.length > 1); }, [vivos]);
  return (
    <>
      <Saludo /><Pedir /><Arranque />
      <div className="grid grid-cols-12 gap-4">
        <TocaGrabar g={vivos[0]} />
        <div className="col-span-5 grid grid-rows-[auto_1fr] gap-4 max-xl:col-span-12 max-xl:grid-cols-2 max-xl:grid-rows-1 max-md:grid-cols-1"><EligeGancho lista={sinElegir} /><Responder /></div>
        {corte && <EnCorte g={corte} />}{fotos.length > 0 && <Muro lista={fotos} angosto={Boolean(corte)} />}<PorAprobar ancho={fotos.length ? "col-span-5 max-xl:col-span-6 max-lg:col-span-12" : corte ? "col-span-10 max-xl:col-span-8 max-sm:col-span-12" : "col-span-12"} /><Camino /><EquipoAhora /><LoNuevo />
      </div>
    </>
  );
}
