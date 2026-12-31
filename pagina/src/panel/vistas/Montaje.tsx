"use client";
// La sala de edición: sueltas tus clips, Claude los edita frente a ti y salen dos versiones, una para cada red.
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent } from "motion/react";
import { ArrowLeft, Eye, EyeOff, FolderOpen, MousePointer2, Music2, Pause, Play, Plus, RotateCcw, Smartphone, SkipBack, Trash2, Upload, Volume2, VolumeX, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import SplitText from "@/components/SplitText";
import { resolver, type Linea, type RedVideo, versionVacia } from "../edicion/linea";
import { ETAPAS, type ResumenEdicion } from "../edicion/tipos";
import { usePanel } from "../estado";
import { Carpetas } from "../montaje/Carpetas";
import { Cinta } from "../montaje/Cinta";
import { Claqueta } from "../montaje/Claqueta";
import { LineaTiempo, type Cursor, type Pista } from "../montaje/LineaTiempo";
import type { Proyector } from "../montaje/proyector";
import { Retoque } from "../montaje/Retoque";
import { SedaVino } from "../montaje/SedaVino";
import { Telefonos } from "../montaje/Telefonos";
import { cuadroDe } from "../montaje/tira";
import { useEdicion } from "../montaje/useEdicion";
import { useSubida, type EnCamino } from "../montaje/useSubida";
import type { Clip } from "../tipos";
import { AreaCreciente, Boton, IMAGENES, LogoRed, Opciones, SoltarArchivos, SONIDOS, useAncho, VIDEOS } from "../ui";
import { cx, decimal, esVideo, hace, plural, quieto, segundos } from "../util";

const TODO = `${VIDEOS},${IMAGENES},${SONIDOS}`;
export function Montaje() { const { ruta } = usePanel(); const id = Number(ruta.id); return id ? <Sala key={`${id}-${ruta.q.get("ver") || ""}`} id={id} /> : <Entrada />; }

// ————— Entrar: la mesa donde sueltas los clips —————
const IDEAS = ["Edítalo con mi estilo.", "Corta los silencios.", "Que la promesa salga escrita en el primer segundo.", "Muestra mi pantalla cuando la nombro.", "Que dure menos de 20 segundos.", "Pon la música bajita."];
const foto = (c: Clip, medio: (n: string) => string) => (c.portada ? medio(c.portada) : !esVideo(c.archivo) && c.carpeta !== "sonidos" ? medio(c.archivo) : "");
const giro = (i: number) => ({ rotate: `${((i * 41) % 13) - 6}deg` });

function Copia({ x, i, alQuitar }: { x: EnCamino; i: number; alQuitar: () => void }) {
  return (
    <motion.li layout style={giro(i)} initial={quieto() ? false : { opacity: 0, y: -160, scale: 1.25 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={quieto() ? { duration: 0 } : { type: "spring", duration: 0.7, bounce: 0.2, delay: Math.min(i, 12) * 0.04 }} className="copia">
      <span className={cx("suelto", x.error && "mal")}>{x.clase === "sonido" ? <span className="disco"><Music2 size={24} /></span> : x.clase === "video" ? <video src={`${x.url}#t=0.4`} muted playsInline preload="metadata" /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={x.url} alt="" />}{!x.clip && !x.error && <i className="avance" style={{ "--p": x.avance } as CSSProperties} />}</span>
      <span className="bajo-clip">{x.error || x.nombre}</span><button type="button" className="quitar-clip" aria-label={`Quitar ${x.nombre}`} onClick={alQuitar}><X size={13} strokeWidth={2.6} /></button>
    </motion.li>
  );
}
function Entrada() {
  const { d, api, ir, avisar, medio, modo, cambiarModo } = usePanel(); const s = useSubida(); const [elegidos, setElegidos] = useState<number[]>([]); const [pedido, setPedido] = useState(""); const [guion, setGuion] = useState(""); const [verMaterial, setVerMaterial] = useState(false); const [proyectos, setProyectos] = useState<ResumenEdicion[] | null>(null);
  useEffect(() => { let vivo = true; api<ResumenEdicion[]>("/ediciones").then((l) => { if (vivo) setProyectos(l); }).catch(() => { if (vivo) setProyectos([]); }); return () => { vivo = false; }; }, [api, d]);
  const recien = new Set(s.camino.flatMap((x) => (x.clip ? [x.clip.id] : []))); const otros = d.material.filter((c) => !recien.has(c.id)); const traidos = otros.filter((c) => elegidos.includes(c.id)); const n = s.camino.filter((x) => !x.error).length + traidos.length; const guiones = d.guiones.filter((g) => ["listo", "grabado", "editado"].includes(g.estado));
  const cambiar = (id: number) => setElegidos((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const editar = async () => {
    const clips = [...s.camino.flatMap((x) => (x.clip ? [x.clip.id] : [])), ...traidos.map((c) => c.id)]; const g = d.guiones.find((x) => x.id === Number(guion)); const e = await api<{ id: number }>("/ediciones", { titulo: g?.titulo || "", pedido: pedido.trim() || "Edítalo con mi estilo.", clips, guion_id: g?.id ?? null });
    s.limpiar(); setElegidos([]); await api(`/ediciones/${e.id}/pedir`, {}).catch((x: Error) => avisar(x.message, { tipo: "mal" })); ir(`#/montaje/${e.id}`);
  };
  return (
    <>
      <section className="mesa-luz" data-hay={n > 0 || undefined}>
        <SedaVino />
        <SoltarArchivos varios aceptar={TODO} alElegir={(f) => void s.recibir(f)} className="boca">
          <span className="boca-texto"><span className="t-1 block !text-[clamp(38px,5.4cqw,72px)]">Suelta tus clips.</span><span className="gancho block text-[clamp(38px,5.4cqw,72px)]">{quieto() ? "Claude los edita." : <SplitText text="Claude los edita." tag="span" splitType="chars" effect="rise" trigger="load" delay={26} duration={0.8} textAlign="left" />}</span>
            {!n && <><span className="mt-5 block max-w-[43ch] text-[16.5px] leading-[1.45]">Lo ves cortar, escribir encima y poner los subtítulos. Un solo video sale en dos versiones: una pensada para Instagram y otra para TikTok.</span><span className="mt-7 flex flex-wrap gap-2.5"><span className="boton fuerte"><Upload size={16} />Elegir videos, fotos o música</span>{(modo === "muestra" || (proyectos && !proyectos.length)) && <button type="button" className="boton vidrio-b" onClick={(x) => { x.preventDefault(); if (modo === "muestra") ir("#/montaje/1?ver=repeticion"); else cambiarModo("muestra", "#/montaje/1?ver=repeticion"); }}><Play size={14} fill="currentColor" />Verlo editar un ejemplo</button>}</span></>}</span>
          {!n && <Demostracion />}
        </SoltarArchivos>
        {n > 0 && <ul className="copias"><AnimatePresence>{s.camino.map((x, i) => <Copia key={x.clave} x={x} i={i} alQuitar={() => s.quitar(x.clave)} />)}{traidos.map((c, i) => { const f = foto(c, medio); return <motion.li key={`m${c.id}`} layout style={giro(i + 3)} exit={{ opacity: 0, scale: 0.7 }} className="copia"><span className="suelto">{f ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f} alt="" /> : <span className="disco"><Music2 size={24} /></span>}</span><span className="bajo-clip">{c.nombre}</span><button type="button" className="quitar-clip" aria-label={`Quitar ${c.nombre}`} onClick={() => cambiar(c.id)}><X size={13} strokeWidth={2.6} /></button></motion.li>; })}</AnimatePresence></ul>}
        {n > 0 && (
          <motion.div initial={quieto() ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }} className="pedido-ed">
            <AreaCreciente valor={pedido} cambiar={setPedido} min={2} maxLength={2000} autoFocus aria-label="Qué quieres que haga" placeholder="¿Qué quieres que haga? Dilo como se lo dirías a alguien." className="px-1.5 text-[17px] leading-[1.42]" />
            <div className="ideas-ed">{IDEAS.filter((x) => !pedido.includes(x)).map((x) => <button key={x} type="button" onClick={() => setPedido((p) => `${p.trim()}${p.trim() ? " " : ""}${x}`)}><Plus size={13} strokeWidth={2.4} />{x.replace(/\.$/, "")}</button>)}</div>
            <div className="flex flex-wrap items-center gap-2 border-t border-linea pt-3">{guiones.length > 0 && <select className="entrada !min-h-[40px] !w-auto max-w-[240px] !rounded-full !py-1.5 !text-[14px]" aria-label="Con qué guion" value={guion} onChange={(e) => setGuion(e.target.value)}><option value="">Sin guion</option>{guiones.map((g) => <option key={g.id} value={g.id}>{g.titulo}</option>)}</select>}<label className="boton quieto chico cursor-pointer"><Plus size={15} />Más clips<input type="file" multiple accept={TODO} className="sr-only" onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ""; if (f.length) void s.recibir(f); }} /></label><Boton tipo="fuerte" className="ml-auto" espera="Abriendo la sala…" disabled={s.subiendo || !(recien.size + traidos.length)} alHacer={editar}>{s.subiendo ? "Subiendo tus clips…" : `Que Claude edite ${recien.size + traidos.length === 1 ? "este clip" : `estos ${recien.size + traidos.length}`}`}</Boton></div>
          </motion.div>
        )}
      </section>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 px-2 text-[14.5px]">{otros.length > 0 && <button type="button" className="liga" aria-expanded={verMaterial} onClick={() => setVerMaterial(!verMaterial)}>{verMaterial ? "Cerrar tu material" : `Usar clips que ya subiste (${otros.length})`}</button>}<a className="liga" href="#/edicion">Ya lo edité en CapCut y quiero que lo revisen</a></div>
      {verMaterial && <ul className="mt-4 flex gap-2.5 overflow-x-auto px-2 pb-3">{otros.map((c) => { const f = foto(c, medio); const si = elegidos.includes(c.id); return <li key={c.id} className="w-[76px] flex-none"><button type="button" aria-pressed={si} onClick={() => cambiar(c.id)} className={cx("block w-full border-0 bg-transparent p-0 text-left transition-opacity", si && "opacity-35")}><span className="grid h-[118px] place-items-center overflow-hidden rounded-[6px] bg-petalo">{f ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f} alt="" loading="lazy" className="size-full object-cover" /> : <Music2 size={20} />}</span><span className="mt-1 line-clamp-1 block text-[12.5px] font-medium">{c.nombre}</span></button></li>; })}</ul>}
      {proyectos && proyectos.length > 0 && <section className="mt-11"><h2 className="t-2 mb-4 px-2">Tus videos</h2><ul className="grid gap-6">{proyectos.map((e) => <Rollo key={e.id} e={e} alBorrar={() => setProyectos((l) => l && l.filter((x) => x.id !== e.id))} />)}</ul></section>}
    </>
  );
}
const COMO_VA: Record<string, string> = { juntando: "mirando tus clips", lista: "listo para editar", editando: "Claude lo está editando", armando: "armando los dos videos", por_aprobar: "espera tu visto bueno", aprobada: "aprobado", error: "algo no salió" };
/** Un proyecto es una tira de película con los cuadros de su corte. */
function Rollo({ e, alBorrar }: { e: ResumenEdicion; alBorrar: () => void }) {
  const { api, medio, avisar } = usePanel();
  return (
    <li className="rollo"><a href={`#/montaje/${e.id}`}><span className="rollo-pelicula" aria-hidden="true">{e.cuadros.map((c, i) => <span key={i} style={cuadroDe({ tira: e.tiras[c.clip], foto: e.portadas[c.clip] || "" }, c.en, 92, medio)} />)}</span><span className="rollo-rotulo"><b>{e.titulo}</b><span>{[e.dura ? `${decimal(e.dura)} s` : plural(e.clips, "clip", "clips"), COMO_VA[e.estado], hace(e.actualizado)].join(", ")}{e.notas > 0 && <em>{plural(e.notas, "nota tuya", "notas tuyas")}</em>}</span></span></a>
      <Boton tipo="quieto chico" className="!px-2.5" aria-label={`Borrar ${e.titulo}`} espera="…" confirmar={{ titulo: "¿Borrar este video?", detalle: "Se borran el corte y las dos versiones armadas. Tus clips se quedan en Material.", si: "Borrar", peligro: true }} alHacer={async () => { await api(`/ediciones/${e.id}`, undefined, "DELETE"); alBorrar(); avisar("Borrado. Tus clips siguen en Material."); }}><Trash2 size={16} /></Boton></li>
  );
}
/** De tus clips sueltos a dos teléfonos, sin palabras: es lo que pasa cuando los sueltas. */
const ESCENAS = ["equipo", "portatil", "burbujas", "celular", "cursor"]; const ESPERA = [1500, 2100, 4200];
function Demostracion() {
  const [caja, ancho] = useAncho<HTMLSpanElement>(); const [p, setP] = useState(() => (quieto() ? 2 : 0)); const u = ancho / 100; const m = { type: "spring" as const, duration: 0.8, bounce: 0.16 };
  useEffect(() => { if (quieto()) return; const r = setTimeout(() => setP((x) => (x + 1) % 3), ESPERA[p]); return () => clearTimeout(r); }, [p]);
  // Sueltos sobre la mesa, puestos en fila y después guardados abajo mientras aparecen las dos versiones.
  const PUESTOS: [number, number, number, number][][] = [[[3, 10, -8, 1], [31, 2, 5, 1], [61, 9, -4, 1], [15, 49, 6, 1], [48, 45, -7, 1]], ESCENAS.map((_, i) => [3 + i * 18.9, 26, 0, 0.92]), ESCENAS.map((_, i) => [28 + i * 9.2, 80, 0, 0.42])];
  const foto = (n: string) => ({ backgroundImage: `url("/muestra/${n}.webp")` });
  return (
    <span className="demo-ed" ref={caja} aria-hidden="true">{ancho > 0 && <>
      {[["uno", 12, "Diez agentes trabajan para mí", "todo mi equipo", "instagram"], ["dos", 54, "¿Y si lo hacen diez agentes?", "equipo", "tiktok"]].map(([k, x, t, s, r], i) => <motion.span key={k as string} className={`demo-tel ${k}`} style={{ width: 34 * u, height: 60.4 * u, left: (x as number) * u, ...foto(i ? "celular" : "equipo") }} initial={false} animate={{ opacity: p === 2 ? 1 : 0, y: p === 2 ? 8 * u : 22 * u, rotate: i ? 2.5 : -2.5, scale: p === 2 ? 1 : 0.9 }} transition={{ ...m, delay: p === 2 ? 0.16 + i * 0.13 : 0 }}><em>{t}</em><u>{s}</u><LogoRed red={r as RedVideo} tam={17} /></motion.span>)}
      {ESCENAS.map((n, i) => { const [x, y, giro_, e] = PUESTOS[p][i]; return <motion.span key={n} className="demo-cuadro" style={{ width: 20 * u, height: 35.5 * u, transformOrigin: "0 0", ...foto(n) }} initial={false} animate={{ x: x * u, y: y * u, rotate: giro_, scale: e }} transition={{ ...m, delay: i * 0.045 }} />; })}
      <motion.span className="demo-corte" initial={false} animate={{ x: Math.min((p === 0 ? 78 : p === 1 ? 84 : 72) * u, ancho - 88), y: (p === 0 ? 74 : p === 1 ? 47 : 84) * u }} transition={{ type: "spring", duration: 1.2, bounce: 0.1 }}><MousePointer2 size={24} fill="var(--rosa-fuerte)" stroke="#fff" strokeWidth={1.6} /><b>Claude</b></motion.span>
    </>}</span>
  );
}

// ————— La sala —————
const PISTA: Record<string, Pista> = { montar: "video", ajustar_corte: "video", poner_enfasis: "video", poner_capa: "encima", poner_texto: "texto", poner_subtitulos: "texto", adaptar_red: "texto", poner_sonido: "sonido", mirar_edicion: "regla" };
/** El corte tal como se alcanza a ver: lo que Claude puso hace un instante aparece cuando le toca su turno. */
function visible(l: Linea, escondido: Set<string>): Linea {
  if (!escondido.size) return l; const si = (x: { id: string }) => !escondido.has(x.id); if (l.tramos.length && l.tramos.every((x) => !si(x))) return { ...l, dura: 0, tramos: [], capas: [], textos: [], bloques: [], enfasis: [], efectos: [], musica: null };
  return { ...l, capas: l.capas.filter(si), textos: l.textos.filter(si), enfasis: l.enfasis.filter(si), efectos: l.efectos.filter(si), bloques: escondido.has("subtitulos") ? [] : l.bloques, musica: escondido.has("musica") ? null : l.musica };
}
function Sala({ id }: { id: number }) {
  const { d, api, ir: aRuta, avisar, recargar, ruta, modo } = usePanel(); const v = useEdicion(id, ruta.q.get("ver") === "repeticion"); const e = v.e; const s = useSubida();
  const [red, setRed] = useState<RedVideo>("instagram"); const [corre, setCorre] = useState(false); const [suena, setSuena] = useState(true); const [conRed, setConRed] = useState(false); const [verClips, setVerClips] = useState(false); const [sel, setSel] = useState<string | null>(null); const [pedidoEn, setPedidoEn] = useState<number | null>(null); const [t, setT] = useState(0);
  const tiempo = useMotionValue(0); const uno = useRef<Proyector>(null); const otro = useRef<Proyector>(null); const proyectores = useMemo(() => ({ instagram: uno, tiktok: otro }), []); const tocado = useRef(0); const [escena, ancho] = useAncho<HTMLDivElement>(); const [titulo, setTitulo] = useState<string | null>(null);
  const plan = e?.plan; const suyas = e?.versiones; const clips = e?.clips; const { sinVersion } = v;
  // Antes de que Claude saque la versión de una red, esa red muestra el mismo corte que la otra.
  const versiones = useMemo(() => suyas && { instagram: sinVersion.has("instagram") ? versionVacia() : suyas.instagram, tiktok: sinVersion.has("tiktok") ? versionVacia() : suyas.tiktok }, [suyas, sinVersion]);
  const enteras = useMemo(() => (plan && versiones && clips ? { instagram: resolver(plan, versiones.instagram, clips, "instagram"), tiktok: resolver(plan, versiones.tiktok, clips, "tiktok") } : null), [plan, versiones, clips]);
  const lineas = useMemo(() => (enteras ? { instagram: visible(enteras.instagram, v.escondido), tiktok: visible(enteras.tiktok, v.escondido) } : null), [enteras, v.escondido]); const l = lineas?.[red]; const hay = Boolean(l?.tramos.length); const enClips = !hay || verClips;
  useMotionValueEvent(tiempo, "change", (x) => { const y = Math.round(x * 10) / 10; setT((a) => (a === y ? a : y)); });

  const parar = useCallback(() => { for (const p of [uno, otro]) p.current?.parar(); setCorre(false); }, []);
  const ir = useCallback((x: number, aMano = true) => { if (aMano) tocado.current = Date.now(); const p = proyectores[red].current; if (p) p.ir(x); else tiempo.set(x); }, [proyectores, red, tiempo]);
  const alternar = useCallback(() => { const p = proyectores[red].current; if (!p) return; tocado.current = Date.now(); if (p.andando) parar(); else { p.ponerSonido(suena); p.tocar(); setCorre(p.andando); } }, [proyectores, red, parar, suena]);
  const soltarla = useCallback(() => setSel(null), []);
  const cambiarRed = useCallback((r: RedVideo) => { if (r === red) return; parar(); setSel(null); setRed(r); }, [red, parar]);
  // El teléfono de adelante mueve la aguja; el de atrás muestra quieto cómo abre la otra versión.
  useEffect(() => {
    const a = proyectores[red].current; const b = proyectores[red === "tiktok" ? "instagram" : "tiktok"].current; if (b) { b.alAvanzar = () => {}; b.alParar = () => {}; b.ir(1); }
    if (a) { a.alAvanzar = (x) => tiempo.set(x); a.alParar = () => setCorre(false); a.ir(tiempo.get()); }
  }, [red, proyectores, tiempo, enClips]);
  useEffect(() => { const k = (x: KeyboardEvent) => { if (x.key !== " " || /INPUT|TEXTAREA|SELECT|BUTTON|A/.test(document.activeElement?.tagName || "") || document.querySelector("dialog[open]")) return; x.preventDefault(); alternar(); }; document.addEventListener("keydown", k); return () => document.removeEventListener("keydown", k); }, [alternar]);

  // Cada vez que Claude toca algo, la mirada va hasta allá. Si estás reproduciendo o moviendo la aguja, no te la quito.
  const paso = v.ultimo; const visto = useRef(0);
  useEffect(() => {
    if (!paso || paso.id === visto.current) return; const primera = visto.current === 0 && !v.repitiendo; visto.current = paso.id; if (primera || paso.quien !== "claude" || corre || Date.now() - tocado.current < 5000) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (paso.datos.red) setRed(paso.datos.red); setVerClips(false); if (paso.datos.de !== undefined && PISTA[paso.herramienta]) ir(Math.max(0, paso.datos.de) + (paso.herramienta === "montar" || paso.herramienta === "adaptar_red" ? 0.9 : 0.35), false);
  }, [paso, corre, ir, v.repitiendo]);
  const pista = paso && v.trabajando && paso.quien === "claude" ? PISTA[paso.herramienta] : undefined; const sinEncima = pista === "encima" && !l?.capas.length;
  const cursor: Cursor | null = paso && pista && !sinEncima && hay ? { pista, en: paso.datos.de ?? 0, a: paso.datos.a ?? l!.dura, dice: paso.texto, clave: paso.id } : null;
  const ordenados = useMemo(() => new Set(v.pasos.some((p) => p.herramienta === "ordenar_clips") ? v.pasos.flatMap((p) => (p.herramienta === "ordenar_clips" ? p.datos.clips || [] : [])) : plan?.cortes.length && !v.repitiendo ? (clips || []).map((c) => c.id) : []), [v.pasos, v.repitiendo, plan, clips]);
  const usados = useMemo(() => new Set([...(plan?.cortes || []), ...(plan?.capas || []), ...(plan?.musica ? [plan.musica] : [])].map((x) => x.clip)), [plan]);
  // Si se lo pediste y no pudo entrar solo, se te dice cómo; deja de decirse con el primer paso que dé.
  const falta = pedidoEn !== null && !e?.pasos.some((p) => p.quien === "claude" && p.id > pedidoEn);
  useEffect(() => { document.documentElement.classList.add("en-sala"); return () => document.documentElement.classList.remove("en-sala"); }, []);

  if (v.perdida) return <div className="hueco mt-10 grid place-items-center gap-4 px-6 py-16 text-center"><h1 className="t-2">Este video ya no está</h1><a className="boton fuerte" href="#/montaje">Ver tus videos</a></div>;
  if (!e || !lineas || !l || !versiones) return <div className="grid min-h-[60dvh] place-items-center" role="status"><p className="menor">Abriendo la sala…</p></div>;
  const encargo = d.estado.encargos.find((x) => x.tipo === "montaje" && x.datos?.edicion_id === id); const m = d.conexiones.motor; const sinClaude = modo === "panel" ? !(m.instalado && m.conSesion) && (falta || encargo?.estado === "pendiente") : falta || (!hay && !v.trabajando);
  const pedir = async (pedido?: string) => { const r = await api<{ quien: string }>(`/ediciones/${id}/pedir`, pedido === undefined ? {} : { pedido }); setPedidoEn(r.quien === "chat" || r.quien === "muestra" ? (e.pasos.at(-1)?.id ?? 0) : null); if (r.quien === "panel") avisar("Claude está entrando a la sala."); if (r.quien === "espera") avisar("Claude termina otro encargo y sigue con este."); await recargar(); };
  const anotar = async (x: { texto: string; en: number | null; red: RedVideo | null }) => { parar(); v.poner(await api(`/ediciones/${id}/notas`, x)); avisar("Nota guardada."); };
  const tocar = async (que: string, x: Record<string, unknown>) => { v.poner(await api(`/ediciones/${id}/tocar`, { que, ...x })); };
  const sumar = async (f: File[]) => { const c = await s.recibir(f); if (c.length) v.poner(await api(`/ediciones/${id}/clips`, { ids: c.map((x) => x.id) })); s.limpiar(); };
  const repite = v.repitiendo ? v.alFinal : !v.trabajando && hay && e.pasos.some((p) => p.quien === "claude") ? () => { parar(); setSel(null); v.repetir(); } : undefined;
  const frase = v.repitiendo ? "así lo editó Claude" : e.estado === "aprobada" ? "aprobado por ti" : e.estado === "armando" ? "armando los dos videos" : v.trabajando ? "Claude lo está editando" : e.estado === "juntando" ? "mirando tus clips" : e.estado === "por_aprobar" ? "espera tu visto bueno" : hay ? "va tomando forma" : "listo para empezar";
  return (
    <div className="sala-ed">
      <div className="col-cinta">
        <header className="nombre-ed"><a href="#/montaje" className="menor inline-flex items-center gap-1.5 no-underline hover:underline"><ArrowLeft size={14} />Tus videos</a>
          <h1><input aria-label="Nombre del video" value={titulo ?? e.titulo} maxLength={120} onChange={(x) => setTitulo(x.target.value)} onKeyDown={(x) => { if (x.key === "Enter") x.currentTarget.blur(); }} onBlur={async () => { const n = titulo?.trim(); setTitulo(null); if (n && n !== e.titulo) try { v.poner(await api(`/ediciones/${id}`, { titulo: n })); } catch (x) { avisar((x as Error).message, { tipo: "mal" }); } }} /><span className="gancho" key={frase}>{frase}</span></h1>
          <ol className="etapas" aria-label="Cómo va">{ETAPAS.map(([k, n], i) => <li key={k} data-va={i < v.etapa || undefined} aria-current={v.trabajando && i === v.etapa - 1 ? "step" : undefined}>{n}</li>)}</ol></header>
        <Cinta key={hay ? "corte" : "pedido"} v={v} red={red} t={t} haycorte={hay} falta={sinClaude} ir={ir} alPedir={pedir} alAnotar={anotar} alRepetir={repite} />
        {sel && hay && !v.trabajando && <Retoque key={sel} e={e} l={l} red={red} sel={sel} tocar={tocar} cerrar={soltarla} />}
      </div>
      <div className="escena-ed" ref={escena}>
        <SedaVino />
        <div className="arriba-escena">
          {hay && !enClips ? <span className="vidrio-ed"><Opciones nombre="Qué versión miras" chico valor={red} lista={[["instagram", <span key="i" className="inline-flex items-center gap-1.5"><LogoRed red="instagram" tam={14} />Instagram</span>], ["tiktok", <span key="t" className="inline-flex items-center gap-1.5"><LogoRed red="tiktok" tam={13} />TikTok</span>]]} cambiar={cambiarRed} /></span> : <h2 className="t-3">{v.trabajando && !ordenados.size ? "Mirando lo que grabaste" : ordenados.size && !hay ? `${plural(ordenados.size, "clip", "clips")} en su sitio` : "Tus clips"}</h2>}
          {hay && <button type="button" className="boton vidrio-b chico" onClick={() => { parar(); setVerClips(!verClips); }}>{enClips ? <Smartphone size={15} /> : <FolderOpen size={15} />}{enClips ? "Ver el video" : "Ver los clips"}</button>}
        </div>
        {enClips ? <><Carpetas clips={e.clips} ordenados={ordenados} usados={usados} alQuitar={modo === "panel" ? (c) => { api(`/ediciones/${id}/clips/${c}`, undefined, "DELETE").then(v.poner).catch((x: Error) => avisar(x.message, { tipo: "mal" })); } : undefined} />{!v.trabajando && <SoltarArchivos varios aceptar={TODO} alElegir={(f) => void sumar(f)} className="mas-clips"><Plus size={16} />{s.subiendo ? `Subiendo ${s.camino.length}…` : "Agregar clips"}</SoltarArchivos>}</> : <>
          <Telefonos lineas={lineas} clips={e.clips} versiones={versiones} red={red} cambiar={cambiarRed} proyectores={proyectores} conRed={conRed} alTocar={alternar} solo={ancho > 0 && ancho < 470} />
          <div className="mando-ed"><button type="button" className="redondo chico quieto" aria-label="Al comienzo" onClick={() => ir(0)}><SkipBack size={16} fill="currentColor" /></button><button type="button" className="redondo fuerte" aria-label={corre ? "Pausar" : "Reproducir"} onClick={alternar}>{corre ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" className="translate-x-[1px]" />}</button><span className="reloj">{segundos(t)} <i>de {segundos(Math.round(l.dura * 10) / 10)}</i></span><button type="button" className="redondo chico quieto" aria-pressed={!suena} aria-label={suena ? "Quitar el sonido" : "Poner el sonido"} onClick={() => { proyectores[red].current?.ponerSonido(!suena); setSuena(!suena); }}>{suena ? <Volume2 size={17} /> : <VolumeX size={17} />}</button><button type="button" className="redondo chico quieto" aria-pressed={conRed} title={conRed ? "Quitar los botones de la red" : `Verlo como en ${red === "tiktok" ? "TikTok" : "Instagram"}`} aria-label={conRed ? "Quitar los botones de la red" : "Verlo como en la red, con sus botones encima"} onClick={() => setConRed(!conRed)}>{conRed ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
        </>}
        {repite && <button type="button" className="repetir-ed" onClick={repite}>{v.repitiendo ? "Ir al final" : <><RotateCcw size={14} />Volver a verlo editar</>}</button>}
      </div>
      <div className="col-claqueta"><Claqueta v={v} versiones={versiones} red={red} cambiarRed={cambiarRed} lineas={lineas} ir={ir} /></div>
      <div className="col-mesa">
        <LineaTiempo linea={l} clips={e.clips} tiempo={tiempo} ir={ir} notas={e.apuntes.filter((a) => !a.red || a.red === red)} sel={sel} elegir={(x) => { setSel(x); const q = x && [...l.tramos, ...l.capas, ...l.textos].find((y) => y.id === x); if (q && (tiempo.get() < q.de || tiempo.get() >= q.a)) ir(q.de + 0.05); }} cursor={cursor} vacia={<><p className="t-3">La mesa de corte está vacía</p><p className="menor">{v.trabajando ? "Claude está mirando tus clips. Aquí van cayendo los pedazos que escoja." : e.estado === "juntando" ? "Estoy midiendo tus clips y anotando lo que dices en ellos." : "Cuando Claude empiece, aquí ves caer cada corte, cada letrero y cada sonido."}</p></>} />
      </div>
      <button type="button" className="sr-only" onClick={() => aRuta("#/montaje")}>Salir de la sala</button>
    </div>
  );
}
