"use client";
// Ensayo: tu guion a su ritmo real, con los subtítulos puestos. Si ya hay video, los subtítulos van sobre tu video.
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePanel } from "./estado";
import type { Guion } from "./tipos";
import { TONOS } from "./ui";
import { cx, segundos } from "./util";

export interface Trozo { desde: number; hasta: number; texto: string; toma: number; grande: boolean }
export function trozos(g: Guion): Trozo[] {
  return g.tomas.flatMap((t, toma): Trozo[] => {
    const texto = (t.dices || t.texto || "").trim(); if (!texto) return []; const grande = !t.dices;
    if (grande) return [{ desde: t.desde, hasta: t.hasta, texto, toma, grande }];
    const p = texto.split(/\s+/); const grupos: string[] = []; let v: string[] = [];
    for (const x of p) { v.push(x); if (v.join(" ").length >= 17 || /[.,;:!?…]$/.test(x)) { grupos.push(v.join(" ")); v = []; } } if (v.length) grupos.push(v.join(" "));
    const letras = grupos.reduce((a, x) => a + x.length, 0) || 1; let en = t.desde;
    return grupos.map((x) => { const d = ((t.hasta - t.desde) * x.length) / letras; const r = { desde: en, hasta: en + d, texto: x, toma, grande }; en += d; return r; });
  });
}
export function Ensayo({ g, tiempo, alTiempo, className, conVideo = true }: { g: Guion; tiempo?: number; alTiempo?: (s: number) => void; className?: string; conVideo?: boolean }) {
  const { medio } = usePanel(); const video = useRef<HTMLVideoElement>(null); const [anda, setAnda] = useState(false); const [mio, setMio] = useState(0); const t = tiempo ?? mio; const ahora = useRef(t);
  const lista = useMemo(() => trozos(g), [g]); const total = Math.max(g.tomas.at(-1)?.hasta || 0, 1); const usa = conVideo && Boolean(g.video);
  const poner = useCallback((s: number) => { ahora.current = s; setMio(s); alTiempo?.(s); }, [alTiempo]);
  useEffect(() => { if (tiempo === undefined || Math.abs(tiempo - ahora.current) < 0.05) return; ahora.current = tiempo; if (video.current && Math.abs(video.current.currentTime - tiempo) > 0.3) video.current.currentTime = tiempo; }, [tiempo]);
  useEffect(() => {
    if (!anda) return; let cuadro = 0; let antes = performance.now(); let ultimo = 0;
    const paso = (x: number) => {
      const v = video.current; const s = v ? v.currentTime : ahora.current + (x - antes) / 1000; antes = x;
      if (!v && s >= total) { ahora.current = 0; poner(0); setAnda(false); return; }
      ahora.current = s; if (x - ultimo > 80) { ultimo = x; poner(s); } cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso); return () => cancelAnimationFrame(cuadro);
  }, [anda, total, poner]);
  const alternar = () => { const v = video.current; if (v) { if (v.paused) v.play().catch(() => {}); else v.pause(); } else setAnda(!anda); };
  const x = lista.find((k) => t >= k.desde && t < k.hasta) || (t < 0.05 ? lista[0] : undefined); const toma = Math.max(0, g.tomas.findIndex((k) => t >= k.desde && t < k.hasta)); const tono = TONOS[(g.id + toma) % TONOS.length];
  const letra = usa ? "#fff" : tono.letra;
  return (
    <div className={cx("marco-9-16", className)} style={{ containerType: "inline-size", background: usa ? undefined : tono.fondo }}>
      {usa && <video ref={video} src={medio(g.video)} poster={g.portada ? medio(g.portada) : undefined} playsInline preload="metadata" onPlay={() => setAnda(true)} onPause={() => setAnda(false)} onEnded={() => setAnda(false)} onLoadedMetadata={(e) => { if (tiempo) e.currentTarget.currentTime = tiempo; }} />}
      {x && <p key={`${x.toma}-${x.desde}`} className={cx("pointer-events-none absolute inset-x-0 px-[8cqw] text-center [animation:entrar_.2s_var(--salida)]", x.grande ? "gancho top-[34%] text-[11.5cqw]" : "bottom-[23%] text-[7.6cqw] font-bold leading-[1.12] tracking-[-.015em]", (usa || tono.sombra) && "sombra-texto")} style={{ color: letra }}>{x.texto}</p>}
      <button type="button" onClick={alternar} aria-label={anda ? "Pausar" : "Ver el ensayo"} className="absolute inset-0 border-0 bg-transparent" />
      <span className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center gap-2.5"><span className="grid size-9 flex-none place-items-center rounded-full bg-white/90 text-tinta">{anda ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: usa || tono.sombra || letra === "#fff" ? "rgba(255,255,255,.35)" : "rgba(36,21,26,.14)" }}><i className="block h-full rounded-full" style={{ width: `${Math.min(100, (t / total) * 100)}%`, background: letra }} /></span><span className="text-[12px] font-semibold tabular-nums" style={{ color: letra }}>{segundos(Math.floor(t))}</span></span>
    </div>
  );
}
