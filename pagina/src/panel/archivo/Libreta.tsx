"use client";
// La libreta: dos páginas a la vista, separadores al borde y una hoja que se dobla cuando la pasas.
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { Pencil } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useAncho } from "../ui";
import { quieto } from "../util";

export interface Hoja { clave: string; nombre: string; marca?: "sello" | "lapiz" | "blanco"; guarda?: boolean; rayada?: boolean; separador?: boolean; nodo: ReactNode }
type Lado = "izq" | "der" | "sola";
const TONOS = ["#ecd6d9", "#eedec7", "#f0ddd2", "#e3d8d2"];
const TIRAS = 5;

/** El canto de las hojas que quedan debajo: engorda de un lado a medida que avanzas. */
const canto = (n: number, lado: 1 | -1) => Array.from({ length: n }, (_, i) => `${lado * (i + 1)}px ${Math.floor(i / 2)}px 0 ${i % 2 ? "#fffdfb" : "#dfd0d0"}`).join(", ");

function Pagina({ h, lado, sombra }: { h: Hoja; lado: Lado; sombra?: string }) {
  return <section className="lib-hoja" data-lado={lado} data-guarda={h.guarda || undefined} data-rayada={h.rayada || undefined} aria-label={h.nombre} style={sombra ? { boxShadow: sombra } : undefined}>{h.nodo}</section>;
}

function Giro({ frente, dorso, sentido, sola, alTerminar }: { frente: ReactNode; dorso: ReactNode; sentido: 1 | -1; sola: boolean; alTerminar: () => void }) {
  const p = useMotionValue(0); const fin = useRef(alTerminar); useEffect(() => { fin.current = alTerminar; }, [alTerminar]);
  useEffect(() => { const c = animate(p, 1, { duration: 0.92, ease: [0.44, 0.02, 0.2, 1], onComplete: () => fin.current() }); return () => c.stop(); }, [p]);
  const base = useTransform(p, (v) => (sentido > 0 ? -180 * v : -180 + 180 * v)); const doblez = useTransform(p, (v) => -sentido * 9 * Math.sin(2 * Math.PI * v)); const sombra = useTransform(p, (v) => Math.sin(Math.PI * v) * 0.17);
  const tira = (i: number): ReactNode => i >= TIRAS ? null : (
    <motion.div className="lib-tira" style={{ rotateY: i ? doblez : base, left: i ? "100%" : 0, ...(i ? {} : { width: `${100 / TIRAS}%` }) }}>
      <div className="cara"><div className="trozo" style={{ left: `${-i * 100}%`, width: `${TIRAS * 100}%` }}>{frente}</div><motion.i style={{ opacity: sombra }} /></div>
      <div className="cara atras"><div className="trozo" style={{ left: `${(i + 1 - TIRAS) * 100}%`, width: `${TIRAS * 100}%` }}>{dorso}</div><motion.i style={{ opacity: sombra }} /></div>
      {tira(i + 1)}
    </motion.div>
  );
  return <div className="lib-giro" data-sola={sola || undefined} aria-hidden="true" inert>{tira(0)}</div>;
}

export interface Cinta { texto: string; titulo: string; ir: () => void }
export function Libreta({ hojas, en, pasar, cinta }: { hojas: Hoja[]; en: number; pasar: (i: number) => void; cinta?: Cinta }) {
  const [caja, ancho] = useAncho<HTMLDivElement>(); const doble = ancho >= 850; const barra = useRef<HTMLUListElement>(null); const toque = useRef<[number, number] | null>(null);
  const norma = useCallback((i: number) => { const x = Math.max(0, Math.min(hojas.length - 1, i)); return doble ? x - (x % 2) : x; }, [doble, hojas.length]);
  const [puesta, setPuesta] = useState(en); const [giro, setGiro] = useState<{ de: number; a: number; n: number } | null>(null); const meta = norma(en); const actual = norma(puesta);
  // Pasar de página mientras otra gira: la primera se da por terminada y arranca la nueva.
  if (ancho > 0 && (giro ? norma(giro.a) : actual) !== meta) { if (quieto()) { setPuesta(meta); setGiro(null); } else setGiro({ de: giro ? norma(giro.a) : actual, a: meta, n: (giro?.n ?? 0) + 1 }); }
  const terminar = useCallback(() => { setPuesta(meta); setGiro(null); }, [meta]);
  const salto = doble ? 2 : 1; const mover = useCallback((s: 1 | -1) => { const x = meta + s * salto; if (x >= 0 && x < hojas.length) pasar(x); }, [meta, salto, hojas.length, pasar]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!["ArrowLeft", "ArrowRight"].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]") || (e.target as HTMLElement).closest("input, textarea, select, [role=button], [contenteditable]")) return; mover(e.key === "ArrowRight" ? 1 : -1); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [mover]);
  useEffect(() => { const l = barra.current; const x = l?.querySelector<HTMLElement>("[aria-current]"); if (l && x && l.scrollWidth > l.clientWidth) l.scrollTo({ left: x.offsetLeft - l.clientWidth / 2 + x.offsetWidth / 2, behavior: quieto() ? "auto" : "smooth" }); }, [meta, doble]);
  const va = giro && giro.a > giro.de; const de = giro ? norma(giro.de) : actual; const a = giro ? norma(giro.a) : actual; const izq = giro ? (va ? de : a) : actual; const der = (giro ? (va ? a : de) : actual) + 1; const alto = 7; const llevas = Math.round((izq / Math.max(1, hojas.length - 2)) * (alto - 2)) + 1;
  const separadores = hojas.map((h, i) => ({ h, i })).filter(({ h }) => h.separador !== false);
  return (
    <div className="libreta" ref={caja}>
      <div className="lib-cuerpo" data-doble={doble || undefined} style={ancho ? undefined : { visibility: "hidden" }}>
        {!doble && <Separadores l={separadores} meta={meta} doble={doble} pasar={pasar} barra={barra} />}
        <div className="lib-tapa" onPointerDown={(e) => { toque.current = e.pointerType === "touch" && !(e.target as HTMLElement).closest("canvas, textarea, input, select, [role=button]") ? [e.clientX, e.clientY] : null; }} onPointerUp={(e) => { const t = toque.current; toque.current = null; if (!t) return; const x = e.clientX - t[0]; if (Math.abs(x) > 60 && Math.abs(e.clientY - t[1]) < 46) mover(x < 0 ? 1 : -1); }}>
          <div className="lib-pliego">
            {doble ? <><Pagina key={hojas[izq].clave} h={hojas[izq]} lado="izq" sombra={canto(llevas, -1)} />{hojas[der] && <Pagina key={hojas[der].clave} h={hojas[der]} lado="der" sombra={canto(alto - llevas, 1)} />}</> : <Pagina key={hojas[giro ? (va ? a : de) : actual].clave} h={hojas[giro ? (va ? a : de) : actual]} lado="sola" />}
            {giro && <Giro key={giro.n} sentido={va ? 1 : -1} sola={!doble} alTerminar={terminar} frente={doble ? <Pagina h={hojas[va ? de + 1 : a + 1]} lado="der" /> : <Pagina h={hojas[va ? de : a]} lado="sola" />} dorso={doble ? <Pagina h={hojas[va ? a : de]} lado="izq" /> : null} />}
          </div>
          <span className="lib-cinta" aria-hidden="true" />{cinta && <p className="lib-falta letra-mano">{cinta.texto} <button type="button" onClick={cinta.ir}>{cinta.titulo}</button></p>}
          {meta > 0 && <button type="button" className="lib-esquina" data-hacia="atras" aria-label="Página anterior" onClick={() => mover(-1)} />}
          {meta + salto < hojas.length && <button type="button" className="lib-esquina" aria-label="Página siguiente" onClick={() => mover(1)} />}
        </div>
        {doble && <Separadores l={separadores} meta={meta} doble={doble} pasar={pasar} barra={barra} />}
      </div>
      <p className="sr-only" aria-live="polite">{doble && hojas[meta + 1] ? `${hojas[meta].nombre} y ${hojas[meta + 1].nombre}` : hojas[meta].nombre}</p>
    </div>
  );
}
function Separadores({ l, meta, doble, pasar, barra }: { l: { h: Hoja; i: number }[]; meta: number; doble: boolean; pasar: (i: number) => void; barra: React.RefObject<HTMLUListElement | null> }) {
  return <ul ref={barra} className="lib-separadores" aria-label="Partes de la libreta">{l.map(({ h, i }, k) => { const aqui = i === meta || (doble && i === meta + 1); return <li key={h.clave} className="flex-none"><button type="button" className="lib-separador" style={{ "--tono": TONOS[k % TONOS.length] } as React.CSSProperties} aria-current={aqui || undefined} onClick={() => pasar(i)}>{h.nombre}{h.marca === "lapiz" && <><Pencil size={12} strokeWidth={2.4} aria-hidden="true" /><span className="sr-only">, por confirmar</span></>}</button></li>; })}</ul>;
}
