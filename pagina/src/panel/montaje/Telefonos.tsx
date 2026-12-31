"use client";
// El mismo video en sus dos redes. Adelante, la que estás mirando; atrás, la otra. Un toque las cambia de lugar.
import { motion } from "motion/react";
import { Bookmark, Heart, MessageCircle, MoreHorizontal, Music2, Plus, Send, Share2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePanel } from "../estado";
import type { ClipEd, Linea, RedVideo } from "../edicion/linea";
import type { Version } from "../edicion/linea";
import { prepararLetras } from "../edicion/pintar";
import { LogoRed } from "../ui";
import { cx, quieto } from "../util";
import { Proyector } from "./proyector";
import { cuadroLleno, paraCuadro } from "./tira";

/** Lo que cada red pone encima del video: así se ve si tapa algo. */
function Encima({ red, usuario, texto }: { red: RedVideo; usuario: string; texto: string }) {
  const i = { strokeWidth: 1.9, className: "size-[7.4cqw]" }; const letra = (usuario || "t")[0].toUpperCase();
  const cara = <span className="grid size-[10cqw] place-items-center rounded-full border-[0.6cqw] border-white bg-rosa text-[5cqw] font-bold">{letra}</span>;
  const lado: ReactNode[] = red === "instagram" ? [<Heart key="a" {...i} />, <MessageCircle key="b" {...i} />, <Send key="c" {...i} />, <MoreHorizontal key="d" {...i} />] : [<span key="z" className="relative mb-[2cqw]">{cara}<Plus strokeWidth={3} className="absolute -bottom-[2.6cqw] left-1/2 size-[5.4cqw] -translate-x-1/2 rounded-full bg-[#fe2c55] p-[0.9cqw]" /></span>, <Heart key="a" {...i} fill="#fff" />, <MessageCircle key="b" {...i} fill="#fff" />, <Bookmark key="c" {...i} fill="#fff" />, <Share2 key="d" {...i} />];
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 text-white [filter:drop-shadow(0_1px_3px_rgba(0,0,0,.45))]">
      <span className="absolute inset-x-0 top-[4.6cqw] flex items-center justify-center gap-[4cqw] text-[4.5cqw] font-semibold">{red === "instagram" ? <span>Reels</span> : <><span className="opacity-65">Siguiendo</span><span className="border-b-[0.7cqw] border-white pb-[0.8cqw]">Para ti</span></>}</span>
      <span className={cx("absolute right-[3cqw] grid justify-items-center", red === "instagram" ? "bottom-[13cqw] gap-[5.2cqw]" : "bottom-[17cqw] gap-[4.6cqw]")}>{lado}</span>
      <span className="absolute bottom-[5cqw] left-[4cqw] right-[19cqw] grid gap-[1.6cqw] text-[4cqw] leading-[1.25]">
        <span className="flex items-center gap-[2cqw] font-semibold">{red === "instagram" && <span className="grid size-[7.6cqw] place-items-center rounded-full bg-rosa text-[4cqw]">{letra}</span>}{red === "tiktok" ? usuario || "tu usuario" : usuario || "tu_usuario"}{red === "instagram" && <span className="rounded-[1.6cqw] border border-white/80 px-[2cqw] py-[0.4cqw] text-[3.5cqw]">Seguir</span>}</span>
        <span className="line-clamp-2 opacity-95">{texto || "Aquí va tu descripción"}</span>
        <span className="flex items-center gap-[1.4cqw] text-[3.6cqw]"><Music2 className="size-[3.8cqw]" />Audio original</span>
      </span>
    </span>
  );
}

function Telefono({ red, linea, clips, version, proyector, atras, conRed, alTocar, cargando }: { red: RedVideo; linea: Linea; clips: ClipEd[]; version: Version; proyector: RefObject<Proyector | null>; atras: boolean; conRed: boolean; alTocar: () => void; cargando: boolean }) {
  const { medio, d } = usePanel(); const lienzo = useRef<HTMLCanvasElement>(null); const [listo, setListo] = useState(false); const abre = linea.tramos[0]; const suyo = abre && clips.find((c) => c.id === abre.clip);
  useEffect(() => { const p = new Proyector(lienzo.current!, medio); proyector.current = p; p.alMostrar = () => setListo(true); void prepararLetras().then(() => p.ir(p.t)); const o = new ResizeObserver(([x]) => p.medir(x.contentRect.width * Math.min(2, devicePixelRatio || 1))); o.observe(lienzo.current!); return () => { o.disconnect(); p.soltar(); proyector.current = null; }; }, [medio, proyector]);
  useEffect(() => { proyector.current?.poner(linea, clips); }, [linea, clips, proyector]);
  return (
    <button type="button" onClick={alTocar} className="telefono" aria-label={atras ? `Ver la versión de ${red === "tiktok" ? "TikTok" : "Instagram"}` : "Reproducir o pausar"}>
      <span className="cristal">
        {!listo && suyo && <span className="absolute inset-0" style={cuadroLleno(paraCuadro(suyo), abre.desde + 0.9, medio)} />}
        <canvas ref={lienzo} width={360} height={640} className={cx("relative block size-full transition-opacity duration-200", !listo && "opacity-0")} />
        {conRed && !cargando && <Encima red={red} usuario={d.ajustes.usuario} texto={version.descripcion} />}
        {atras && <span className="absolute inset-0 bg-[rgba(64,22,32,.2)]" />}
      </span>
      {atras && <span className="sello-red"><LogoRed red={red} tam={15} />{red === "tiktok" ? "TikTok" : "Instagram"}</span>}
    </button>
  );
}

export function Telefonos({ lineas, clips, versiones, red, cambiar, proyectores, conRed, alTocar, solo }: { lineas: Record<RedVideo, Linea>; clips: ClipEd[]; versiones: Record<RedVideo, Version>; red: RedVideo; cambiar: (r: RedVideo) => void; proyectores: Record<RedVideo, RefObject<Proyector | null>>; conRed: boolean; alTocar: () => void; solo: boolean }) {
  return (
    <div className="telefonos" data-solo={solo || undefined}>
      {(["instagram", "tiktok"] as RedVideo[]).map((r) => { const atras = r !== red; const lado = r === "tiktok" ? 1 : -1;
        return <motion.div key={r} className="puesto-tel" style={{ zIndex: atras ? 1 : 2 }} initial={false} animate={atras ? { x: `${lado * (solo ? 93 : 53)}%`, scale: solo ? 0.82 : 0.76, rotate: lado * 3.5 } : { x: solo ? "0%" : `${lado * 38}%`, scale: 1, rotate: 0 }} transition={quieto() ? { duration: 0 } : { type: "spring", duration: 0.62, bounce: 0.16 }}>
          <Telefono red={r} linea={lineas[r]} clips={clips} version={versiones[r]} proyector={proyectores[r]} atras={atras} conRed={conRed && !atras} cargando={!lineas[r].tramos.length} alTocar={() => (atras ? cambiar(r) : alTocar())} />
        </motion.div>; })}
    </div>
  );
}
