"use client";
// La oficina: una maqueta de tu equipo que se mueve con lo que hay en tu panel. Y el modo cámara, para grabarla sin mostrar nada privado.
import { Maximize, Moon, Pause, Play, Sun, Type, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AGENTES_COLOR, centroDeSala, datosOficina, dibujar, salas, VISTA } from "./dibujo/oficina";
import { usePanel } from "./estado";
import { cx, quieto } from "./util";

export function Oficina({ className }: { className?: string }) {
  const { d } = usePanel();
  const html = useMemo(() => dibujar({ equipo: d.estado.equipo.map((a) => ({ ...a, color: AGENTES_COLOR[a.id] })), datos: datosOficina(d) }), [d]);
  return <svg viewBox={VISTA} className={cx("oficina", className)} role="group" aria-label="Tu equipo en su oficina" dangerouslySetInnerHTML={{ __html: html }} />;
}

// Un día de trabajo contado en seis pasos. Es una demostración: no usa tus datos ni publica nada.
const RECORRIDO: [string, string][] = [["radar", "Simón encuentra una novedad"], ["referentes", "Greta busca cómo mostrarla"], ["guiones", "Tomás escribe el guion"], ["edicion", "Vera marca cómo editarla"], ["set", "Tú la grabas"], ["salida", "Y nada sale sin tu OK"]];
const DATOS = { radar: 9, referencias: 5, vistas: [420, 610, 380, 940, 720, 1500, 2300], estilo: 7, guiones: 3, semana: [1, 0, 2, 1, 1, 0, 1], linkedin: 3, grabar: 1, historias: 3, comentarios: 4, aprobar: 5 };
const [VX, VY, VW, VH] = VISTA.split(" ").map(Number);

// El papel que pasa de una sala a otra
function Papel({ de, a, alLlegar }: { de: string; a: string; alLlegar: () => void }) {
  const camino = useRef<SVGPathElement>(null); const papel = useRef<SVGGElement>(null); const fin = useRef(alLlegar); useEffect(() => { fin.current = alLlegar; }, [alLlegar]);
  const [x1, y1] = centroDeSala(de, 0.9); const [x2, y2] = centroDeSala(a, 0.9); const trazo = `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - 90} ${x2} ${y2}`;
  useEffect(() => {
    const p = camino.current!; const g = papel.current!; const largo = p.getTotalLength(); const t0 = performance.now(); const dura = quieto() ? 1 : 1150; let vivo = 0;
    const paso = (t: number) => { const k = Math.min(1, (t - t0) / dura); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; const q = p.getPointAtLength(largo * e); g.setAttribute("transform", `translate(${q.x} ${q.y}) rotate(${Math.sin(k * Math.PI) * 9})`); if (k < 1) vivo = requestAnimationFrame(paso); else fin.current(); };
    vivo = requestAnimationFrame(paso); return () => cancelAnimationFrame(vivo);
  }, [trazo]);
  return <><path ref={camino} d={trazo} fill="none" stroke="#ec5594" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" opacity=".85" /><g ref={papel} transform={`translate(${x1} ${y1})`}><path d="M-15-9H15V11H-15Z" fill="#fff" stroke="#2a1722" strokeWidth="1.5" /><path d="M-15-9 0 3 15-9" fill="none" stroke="#ec5594" strokeWidth="2.2" /></g></>;
}

export function ModoCamara({ alCerrar }: { alCerrar: () => void }) {
  const { d } = usePanel(); const caja = useRef<HTMLDialogElement>(null); const [noche, setNoche] = useState(false); const [letras, setLetras] = useState(true); const [paso, setPaso] = useState(-1); const [vuela, setVuela] = useState(false); const [dormida, setDormida] = useState(false); const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  const andando = paso >= 0; const sala = andando ? RECORRIDO[paso][0] : "";
  const despierta = useCallback(() => { setDormida(false); clearTimeout(reloj.current); reloj.current = setTimeout(() => setDormida(true), 2600); }, []);
  const cerrar = useCallback(() => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); alCerrar(); }, [alCerrar]);
  useEffect(() => { const v = caja.current; if (v && !v.open) v.showModal(); reloj.current = setTimeout(() => setDormida(true), 2600); return () => { clearTimeout(reloj.current); if (v?.open) v.close(); }; }, []);
  useEffect(() => { if (!andando || vuela) return; const t = setTimeout(() => { if (paso < RECORRIDO.length - 1) setVuela(true); else setPaso(-1); }, 2600); return () => clearTimeout(t); }, [andando, vuela, paso]);
  const html = useMemo(() => dibujar({ equipo: d.estado.equipo.map((a) => ({ ...a, color: AGENTES_COLOR[a.id], frase: "", cantidad: 1, encola: 0, trabaja: salas.some((s) => s.agente === a.id && s.id === sala) })), datos: DATOS, noche, letras, enlaces: false }), [d.estado.equipo, noche, letras, sala]);
  const [x, y] = sala ? centroDeSala(sala, 0) : [VX + VW / 2, VY + VH / 2]; const px = (x - VX) / VW; const py = (y - VY) / VH; const cerca = andando && !quieto();
  return (
    <dialog ref={caja} className={cx("camara", noche && "de-noche", dormida && "dormida")} aria-label="Modo cámara" onCancel={(e) => { e.preventDefault(); cerrar(); }} onPointerMove={despierta} onKeyDown={despierta}>
      <div className="toma"><svg viewBox={VISTA} className="oficina" aria-hidden="true" style={{ transformOrigin: `${px * 100}% ${py * 100}%`, transform: cerca ? `translate(${(0.5 - px) * 62}%, ${(0.5 - py) * 62}%) scale(1.7)` : undefined }}><g dangerouslySetInnerHTML={{ __html: html }} />{vuela && <Papel de={RECORRIDO[paso][0]} a={RECORRIDO[paso + 1][0]} alLlegar={() => { setVuela(false); setPaso((n) => (n < 0 ? n : n + 1)); }} />}</svg></div>
      {andando && !vuela && <p key={paso} className="dicho">{RECORRIDO[paso][1]}</p>}
      <div className="barra-camara">
        <button type="button" className="boton rosa" onClick={() => { setVuela(false); setPaso(andando ? -1 : 0); }}>{andando ? <Pause size={16} /> : <Play size={16} />}{andando ? "Parar" : "Recorrido"}</button>
        <button type="button" className="boton" onClick={() => setNoche((v) => !v)}>{noche ? <Sun size={16} /> : <Moon size={16} />}{noche ? "De día" : "De noche"}</button>
        <button type="button" className="boton" onClick={() => setLetras((v) => !v)}><Type size={16} />{letras ? "Quitar letreros" : "Poner letreros"}</button>
        <button type="button" className="boton" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : caja.current!.requestFullscreen()).catch(() => {})}><Maximize size={16} />Pantalla completa</button>
        <button type="button" className="redondo" aria-label="Salir del modo cámara" onClick={cerrar}><X size={18} /></button>
      </div>
    </dialog>
  );
}
