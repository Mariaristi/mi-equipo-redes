"use client";
// La claqueta: cómo va el video, en qué se diferencia cada red y por qué. Aquí se aprueba.
import { motion } from "motion/react";
import { ArrowUpRight, Check, CircleAlert, TriangleAlert } from "lucide-react";
import { useState, type ReactNode } from "react";
import SlideCommit from "@/components/SlideCommit";
import { cuentas, type CambioRed, type Linea, type RedVideo, type Version } from "../edicion/linea";
import { revisar } from "../edicion/operaciones";
import { ETAPAS } from "../edicion/tipos";
import { usePanel } from "../estado";
import { useAncho, AreaCreciente, Boton, LogoRed } from "../ui";
import { arroba, cx, decimal, plural, quieto, segundos } from "../util";
import type { EnVivo } from "./useEdicion";

const RED: Record<RedVideo, string> = { instagram: "Instagram", tiktok: "TikTok" }; const REDES: RedVideo[] = ["instagram", "tiktok"];
const MODO: Record<string, string> = { palabra: "de a una palabra", tres: "de a tres palabras", frase: "la frase entera", no: "sin subtítulos" };

/** De dónde sale una razón. Si no se puede comprobar, se dice que es criterio. */
function Fuente({ c, red }: { c: CambioRed; red: RedVideo }) {
  const { d } = usePanel(); const r = c.de === "referente" ? d.referencias.find((x) => x.id === c.id) : null; const de = (() => { try { return new URL(c.enlace || "").hostname.replace(/^www\./, ""); } catch { return ""; } })();
  if (c.de === "referente") return r ? <a href={`#/referentes/${r.id}`}>Así lo hace {arroba(r.autor, r.red)}</a> : <span>De uno de tus referentes</span>;
  if (c.de === "regla") return de ? <a href={c.enlace} target="_blank" rel="noreferrer">{de.includes("buffer") ? "Lo explica Buffer" : `Lo dice ${RED[red]}`}<ArrowUpRight size={13} /></a> : <span>Regla de {RED[red]}</span>;
  if (c.de === "numeros") return <a href="#/estadisticas">Sale de tus números</a>; if (c.de === "tema") return <a href="#/radar">Tema del momento</a>; return <span>Criterio de edición, según tu archivo</span>;
}

function Publicacion({ v, red, version }: { v: EnVivo; red: RedVideo; version: Version }) {
  const { api, avisar, medio } = usePanel(); const e = v.e!; const [t, setT] = useState<string | null>(null); const s = e.salidas[red]; const igual = t === null || t === version.descripcion;
  return (
    <div className="grid grid-cols-[74px_minmax(0,1fr)] gap-3.5">
      <span className="marco-9-16 !rounded-[10px]" style={{ containerType: "inline-size" }}>{s?.portada ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={medio(s.portada)} alt={`Portada para ${RED[red]}`} /> : <span className="absolute inset-0 grid content-center gap-1 bg-petalo px-1.5 text-center"><span className="gancho text-[14cqw] text-[#7a1c38]">{version.portada?.texto || "Portada"}</span></span>}</span>
      <div className="min-w-0"><AreaCreciente valor={t ?? version.descripcion} cambiar={setT} maxLength={2200} aria-label={`Descripción para ${RED[red]}`} placeholder="Claude escribe la descripción al adaptar el video" className="text-[14.5px] leading-[1.45]" />{version.etiquetas.length > 0 && <p className="mt-1.5 text-[13px] leading-snug text-rosa-fuerte">{version.etiquetas.map((x) => `#${x}`).join(" ")}</p>}{!igual && <div className="mt-2 flex gap-1.5"><Boton tipo="fuerte chico" alHacer={async () => { v.poner(await api(`/ediciones/${e.id}/tocar`, { que: "adaptar_red", red, descripcion: t })); setT(null); avisar("Guardada. No hace falta armar el video otra vez."); }}>Guardar</Boton><button type="button" className="boton quieto chico" onClick={() => setT(null)}>Dejarla como estaba</button></div>}</div>
    </div>
  );
}
const Parte = ({ titulo, children }: { titulo: ReactNode; children: ReactNode }) => <section className="parte-claqueta"><h3>{titulo}</h3>{children}</section>;

export function Claqueta({ v, red, cambiarRed, lineas, versiones, ir }: { versiones: Record<RedVideo, Version>; v: EnVivo; red: RedVideo; cambiarRed: (r: RedVideo) => void; lineas: Record<RedVideo, Linea>; ir: (t: number) => void }) {
  const { api, avisar, recargar, abrirPieza } = usePanel(); const [pie, anchoPie] = useAncho<HTMLDivElement>(); // el deslizador pide su ancho en píxeles
  const e = v.e!; const version = versiones[red]; const c = { instagram: cuentas(lineas.instagram), tiktok: cuentas(lineas.tiktok) }; const hay = c[red].planos > 0 && !v.repitiendo; const hayAlgo = c.instagram.planos > 0; const abiertas = e.apuntes.filter((a) => a.estado === "abierto");
  const puntos = hay ? revisar({ plan: e.plan, versiones: e.versiones, clips: e.clips }, red) : []; const ojo = puntos.filter((p) => p.nivel !== "bien"); const alDia = REDES.every((r) => e.salidas[r]?.rev === e.rev); const abre = (r: RedVideo) => lineas[r].textos[0]?.texto || "sin título"; const cerrada = e.estado === "aprobada";
  const filas: [string, (r: RedVideo) => string][] = [["Dura", (r) => `${decimal(c[r].dura)} s`], ["Cambia de plano", (r) => (c[r].planos > 1 ? `cada ${decimal(c[r].ritmo)} s` : "no")], ["Abre con", abre], ["Subtítulos", (r) => MODO[lineas[r].subtitulos.modo]]];
  return (
    <div className="claqueta" data-cerrada={cerrada || undefined}>
      <motion.div className="palo" aria-hidden="true" initial={false} animate={{ rotate: cerrada ? 0 : -5.5 }} transition={quieto() ? { duration: 0 } : cerrada ? { type: "spring", duration: 0.38, bounce: 0.34 } : { duration: 0.4 }} /><div className="palo fijo" aria-hidden="true" />
      <div className="hoja-claqueta">
        <dl className="ficha-rodaje"><div><dt>Etapa</dt><dd>{v.etapa ? `${ETAPAS[v.etapa - 1][1]}, ${v.etapa} de ${ETAPAS.length}` : "Por empezar"}</dd></div><div><dt>Planos</dt><dd>{c[red].planos || "—"}</dd></div><div><dt>Textos</dt><dd>{c[red].textos || "—"}</dd></div></dl>
        <table className="dos-redes"><caption className="sr-only">En qué se diferencia cada versión</caption><thead><tr><td />{REDES.map((r) => <th key={r} scope="col"><button type="button" aria-pressed={red === r} onClick={() => cambiarRed(r)}><LogoRed red={r} tam={14} />{RED[r]}</button></th>)}</tr></thead>
          <tbody>{filas.map(([n, f]) => { const distinto = hayAlgo && f("instagram") !== f("tiktok"); return <tr key={n}><th scope="row">{n}</th>{REDES.map((r) => <td key={r} className={cx(red === r && "activa", distinto && "distinta")}>{hayAlgo ? <span title={f(r)}>{f(r)}</span> : "—"}</td>)}</tr>; })}</tbody></table>
        {version.cambios.length > 0 && <Parte titulo={`Por qué así en ${RED[red]}`}><ul className="razones">{version.cambios.map((x, i) => <li key={i}><b>{x.que}</b><p>{x.porque}</p><Fuente c={x} red={red} /></li>)}</ul></Parte>}
        {(version.descripcion || version.portada) && <Parte titulo="Con esto sale"><Publicacion key={red} v={v} red={red} version={version} /></Parte>}
        {e.apuntes.length > 0 && <Parte titulo={abiertas.length ? `Tus notas, ${abiertas.length} sin hacer` : "Tus notas"}><ul className="tus-notas">{[...e.apuntes].reverse().map((n) => <li key={n.id} className={cx(n.estado === "hecho" && "hecha")}>{n.en === null ? <span className="seg">todo</span> : <button type="button" className="seg" onClick={() => { if (n.red) cambiarRed(n.red); ir(n.en!); }}>{segundos(n.en)}</button>}<div className="min-w-0 flex-1"><p>{n.texto}{n.red && <small> Solo en {RED[n.red]}.</small>}</p>{n.respuesta && <p className="voz-claude !mt-1 !text-[15px]">{n.respuesta}</p>}</div>{n.estado === "abierto" && <Boton tipo="deshacer" espera="…" aria-label="Quitar esta nota" alHacer={async () => { v.poner(await api(`/ediciones/${e.id}/notas/${n.id}`, { borrar: true })); }}>quitar</Boton>}</li>)}</ul></Parte>}
        {hay && <Parte titulo={ojo.length ? `Para mirar en ${RED[red]}` : `Todo en orden en ${RED[red]}`}><ul className="revision-ed">{(ojo.length ? ojo : puntos.slice(0, 3)).map((p, i) => <li key={i} data-nivel={p.nivel}>{p.nivel === "bien" ? <Check size={15} /> : p.nivel === "aviso" ? <CircleAlert size={15} /> : <TriangleAlert size={15} />}<span>{p.que}{p.en !== undefined && <> <button type="button" className="liga text-[13px]" onClick={() => ir(p.en!)}>{segundos(Math.round(p.en * 10) / 10)}</button></>}</span></li>)}</ul></Parte>}
      </div>
      <footer className="cierre-claqueta">
        {cerrada ? <div><p className="t-4">Aprobado. Falta tu último clic.</p><p className="menor mb-3">Quedó como publicación de cada red. Nada sale hasta que tú lo confirmes.</p><div className="flex gap-2">{REDES.map((r) => e.salidas[r]?.pieza && <button key={r} type="button" className="boton chico flex-1" aria-label={`Abrir la publicación de ${RED[r]}`} onClick={() => abrirPieza(e.salidas[r]!.pieza!)}><LogoRed red={r} tam={14} />{RED[r]}</button>)}</div></div>
          : e.estado === "armando" ? <div role="status"><p className="t-4">{e.avance || "Armando los dos videos"}</p><p className="menor">Puedes salir de aquí. Te aviso cuando estén.</p></div>
          : v.repitiendo ? <p className="menor">Es una repetición: así fue quedando. Al final sigue como estaba.</p>
          : !hayAlgo ? <p className="menor">Cuando haya un corte, desde aquí lo apruebas.</p>
          : !alDia ? <div><Boton tipo="fuerte" className="w-full" espera="Un momento…" disabled={v.trabajando} alHacer={async () => { await api(`/ediciones/${e.id}/armar`, {}); await recargar(); }}>{e.salidas.instagram || e.salidas.tiktok ? "Armarlos otra vez, con los cambios" : "Armar los dos videos"}</Boton><p className="menor mt-2">{v.trabajando ? "Claude sigue trabajando. Al terminar, los arma por su cuenta." : e.error || "Toma alrededor de un minuto."}</p></div>
          : <div ref={pie} className="grid justify-items-center gap-2"><SlideCommit width={Math.min(anchoPie || 280, 380)} label="Desliza para aprobar" doneLabel="Aprobado" errorLabel="No quedó. Prueba otra vez" height={52} trackColor="#f6eae9" handleColor="#5b1227" successColor="#2f6044" dangerColor="#bf3a1f" onConfirm={async () => { const x = await api(`/ediciones/${e.id}/aprobar`, {}); setTimeout(() => { v.poner(x); void recargar(); }, 700); }} onError={(x) => avisar((x as Error).message, { tipo: "mal" })} /><p className="menor text-center">{abiertas.length ? `Tienes ${plural(abiertas.length, "nota", "notas")} sin hacer.` : "Aprobar no publica: falta tu último clic."}</p></div>}
      </footer>
    </div>
  );
}
