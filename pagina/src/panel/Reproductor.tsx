"use client";
// Muestra una referencia: si hay archivo, repite justo el fragmento; si es un enlace, usa el reproductor oficial de cada red.
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { usePanel } from "./estado";
import type { Referencia } from "./tipos";
import { useBucle } from "./ui";
import { cx, quieto } from "./util";

export const portadaDe = (r: Referencia | undefined, medio: (n: string) => string) => (r?.portada ? (/^(https?:|data:|\/)/.test(r.portada) ? r.portada : medio(r.portada)) : "");
const ORIGEN: Record<string, (c: string, d: number, f: number) => string> = {
  tiktok: (c) => `https://www.tiktok.com/player/v1/${c}?description=0&music_info=0&rel=0&native_context_menu=0`,
  youtube: (c, d, f) => `https://www.youtube-nocookie.com/embed/${c}?rel=0&start=${Math.floor(d || 0)}${f ? `&end=${Math.ceil(f)}` : ""}`,
  instagram: (c) => `https://www.instagram.com/reel/${c}/embed`,
};
export function Reproductor({ r, desde = 0, hasta = 0, className, sonido, controles }: { r?: Referencia; desde?: number; hasta?: number; className?: string; sonido?: boolean; controles?: boolean }) {
  const { medio } = usePanel(); const fin = hasta || r?.duracion || 0; const ref = useBucle(desde, fin); const [quieta, setQuieta] = useState(false); const [ver, setVer] = useState(false);
  useEffect(() => { const v = ref.current; if (v && !quieto()) v.play().catch(() => {}); }, [ref, r?.id, desde]);
  if (!r) return <div className={cx("marco-9-16 grid place-items-center p-6 text-center", className)}><p className="menor">Esta toma no tiene referencia.</p></div>;
  if (r.archivo) return (
    <div className={cx("marco-9-16 group", className)}>
      <video ref={ref} key={`${r.id}-${desde}`} src={medio(r.archivo)} poster={portadaDe(r, medio) || undefined} muted={!sonido} playsInline preload="auto" controls={controles} aria-label={`${r.titulo}, del segundo ${desde} al ${fin}`} onPlay={() => setQuieta(false)} onPause={() => setQuieta(true)} />
      {!controles && <button type="button" className="redondo chico vidrio-b absolute bottom-3 right-3 border-0 bg-white/85" aria-label={quieta ? "Seguir" : "Pausar"} onClick={() => { const v = ref.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); }}>{quieta ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}</button>}
    </div>
  );
  const origen = r.datos?.codigo && ORIGEN[r.red]?.(r.datos.codigo, desde, hasta); const foto = portadaDe(r, medio);
  if (!origen) return <div className={cx("marco-9-16 grid place-items-center p-6 text-center", className)}><p className="menor">No hay video para mostrar.</p></div>;
  // El reproductor de la red se carga solo cuando lo pides: así la pantalla abre rápido y nadie te rastrea de más.
  if (!ver) return <button type="button" className={cx("marco-9-16 group block w-full border-0", className)} onClick={() => setVer(true)} aria-label={`Ver ${r.titulo}`}>{foto && /* eslint-disable-next-line @next/next/no-img-element */ <img src={foto} alt="" loading="lazy" />}<span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-white/90 text-tinta shadow-lg transition-transform group-hover:scale-105"><Play size={20} fill="currentColor" /></span></button>;
  return <div className={cx("marco-9-16", className)}><iframe src={origen} title={r.titulo} allow="encrypted-media; fullscreen; autoplay" referrerPolicy="strict-origin-when-cross-origin" className="absolute inset-0 size-full border-0" /></div>;
}
// Tira de ritmo: cada tramo mide lo que dura
export function Ritmo({ tramos, activo = -1, alElegir, nombre = "Tomas" }: { tramos: { desde: number; hasta: number; nombre?: string; corto?: string | number }[]; activo?: number; alElegir?: (i: number) => void; nombre?: string }) {
  return (
    <div className="flex h-9 gap-[3px]" role="group" aria-label={nombre}>
      {tramos.map((t, i) => { const est = { flexGrow: Math.max(0.4, t.hasta - t.desde), flexBasis: 0 }; const tit = `${t.nombre || `Toma ${i + 1}`}, ${String(Math.round((t.hasta - t.desde) * 10) / 10).replace(".", ",")} s`; const cl = cx("min-w-0 truncate rounded-[9px] border-0 px-1 text-[12px] font-semibold transition-colors", i === activo ? "bg-noche text-white" : "bg-petalo text-[#8d1c4c]", alElegir && i !== activo && "hover:bg-petalo-2");
        return alElegir ? <button key={i} type="button" style={est} className={cl} title={tit} aria-label={tit} aria-pressed={i === activo} onClick={() => alElegir(i)}>{t.corto ?? i + 1}</button> : <span key={i} style={est} className={cl} title={tit} />; })}
    </div>
  );
}
