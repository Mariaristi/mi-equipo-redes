"use client";
// Piezas que se repiten en todas las pantallas.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import CountUp from "@/components/CountUp";
import RubberSegment from "@/components/RubberSegment";
import SquishSwitch from "@/components/SquishSwitch";
import { AGENTES_COLOR, caraSvg, datosOficina, dibujarSala, VISTA_SALA } from "./dibujo/oficina";
import { puesto } from "./equipo";
import { usePanel, type Pregunta } from "./estado";
import type { Pieza } from "./tipos";
import { cx, ESTADO, esVideo, partirGancho, RED } from "./util";

// ————— Botón que trabaja: se bloquea mientras corre y explica si algo falla —————
export function Boton({ children, alHacer, tipo = "", espera = "Un momento…", confirmar, icono, className, disabled, ...resto }: {
  children?: ReactNode; alHacer: () => unknown; tipo?: string; espera?: string; confirmar?: Pregunta; icono?: ReactNode; className?: string; disabled?: boolean; title?: string; "aria-label"?: string; id?: string; style?: CSSProperties;
}) {
  const { avisar, preguntar } = usePanel(); const [ocupado, setOcupado] = useState(false); const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  return (
    <button type="button" className={cx("boton", tipo, className)} disabled={ocupado || disabled} aria-busy={ocupado || undefined} {...resto} onClick={async (e) => {
      e.stopPropagation(); if (ocupado) return; if (confirmar && !(await preguntar(confirmar))) return;
      setOcupado(true); try { await alHacer(); } catch (x) { avisar((x as Error).message, { tipo: "mal" }); } finally { if (vivo.current) setOcupado(false); }
    }}>{icono}{ocupado ? espera : children}</button>
  );
}

// ————— Ventana —————
export function Ventana({ titulo, ancho = 560, alCerrar, children, pie, encabezado }: { titulo: string; ancho?: number; alCerrar: () => void; children: ReactNode; pie?: ReactNode; encabezado?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null); const cerrar = useRef(alCerrar);
  useEffect(() => { cerrar.current = alCerrar; }, [alCerrar]);
  useEffect(() => { const v = ref.current; if (v && !v.open) v.showModal(); return () => { if (v?.open) v.close(); }; }, []);
  return (
    <dialog ref={ref} className="ventana" aria-label={titulo} style={{ "--ancho": `${ancho}px` } as CSSProperties} onCancel={(e) => { e.preventDefault(); cerrar.current(); }} onMouseDown={(e) => { if (e.target === ref.current) cerrar.current(); }}>
      <header className="flex items-start gap-4 px-6 pt-6 pb-3 max-sm:px-5">
        <div className="min-w-0 flex-1"><h2 className="t-2 !text-[25px]">{titulo}</h2>{encabezado}</div>
        <button type="button" className="redondo chico quieto -mr-2 -mt-1" aria-label="Cerrar" onClick={() => cerrar.current()}><X size={18} /></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-1 max-sm:px-5">{children}</div>
      {pie && <footer className="flex flex-wrap items-center gap-2 border-t border-linea px-6 py-4 max-sm:px-5">{pie}</footer>}
    </dialog>
  );
}

// ————— Encabezado de cada pantalla —————
export function Cabecera({ titulo, sub, children, volver }: { titulo: ReactNode; sub?: ReactNode; children?: ReactNode; volver?: { href: string; texto: string } }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pt-1">
      <div className="min-w-0 max-w-[820px]">
        {volver && <a href={volver.href} className="menor mb-2 inline-block no-underline hover:underline">{volver.texto}</a>}
        <h1 className="t-1 !text-[clamp(32px,3.6vw,52px)]">{titulo}</h1>
        {sub && <p className="mt-3 max-w-[62ch] text-[16px] text-humo">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
// Una sola sala de la oficina, como una cajita.
export function Cajita({ sala, className }: { sala: string; className?: string }) {
  const { d } = usePanel(); const html = useMemo(() => dibujarSala(sala, { equipo: d.estado.equipo.map((a) => ({ ...a, color: AGENTES_COLOR[a.id] })), datos: datosOficina(d) }), [d, sala]);
  return <svg viewBox={VISTA_SALA} className={cx("oficina cajita", className)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
}
// Una pantalla vacía. Con `sala`, muestra a quien trabaja ahí: así se entiende quién la va a llenar.
export function Vacio({ titulo, detalle, children, className, sala }: { titulo: string; detalle?: ReactNode; children?: ReactNode; className?: string; sala?: string }) {
  const p = sala ? puesto(sala) : undefined;
  if (!p) return (
    <div className={cx("hueco grid place-items-center gap-3 px-6 py-12 text-center", className)}>
      <h3 className="t-3">{titulo}</h3>{detalle && <p className="menor max-w-[46ch] !text-[14.5px]">{detalle}</p>}{children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
  return (
    <div className={cx("vacio", className)}>
      <a href={`#/oficina/${p.agente || p.sala}`} aria-label={`${p.nombre}: ${p.corto}. Ver su sala`}><Cajita sala={p.sala} /><span className="letrero"><b>{p.nombre}</b><span>{p.corto}</span></span></a>
      <div><h3 className="t-3">{titulo}</h3>{detalle && <p className="mt-2.5 text-[15.5px] leading-[1.48] text-humo">{detalle}</p>}{children && <div className="mt-5 flex flex-wrap gap-2">{children}</div>}</div>
    </div>
  );
}

// ————— Estados —————
const TONO: Record<string, string> = { por_aprobar: "crema", enviando: "cielo", saliendo: "cielo", en_celular: "lila", aprobada: "lila", programada: "rosa", publicada: "menta", rechazada: "", error: "rojo" };
export const Marca = ({ children, tono = "" }: { children: ReactNode; tono?: string }) => <span className={cx("marca", tono)}>{children}</span>;
// Una programada cuya hora ya llegó está saliendo, o te espera en el celular si pediste subirla tú.
export const estadoPieza = (p: Pieza) => (p.estado !== "programada" || !p.fecha || new Date(p.fecha) > new Date() ? p.estado : p.envio === "recordatorio" ? "en_celular" : "saliendo");
export const Estado = ({ estado }: { estado: string }) => <Marca tono={TONO[estado]}>{ESTADO[estado] || estado}</Marca>;

// ————— Controles —————
export function Interruptor({ texto, detalle, valor, cambiar, disabled }: { texto: string; detalle?: ReactNode; valor: boolean; cambiar: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className="flex items-center gap-4 py-2">
      <div className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold leading-snug">{texto}</strong>{detalle && <span className="menor block">{detalle}</span>}</div>
      <SquishSwitch checked={valor} onChange={cambiar} disabled={disabled} ariaLabel={texto} trackColor="#e9dce3" trackOnColor="#1e1219" thumbColor="#ffffff" width={50} height={30} />
    </div>
  );
}
export function Opciones<T extends string>({ nombre, valor, lista, cambiar, chico, disabled }: { nombre: string; valor: T; lista: [T, ReactNode][]; cambiar: (v: T) => void; chico?: boolean; disabled?: boolean }) {
  return <RubberSegment items={lista.map(([value, label]) => ({ value, label }))} value={valor} onChange={(v) => cambiar(v as T)} size={chico ? "sm" : "md"} radius={999} equalSlots={false} trackColor="rgba(42,23,34,.065)" thumbColor="#1e1219" textColor="#5f4b57" activeTextColor="#ffffff" disabled={disabled} aria-label={nombre} />;
}
export function Campo({ nombre, ayuda, children, className }: { nombre: string; ayuda?: ReactNode; children: ReactNode; className?: string }) {
  return <label className={cx("campo", className)}><span>{nombre}</span>{children}{ayuda && <small>{ayuda}</small>}</label>;
}
export function Contador({ valor, className, compacto }: { valor: number; className?: string; compacto?: boolean }) {
  return <CountUp to={valor} duration={1.1} separator="." className={className} format={compacto ? "compact" : "standard"} trigger="load" />;
}
export function AreaCreciente({ valor, cambiar, className, min = 1, ...resto }: { valor: string; cambiar: (v: string) => void; className?: string; min?: number; placeholder?: string; "aria-label"?: string; maxLength?: number; onBlur?: () => void; autoFocus?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = ref.current; if (!t) return; t.style.height = "0px"; t.style.height = `${t.scrollHeight}px`; }, [valor]);
  return <textarea ref={ref} rows={min} value={valor} onChange={(e) => cambiar(e.target.value)} className={cx("block w-full resize-none overflow-hidden bg-transparent outline-none", className)} {...resto} />;
}
export function useAncho<T extends HTMLElement>() {
  const ref = useRef<T>(null); const [ancho, setAncho] = useState(0);
  useEffect(() => { const x = ref.current; if (!x) return; const o = new ResizeObserver(([e]) => setAncho(e.contentRect.width)); o.observe(x); return () => o.disconnect(); }, []);
  return [ref, ancho] as const;
}

// ————— Caras y logos —————
export function Cara({ id, tam = 30, fondo }: { id: string; tam?: number; fondo?: string }) {
  const FONDO: Record<string, string> = { abril: "#fff0c2", simon: "#dcecfb", greta: "#fcdde7", tomas: "#ffe3d3", vera: "#ebe2fb", luna: "#fde4f0", pipe: "#dcf3e6", julia: "#ddeaf3", iris: "#d8f1ef", olmo: "#f3e6d8" };
  return <span className="inline-grid flex-none place-items-center overflow-hidden rounded-full" style={{ width: tam, height: tam, background: fondo || FONDO[id] || "#fce4ee" }} aria-hidden="true"><svg viewBox="-16 -17 32 32" width={tam * 0.92} height={tam * 0.92} dangerouslySetInnerHTML={{ __html: caraSvg(id) }} /></span>;
}
export function LogoRed({ red, tam = 16 }: { red: string; tam?: number }) {
  const p = { width: tam, height: tam, viewBox: "0 0 24 24", "aria-hidden": true } as const;
  if (red === "instagram") return <svg {...p} fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5.4" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" /></svg>;
  if (red === "tiktok") return <svg {...p} fill="currentColor"><path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" /></svg>;
  if (red === "linkedin") return <svg {...p} fill="currentColor"><path d="M5 3.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6ZM3.1 9.4h3.8V21H3.1zM9.4 9.4H13v1.6h.1c.5-1 1.8-1.9 3.6-1.9 3.8 0 4.5 2.4 4.5 5.7V21h-3.8v-5.500c0-1.300 0-3-1.900-3s-2.200 1.400-2.200 2.900V21H9.400z" /></svg>;
  if (red === "youtube") return <svg {...p} fill="currentColor"><path fillRule="evenodd" d="M4.500 5h15A2.500 2.500 0 0 1 22 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-15A2.500 2.500 0 0 1 2 16.500v-9A2.500 2.500 0 0 1 4.500 5Zm5.700 4v6l5.300-3z" /></svg>;
  return <svg {...p} fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="3" width="16" height="18" rx="3" /></svg>;
}
export const RedNombre = ({ red, tam = 15 }: { red: string; tam?: number }) => <span className="inline-flex items-center gap-1.5"><LogoRed red={red} tam={tam} />{RED[red] || red}</span>;

// ————— Portadas: un video tuyo se ve como tu marca aunque todavía no esté grabado —————
export const TONOS: { fondo: string; letra: string; fuerte: string; sombra: boolean }[] = [
  { fondo: "radial-gradient(120% 62% at 6% 0%, #f9a3c6 0%, transparent 62%), radial-gradient(95% 55% at 104% 34%, #ff9b80 0%, transparent 64%), radial-gradient(130% 52% at 50% 108%, #f9d65c 0%, transparent 64%), #ea4d8d", letra: "#fff", fuerte: "#fff", sombra: true },
  { fondo: "radial-gradient(110% 60% at 100% 0%, #fffdf0 0%, transparent 60%), radial-gradient(120% 60% at 0% 100%, #ffb3a0 0%, transparent 62%), #f8de63", letra: "#2a1722", fuerte: "#2a1722", sombra: false },
  { fondo: "radial-gradient(120% 60% at 100% 4%, #ffd3e3 0%, transparent 62%), radial-gradient(120% 70% at 0% 96%, #d9c8f8 0%, transparent 60%), #fbe9f1", letra: "#2a1722", fuerte: "#bd2d6b", sombra: false },
  { fondo: "radial-gradient(110% 55% at 90% 6%, #ec5594 0%, transparent 62%), radial-gradient(100% 50% at 0% 104%, #8d2b57 0%, transparent 66%), #26131d", letra: "#fff", fuerte: "#ffd3e3", sombra: false },
  { fondo: "radial-gradient(120% 60% at 0% 0%, #ffd9b8 0%, transparent 60%), radial-gradient(110% 60% at 100% 100%, #f1609c 0%, transparent 62%), #ff9f83", letra: "#2a1722", fuerte: "#2a1722", sombra: false },
  { fondo: "radial-gradient(110% 60% at 0% 6%, #ffffff 0%, transparent 60%), radial-gradient(120% 60% at 100% 100%, #f9cfe0 0%, transparent 64%), #fff3f7", letra: "#2a1722", fuerte: "#bd2d6b", sombra: false },
];
export function TextoGancho({ texto, tono = 0, alto = "centro", escala = 1, sobreImagen }: { texto: string; tono?: number; alto?: "arriba" | "centro" | "abajo"; escala?: number; sobreImagen?: boolean }) {
  const [a, b] = partirGancho(texto); const t = TONOS[tono % TONOS.length]; const letra = sobreImagen ? "#fff" : t.letra;
  const tamB = b.length > 30 ? 11.5 : b.length > 20 ? 13.5 : b.length > 12 ? 16 : 19;
  return (
    <span className={cx("absolute inset-x-0 flex flex-col items-center gap-[2.2cqw] px-[8cqw] text-center", alto === "arriba" ? "top-[11%]" : alto === "abajo" ? "bottom-[13%]" : "inset-y-0 justify-center", (t.sombra || sobreImagen) && "sombra-texto")} style={{ color: letra }}>
      {a && <span className="font-semibold leading-[1.16]" style={{ fontSize: `${(a.length > 60 ? 5.6 : 6.8) * escala}cqw`, letterSpacing: "-0.01em" }}>{a}</span>}
      <span className="gancho" style={{ fontSize: `${tamB * escala}cqw`, color: sobreImagen ? "#fff" : t.fuerte }}>{b}</span>
    </span>
  );
}
export function Portada({ imagen, video, texto = "", tono = 0, alto = "centro", className, children, reproducir, sinTexto, etiqueta, escala }: {
  imagen?: string; video?: string; texto?: string; tono?: number; alto?: "arriba" | "centro" | "abajo"; className?: string; children?: ReactNode; reproducir?: boolean; sinTexto?: boolean; etiqueta?: string; escala?: number;
}) {
  const hay = Boolean(imagen || video);
  return (
    <div className={cx("marco-9-16", className)} style={{ containerType: "inline-size", background: hay ? undefined : TONOS[tono % TONOS.length].fondo }} role={etiqueta ? "img" : undefined} aria-label={etiqueta}>
      {video ? <video src={video} poster={imagen} muted loop playsInline preload="metadata" autoPlay={reproducir} /> : imagen ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={imagen} alt="" loading="lazy" decoding="async" /> : null}
      {hay && !sinTexto && texto && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[64%] bg-[linear-gradient(to_top,rgba(62,14,38,.72),rgba(62,14,38,.42)_46%,transparent)]" />}
      {!sinTexto && texto && <TextoGancho texto={texto} tono={tono} alto={hay ? "abajo" : alto} sobreImagen={hay} escala={escala} />}
      {children}
    </div>
  );
}
export function Medio({ nombre, className, titulo, controles }: { nombre: string; className?: string; titulo?: string; controles?: boolean }) {
  const { medio } = usePanel();
  // eslint-disable-next-line @next/next/no-img-element
  return esVideo(nombre) ? <video src={`${medio(nombre)}#t=0.1`} className={className} controls={controles} playsInline muted={!controles} preload="metadata" /> : <img src={medio(nombre)} alt={titulo || ""} className={className} loading="lazy" decoding="async" />;
}

// ————— Soltar o elegir archivos —————
export function SoltarArchivos({ aceptar, varios, alElegir, children, className, disabled }: { aceptar: string; varios?: boolean; alElegir: (f: File[]) => void; children: ReactNode; className?: string; disabled?: boolean }) {
  const [encima, setEncima] = useState(false); const id = useId();
  const tomar = useCallback((l: FileList | null) => { const f = [...(l || [])]; if (f.length) alElegir(varios ? f : f.slice(0, 1)); }, [alElegir, varios]);
  return (
    <label htmlFor={id} data-encima={encima || undefined} className={cx("relative block cursor-pointer transition-colors focus-within:outline-2 focus-within:outline-tinta", disabled && "pointer-events-none opacity-60", className)}
      onDragOver={(e) => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)} onDrop={(e) => { e.preventDefault(); setEncima(false); tomar(e.dataTransfer.files); }}>
      <input id={id} type="file" accept={aceptar} multiple={varios} disabled={disabled} className="sr-only" onChange={(e) => { tomar(e.target.files); e.target.value = ""; }} />{children}
    </label>
  );
}
export const VIDEOS = "video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm";
export const IMAGENES = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";

// Repite un fragmento [desde, hasta] de un video
export function useBucle(desde: number, hasta: number) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current; if (!v) return; const ini = desde || 0; const fin = hasta > ini ? hasta : Infinity;
    const vigilar = () => { if (v.currentTime >= fin - 0.03 || v.currentTime < ini - 0.4) v.currentTime = ini; };
    const listo = () => { v.currentTime = ini; }; if (v.readyState > 0) listo(); else v.addEventListener("loadedmetadata", listo, { once: true });
    const alFin = () => { v.currentTime = ini; v.play().catch(() => {}); };
    v.addEventListener("timeupdate", vigilar); v.addEventListener("ended", alFin);
    return () => { v.removeEventListener("timeupdate", vigilar); v.removeEventListener("ended", alFin); v.removeEventListener("loadedmetadata", listo); };
  }, [desde, hasta]);
  return ref;
}
