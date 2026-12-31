"use client";
// El marco: menú, notificaciones y la pantalla que estás viendo.
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Bell, CalendarDays, Clapperboard, Compass, FolderOpen, GalleryHorizontalEnd, House, LampDesk, LayoutGrid, LineChart, MessageCircle, MoreHorizontal, PenLine, Plug, Plus, ScrollText, Sparkles, SwatchBook, TextCursorInput, ListChecks, CircleDashed, Video } from "lucide-react";
import { usePanel } from "./estado";
import { Marca } from "./Logo";
import { NuevaIdea } from "./NuevaIdea";
import { Revisar } from "./Revisar";
import { Cara, LogoRed, Ventana } from "./ui";
import { hace } from "./util";
import { Inicio } from "./vistas/Inicio";
import { Estadisticas } from "./vistas/Estadisticas";
import { Edicion } from "./vistas/Edicion";
import { Carruseles } from "./vistas/Carruseles";
import { Ganchos } from "./vistas/Ganchos";
import { Guiones } from "./vistas/Guiones";
import { Comentarios } from "./vistas/Comentarios";
import { Linkedin } from "./vistas/Linkedin";
import { Historias } from "./vistas/Historias";
import { Radar } from "./vistas/Radar";
import { Calendario } from "./vistas/Calendario";
import { Material } from "./vistas/Material";
import { Estilo } from "./vistas/Estilo";
import { Referentes } from "./vistas/Referentes";
import { Conexiones } from "./vistas/Conexiones";
import { Notificaciones } from "./vistas/Notificaciones";
import { MiOficina } from "./vistas/MiOficina";
import { Montaje } from "./vistas/Montaje";
import { useDisenos } from "./dibujo/useDisenos";

const VISTAS: Record<string, [string, ComponentType]> = {
  oficina: ["Mi oficina", MiOficina], inicio: ["Hoy", Inicio], estadisticas: ["Estratega", Estadisticas], montaje: ["Editor", Montaje], edicion: ["Revisar un corte", Edicion], carruseles: ["Carruseles", Carruseles], ganchos: ["Ganchos", Ganchos], guiones: ["Guionista", Guiones],
  comentarios: ["Comunidad", Comentarios], linkedin: ["LinkedIn", Linkedin], historias: ["Historias", Historias], radar: ["Tendencias", Radar], calendario: ["Calendario", Calendario], material: ["Material", Material],
  estilo: ["Mi libreta", Estilo], referentes: ["Estilos", Referentes], conexiones: ["Conexiones", Conexiones], notificaciones: ["Notificaciones", Notificaciones],
};
type Cuenta = { [k: string]: number };
type Lugar = [string, string, ReactNode, ((c: Cuenta) => number)?];
const I = { size: 18, strokeWidth: 1.7 };
const EQUIPO: Lugar[] = [
  ["estadisticas", "Estratega", <LineChart key="i" {...I} />], ["guiones", "Guionista", <ScrollText key="i" {...I} />, (c) => c.porGrabar], ["montaje", "Editor", <Clapperboard key="i" {...I} />, (c) => c.cortes],
  ["ganchos", "Ganchos", <TextCursorInput key="i" {...I} />, (c) => c.ganchos], ["carruseles", "Carruseles", <GalleryHorizontalEnd key="i" {...I} />], ["historias", "Historias", <CircleDashed key="i" {...I} />, (c) => c.historias],
  ["comentarios", "Comunidad", <MessageCircle key="i" {...I} />, (c) => c.comentarios], ["linkedin", "LinkedIn", <LogoRed key="i" red="linkedin" tam={17} />, (c) => c.linkedin], ["radar", "Tendencias", <Compass key="i" {...I} />],
];
const TUYO: Lugar[] = [["calendario", "Calendario", <CalendarDays key="i" {...I} />], ["material", "Material", <FolderOpen key="i" {...I} />]];
const FONDO: Lugar[] = [["estilo", "Mi libreta", <PenLine key="i" {...I} />, (c) => c.estilo], ["referentes", "Estilos", <SwatchBook key="i" {...I} />]];

function useCuentas(): Cuenta {
  const { d } = usePanel();
  return { ...d.estado.cuenta, linkedin: d.piezas.filter((p) => p.red === "linkedin" && p.estado === "por_aprobar").length, cortes: d.guiones.filter((g) => g.estado === "editado").length, ganchos: d.guiones.filter((g) => ["listo", "grabado", "editado"].includes(g.estado) && g.ganchos.length > 1 && !g.ganchos.some((x) => x.aprobado)).length };
}
function Fila({ x: [v, nombre, icono, cuantos], cuenta, alIr }: { x: Lugar; cuenta: Cuenta; alIr?: () => void }) {
  const { ruta } = usePanel(); const n = cuantos?.(cuenta) || 0;
  return <a href={`#/${v}`} className="lugar" aria-current={ruta.vista === v || (v === "montaje" && ruta.vista === "edicion") ? "page" : undefined} title={nombre} onClick={alIr}>{icono}<span className="t">{nombre}</span>{n > 0 && <span className="n" aria-label={`${n} pendientes`}>{n > 99 ? "99+" : n}</span>}</a>;
}

function Menu({ alCerrar }: { alCerrar: () => void }) {
  const { d, modo, soloMuestra, cambiarModo, api, recargar } = usePanel(); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fuera = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) alCerrar(); }; const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") alCerrar(); };
    const t = setTimeout(() => document.addEventListener("click", fuera)); document.addEventListener("keydown", tecla); return () => { clearTimeout(t); document.removeEventListener("click", fuera); document.removeEventListener("keydown", tecla); };
  }, [alCerrar]);
  const sinLeer = d.notificaciones.filter((x) => !x.leida); const fila = "flex min-h-11 items-center gap-3 rounded-2xl px-3 text-[14.5px] font-medium no-underline hover:bg-rubor";
  return (
    <div ref={ref} role="dialog" aria-label="Tu cuenta" className="fixed bottom-[86px] left-[18px] z-40 w-[330px] rounded-[26px] bg-white p-2.5 shadow-[0_40px_90px_-30px_rgba(64,22,32,.5)] [animation:entrar_.22s_var(--salida)] max-[760px]:left-3 max-[760px]:right-3 max-[760px]:w-auto">
      <div className="flex items-center justify-between px-3 pb-1 pt-2"><h2 className="t-4">Sin leer</h2>{sinLeer.length > 0 && <button type="button" className="liga text-[13px]" onClick={async () => { await api("/notificaciones/leer", { ids: "todas" }); await recargar(); }}>Marcar todo</button>}</div>
      {sinLeer.length ? <ul className="mb-1">{sinLeer.slice(0, 4).map((x) => <li key={x.id} className="min-w-0"><a href={x.enlace || "#/notificaciones"} onClick={() => { api("/notificaciones/leer", { ids: [x.id] }).then(recargar).catch(() => {}); alCerrar(); }} className="flex gap-3 rounded-2xl px-3 py-2 no-underline hover:bg-rubor"><Cara id={x.agente || "abril"} tam={30} /><span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{x.titulo}</span><span className="menor block truncate !text-[13px]">{x.detalle || hace(x.creado)}</span></span></a></li>)}</ul> : <p className="menor px-3 pb-3">No tienes nada sin leer.</p>}
      <div className="border-t border-linea pt-1.5">
        <a className={fila} href="#/notificaciones" onClick={alCerrar}><Bell {...I} />Notificaciones</a>
        <a className={fila} href="#/oficina?ver=encargos" onClick={alCerrar}><ListChecks {...I} />Encargos del equipo</a>
        <a className={fila} href="#/oficina?ver=camara" onClick={alCerrar}><Video {...I} />Modo cámara, para grabar tu oficina</a>
        <a className={fila} href="#/conexiones" onClick={alCerrar}><Plug {...I} />Conexiones y ajustes</a>
        {!soloMuestra && <button type="button" className={`${fila} w-full`} onClick={() => { alCerrar(); cambiarModo(modo === "muestra" ? "panel" : "muestra"); }}><Sparkles {...I} />{modo === "muestra" ? "Volver a mis datos" : "Ver con datos de ejemplo"}</button>}
      </div>
    </div>
  );
}

export function Marco() {
  const { d, ruta, modo, soloMuestra, cambiarModo, abrirIdea, idea, pieza } = usePanel(); const cuenta = useCuentas(); const [menu, setMenu] = useState(false); const [mas, setMas] = useState(false);
  const [titulo, Vista] = VISTAS[ruta.vista]; const sinLeer = d.estado.cuenta.sinLeer; const nombre = d.ajustes.nombre || d.estado.nombre; useDisenos();
  useEffect(() => { document.title = `${sinLeer ? `(${sinLeer}) ` : ""}${titulo} · Mi equipo`; }, [titulo, sinLeer]);
  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && !document.querySelector("dialog[open]")) { e.preventDefault(); abrirIdea({ texto: "" }); } };
    document.addEventListener("keydown", t); return () => document.removeEventListener("keydown", t);
  }, [abrirIdea]);
  const cerrarMas = () => setMas(false);
  return (
    <div className={ruta.vista === "montaje" && ruta.id ? "marco en-riel" : "marco"}>
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-noche focus:px-4 focus:py-2 focus:text-white" onClick={(e) => { e.preventDefault(); document.getElementById("contenido")?.focus(); }}>Saltar al contenido</a>
      <nav className="lado" aria-label="Secciones">
        <a href="#/oficina" className="mb-4 flex items-center gap-2.5 px-2 text-[19px] font-semibold tracking-[-.045em] no-underline"><Marca tam={31} /><span className="solo-ancho">mi equipo</span></a>
        <button type="button" onClick={() => abrirIdea({ texto: "" })} title="Nueva idea" className="lugar crear mb-2 !min-h-[44px] border-0 active:scale-[.98]"><Plus size={18} strokeWidth={2.2} /><span className="t">Nueva idea</span></button>
        <Fila x={["oficina", "Mi oficina", <LampDesk key="i" {...I} />]} cuenta={cuenta} />
        <Fila x={["inicio", "Hoy", <House key="i" {...I} />]} cuenta={cuenta} />
        <p className="grupo-lado">Tu equipo</p>
        {EQUIPO.map((x) => <Fila key={x[0]} x={x} cuenta={cuenta} />)}
        <p className="grupo-lado">Lo tuyo</p>
        {TUYO.map((x) => <Fila key={x[0]} x={x} cuenta={cuenta} />)}
        <div className="mt-auto pt-4">
          {FONDO.map((x) => <Fila key={x[0]} x={x} cuenta={cuenta} />)}
          <button type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={sinLeer ? `Tu cuenta y notificaciones, ${sinLeer} sin leer` : "Tu cuenta y notificaciones"} className="mt-2 flex w-full items-center gap-3 rounded-full border-0 bg-white/80 p-1.5 pr-3 text-left shadow-[0_10px_30px_-20px_rgba(64,22,32,.6)] transition-colors hover:bg-white">
            <span className="relative grid size-10 flex-none place-items-center rounded-full text-[17px] font-semibold text-white" style={{ background: "var(--seda)" }}>{(nombre || "T")[0].toUpperCase()}{sinLeer > 0 && <span className="absolute -right-1 -top-1 grid h-[19px] min-w-[19px] place-items-center rounded-full border-2 border-white bg-noche px-1 text-[10.5px] font-bold text-white">{sinLeer > 99 ? "99+" : sinLeer}</span>}</span>
            <span className="solo-ancho min-w-0 flex-1 leading-tight"><span className="block truncate text-[14.5px] font-semibold">{nombre || "Tu nombre"}</span><span className="block truncate text-[12.5px] text-humo">{d.ajustes.usuario ? `@${d.ajustes.usuario}` : "Tu cuenta"}</span></span>
            <Bell size={17} className="solo-ancho flex-none text-humo" />
          </button>
        </div>
      </nav>
      {menu && <Menu alCerrar={() => setMenu(false)} />}
      <main id="contenido" tabIndex={-1} className="centro outline-none">
        {(d.prueba || modo !== "panel") && (
          <p data-aviso className="mb-5 flex w-fit max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-full bg-crema px-4 py-2 text-[13.5px] font-medium text-[#5c4426] max-sm:rounded-2xl">
            {modo === "cero" ? "Esta versión es para mostrar: empieza en cero y nada sale a tus redes." : modo === "muestra" ? "Estás viendo datos de ejemplo: nada de esto es real ni sale a tus redes." : "Entorno de pruebas: estos datos son inventados y nada sale a tus redes."}
            {modo !== "panel" && <button type="button" className="liga" onClick={() => cambiarModo(modo === "cero" ? "muestra" : soloMuestra ? "cero" : "panel")}>{modo === "cero" ? "Verla con datos de ejemplo" : soloMuestra ? "Volver a cero" : "Volver a mis datos"}</button>}
          </p>
        )}
        <div key={ruta.vista} className="vista"><Vista /></div>
      </main>
      <nav className="abajo" aria-label="Secciones principales">
        {([["oficina", "Oficina", <LampDesk key="i" size={21} strokeWidth={1.7} />], ["inicio", "Hoy", <House key="i" size={21} strokeWidth={1.7} />]] as Lugar[]).map(([v, t, i]) => <a key={v} href={`#/${v}`} aria-current={ruta.vista === v ? "page" : undefined}>{i}{t}</a>)}
        <button type="button" aria-label="Nueva idea" onClick={() => abrirIdea({ texto: "" })}><span className="grid size-12 place-items-center rounded-full bg-noche text-white"><Plus size={22} strokeWidth={2.2} /></span></button>
        <a href="#/comentarios" aria-current={ruta.vista === "comentarios" ? "page" : undefined}><MessageCircle size={21} strokeWidth={1.7} />Comunidad</a>
        <button type="button" onClick={() => setMas(true)} aria-label="Todas las secciones"><MoreHorizontal size={21} strokeWidth={1.7} />Más{sinLeer > 0 && <span className="absolute right-[26%] top-1 size-2 rounded-full bg-rosa" />}</button>
      </nav>
      {mas && <Ventana titulo="Mi equipo" alCerrar={cerrarMas}><div className="grid grid-cols-2 gap-1.5">{[...EQUIPO, ...TUYO, ...FONDO, ["oficina?ver=encargos", "Encargos", <ListChecks key="i" {...I} />], ["notificaciones", "Avisos", <Bell key="i" {...I} />, (c: Cuenta) => c.sinLeer], ["conexiones", "Conexiones", <Plug key="i" {...I} />]].map((x) => <Fila key={(x as Lugar)[0]} x={x as Lugar} cuenta={cuenta} alIr={cerrarMas} />)}</div>
        {!soloMuestra && <button type="button" className="boton mt-5 w-full" onClick={() => { cerrarMas(); cambiarModo(modo === "muestra" ? "panel" : "muestra"); }}><LayoutGrid size={17} />{modo === "muestra" ? "Volver a mis datos" : "Ver con datos de ejemplo"}</button>}</Ventana>}
      {idea && <NuevaIdea />}
      {pieza !== null && <Revisar id={pieza} />}
    </div>
  );
}
