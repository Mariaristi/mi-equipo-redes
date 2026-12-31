"use client";
// Lo que hace Claude sale impreso, como en una registradora: lo último arriba, y puedes volver a cualquier punto.
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Captions, Clapperboard, Copy, Ear, Eye, FolderOpen, Layers, MessageSquareText, Music2, RotateCcw, Ruler, Scissors, Shapes, Type, Undo2, ZoomIn } from "lucide-react";
import { useState, type ReactNode } from "react";
import CallChip from "@/components/CallChip";
import type { RedVideo } from "../edicion/linea";
import { HERRAMIENTA, type Paso } from "../edicion/tipos";
import { usePanel } from "../estado";
import { AreaCreciente, Boton, Ventana } from "../ui";
import { cx, decimal, hora, plural, quieto, segundos } from "../util";
import type { EnVivo } from "./useEdicion";

const I = { size: 13, strokeWidth: 2 };
const ICONO: Record<string, ReactNode> = { mirar_clip: <Eye {...I} />, mirar_edicion: <Eye {...I} />, ver_edicion: <Eye {...I} />, ordenar_clips: <FolderOpen {...I} />, montar: <Scissors {...I} />, ajustar_corte: <Scissors {...I} />, poner_capa: <Layers {...I} />, poner_texto: <Type {...I} />, poner_subtitulos: <Captions {...I} />, poner_enfasis: <ZoomIn {...I} />, poner_sonido: <Music2 {...I} />, que_funciona: <Shapes {...I} />, adaptar_red: <Shapes {...I} />, armar: <Clapperboard {...I} />, oir: <Ear {...I} />, medir: <Ruler {...I} />, contar_avance: <MessageSquareText {...I} /> };
const HABLA = new Set(["contar_avance", "entregar_edicion", "atender_nota"]);

/** Los pasos se guardan contados en tercera persona. Cuando fuiste tú, se te dice a ti. */
const TU: Record<string, string> = { Sacó: "Sacaste", Partió: "Partiste", Cambió: "Cambiaste", Recortó: "Recortaste", Alargó: "Alargaste", Ajustó: "Ajustaste", Puso: "Pusiste", Escribió: "Escribiste", Quitó: "Quitaste", Acercó: "Acercaste" };
const paraTi = (t: string) => t.replace(/^\S+/, (w) => TU[w] || w);

/** Mientras un paso anda, su ficha dice qué hace y con qué, sin repetir la frase entera. */
const andando = (p: Paso): [string, string] => (p.herramienta === "armar" ? ["Armando", p.datos.red === "tiktok" ? "TikTok" : "Instagram"] : /^Mira /.test(p.texto) ? ["Mirando", p.texto.slice(5)] : [HERRAMIENTA[p.herramienta] || "Trabajando", p.texto]);

function Renglon({ p, volver, ver, ir }: { p: Paso; volver?: () => Promise<void>; ver: (img: string) => void; ir: (t: number) => void }) {
  const { medio } = usePanel(); const tardo = p.cerrado ? (+new Date(p.cerrado) - +new Date(p.creado)) / 1000 : 0; const habla = HABLA.has(p.herramienta);
  return (
    <motion.li layout={quieto() ? false : "position"} initial={quieto() ? false : { opacity: 0, y: -26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }} className={cx("renglon", p.quien === "tú" && "tuyo", p.estado === "error" && "mal")}>
      {p.datos.nota && p.estado !== "error" && <p className="voz-claude">{p.datos.nota}</p>}
      {p.estado === "en_curso" ? <CallChip name={andando(p)[0]} argument={andando(p)[1]} status="running" expectedMs={p.herramienta === "armar" ? 40000 : 3000} size={34} radius={9} icon={ICONO[p.herramienta]} surfaceColor="#f6eae9" progressColor="#8e2644" progressOpacity={0.24} color="#24151a" className="max-w-full" style={{ "--cc-pad": "8px", "--cc-gap": "5px" } as React.CSSProperties} /> : habla ? <p className="voz-claude">{p.texto}</p> : (
        <p className="hizo"><span className="que">{ICONO[p.herramienta] || (p.quien === "tú" ? <Undo2 {...I} /> : <Scissors {...I} />)}</span><span className="min-w-0 flex-1">{p.quien === "tú" ? paraTi(p.texto) : p.texto}{p.estado === "error" && <small>{p.datos.nota || "No salió"}</small>}</span></p>
      )}
      {p.datos.imagen && <button type="button" className="contacto" onClick={() => ver(p.datos.imagen!)} aria-label="Ver en grande lo que miró">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={medio(p.datos.imagen)} alt="" loading="lazy" /></button>}
      <p className="pie-renglon"><time dateTime={p.creado}>{hora(p.creado)}</time>{tardo >= 0.6 && <span>tardó {decimal(tardo)} s</span>}{p.datos.de !== undefined && p.estado === "hecho" && <button type="button" onClick={() => ir(p.datos.de!)}>ver en {segundos(Math.round(p.datos.de * 10) / 10)}</button>}{volver && <Boton tipo="deshacer" espera="Volviendo…" alHacer={volver}>volver a antes de esto</Boton>}</p>
    </motion.li>
  );
}

/** Cuando el panel no puede despertar a Claude por su cuenta, se dice exactamente qué hacer. */
export function Despertar({ id }: { id: number }) {
  const { d, api, copiar, recargar, avisar, modo, cambiarModo } = usePanel(); const m = d.conexiones.motor; const orden = `/editar ${id}`;
  if (modo !== "panel") return <div className="despertar"><h3 className="t-4">Aquí Claude no puede entrar</h3><p className="!mt-1.5">Esta página es para mostrar. En tu computador, este mismo botón lo pone a editar.</p><p><button type="button" className="liga" onClick={() => cambiarModo("muestra", "#/montaje/1?ver=repeticion")}>Míralo editar el de ejemplo</button></p></div>;
  if (m.instalado && m.conSesion) return null;
  return (
    <div className="despertar">
      <h3 className="t-4">Falta que Claude entre a editar</h3>
      <ol><li>En Claude, abre un chat en la carpeta <b>mi-equipo-redes</b>.</li><li>Pega esto y míralo trabajar aquí: <button type="button" className="orden" onClick={() => void copiar(orden, "Copiado. Pégalo en el chat de Claude.")}>{orden}<Copy size={13} /></button></li></ol>
      {m.instalado && <p>¿Prefieres que empiece con el botón, sin abrir el chat? <Boton tipo="deshacer" espera="Esperando a que entres…" alHacer={async () => { await api("/motor/entrar", {}); await recargar(); avisar("Se abrió la página de Claude. Entra con tu cuenta y vuelve aquí."); }}>Conecta tu cuenta una vez</Boton>.</p>}
    </div>
  );
}

export function Cinta({ v, red, t, haycorte, falta, ir, alPedir, alAnotar, alRepetir }: { alRepetir?: () => void;  v: EnVivo; red: RedVideo; t: number; haycorte: boolean; falta: boolean; ir: (t: number) => void; alPedir: (pedido?: string) => Promise<void>; alAnotar: (x: { texto: string; en: number | null; red: RedVideo | null }) => Promise<void> }) {
  const { api, medio, avisar } = usePanel(); const e = v.e!; const [texto, setTexto] = useState(haycorte ? "" : e.pedido); const [aqui, setAqui] = useState(true); const [soloRed, setSoloRed] = useState(false); const [grande, setGrande] = useState(""); const abiertas = e.apuntes.filter((a) => a.estado === "abierto"); const espera = v.pasos.length === 0; const nombre = red === "tiktok" ? "TikTok" : "Instagram";
  const guardadas = new Set(e.vueltas.map((x) => x.n)); const pasos = [...v.pasos].reverse(); const ocupado = v.trabajando || e.estado === "armando"; const enPunto = haycorte && aqui;
  const mandar = async () => { const x = texto.trim(); if (!haycorte) { await alPedir(x); return; } if (!x) return; await alAnotar({ texto: x, en: enPunto ? Math.round(t * 10) / 10 : null, red: soloRed ? red : null }); setTexto(""); };
  const enviar = () => void mandar().catch((y) => avisar(y.message, { tipo: "mal" }));
  return (
    <div className="cinta">
      <div className="ranura" data-vivo={ocupado || undefined}><i /><span>{e.estado === "juntando" ? "Preparando tus clips" : ocupado ? "Claude está en tu video" : e.estado === "aprobada" ? "Video aprobado" : e.estado === "por_aprobar" ? "Listo para que lo veas" : haycorte ? "Claude espera tus notas" : "Claude todavía no empieza"}</span>{alRepetir && <button type="button" className="rebobinar" onClick={alRepetir}>{v.repitiendo ? "Ir al final" : <><RotateCcw size={13} />Repetir</>}</button>}</div>
      <div className="papel-caja">{falta && !ocupado && <Despertar id={e.id} />}<ol className="papel" aria-label="Lo que ha hecho Claude" aria-live="polite">
        <AnimatePresence initial={false}>{pasos.map((p) => <Renglon key={p.id} p={p} ir={ir} ver={setGrande} volver={guardadas.has(p.id) && !ocupado ? async () => { v.poner(await api(`/ediciones/${e.id}/volver`, { n: p.id })); avisar("Volvió a como estaba."); } : undefined} />)}</AnimatePresence>
        <li className="renglon pedido">{espera && <p className="hizo !text-humo">{e.estado === "juntando" ? "Mido cada clip y anoto lo que dices en él." : "Aquí sale, renglón por renglón, lo que Claude va haciendo."}</p>}{e.pedido && <><span>Tu pedido</span><p>{e.pedido}</p></>}</li>
      </ol></div>
      {!ocupado && !falta && abiertas.length > 0 && <Boton tipo="fuerte" className="w-full" espera="Avisándole…" alHacer={() => alPedir()}>Que Claude haga {abiertas.length === 1 ? "el cambio" : `los ${abiertas.length} cambios`}</Boton>}
      <form className="apunta" onSubmit={(x) => { x.preventDefault(); enviar(); }}>
        <AreaCreciente valor={texto} cambiar={setTexto} alEnviar={haycorte ? enviar : undefined} maxLength={haycorte ? 600 : 2000} min={haycorte ? 1 : 2} aria-label={haycorte ? "Qué quieres cambiar" : "Qué quieres que haga"} placeholder={haycorte ? "Pausa donde quieras y escribe qué cambiar" : "Edítalo con mi estilo. Que se vea la pantalla cuando la nombro."} className="px-1 text-[15px] leading-[1.45]" />
        <div className="flex flex-wrap items-center gap-1.5">{haycorte ? <><button type="button" className="punto-nota" aria-pressed={aqui} onClick={() => setAqui(!aqui)}>{aqui ? `en ${segundos(Math.round(t * 10) / 10)}` : "todo el video"}</button><button type="button" className="punto-nota" aria-pressed={soloRed} onClick={() => setSoloRed(!soloRed)}>{soloRed ? `solo ${nombre}` : "las dos redes"}</button></> : <span className="menor !text-[13px]">{plural(e.clips.length, "clip", "clips")}</span>}
          {haycorte ? <button type="submit" className="redondo chico fuerte ml-auto" aria-label="Dejar la nota" disabled={!texto.trim()}><ArrowUp size={17} /></button> : <Boton tipo="fuerte chico" className="ml-auto" disabled={ocupado || !e.clips.length} alHacer={mandar}>Que lo edite</Boton>}</div>
      </form>
      {grande && <Ventana titulo="Lo que miró Claude" ancho={1100} alCerrar={() => setGrande("")}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={medio(grande)} alt="Cuadros del video con su segundo" className="w-full rounded-[14px]" /></Ventana>}
    </div>
  );
}
