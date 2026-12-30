"use client";
// Gráficas del panel: una sola escala, marcas finas y el dato exacto al pasar por encima o con el teclado.
import { useMemo, useState, type PointerEvent, type ReactNode } from "react";
import { useAncho } from "./ui";
import { corto, cx, fecha, fechaLarga, mayuscula, numero, plural } from "./util";

const FUERTE = "#c9306f"; const SUAVE = "#f0a9c4"; const REJA = "rgba(42,23,34,.08)"; const TINTA_2 = "#75606d";
export const RAMPA = ["#fbdfe9", "#f5b5cd", "#ec86ae", "#d8487f", "#a5215a"];
const nivel = (v: number, max: number) => RAMPA[Math.min(4, Math.floor((v / Math.max(1, max)) * 4.999))];
const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const diaSemana = (f: string | Date) => (new Date(f).getDay() + 6) % 7;
export const mediana = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };
function pasos(max: number) { const crudo = max / 3; const m = 10 ** Math.floor(Math.log10(Math.max(1, crudo))); const n = crudo / m; const p = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * m; const x: number[] = []; for (let v = 0; v <= max * 1.02; v += p) x.push(v); return x; }
const Globo = ({ x, y, ancho, children }: { x: number; y: number; ancho: number; children: ReactNode }) => <div role="status" className="pointer-events-none absolute z-20 w-max max-w-[250px] rounded-2xl bg-noche px-3.5 py-2.5 text-[13px] leading-snug text-white shadow-[var(--sombra-alta)]" style={{ top: Math.max(0, y), ...(x > ancho / 2 ? { right: ancho - x + 26 } : { left: x + 26 }) }}>{children}</div>;

// ————— Cada video, en el día en que salió. La altura son sus vistas. —————
export interface Punto { clave: number; fecha: string; valor: number; titulo: string; foto: ReactNode; detalle: string[]; url?: string }
export function Paletas({ puntos, marca, alto = 340 }: { puntos: Punto[]; marca?: number | null; alto?: number }) {
  const [ref, w] = useAncho<HTMLDivElement>(); const [sobre, setSobre] = useState<number | null>(null); const alLado = Boolean(marca) && w > 560; const I = 50; const D = alLado ? 92 : 22; const A = 78; const B = 30;
  const g = useMemo(() => {
    if (!w || !puntos.length) return null;
    const l = [...puntos].sort((a, b) => a.fecha.localeCompare(b.fecha)); const t0 = +new Date(l[0].fecha); const t1 = +new Date(l.at(-1)!.fecha); const max = Math.max(...l.map((p) => p.valor), 1);
    const X = (t: number) => (t1 === t0 ? (w + I - D) / 2 : I + 22 + ((t - t0) / (t1 - t0)) * (w - I - D - 44)); const Y = (v: number) => alto - B - (v / max) * (alto - A - B);
    const pos = l.map((p) => ({ ...p, x: X(+new Date(p.fecha)), y: Y(p.valor) })); const con: typeof pos = [];
    for (const p of [...pos].sort((a, b) => b.valor - a.valor)) if (con.every((q) => Math.abs(q.x - p.x) > 37 || Math.abs(q.y - p.y) > 56)) con.push(p);
    const cuantos = t1 === t0 ? 1 : Math.max(2, Math.min(6, Math.floor(w / 130)));
    return { pos, con: new Set(con.map((p) => p.clave)), mejor: con[0], ticks: pasos(max), Y, fechas: Array.from({ length: cuantos }, (_, i) => { const t = cuantos === 1 ? t0 : t0 + ((t1 - t0) * i) / (cuantos - 1); return { x: X(t), n: fecha(new Date(t), { day: "numeric", month: "short" }) }; }) };
  }, [puntos, w, alto, D]);
  const p = g?.pos.find((x) => x.clave === sobre);
  return (
    <div ref={ref} className="relative" style={{ height: alto }}>
      {g && <>
        <svg width={w} height={alto} className="absolute inset-0 overflow-visible" aria-hidden="true">
          {g.ticks.map((v) => <g key={v}><line x1={I} x2={w - D} y1={g.Y(v)} y2={g.Y(v)} stroke={REJA} /><text x={I - 10} y={g.Y(v) + 4} textAnchor="end" fontSize="12.500" fill={TINTA_2}>{corto(v)}</text></g>)}
          {g.fechas.map((f, i) => <text key={i} x={f.x} y={alto - 8} textAnchor={i === 0 && g.fechas.length > 1 ? "start" : i && i === g.fechas.length - 1 ? "end" : "middle"} fontSize="12.500" fill={TINTA_2}>{f.n}</text>)}
          {marca ? <><line x1={I} x2={w - D} y1={g.Y(marca)} y2={g.Y(marca)} stroke="#2a1722" strokeOpacity=".5" strokeWidth="1.500" strokeDasharray="2 5" strokeLinecap="round" /></> : null}
          {g.pos.map((k) => <line key={k.clave} x1={k.x} x2={k.x} y1={alto - B} y2={k.y} stroke={k.clave === g.mejor.clave ? FUERTE : SUAVE} strokeWidth={k.clave === sobre ? 4 : 2.5} strokeLinecap="round" />)}
        </svg>
        {marca && alLado ? <span className="absolute text-[12.5px] leading-tight" style={{ left: w - D + 10, top: g.Y(marca) - 16 }}><span className="block text-humo">Lo normal</span><strong className="font-semibold tabular-nums">{numero(marca)}</strong></span> : null}
        {g.pos.map((k) => { const foto = g.con.has(k.clave); const mejor = k.clave === g.mejor.clave; const dentro = foto ? <span className={cx("block h-[52px] w-[32px] overflow-hidden rounded-[9px] border-2 border-white shadow-[0_8px_18px_-8px_rgba(90,16,50,.6)] transition-transform", mejor && "outline-[2.5px] outline-[#c9306f]", sobre === k.clave && "scale-110")}>{k.foto}</span> : <span className={cx("block size-3 rounded-full border-2 border-white transition-transform", sobre === k.clave && "scale-150")} style={{ background: SUAVE }} />;
          const eventos = { onPointerEnter: () => setSobre(k.clave), onPointerLeave: () => setSobre(null), onFocus: () => setSobre(k.clave), onBlur: () => setSobre(null) }; const est = { left: k.x, top: k.y, zIndex: sobre === k.clave ? 10 : foto ? 2 : 1 }; const cl = cx("absolute grid -translate-x-1/2 place-items-center border-0 bg-transparent p-0", foto ? "-translate-y-full" : "size-7 -translate-y-1/2"); const dice = `${k.titulo}: ${numero(k.valor)} vistas, ${fecha(k.fecha, { day: "numeric", month: "long" })}`;
          return k.url ? <a key={k.clave} href={k.url} target="_blank" rel="noopener noreferrer" aria-label={dice} className={cl} style={est} {...eventos}>{dentro}</a> : <button key={k.clave} type="button" aria-label={dice} className={cl} style={est} {...eventos}>{dentro}</button>; })}
        <span className="pointer-events-none absolute z-[3] -translate-x-1/2 text-[14px] font-semibold" style={{ left: Math.min(Math.max(g.mejor.x, 40), w - 40), top: g.mejor.y - 78 }}>{corto(g.mejor.valor)}</span>
        {p && <Globo x={p.x} y={p.y - 44} ancho={w}><strong className="line-clamp-2 block font-semibold">{p.titulo}</strong><span className="mt-1 block text-[17px] font-semibold tracking-tight">{numero(p.valor)} vistas</span>{p.detalle.map((x) => <span key={x} className="block text-white/75">{x}</span>)}</Globo>}
      </>}
    </div>
  );
}

// ————— Qué día funciona: semanas a lo ancho, días a lo alto y, al final, lo típico de cada día. —————
interface Dato { fecha: string; valor: number; titulo: string }
export function porDia(l: Dato[]) { return DIAS.map((n, i) => { const x = l.filter((v) => diaSemana(v.fecha) === i).map((v) => v.valor); return { dia: i, nombre: n, n: x.length, vistas: mediana(x) }; }); }
export function MapaSemanas({ videos, mejor }: { videos: Dato[]; mejor?: number }) {
  const [dice, setDice] = useState(""); const lunes = (f: Date) => { const x = new Date(f); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - diaSemana(x)); return x; }; const dias = porDia(videos); const tope = Math.max(1, ...dias.map((x) => x.vistas));
  const { semanas, celdas, max } = useMemo(() => {
    const ini = lunes(new Date(videos.map((v) => v.fecha).sort()[0] || new Date())); const fin = lunes(new Date()); const s: Date[] = []; for (const x = new Date(ini); x <= fin; x.setDate(x.getDate() + 7)) s.push(new Date(x)); const ult = s.slice(-14);
    const c = new Map<string, Dato[]>(); for (const v of videos) { const k = new Date(v.fecha).toDateString(); c.set(k, [...(c.get(k) || []), v]); }
    return { semanas: ult, celdas: c, max: Math.max(1, ...[...c.values()].map((l) => l.reduce((a, v) => a + v.valor, 0))) };
  }, [videos]);
  return (
    <div>
      <div className="grid items-center gap-[3px]" style={{ gridTemplateColumns: `34px repeat(${semanas.length}, minmax(0, 1fr)) minmax(92px, 30%)` }} onPointerLeave={() => setDice("")}>
        {DIAS.map((n, i) => { const x = dias[i]; return [
          <span key={`n${i}`} className={cx("text-[13px]", i === mejor ? "font-semibold" : "text-humo")}>{n}</span>,
          ...semanas.map((s) => { const f = new Date(s); f.setDate(f.getDate() + i); const l = celdas.get(f.toDateString()) || []; const v = l.reduce((a, k) => a + k.valor, 0); const t = l.length ? `${fechaLarga(f)}: ${numero(v)} vistas en ${plural(l.length, "video", "videos")}` : ""; return <span key={+f} title={t || undefined} onPointerEnter={() => setDice(t)} className="h-[26px] rounded-[7px]" style={{ background: l.length ? nivel(v, max) : "rgba(42,23,34,.04)" }} />; }),
          <span key={`b${i}`} className="flex items-center gap-2 pl-3">{x.n > 0 && <><i className="h-[10px] rounded-r-[4px]" style={{ width: `${Math.max(3, (x.vistas / tope) * 58)}%`, background: i === mejor ? FUERTE : SUAVE }} /><span className={cx("whitespace-nowrap text-[12.5px] tabular-nums", i === mejor ? "font-semibold" : "text-humo")}>{corto(x.vistas)}</span></>}</span>,
        ]; })}
      </div>
      <p className="menor mt-3 min-h-[20px]">{dice || "Cada cuadro es un día. Entre más oscuro, más vistas. A la derecha, lo típico de cada día."}</p>
    </div>
  );
}
const FRANJAS = ["0 a 4", "4 a 8", "8 a 12", "12 a 16", "16 a 20", "20 a 24"];
export function MapaHoras({ mapa }: { mapa: { dia: number; franja: number; n: number; vistas: number }[] }) {
  const max = Math.max(1, ...mapa.map((x) => x.vistas));
  return (
    <div><table className="w-full table-fixed border-separate border-spacing-[3px]"><thead><tr><th className="w-[34px]" aria-label="Día" />{FRANJAS.map((f) => <th key={f} scope="col" className="pb-1 text-[12.5px] font-medium text-humo">{f}</th>)}</tr></thead>
      <tbody>{DIAS.map((n, i) => <tr key={n}><th scope="row" className="text-left text-[13px] font-medium text-humo">{n}</th>{FRANJAS.map((f, k) => { const x = mapa.find((y) => y.dia === i && y.franja === k); const c = x ? nivel(x.vistas, max) : ""; return <td key={f} title={x ? `${plural(x.n, "video", "videos")}` : undefined} className="h-[28px] rounded-[7px] text-center text-[12.5px] font-semibold tabular-nums" style={{ background: c || "rgba(42,23,34,.04)", color: x && RAMPA.indexOf(c) > 2 ? "#fff" : "#2a1722" }}>{x ? corto(x.vistas) : ""}</td>; })}</tr>)}</tbody></table>
      <p className="menor mt-3">Vistas típicas a cada hora. Los espacios vacíos son horas que no has probado.</p></div>
  );
}

// ————— Barras acostadas, con el dato al final —————
export function Barras({ lista, resalta = true }: { lista: { clave: string | number; nombre: string; nota?: string; valor: number; foto?: ReactNode }[]; resalta?: boolean }) {
  const max = Math.max(1, ...lista.map((x) => x.valor)); const mejor = lista.reduce((a, x) => (x.valor > a.valor ? x : a), lista[0]);
  return (
    <ul className="grid gap-3.5">{lista.map((x) => { const m = resalta && lista.length > 1 && x.clave === mejor.clave; return <li key={x.clave} className="flex items-center gap-3">{x.foto && <span className="block h-[52px] w-[32px] flex-none overflow-hidden rounded-[9px]">{x.foto}</span>}
      <span className="min-w-0 flex-1"><span className="mb-1.5 flex items-baseline justify-between gap-3 text-[14.5px]"><span className={cx("truncate", m ? "font-semibold" : "font-medium")}>{x.nombre}{x.nota && <span className="font-normal text-humo">, {x.nota}</span>}</span><span className="flex-none font-semibold tabular-nums">{numero(x.valor)}</span></span><span className="block h-[10px] rounded-r-[4px] bg-[rgba(42,23,34,.045)]"><i className="block h-full rounded-r-[4px] [animation:crecer_.8s_var(--salida)_both]" style={{ width: `${Math.max(1.5, (x.valor / max) * 100)}%`, background: m ? FUERTE : SUAVE, transformOrigin: "0 50%" }} /></span></span></li>; })}</ul>
  );
}

// ————— Seguidores en el tiempo —————
export function Linea({ datos, alto = 92, nombre }: { datos: { dia: string; valor: number }[]; alto?: number; nombre: string }) {
  const [ref, w] = useAncho<HTMLDivElement>(); const [i, setI] = useState<number | null>(null); const min = Math.min(...datos.map((x) => x.valor)); const max = Math.max(...datos.map((x) => x.valor)); const r = Math.max(1, max - min);
  const x = (k: number) => 5 + (k / Math.max(1, datos.length - 1)) * (w - 10); const y = (v: number) => 8 + (1 - (v - min) / r) * (alto - 16); const ruta = datos.map((k, n) => `${n ? "L" : "M"}${x(n).toFixed(1)} ${y(k.valor).toFixed(1)}`).join(" ");
  const mover = (e: PointerEvent) => { const c = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(datos.length - 1, Math.round(((e.clientX - c.left - 5) / Math.max(1, c.width - 10)) * (datos.length - 1))))); }; const p = i === null ? null : datos[i];
  return (
    <div ref={ref} className="relative touch-pan-y outline-offset-4" style={{ height: alto }} tabIndex={0} role="img" aria-label={`${nombre}: de ${numero(datos[0].valor)} a ${numero(datos.at(-1)!.valor)}`} onPointerMove={mover} onPointerLeave={() => setI(null)} onBlur={() => setI(null)} onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); setI((k) => Math.max(0, Math.min(datos.length - 1, (k ?? datos.length) + (e.key === "ArrowLeft" ? -1 : 1)))); } }}>
      {w > 0 && <svg width={w} height={alto} className="absolute inset-0 overflow-visible" aria-hidden="true"><defs><linearGradient id="bajo-linea" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ec5594" stopOpacity=".2" /><stop offset="1" stopColor="#ec5594" stopOpacity="0" /></linearGradient></defs><path d={`${ruta} L ${x(datos.length - 1)} ${alto} L 5 ${alto} Z`} fill="url(#bajo-linea)" /><path d={ruta} fill="none" stroke={FUERTE} strokeWidth="2.500" strokeLinejoin="round" strokeLinecap="round" />
        {p ? <><line x1={x(i!)} x2={x(i!)} y1="0" y2={alto} stroke="#2a1722" strokeOpacity=".3" /><circle cx={x(i!)} cy={y(p.valor)} r="5" fill={FUERTE} stroke="#fff" strokeWidth="2.500" /></> : <circle cx={x(datos.length - 1)} cy={y(datos.at(-1)!.valor)} r="5" fill={FUERTE} stroke="#fff" strokeWidth="2.500" />}</svg>}
      {p && <Globo x={x(i!)} y={0} ancho={w}><strong className="block font-semibold">{numero(p.valor)}</strong><span className="text-white/75">{mayuscula(fecha(`${p.dia}T12:00:00`, { day: "numeric", month: "long" }))}</span></Globo>}
    </div>
  );
}
