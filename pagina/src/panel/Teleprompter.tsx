"use client";
// Teleprompter: el guion rueda a la velocidad de tu voz. Espacio lo anda y lo pausa; las flechas lo mueven.
import { FlipHorizontal2, Maximize, Pause, Play, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Guion } from "./tipos";
import { cx } from "./util";

export function Teleprompter({ g, alCerrar }: { g: Guion; alCerrar: () => void }) {
  const caja = useRef<HTMLDialogElement>(null); const rollo = useRef<HTMLDivElement>(null); const barra = useRef<HTMLElement>(null);
  const e = useRef({ y: 0, vel: 1, antes: 0, cuadro: 0 }); const [anda, setAnda] = useState(false); const [vel, setVel] = useState(1); const [espejo, setEspejo] = useState(false);
  const conVoz = g.tomas.some((t) => t.dices); const lineas = g.tomas.map((t) => ({ texto: conVoz ? t.dices : t.texto, pantalla: t.pantalla })).filter((l) => l.texto); const total = Math.max(6, g.duracion || 0);
  const largo = () => Math.max(1, (rollo.current?.scrollHeight || 0) - (caja.current?.clientHeight || 0));
  const pinta = useCallback(() => { if (rollo.current) rollo.current.style.transform = `translateY(${-e.current.y}px)`; if (barra.current) barra.current.style.transform = `scaleX(${e.current.y / largo()})`; }, []);
  useEffect(() => { const c = caja.current; if (c && !c.open) c.showModal(); return () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); if (c?.open) c.close(); }; }, []);
  useEffect(() => { e.current.vel = vel; }, [vel]);
  useEffect(() => {
    if (!anda) return; const x = e.current; if (x.y >= largo() - 2) x.y = 0; x.antes = performance.now();
    const paso = (t: number) => { const dt = Math.min(60, t - x.antes); x.antes = t; const l = largo(); x.y = Math.min(l, x.y + (l / (total * 1000)) * dt * x.vel); pinta(); if (x.y >= l) { setAnda(false); return; } x.cuadro = requestAnimationFrame(paso); };
    x.cuadro = requestAnimationFrame(paso); return () => cancelAnimationFrame(x.cuadro);
  }, [anda, pinta, total]);
  useEffect(() => {
    const teclas = (ev: KeyboardEvent) => {
      if (ev.key === " ") { ev.preventDefault(); setAnda((v) => !v); } else if (ev.key === "ArrowUp" || ev.key === "ArrowDown") { if ((ev.target as HTMLElement).tagName === "INPUT") return; ev.preventDefault(); e.current.y = Math.max(0, e.current.y + (ev.key === "ArrowUp" ? -90 : 90)); pinta(); } else if (ev.key === "Home") { e.current.y = 0; pinta(); }
    };
    addEventListener("keydown", teclas, true); return () => removeEventListener("keydown", teclas, true);
  }, [pinta]);
  // En el celular van solo los dibujos, y mientras rueda queda nada más "Pausa": el texto no se tapa.
  const boton = cx("inline-flex min-h-11 items-center gap-2 rounded-full bg-white/12 px-4 text-[14.5px] font-semibold text-white hover:bg-white/22 border-0 max-sm:min-w-11 max-sm:justify-center max-sm:px-0", anda && "max-sm:hidden");
  return (
    <dialog ref={caja} aria-label={`Teleprompter: ${g.titulo}`} onCancel={(x) => { x.preventDefault(); alCerrar(); }} className="teleprompter fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-noche p-0 text-white">
      <div className="absolute inset-x-0 top-0 z-10 h-1.5 bg-white/10"><i ref={barra} className="block h-full origin-left bg-mantequilla" style={{ transform: "scaleX(0)" }} /></div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[33%] z-10 mx-auto flex max-w-[1120px] justify-between px-4 text-mantequilla max-sm:px-1 max-sm:[&>svg]:size-3.5"><Play size={18} fill="currentColor" /><Play size={18} fill="currentColor" className="rotate-180" /></div>
      <div className={cx("absolute inset-0 mx-auto max-w-[1000px] px-10 max-sm:px-6", espejo && "[transform:scaleX(-1)]")}>
        <div ref={rollo} className="will-change-transform"><div className="h-[30dvh]" />{lineas.map((l, i) => <p key={i} className="mb-[.7em] text-[clamp(34px,5.6vw,76px)] font-medium leading-[1.16] tracking-[-.02em]">{l.texto}<small className="mt-2 block text-[17px] font-medium leading-snug tracking-normal text-white/55">{l.pantalla}</small></p>)}<div className="h-[72dvh]" /></div>
      </div>
      <footer className="absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-2 bg-gradient-to-t from-noche via-noche/90 to-transparent px-4 pb-6 pt-14">
        <button type="button" autoFocus onClick={() => setAnda(!anda)} className="inline-flex min-h-12 min-w-[120px] items-center justify-center gap-2 rounded-full border-0 bg-mantequilla px-6 text-[16px] font-semibold text-tinta">{anda ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}{anda ? "Pausa" : "Andar"}</button>
        <button type="button" className={boton} onClick={() => { e.current.y = 0; pinta(); }}><RotateCcw size={17} /><span className="max-sm:sr-only">Al principio</span></button>
        <label className={cx("inline-flex min-h-11 items-center gap-3 rounded-full bg-white/12 px-4 text-[14px] font-medium max-sm:order-last", anda && "max-sm:hidden")}>Lento<input type="range" min={0.5} max={1.8} step={0.05} value={vel} onChange={(x) => setVel(Number(x.target.value))} aria-label="Velocidad" className="w-[130px] accent-[#ead9bd]" />Rápido</label>
        <button type="button" className={boton} aria-pressed={espejo} onClick={() => setEspejo(!espejo)}><FlipHorizontal2 size={17} /><span className="max-sm:sr-only">Espejo</span></button>
        <button type="button" className={boton} onClick={() => caja.current?.requestFullscreen?.().catch(() => {})}><Maximize size={17} /><span className="max-sm:sr-only">Pantalla completa</span></button>
        <button type="button" className={boton} onClick={alCerrar}><X size={17} /><span className="max-sm:sr-only">Salir</span></button>
      </footer>
    </dialog>
  );
}
