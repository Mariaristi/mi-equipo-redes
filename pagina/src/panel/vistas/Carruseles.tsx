"use client";
// Carruseles: un guion se vuelve láminas. Las editas aquí, las descargas o las dejas listas para Instagram.
import { ArrowLeft, ArrowRight, Download, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import CardSpread from "@/components/card-spread";
import { archivosLaminas, deGuion, dibujarLamina, ESTILOS } from "../dibujo/lamina";
import { descargar } from "../dibujo/lienzo";
import { usePanel } from "../estado";
import { conectada } from "../piezas";
import type { Carrusel, Lamina, Pieza } from "../tipos";
import { Boton, Cabecera, Campo, Marca, Vacio } from "../ui";
import { cx, deCampo, hace, plural } from "../util";

function LaminaVista({ laminas, i, estilo, className, escala = 0.5 }: { laminas: Lamina[]; i: number; estilo: string; className?: string; escala?: number }) {
  const { d } = usePanel(); const ref = useRef<HTMLCanvasElement>(null); const firma = JSON.stringify(laminas); const usuario = d.ajustes.usuario;
  useEffect(() => { let vivo = true; const t = setTimeout(() => { if (vivo && ref.current) void dibujarLamina(ref.current, JSON.parse(firma), i, estilo, usuario, escala).catch(() => {}); }, 40 + i * 45); return () => { vivo = false; clearTimeout(t); }; }, [firma, i, estilo, usuario, escala]);
  return <canvas ref={ref} width={1080 * escala} height={1350 * escala} role="img" aria-label={`Lámina ${i + 1}: ${laminas[i]?.titulo}`} className={cx("block aspect-[4/5] h-auto w-full", className)} />;
}
interface Borrador { id?: number; guion_id: number | null; titulo: string; laminas: Lamina[]; estilo: string; texto: string }
const deCarrusel = (c: Carrusel): Borrador => ({ id: c.id, guion_id: c.guion_id, titulo: c.titulo, laminas: c.laminas, estilo: c.estilo || "marfil", texto: c.texto });

function Mesa({ inicial, nuevo }: { inicial: Borrador; nuevo: boolean }) {
  const { d, api, subir, recargar, avisar, ir, abrirPieza, pedir } = usePanel(); const [b, setB] = useState(inicial); const [sel, setSel] = useState(0); const [sucio, setSucio] = useState(nuevo); const [arma, setArma] = useState(nuevo); const [fecha, setFecha] = useState(""); const l = b.laminas[sel];
  useEffect(() => { if (!arma) return; const t = setTimeout(() => setArma(false), 260 * inicial.laminas.length + 500); return () => clearTimeout(t); }, [arma, inicial.laminas.length]);
  const cambiar = (x: Partial<Borrador>) => { setB({ ...b, ...x }); setSucio(true); }; const poner = (x: Partial<Lamina>) => cambiar({ laminas: b.laminas.map((y, k) => (k === sel ? { ...y, ...x } : y)) });
  const mover = (k: number) => { const n = [...b.laminas]; const [x] = n.splice(sel, 1); n.splice(sel + k, 0, x); cambiar({ laminas: n }); setSel(sel + k); };
  const guardar = async () => { const r = await api<Carrusel>("/carruseles", { ...(b.id ? { id: b.id } : {}), guion_id: b.guion_id, titulo: b.titulo, laminas: b.laminas, estilo: b.estilo, texto: b.texto }); setB({ ...b, id: r.id }); setSucio(false); return r; };
  const nombre = `carrusel-${(b.titulo || "nuevo").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}`; const conRed = conectada(d, "instagram");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_330px] items-start gap-6 max-lg:grid-cols-1">
      <div>
        <ol className="grid grid-cols-3 gap-4 max-md:grid-cols-2 max-md:gap-3">{b.laminas.map((x, i) => <li key={i} className={cx(arma && "[animation:entrar_.55s_var(--salida)_both]")} style={arma ? { animationDelay: `${i * 260}ms` } : undefined}><button type="button" onClick={() => setSel(i)} aria-pressed={i === sel} aria-label={`Editar la lámina ${i + 1}: ${x.titulo}`} className={cx("alza block w-full overflow-hidden rounded-[22px] border-0 bg-petalo p-0 shadow-[var(--sombra)]", i === sel && "!shadow-[0_0_0_3px_#fff,0_0_0_5.5px_#5b1227]")}><LaminaVista laminas={b.laminas} i={i} estilo={b.estilo} /></button></li>)}
          {b.laminas.length < 10 && <li><button type="button" className="hueco grid aspect-[4/5] w-full place-items-center border-dashed text-[14px] font-semibold hover:bg-white" onClick={() => { const n = [...b.laminas]; const en = n.at(-1)?.tipo === "cierre" ? n.length - 1 : n.length; n.splice(en, 0, { tipo: "idea", titulo: "Otra idea", texto: "" }); cambiar({ laminas: n }); setSel(en); }}><span className="grid justify-items-center gap-2"><Plus size={20} />Otra lámina</span></button></li>}</ol>
        <p className="menor mt-4" role="status">{arma ? "Armando las láminas…" : `${plural(b.laminas.length, "lámina lista", "láminas listas")}. Toca una para cambiarla.`}</p>
      </div>
      <aside className="sticky top-6 grid gap-4 max-lg:static">
        <section className="tarjeta lisa relleno grid gap-4"><div className="flex items-center justify-between"><h2 className="t-3">{l.tipo === "portada" ? "Portada" : l.tipo === "cierre" ? "Cierre" : `Lámina ${sel + 1}`}</h2><span className="flex"><button type="button" className="redondo chico quieto" aria-label="Mover antes" disabled={l.tipo !== "idea" || sel <= 1} onClick={() => mover(-1)}><ArrowLeft size={16} /></button><button type="button" className="redondo chico quieto" aria-label="Mover después" disabled={l.tipo !== "idea" || b.laminas[sel + 1]?.tipo !== "idea"} onClick={() => mover(1)}><ArrowRight size={16} /></button><button type="button" className="redondo chico quieto" aria-label="Quitar esta lámina" disabled={l.tipo !== "idea" || b.laminas.length <= 3} onClick={() => { cambiar({ laminas: b.laminas.filter((_, k) => k !== sel) }); setSel(Math.max(0, sel - 1)); }}><Trash2 size={15} /></button></span></div>
          <Campo nombre="Título"><textarea className="entrada !text-[16px] !font-medium" rows={3} maxLength={160} value={l.titulo} onChange={(e) => poner({ titulo: e.target.value })} /></Campo>
          <Campo nombre="Texto"><textarea className="entrada" rows={4} maxLength={320} value={l.texto} onChange={(e) => poner({ texto: e.target.value })} /></Campo>
          <div className="campo"><span>Estilo</span><div role="radiogroup" aria-label="Estilo" className="flex gap-2.5">{Object.entries(ESTILOS).filter(([k, e]) => !e.antes || b.estilo === k).map(([k, e]) => <button key={k} type="button" role="radio" aria-checked={b.estilo === k} aria-label={e.nombre} title={e.nombre} onClick={() => cambiar({ estilo: k })} className="size-10 rounded-full border border-linea aria-checked:shadow-[0_0_0_2.5px_#fff,0_0_0_5px_#5b1227]" style={{ background: e.seda === "vino" ? "var(--seda)" : `linear-gradient(135deg, ${e.fondo} 52%, ${e.cinta[0]} 52%)` }} />)}</div></div></section>
        <section className="tarjeta relleno grid gap-4"><Campo nombre="Descripción para Instagram"><textarea className="entrada" rows={4} maxLength={2200} value={b.texto} onChange={(e) => cambiar({ texto: e.target.value })} /></Campo>
          <Campo nombre="Cuándo sale"><input className="entrada" type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} /></Campo>
          <Boton tipo="fuerte" espera="Preparando…" disabled={!b.texto.trim()} alHacer={async () => { const c = await guardar(); const medios: string[] = []; for (const f of await archivosLaminas(b.laminas, b.estilo, d.ajustes.usuario, nombre)) medios.push((await subir(f)).nombre); const p = await api<Pieza>(`/carruseles/${c.id}/salida`, { medios, fecha: fecha ? deCampo(fecha) : null }); await recargar(); ir(`#/carruseles/${c.id}`); setTimeout(() => abrirPieza(p.id), 60); }}>Preparar para Instagram</Boton>
          {!b.texto.trim() && <p className="menor">Escribe la descripción para poder prepararlo.</p>}{!conRed && <p className="menor">Instagram todavía no está conectado: te lo dejo listo para subirlo a mano.</p>}
          <div className="flex flex-wrap gap-2"><Boton tipo="chico" icono={<Download size={15} />} espera="Dibujando…" alHacer={async () => { for (const f of await archivosLaminas(b.laminas, b.estilo, d.ajustes.usuario, nombre)) { descargar(f, f.name); await new Promise((ok) => setTimeout(ok, 260)); } avisar(`${plural(b.laminas.length, "lámina", "láminas")} en tus descargas.`); }}>Descargar</Boton>{sucio && <Boton tipo="chico" alHacer={async () => { const r = await guardar(); await recargar(); avisar("Carrusel guardado."); if (!inicial.id) ir(`#/carruseles/${r.id}`); }}>Guardar</Boton>}
            {b.guion_id && <Boton tipo="quieto chico" alHacer={() => pedir("guion", `Mejora los textos del carrusel que sale del guion ${b.guion_id}: una idea por lámina, títulos de máximo ocho palabras y un cierre que invite a comentar. Déjalo con guardar_carrusel.`, { titulo: `Pulir el carrusel: ${b.titulo}` })}>Que Tomás lo pula</Boton>}</div>
          {b.id && <Boton tipo="quieto chico" className="w-fit text-humo" confirmar={{ titulo: "¿Borrar este carrusel?", detalle: "Se borran sus láminas. El guion queda igual.", si: "Borrar", peligro: true }} alHacer={async () => { await api(`/carruseles/${b.id}`, undefined, "DELETE"); ir("#/carruseles"); await recargar(); }}>Borrar carrusel</Boton>}</section>
      </aside>
    </div>
  );
}
function Abanico({ laminas, estilo }: { laminas: Lamina[]; estilo: string }) {
  const { d } = usePanel(); const [src, setSrc] = useState<string[]>([]); const firma = JSON.stringify(laminas); const u = d.ajustes.usuario;
  useEffect(() => { let vivo = true; void (async () => { const l = JSON.parse(firma) as Lamina[]; const x: string[] = []; for (let i = 0; i < Math.min(5, l.length); i++) x.push((await dibujarLamina(document.createElement("canvas"), l, i, estilo, u, 0.4)).toDataURL("image/jpeg", 0.86)); if (vivo) setSrc(x); })().catch(() => {}); return () => { vivo = false; }; }, [firma, estilo, u]);
  return <div className="h-[330px]">{src.length > 2 && <CardSpread cards={src.map((s, i) => ({ id: String(i), src: s, alt: laminas[i].titulo }))} cardWidth={176} cardHeight={220} cardRadius={18} cardPadding={0} cardColor="#ffffff" theme="light" arc={46} radius={420} fit ariaLabel="Láminas de ejemplo" style={{ width: "100%", height: "100%", background: "transparent" }} />}</div>;
}

export function Carruseles() {
  const { d, ruta, ir } = usePanel(); const guiones = useMemo(() => d.guiones.filter((g) => g.tomas.length && g.estado !== "archivado"), [d.guiones]); const [elige, setElige] = useState(""); const gid = Number(ruta.id.match(/^guion-(\d+)$/)?.[1]); const g = guiones.find((x) => x.id === gid); const c = d.carruseles.find((x) => x.id === Number(ruta.id));
  const abierto = c || g; const cual = elige || String(guiones[0]?.id || ""); const muestra = c || (guiones[0] ? { laminas: deGuion(guiones.find((x) => String(x.id) === cual) || guiones[0]), estilo: "marfil" } : null);
  return (
    <>
      <Cabecera volver={abierto ? { href: "#/carruseles", texto: "Todos los carruseles" } : undefined} titulo={abierto ? (c ? c.titulo : g!.titulo) : <>De un guion a <b>láminas</b></>} sub={abierto ? undefined : "Elige un guion y sale el carrusel armado, con la cinta que sigue al deslizar. Cambias lo que quieras antes de publicarlo."} />
      {abierto ? <Mesa key={c ? `c-${c.id}` : `g-${gid}`} nuevo={!c} inicial={c ? deCarrusel(c) : { guion_id: g!.id, titulo: g!.titulo, laminas: deGuion(g!), estilo: "marfil", texto: g!.descripcion }} /> : ruta.id ? <Vacio titulo="Ese carrusel ya no está"><a className="boton" href="#/carruseles">Ver los demás</a></Vacio> : !guiones.length ? <Vacio sala="guiones" titulo="Primero necesitas un guion" detalle="El carrusel sale de ahí: el gancho es la portada y cada toma es una lámina."><a className="boton fuerte" href="#/guiones">Ir a Guionista</a></Vacio> : (
        <>
          <section className="tarjeta petalo mb-6 grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-6 overflow-hidden p-7 max-lg:grid-cols-1 max-sm:p-5"><div className="grid gap-5"><Campo nombre="¿De qué guion?"><select className="entrada !min-h-[54px] !text-[16px] !font-medium" value={cual} onChange={(e) => setElige(e.target.value)}>{guiones.map((x) => <option key={x.id} value={x.id}>{x.titulo}</option>)}</select></Campo><button type="button" className="boton fuerte w-fit" onClick={() => ir(`#/carruseles/guion-${cual}`)}>Armar las láminas</button></div>{muestra && <Abanico laminas={muestra.laminas} estilo={muestra.estilo} />}</section>
          <h2 className="t-3 mb-3">Tus carruseles</h2>
          {d.carruseles.length ? <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-5">{d.carruseles.map((x) => <li key={x.id}><a href={`#/carruseles/${x.id}`} className="group block no-underline"><span className="relative block"><span className="absolute inset-x-5 -top-2 bottom-3 rounded-[22px] bg-petalo-2" /><span className="alza relative block overflow-hidden rounded-[22px] shadow-[var(--sombra)]"><LaminaVista laminas={x.laminas} i={0} estilo={x.estilo} /></span></span><strong className="mt-3 block text-[15px] font-semibold leading-snug">{x.titulo}</strong><span className="mt-1.5 flex items-center gap-2"><Marca tono={x.estado === "preparado" ? "menta" : ""}>{x.estado === "preparado" ? "Preparado" : "Borrador"}</Marca><span className="menor">{plural(x.laminas.length, "lámina", "láminas")}, {hace(x.actualizado)}</span></span></a></li>)}</ul> : <p className="menor">Todavía no has guardado ninguno.</p>}
        </>
      )}
    </>
  );
}
