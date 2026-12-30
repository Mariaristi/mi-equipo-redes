"use client";
// La oficina: una maqueta de tu equipo que se mueve con lo que hay en tu panel. Y el modo cámara, para grabarla sin mostrar nada privado.
import { ArrowRight, ArrowUp, Maximize, Moon, Pause, Play, Sun, Type, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import StatusMark from "@/components/StatusMark";
import { AGENTES_COLOR, CAMINO, centroDeSala, datosOficina, dibujar, frenteDeSala, letreroDeSala, VISTA, type DatosOficina, type Quien } from "./dibujo/oficina";
import { ahoraDe, PUESTOS, type Puesto } from "./equipo";
import { usePanel } from "./estado";
import { Cara } from "./ui";
import { cx, quieto } from "./util";

const [VX, VY, VW, VH] = VISTA.split(" ").map(Number);
export interface Letrero { nombre: string; texto: string; tuyo?: boolean; vivo?: string; n?: number }

// Lo que viaja por la línea rosada: la hoja del video, de una sala a la siguiente
function Viajera({ sala }: { sala: string }) {
  const camino = useRef<SVGPathElement>(null); const hoja = useRef<SVGGElement>(null); const donde = useRef<number | null>(null);
  useEffect(() => {
    const p = camino.current!; const g = hoja.current!; const total = p.getTotalLength(); const [x, y] = frenteDeSala(sala);
    let meta = 0; let cerca = Infinity; for (let i = 0; i <= 400; i++) { const q = p.getPointAtLength((total * i) / 400); const lejos = (q.x - x) ** 2 + (q.y - y) ** 2; if (lejos < cerca) { cerca = lejos; meta = (total * i) / 400; } }
    const desde = donde.current ?? meta; const dura = quieto() || desde === meta ? 1 : 1000; const t0 = performance.now(); let vivo = 0;
    const paso = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dura)); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; donde.current = desde + (meta - desde) * e;
      const q = p.getPointAtLength(donde.current); g.setAttribute("transform", `translate(${q.x} ${q.y - Math.sin(k * Math.PI) * 7})`); if (k < 1) vivo = requestAnimationFrame(paso);
    };
    vivo = requestAnimationFrame(paso); return () => cancelAnimationFrame(vivo);
  }, [sala]);
  return (
    <svg viewBox={VISTA} className="oficina viajera" aria-hidden="true">
      <path ref={camino} d={CAMINO} fill="none" stroke="none" />
      <g ref={hoja}><ellipse rx="11" ry="5" fill="#2a1722" opacity=".2" /><path d="M-9-31 9-27V-5L-9-9Z" fill="#fff" stroke="#e9cbd8" strokeWidth="1" /><path d="M-6-25.500 6-23M-6-20.500 6-18M-6-15.500 1-14" stroke="#ec5594" strokeWidth="2" strokeLinecap="round" /></g>
    </svg>
  );
}

export function Maqueta({ equipo, datos, noche = false, sala = "", foco = 0.5, alto = 0.5, escala = 1.75, letreros, alTocar, uid = "o" }: {
  equipo: Quien[]; datos: DatosOficina; noche?: boolean; sala?: string; foco?: number; alto?: number; escala?: number; letreros?: Record<string, Letrero>; alTocar?: (sala: string) => void; uid?: string;
}) {
  const seToca = Boolean(alTocar); const [encima, setEncima] = useState("");
  const html = useMemo(() => dibujar({ equipo, datos, noche, letras: false, enlaces: seToca, uid }), [equipo, datos, noche, seToca, uid]);
  const cerca = useMemo(() => { if (!sala) return undefined; const [x, y] = centroDeSala(sala, 0.45); const lado = (k: number) => `${(k * 100).toFixed(2)}%`; return `translate(${lado(foco - ((x - VX) / VW) * escala)}, ${lado(alto - ((y - VY) / VH) * escala)}) scale(${escala})`; }, [sala, foco, alto, escala]);
  const cual = (e: MouseEvent) => (e.target as Element).closest("[data-sala]")?.getAttribute("data-sala") || "";
  return (
    <div className={cx("maqueta", cerca && "cerca")} style={{ transform: cerca }}>
      <svg viewBox={VISTA} className="oficina" aria-hidden="true" onClick={alTocar && ((e) => { const s = cual(e); if (s) alTocar(s); })} onMouseOver={alTocar && ((e) => setEncima(cual(e)))} onMouseLeave={alTocar && (() => setEncima(""))} dangerouslySetInnerHTML={{ __html: html }} />
      {sala && <Viajera sala={sala} />}
      {letreros && PUESTOS.map(({ sala: s }) => {
        const l = letreros[s]; const [x, y] = letreroDeSala(s); const p = { className: cx("letrero", l.tuyo && "tuyo", l.vivo, encima === s && "encima"), style: { left: `${x}%`, top: `${y}%` } };
        const dentro = <><b>{l.nombre}</b><span>{l.texto}</span>{Boolean(l.n) && <i className="cuantos">{l.n! > 99 ? "99+" : l.n}</i>}</>;
        return alTocar ? <button {...p} key={s} type="button" tabIndex={cerca ? -1 : undefined} onClick={() => alTocar(s)}>{dentro}</button> : <span {...p} key={s}>{dentro}</span>;
      })}
    </div>
  );
}

const DICE = { trabaja: "Trabajando", espera: "En cola", mal: "Algo falló" } as const;
const MARCA = { trabaja: "running", espera: "pending", mal: "failed" } as const;

// Todo lo de una persona del equipo: qué hace, qué necesita, qué deja, cuándo y en qué anda. Y un renglón para pedirle algo.
export function Ficha({ p }: { p: Puesto }) {
  const { d, pedir, avisar } = usePanel(); const [t, setT] = useState(""); const x = ahoraDe(d, p); const queda = d.hechos.find((e) => e.agente === p.agente && e.estado === "hecho");
  const mandar = async () => { const v = t.trim(); if (!v || !p.tipo) return; setT(""); try { await pedir(p.tipo, v); } catch (y) { setT(v); avisar((y as Error).message, { tipo: "mal" }); } };
  const datos: [string, string][] = [["Necesita", p.necesita], [p.agente ? "Te deja" : "Queda", p.deja], ["Cuándo", p.cuando]];
  return (
    <>
      <div className="flex items-center gap-4"><Cara id={p.agente || "tu"} tam={78} /><div className="min-w-0"><h2 className="t-2 !text-[32px]">{p.nombre}</h2><p className="mt-0.5 text-[15.5px] font-semibold text-rosa-fuerte">{p.corto}</p></div></div>
      <p className="mt-5 text-[16.5px] leading-[1.48]">{p.hace}</p>
      <dl className="mt-5 text-[15px] leading-snug">
        {datos.map(([k, v]) => <div key={k} className="grid grid-cols-[84px_minmax(0,1fr)] gap-3 border-t border-linea py-3"><dt className="menor !text-[14px]">{k}</dt><dd>{v}</dd></div>)}
        <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3 border-y border-linea py-3"><dt className="menor !text-[14px]">Ahora</dt><dd className="font-semibold">{x.vivo && <StatusMark status={MARCA[x.vivo]} label={DICE[x.vivo]} strike={false} size={17} fontSize={14} color="#75606d" doneColor="#1c7148" errorColor="#b3261e" />}<span className="block">{x.texto}</span>{queda && !x.vivo && <a className="liga mt-1 inline-block text-[14px]" href={queda.enlace || p.ir[0]}>Lo último: {queda.titulo}</a>}</dd></div>
      </dl>
      {p.tipo && <form className="mt-5 flex items-center gap-2 rounded-[26px] bg-rubor p-1.5 pl-5" onSubmit={(e) => { e.preventDefault(); void mandar(); }}><input value={t} onChange={(e) => setT(e.target.value)} maxLength={600} aria-label={`Pedirle algo a ${p.nombre}`} placeholder={p.pide} className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none placeholder:text-[#85707c] max-sm:text-[16px]" /><button type="submit" className="redondo fuerte !size-10" aria-label="Pedir" disabled={!t.trim()}><ArrowUp size={17} /></button></form>}
      <a href={p.ir[0]} className="liga mt-5 inline-flex items-center gap-1.5 text-[14.5px]">{p.ir[1]}<ArrowRight size={15} /></a>
    </>
  );
}

// ————— Modo cámara: el recorrido completo, con cifras de mentira para no mostrar nada tuyo —————
const DATOS: DatosOficina = { radar: 9, referencias: 5, vistas: [420, 610, 380, 940, 720, 1500, 2300], estilo: 7, guiones: 3, semana: [1, 0, 2, 1, 1, 0, 1], linkedin: 3, grabar: 1, historias: 3, comentarios: 4, aprobar: 5 };
const LETREROS: Record<string, Letrero> = Object.fromEntries(PUESTOS.map((p) => [p.sala, p.agente ? { nombre: p.nombre, texto: p.camara.slice(p.nombre.length + 1).replace(/^./, (x) => x.toUpperCase()) } : { nombre: "Yo", texto: p.camara.slice(3).replace(/^./, (x) => x.toUpperCase()), tuyo: true }]));

export function ModoCamara({ alCerrar }: { alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null); const [noche, setNoche] = useState(false); const [letras, setLetras] = useState(true); const [paso, setPaso] = useState(-1); const [dormida, setDormida] = useState(false); const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const andando = paso >= 0; const p = andando ? PUESTOS[paso] : null; const sala = p?.sala || "";
  const despierta = useCallback(() => { setDormida(false); clearTimeout(reloj.current); reloj.current = setTimeout(() => setDormida(true), 2600); }, []);
  const cerrar = useCallback(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); alCerrar(); }, [alCerrar]);
  useEffect(() => { const v = caja.current; if (v && !v.open) v.showModal(); reloj.current = setTimeout(() => setDormida(true), 2600); return () => { clearTimeout(reloj.current); if (v?.open) v.close(); }; }, []);
  useEffect(() => { if (!andando) return; const t = setTimeout(() => setPaso((n) => (n < 0 || n >= PUESTOS.length - 1 ? -1 : n + 1)), 2700); return () => clearTimeout(t); }, [andando, paso]);
  const equipo = useMemo(() => Object.entries(AGENTES_COLOR).map(([id, color]) => ({ id, color, cantidad: 1, encola: 0, trabaja: p?.agente === id })), [p]);
  return (
    <dialog ref={caja} className={cx("camara", noche && "de-noche", dormida && "dormida")} aria-label="Modo cámara" onCancel={(e) => { e.preventDefault(); cerrar(); }} onPointerMove={despierta} onKeyDown={despierta}>
      <div className="toma"><Maqueta uid="camara" equipo={equipo} datos={DATOS} noche={noche} sala={sala} alto={0.46} escala={1.9} letreros={letras ? LETREROS : undefined} /></div>
      {p && <p key={paso} className="dicho">{p.camara}</p>}
      <div className="barra-camara">
        <button type="button" className="boton rosa" onClick={() => setPaso(andando ? -1 : 0)}>{andando ? <Pause size={16} /> : <Play size={16} />}{andando ? "Parar" : "Recorrido"}</button>
        <button type="button" className="boton" onClick={() => setNoche((v) => !v)}>{noche ? <Sun size={16} /> : <Moon size={16} />}{noche ? "De día" : "De noche"}</button>
        <button type="button" className="boton" onClick={() => setLetras((v) => !v)}><Type size={16} />{letras ? "Quitar letreros" : "Poner letreros"}</button>
        <button type="button" className="boton" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : caja.current!.requestFullscreen()).catch(() => {})}><Maximize size={16} />Pantalla completa</button>
        <button type="button" className="redondo" aria-label="Salir del modo cámara" onClick={cerrar}><X size={18} /></button>
      </div>
    </dialog>
  );
}
