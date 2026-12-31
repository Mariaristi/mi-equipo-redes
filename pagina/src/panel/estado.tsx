"use client";
// El corazón del panel: trae los datos, sabe en qué pantalla estás y mantiene todo al día.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { real, type Fuente } from "./fuente";
import type { Ruta, Todo } from "./tipos";

export interface Toast { id: number; texto: string; tipo: "bien" | "mal"; enlace?: string; etiqueta?: string }
export interface Pregunta { titulo: string; detalle?: string; si?: string; no?: string; peligro?: boolean }
interface Abierta extends Pregunta { responder(v: boolean): void }

export interface Panel {
  d: Todo; ruta: Ruta; modo: Fuente["modo"]; soloMuestra: boolean;
  api: Fuente["api"]; subir: Fuente["subir"]; medio: Fuente["medio"]; seguir: Fuente["seguir"];
  ir(h: string): void; recargar(): Promise<void>;
  avisar(texto: string, op?: { tipo?: "bien" | "mal"; enlace?: string; etiqueta?: string }): void;
  preguntar(p: Pregunta): Promise<boolean>;
  copiar(texto: string, dicho?: string): Promise<void>;
  pedir(tipo: string, texto: string, extra?: { titulo?: string; datos?: Record<string, unknown> }): Promise<void>;
  cambiarModo(m: Fuente["modo"], a?: string): void;
  pieza: number | null; abrirPieza(id: number | null): void;
  idea: { texto: string } | null; abrirIdea(x: { texto: string } | null): void;
}
const Contexto = createContext<Panel | null>(null);
export const usePanel = () => { const p = useContext(Contexto); if (!p) throw new Error("Falta el panel"); return p; };

const SOLO_MUESTRA = process.env.NEXT_PUBLIC_MUESTRA === "1";
const VISTAS = ["oficina", "inicio", "estadisticas", "montaje", "edicion", "carruseles", "ganchos", "guiones", "comentarios", "linkedin", "historias", "radar", "calendario", "material", "estilo", "referentes", "conexiones", "notificaciones"];

export function leerRuta(hash: string): Ruta {
  const [camino, q = ""] = hash.replace(/^#\/?/, "").split("?");
  const [vista = "", id = "", sub = ""] = camino.split("/").map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  const params = new URLSearchParams(q);
  // Los enlaces viejos de las notificaciones siguen llevando a su sitio.
  if (vista === "guiones" && params.get("ver") === "video") return { vista: "edicion", id, sub, q: params };
  if (vista === "equipo" || (vista === "inicio" && params.get("ver") === "encargos")) { if (!params.has("ver")) params.set("ver", "encargos"); return { vista: "oficina", id: "", sub: "", q: params }; }
  return { vista: VISTAS.includes(vista) ? vista : "oficina", id, sub, q: params };
}

export const QUIEN: Record<string, string> = { linkedin: "Julia", historias: "Luna", respuestas: "Pipe", guion: "Tomás", edicion: "Vera", montaje: "Vera", semana: "Abril", metricas: "Iris", radar: "Simón", referencia: "Greta", estilo: "Olmo", libre: "Abril" };
const PISTAS: [RegExp, string][] = [[/linkedin/i, "linkedin"], [/historia/i, "historias"], [/comentario|respond/i, "respuestas"], [/gui[oó]n|video|reel|tiktok/i, "guion"], [/semana|calendario/i, "semana"], [/n[uú]mero|estad[ií]stica|m[eé]trica|vistas/i, "metricas"], [/investiga|busca|novedad|tendencia|averigua/i, "radar"], [/estilo|mi voz/i, "estilo"]];
export const tipoDePedido = (t: string) => PISTAS.find(([p]) => p.test(t))?.[1] || "libre";

export function Proveedor({ children, alCargar, alFallar }: { children: ReactNode; alCargar: ReactNode; alFallar: (error: string, otra: () => void, muestra: () => void) => ReactNode }) {
  const [fuente, setFuente] = useState<Fuente | null>(null);
  const [d, setD] = useState<Todo | null>(null);
  const [error, setError] = useState("");
  const [ruta, setRuta] = useState<Ruta>({ vista: "oficina", id: "", sub: "", q: new URLSearchParams() });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pregunta, setPregunta] = useState<Abierta | null>(null);
  const [pieza, setPieza] = useState<number | null>(null);
  const [idea, setIdea] = useState<{ texto: string } | null>(null);
  const ultimo = useRef(0); const datos = useRef<Todo | null>(null);

  const elegir = useCallback(async (m: Fuente["modo"]) => {
    if (m === "panel") { setFuente(real); return; }
    const { crearMuestra } = await import("./muestra/fuente"); setFuente(crearMuestra(m === "cero"));
  }, []);
  useEffect(() => {
    let m: Fuente["modo"] = SOLO_MUESTRA ? "cero" : "panel";
    try { if (localStorage.getItem("modo") === "muestra") m = "muestra"; } catch { /* sin almacenamiento */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void elegir(m);
  }, [elegir]);

  const avisar = useCallback<Panel["avisar"]>((texto, { tipo = "bien", enlace, etiqueta } = {}) => {
    const id = ++ultimo.current; setToasts((x) => [...x.slice(-2), { id, texto, tipo, enlace, etiqueta }]);
    setTimeout(() => setToasts((x) => x.filter((t) => t.id !== id)), tipo === "mal" ? 11000 : 5600);
  }, []);
  const recargar = useCallback(async () => { if (!fuente) return; const x = await fuente.api<Todo>("/todo"); datos.current = x; setD(x); setError(""); }, [fuente]);

  useEffect(() => {
    if (!fuente) return; let vivo = true;
    recargar().catch((e) => { if (vivo) setError(e.message); });
    const fin = fuente.escuchar({
      cambio: () => { recargar().catch(() => {}); },
      vivo: (si) => { if (si) { avisar("El panel volvió."); recargar().catch(() => {}); } else avisar('El panel se cerró. Ábrelo otra vez con "ABRIR MI EQUIPO".', { tipo: "mal" }); },
      aviso: (x) => {
        if (globalThis.Notification?.permission !== "granted" || !document.hidden) return;
        const n = new Notification(x.titulo, { body: x.detalle, tag: x.titulo }); n.onclick = () => { focus(); if (x.enlace?.startsWith("#")) location.hash = x.enlace; n.close(); };
      },
    });
    return () => { vivo = false; fin(); };
  }, [fuente, recargar, avisar]);

  useEffect(() => {
    const leer = () => { setRuta(leerRuta(location.hash)); setPieza(null); setIdea(null); };
    leer(); addEventListener("hashchange", leer); return () => removeEventListener("hashchange", leer);
  }, []);
  // En la oficina se pasa de una sala a otra sin salir de ella: la pantalla se queda donde está.
  const clave = ruta.vista === "oficina" ? "oficina" : `${ruta.vista}/${ruta.id}`; const antes = useRef("");
  useEffect(() => { if (antes.current && antes.current !== clave) { scrollTo(0, 0); document.getElementById("contenido")?.focus({ preventScroll: true }); } antes.current = clave; }, [clave]);

  const ir = useCallback((h: string) => { location.hash = h; }, []);
  const preguntar = useCallback((p: Pregunta) => new Promise<boolean>((ok) => setPregunta({ ...p, responder: (v) => { setPregunta(null); ok(v); } })), []);
  const copiar = useCallback(async (t: string, dicho = "Copiado.") => { try { await navigator.clipboard.writeText(t); avisar(dicho); } catch { avisar("El navegador no dejó copiar. Selecciona el texto y cópialo a mano.", { tipo: "mal" }); } }, [avisar]);
  const pedir = useCallback<Panel["pedir"]>(async (tipo, texto, extra = {}) => {
    if (!fuente) return;
    await fuente.api("/encargos", { tipo, pedido: texto, titulo: extra.titulo || texto, datos: extra.datos || {} });
    const m = datos.current?.conexiones.motor; const listo = Boolean(m?.instalado && m.conSesion);
    if (listo && !m?.encendido) fuente.api("/motor/trabajar", {}).catch(() => {});
    avisar(listo ? `${QUIEN[tipo]} ya lo está haciendo.` : `Quedó anotado para ${QUIEN[tipo]}.`, { enlace: "#/oficina?ver=encargos", etiqueta: listo ? "Ver" : "Cómo se hace" });
    await recargar();
  }, [fuente, avisar, recargar]);
  const cambiarModo = useCallback<Panel["cambiarModo"]>((m, a = "#/oficina") => { try { localStorage.setItem("modo", m); } catch { /* sin almacenamiento */ } setD(null); setError(""); location.hash = a; void elegir(m); }, [elegir]);

  const valor = useMemo<Panel | null>(() => (d && fuente ? {
    d, ruta, modo: fuente.modo, soloMuestra: SOLO_MUESTRA, api: fuente.api, subir: fuente.subir, medio: fuente.medio, seguir: fuente.seguir, ir, recargar, avisar, preguntar, copiar, pedir, cambiarModo,
    pieza, abrirPieza: setPieza, idea, abrirIdea: setIdea,
  } : null), [d, fuente, ruta, ir, recargar, avisar, preguntar, copiar, pedir, cambiarModo, pieza, idea]);

  if (!valor) return error ? alFallar(error, () => { setError(""); recargar().catch((e) => setError(e.message)); }, () => cambiarModo("muestra")) : alCargar;
  return <Contexto.Provider value={valor}><Global.Provider value={{ toasts, cerrar: (id) => setToasts((x) => x.filter((t) => t.id !== id)), pregunta }}>{children}</Global.Provider></Contexto.Provider>;
}
const Global = createContext<{ toasts: Toast[]; cerrar(id: number): void; pregunta: Abierta | null }>({ toasts: [], cerrar() {}, pregunta: null });
export const useGlobal = () => useContext(Global);
