"use client";
// La oficina: la foto 3D de tu equipo, con las pantallas encendidas según lo que hay en tu panel. Y el modo cámara, para grabarla sin mostrar nada privado.
import { ArrowRight, ArrowUp, Maximize, Moon, Pause, Play, Sun, Type, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import StatusMark from "@/components/StatusMark";
import { ALTO, ANCHO, datosOficina, flotantes, foto, LINEA, MASCARA, pantallas, PUESTO, suelo, VISTA, zona, type DatosOficina } from "./dibujo/oficina";
import { ahoraDe, PUESTOS, type Puesto } from "./equipo";
import { usePanel } from "./estado";
import { Cara } from "./ui";
import { cx, quieto } from "./util";

export interface Letrero { nombre: string; texto: string; tuyo?: boolean; vivo?: string; n?: number }
const pct = (v: number, de: number) => `${((v / de) * 100).toFixed(2)}%`;

// Lo que viaja por la línea del piso: el video, de un puesto al siguiente. Si algo lo tapa, se esconde.
function Viajera({ sala }: { sala: string }) {
  const hoja = useRef<SVGGElement>(null); const donde = useRef<number | null>(null);
  useEffect(() => {
    const g = hoja.current!; const [x, y] = PUESTO[sala].frente; let meta = 0; let cerca = Infinity;
    LINEA.forEach((q, i) => { const lejos = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (lejos < cerca) { cerca = lejos; meta = i; } });
    const desde = donde.current ?? meta; const dura = quieto() || desde === meta ? 1 : 1100; const t0 = performance.now(); let vivo = 0;
    const paso = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0) / dura)); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; const v = desde + (meta - desde) * e; donde.current = v;
      const a = LINEA[Math.floor(v)]; const b = LINEA[Math.min(LINEA.length - 1, Math.floor(v) + 1)]; const f = v % 1;
      g.setAttribute("transform", `translate(${a[0] + (b[0] - a[0]) * f} ${a[1] + (b[1] - a[1]) * f})`); g.style.opacity = a[2] ? "1" : "0"; if (k < 1) vivo = requestAnimationFrame(paso);
    };
    vivo = requestAnimationFrame(paso); return () => cancelAnimationFrame(vivo);
  }, [sala]);
  return <svg viewBox={VISTA} className="capa" aria-hidden="true"><g ref={hoja} className="viajera"><ellipse rx="7" ry="3.4" fill="#24151a" opacity=".3" /><rect x="-6" y="-25" width="12" height="21.300" rx="2" fill="#fff" stroke="#6b1630" strokeWidth=".8" /><path d="M-2-18l5.500 3.400-5.500 3.400z" fill="#6b1630" /></g></svg>;
}

/** La foto con sus pantallas. Es la misma imagen en toda la oficina: de cerca, de lejos y en los recortes. */
export function Foto({ datos, noche = false, grande }: { datos: DatosOficina; noche?: boolean; grande?: boolean }) {
  const html = useMemo(() => pantallas(datos), [datos]); const delante = useMemo(() => flotantes(datos), [datos]);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={foto(noche)} srcSet={grande ? `${foto(noche)} 1920w, ${foto(noche, true)} 3840w` : undefined} sizes={grande ? "(max-width: 760px) 100vw, 1900px" : undefined} width={1920} height={1324} alt="" decoding="async" loading={grande ? "eager" : "lazy"} draggable={false} />
      <svg viewBox={VISTA} className="capa enciende" style={{ maskImage: `url(${MASCARA})`, WebkitMaskImage: `url(${MASCARA})` }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />
      {delante && <svg viewBox={VISTA} className="capa" aria-hidden="true" dangerouslySetInnerHTML={{ __html: delante }} />}
    </>
  );
}

export function Maqueta({ datos, noche = false, sala = "", foco = 0.5, alto = 0.5, escala = 2, letreros, alTocar }: {
  datos: DatosOficina; noche?: boolean; sala?: string; foco?: number; alto?: number; escala?: number; letreros?: Record<string, Letrero>; alTocar?: (sala: string) => void;
}) {
  const [encima, setEncima] = useState("");
  const cerca = useMemo(() => { if (!sala) return undefined; const [x, y] = PUESTO[sala].centro; const lado = (k: number) => `${(k * 100).toFixed(2)}%`; return `translate(${lado(foco - (x / ANCHO) * escala)}, ${lado(alto - (y / ALTO) * escala)}) scale(${escala})`; }, [sala, foco, alto, escala]);
  return (
    <div className={cx("maqueta", cerca && "cerca")} style={{ transform: cerca }}>
      <Foto datos={datos} noche={noche} grande />
      {alTocar && <svg viewBox={VISTA} className="capa zonas" aria-hidden="true" onMouseLeave={() => setEncima("")}>{PUESTOS.map(({ sala: s }) => <g key={s} className={cx(encima === s && "encima")} onMouseEnter={() => setEncima(s)} onClick={() => alTocar(s)}><polygon className="piso" points={suelo(s)} /><polygon points={zona(s)} fill="transparent" /></g>)}</svg>}
      {sala && <Viajera sala={sala} />}
      {letreros && PUESTOS.map(({ sala: s }) => {
        const l = letreros[s]; const [x, y] = PUESTO[s].letrero; const p = { className: cx("letrero", l.tuyo && "tuyo", l.vivo, encima === s && "encima"), style: { left: pct(x, ANCHO), top: pct(y, ALTO) } };
        const dentro = <><b>{l.nombre}</b><span>{l.texto}</span>{Boolean(l.n) && <i className="cuantos">{l.n! > 99 ? "99+" : l.n}</i>}</>;
        return alTocar ? <button {...p} key={s} type="button" tabIndex={cerca ? -1 : undefined} onClick={() => alTocar(s)}>{dentro}</button> : <span {...p} key={s}>{dentro}</span>;
      })}
    </div>
  );
}

// Un solo puesto: el mismo cuadro, acercado.
const METROS = 5.1;
export function Cajita({ sala, className }: { sala: string; className?: string }) {
  const { d } = usePanel(); const datos = useMemo(() => datosOficina(d), [d]); const [x, y] = PUESTO[sala].centro; const k = ANCHO / (METROS * 51.2);
  return <div className={cx("cajita", className)} aria-hidden="true"><span style={{ width: `${k * 100}%`, transform: `translate(${((-x / ANCHO) * 100 + 50 / k).toFixed(2)}%, ${((-y / ALTO) * 100 + (50 / k) * (ANCHO * 0.8) / ALTO).toFixed(2)}%)` }}><Foto datos={datos} /></span></div>;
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
        <div className="grid grid-cols-[84px_minmax(0,1fr)] gap-3 border-y border-linea py-3"><dt className="menor !text-[14px]">Ahora</dt><dd className="font-semibold">{x.vivo && <StatusMark status={MARCA[x.vivo]} label={DICE[x.vivo]} strike={false} size={17} fontSize={14} color="#6f5f61" doneColor="#2f6044" errorColor="#bf3a1f" />}<span className="block">{x.texto}</span>{queda && !x.vivo && <a className="liga mt-1 inline-block text-[14px]" href={queda.enlace || p.ir[0]}>Lo último: {queda.titulo}</a>}</dd></div>
      </dl>
      {p.tipo && <form className="mt-5 flex items-center gap-2 rounded-[26px] bg-rubor p-1.5 pl-5" onSubmit={(e) => { e.preventDefault(); void mandar(); }}><input value={t} onChange={(e) => setT(e.target.value)} maxLength={600} aria-label={`Pedirle algo a ${p.nombre}`} placeholder={p.pide} className="min-w-0 flex-1 bg-transparent py-2 text-[15px] outline-none placeholder:text-[#82736f] max-sm:text-[16px]" /><button type="submit" className="redondo fuerte !size-10" aria-label="Pedir" disabled={!t.trim()}><ArrowUp size={17} /></button></form>}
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
  return (
    <dialog ref={caja} className={cx("camara", noche && "de-noche", dormida && "dormida")} aria-label="Modo cámara" onCancel={(e) => { e.preventDefault(); cerrar(); }} onPointerMove={despierta} onKeyDown={despierta}>
      <div className="toma"><Maqueta datos={DATOS} noche={noche} sala={sala} alto={0.46} escala={2.1} letreros={letras ? LETREROS : undefined} /></div>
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
