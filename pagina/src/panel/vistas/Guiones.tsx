"use client";
// Guionista: tocas una línea y la dices a tu manera. Al lado, el pedazo de video que muestra cómo editar cada toma.
import { Archive, Copy, GalleryHorizontalEnd, Play, Plus, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ensayo } from "../Ensayo";
import { usePanel } from "../estado";
import { portadaDe, Reproductor, Ritmo } from "../Reproductor";
import { Teleprompter } from "../Teleprompter";
import type { Guion, Toma } from "../tipos";
import { AreaCreciente, Boton, Cabecera, Campo, Cara, Estado, Marca, Opciones, Portada, Vacio, Ventana } from "../ui";
import { cx, deCampo, enLista, ESTADO_GUION, fecha, hora, paraCampo, plural, RED, segundos } from "../util";
import { ganchoDe } from "./Inicio";

const ETAPAS: [string, string][] = [["listo", "Por grabar"], ["grabado", "Grabado"], ["editado", "Editado"], ["publicado", "Publicado"]];
const firmaToma = (t: Toma) => JSON.stringify([t.dices, t.pantalla, t.texto, t.editar, t.desde, t.hasta]);
export const textoCompleto = (g: Guion) => [g.ganchos[g.gancho]?.texto, ...g.tomas.map((t) => t.dices || (t.texto ? `[En pantalla: ${t.texto}]` : ""))].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join("\n\n");
const lectura = (g: Guion) => Math.round(g.tomas.reduce((a, t) => a + (t.dices ? t.dices.trim().split(/\s+/).length : 0), 0) / 2.6);

export function PedirGuion({ alCerrar, referencia = "" }: { alCerrar: () => void; referencia?: string }) {
  const { d, pedir, avisar } = usePanel(); const [tema, setTema] = useState(""); const [formato, setFormato] = useState("Que lo elija Tomás"); const [ref, setRef] = useState(referencia);
  return (
    <Ventana titulo="Pedir un guion" ancho={540} alCerrar={alCerrar}>
      <div className="grid gap-5">
        <Campo nombre="¿De qué es?"><textarea autoFocus className="entrada" rows={3} placeholder="Conecté Claude con mi calendario y me arma el día" value={tema} onChange={(e) => setTema(e.target.value)} /></Campo>
        <Campo nombre="Formato"><select className="entrada" value={formato} onChange={(e) => setFormato(e.target.value)}>{["Que lo elija Tomás", "A cámara con pantalla partida", "Tutorial en pantalla", "Un plano quieto con texto", "Antes y después", "Lista con número"].map((x) => <option key={x}>{x}</option>)}</select></Campo>
        <Campo nombre="Que se parezca a"><select className="entrada" value={ref} onChange={(e) => setRef(e.target.value)}><option value="">La que mejor encaje</option>{d.referencias.filter((r) => r.desglose.length).map((r) => <option key={r.id} value={r.id}>{r.titulo}</option>)}</select></Campo>
        <div className="flex justify-end"><Boton tipo="fuerte" alHacer={async () => { if (!tema.trim()) { avisar("Cuéntame de qué es.", { tipo: "mal" }); return; } await pedir("guion", `Escribe un guion sobre: ${tema.trim()}.${formato.startsWith("Que") ? "" : ` Formato: ${formato}.`}${ref ? ` Usa la estructura de la referencia ${ref}.` : ""}`, { titulo: `Guion: ${tema.trim()}` }); alCerrar(); }}>Pedirlo</Boton></div>
      </div>
    </Ventana>
  );
}

function Linea({ g, i, activa, alElegir, alGuardar, alReferencia, refActiva }: { g: Guion; i: number; activa: boolean; alElegir: () => void; alGuardar: (t: Partial<Toma>) => Promise<void>; alReferencia: (k: number) => void; refActiva: number }) {
  const { d, medio } = usePanel(); const t = g.tomas[i]; const [b, setB] = useState(t); const [base, setBase] = useState(firmaToma(t));
  if (firmaToma(t) !== base) { setBase(firmaToma(t)); if (firmaToma(b) === base) setB(t); }
  const sucio = firmaToma(b) !== base; const guardar = () => { if (sucio) void alGuardar({ dices: b.dices, pantalla: b.pantalla, texto: b.texto, editar: b.editar, desde: Number(b.desde) || 0, hasta: Number(b.hasta) || 0 }); };
  const muda = !t.dices; const campo = (k: "dices" | "pantalla" | "texto" | "editar") => (v: string) => setB({ ...b, [k]: v });
  const Detalle = (nombre: string, k: "pantalla" | "texto" | "editar" | "dices", vacio: string) => <label className="grid grid-cols-[92px_minmax(0,1fr)] items-start gap-2 max-sm:grid-cols-1 max-sm:gap-0"><span className="pt-[3px] text-[13px] font-semibold text-[#7a3b57]">{nombre}</span><AreaCreciente valor={b[k]} cambiar={campo(k)} onBlur={guardar} placeholder={vacio} aria-label={`${nombre}, toma ${i + 1}`} className="rounded-lg text-[14.5px] leading-[1.5] focus-visible:outline-none" /></label>;
  return (
    <li id={`toma-${i}`} className={cx("flex gap-4 rounded-[26px] py-4 pl-4 pr-5 transition-colors duration-200 max-sm:gap-3 max-sm:pl-3", activa ? "bg-rubor" : "hover:bg-[rgba(252,228,238,.4)]")} onFocusCapture={alElegir} onClick={alElegir}>
      <button type="button" aria-pressed={activa} aria-label={`Toma ${i + 1}, del segundo ${t.desde} al ${t.hasta}. Ver cómo se edita`} className={cx("grid h-[52px] w-[46px] flex-none content-center justify-items-center rounded-[16px] border-0 leading-none transition-colors", activa ? "bg-noche text-white" : "bg-petalo text-[#8d1c4c]")}><strong className="text-[17px] font-semibold">{i + 1}</strong><span className="mt-1 text-[11.5px] font-medium tabular-nums opacity-80">{segundos(t.desde)}</span></button>
      <div className="min-w-0 flex-1">
        <AreaCreciente valor={muda ? b.texto : b.dices} cambiar={campo(muda ? "texto" : "dices")} onBlur={guardar} placeholder={muda ? "Esta toma va sin voz ni texto" : "¿Qué dices aquí?"} aria-label={muda ? `Texto en pantalla de la toma ${i + 1}` : `Lo que dices en la toma ${i + 1}`} className="rounded-lg text-[clamp(18px,1.45vw,21px)] font-medium leading-[1.36] tracking-[-.012em] focus-visible:outline-none" />
        {muda && <span className="menor">Texto en pantalla, sin voz</span>}
        {activa ? (
          <div className="mt-3 grid gap-2.5 [animation:aparecer_.3s_both]">
            {Detalle("Se ve", "pantalla", "Qué muestra la cámara")}{!muda && Detalle("Texto", "texto", "Nada en pantalla")}{muda && Detalle("Voz", "dices", "Escribe aquí si quieres decir algo")}{Detalle("Edición", "editar", "Cómo se corta y qué efecto lleva")}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {t.refs.map((x, k) => { const r = d.referencias.find((y) => y.id === x.id); if (!r) return null; const f = portadaDe(r, medio); return <button key={k} type="button" aria-pressed={refActiva === k} onClick={(e) => { e.stopPropagation(); alReferencia(k); }} className="chip !min-h-9 max-w-full !gap-2 !py-1 !pl-1.5 !text-[13px]">{f ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f} alt="" className="h-7 w-5 rounded-[6px] object-cover" /> : <Play size={13} />}<span className="truncate">{x.que}</span></button>; })}
              <span className="ml-auto flex items-center gap-1.5 text-[13px] text-humo">Del<input type="number" min={0} step={0.1} value={b.desde} aria-label="Empieza en el segundo" onChange={(e) => setB({ ...b, desde: e.target.value as unknown as number })} onBlur={guardar} className="w-[58px] rounded-xl border border-linea bg-white px-2 py-1 text-center text-tinta" />al<input type="number" min={0} step={0.1} value={b.hasta} aria-label="Termina en el segundo" onChange={(e) => setB({ ...b, hasta: e.target.value as unknown as number })} onBlur={guardar} className="w-[58px] rounded-xl border border-linea bg-white px-2 py-1 text-center text-tinta" />s</span>
            </div>
          </div>
        ) : <p className="menor mt-1 line-clamp-1">{t.pantalla}</p>}
      </div>
    </li>
  );
}

function Vista({ g, toma, r, alTiempo, tiempo }: { g: Guion; toma: number; r: number; tiempo: number; alTiempo: (s: number) => void }) {
  const { d } = usePanel(); const t = g.tomas[toma] || g.tomas[0]; const x = t?.refs[r] || t?.refs[0]; const ref = x && d.referencias.find((y) => y.id === x.id); const [ver, setVer] = useState<"ref" | "mio">("ref"); const cual = ref ? ver : "mio";
  return (
    <div>
      {ref && <div className="mb-3"><Opciones nombre="Qué ver" valor={cual} lista={[["ref", "Referencia"], ["mio", "Tu ensayo"]]} cambiar={(v) => setVer(v as "ref" | "mio")} chico /></div>}
      <div className="rounded-[32px] bg-white p-2 shadow-[var(--sombra-alta)]">{cual === "ref" ? <Reproductor key={`${ref!.id}-${x!.desde}`} r={ref} desde={x!.desde} hasta={x!.hasta} className="!rounded-[26px]" /> : <Ensayo g={g} tiempo={tiempo} alTiempo={alTiempo} className="!rounded-[26px]" />}</div>
      {cual === "ref" && x ? <p className="mt-3 text-[14.5px] leading-snug"><strong className="font-semibold">Fíjate en esto:</strong> {x.que} <a className="menor whitespace-nowrap underline underline-offset-4" href={`#/referentes/${ref!.id}`}>{ref!.autor || ref!.titulo}</a>{x.hasta > x.desde && ref!.archivo && <span className="menor">, del {segundos(x.desde)} al {segundos(x.hasta)}</span>}</p> : <p className="menor mt-3">{g.video ? "Tu video con los subtítulos del guion encima." : "Así corre a su ritmo, con los subtítulos puestos. Cuando subas tu video, lo ves encima."}</p>}
    </div>
  );
}

function Detalle({ g }: { g: Guion }) {
  const { api, recargar, avisar, copiar, pedir, ir, ruta } = usePanel(); const [toma, setToma] = useState(0); const [r, setR] = useState(0); const [tiempo, setTiempo] = useState(0); const [lee, setLee] = useState(ruta.q.get("ver") === "teleprompter"); const [pedido, setPedido] = useState(""); const [desc, setDesc] = useState<string | null>(null);
  const ultimas = useRef(g.tomas); useEffect(() => { ultimas.current = g.tomas; }, [g.tomas]); const n = g.tomas.length; const actual = Math.min(toma, Math.max(0, n - 1)); const lee_ = lectura(g);
  const guardar = useCallback(async (cambios: Record<string, unknown>) => { try { await api("/guiones", { id: g.id, ...cambios }); await recargar(); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } }, [api, avisar, g.id, recargar]);
  const guardarToma = async (i: number, c: Partial<Toma>) => { const antes = ultimas.current[i]; const tomas = ultimas.current.map((x, k) => (k === i ? { ...x, ...c } : x)); ultimas.current = tomas; await guardar({ tomas }); avisar(c.dices !== undefined && c.dices !== antes.dices ? "Guardado. Tomás toma nota de cómo lo dices tú." : "Guardado."); };
  const elegir = (i: number, mover?: boolean) => { if (i !== actual) { setToma(i); setR(0); setTiempo(g.tomas[i]?.desde || 0); } if (mover) document.getElementById(`toma-${i}`)?.scrollIntoView({ block: "center", behavior: "smooth" }); };
  const texto = desc ?? g.descripcion;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_292px] items-start gap-6 max-lg:grid-cols-1">
      <article className="tarjeta lisa p-7 max-sm:p-4">
        <a href="#/guiones" className="menor mb-3 hidden no-underline hover:underline max-md:inline-block">Todos los guiones</a>
        <h2 className="t-2">{g.titulo}</h2>
        <div className="mt-4 flex flex-wrap items-center gap-2"><Marca tono="rosa">{g.formato || "Video"}</Marca><Marca>{enLista(g.redes.map((x) => RED[x]))}</Marca><span className="menor">{lee_ > 2 ? `Se lee en unos ${lee_} segundos` : "Va sin voz: todo está en pantalla"}{g.duracion ? `${lee_ > 2 ? " y el video dura" : ". Dura"} ${g.duracion}${lee_ > 2 ? "" : " segundos"}` : ""}</span></div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="boton fuerte" onClick={() => setLee(true)}><Play size={15} fill="currentColor" />Teleprompter</button>
          <button type="button" className="boton" onClick={() => void copiar(textoCompleto(g), "Guion copiado.")}><Copy size={16} />Copiar</button>
          <a className="boton" href={`#/carruseles/guion-${g.id}`}><GalleryHorizontalEnd size={16} />Hacer carrusel</a>
          <a className="boton" href={`#/edicion/${g.id}`}><Upload size={16} />{g.video ? "Ver el corte" : "Subir el video"}</a>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[22px] bg-rubor px-4 py-3">
          <Opciones nombre="En qué va" valor={g.estado} lista={ETAPAS} cambiar={(estado) => void guardar({ estado })} chico />
          <label className="ml-auto flex items-center gap-2 text-[14px] font-semibold max-sm:ml-0">Sale<input type="datetime-local" value={paraCampo(g.fecha)} onChange={(e) => void guardar({ fecha: deCampo(e.target.value) })} className="rounded-full border border-linea bg-white px-3 py-1.5 text-[14px] font-medium" /></label>
        </div>
        {g.avisos.length > 0 && <div className="nota mt-4"><strong className="font-semibold">Antes de grabar</strong><ul className="mt-1 grid list-disc gap-1 pl-5">{g.avisos.map((a) => <li key={a}>{a}</li>)}</ul></div>}

        <fieldset className="mt-8 border-0 p-0"><legend className="t-3 mb-3">Elige cómo empieza</legend>
          <div className="grid gap-2">{g.ganchos.map((x, i) => <label key={i} className={cx("flex cursor-pointer items-start gap-3.5 rounded-[22px] border px-4 py-3.5 transition-colors has-focus-visible:outline-2", i === g.gancho ? "border-transparent bg-crema" : "border-linea hover:bg-rubor")}>
            <input type="radio" name={`gancho-${g.id}`} checked={i === g.gancho} onChange={() => void guardar({ gancho: i })} className="mt-2 size-[18px] flex-none accent-[#1e1219]" /><span className="min-w-0"><span className="gancho block text-[22px] !leading-[1.14]">{x.texto}</span><span className="menor mt-1 block">{x.porque}</span></span></label>)}</div>
          <a href={`#/ganchos/${g.id}`} className="liga mt-3 inline-block text-[14px]">Probarlos los tres en video</a>
        </fieldset>

        <h3 className="t-3 mb-1 mt-9">Toca una línea y dila a tu manera</h3><p className="menor mb-4">Se guarda sola. Cada cambio le enseña a Tomás cómo hablas.</p>
        <Ritmo tramos={g.tomas.map((t) => ({ desde: t.desde, hasta: t.hasta, nombre: t.dices || t.texto || t.pantalla }))} activo={actual} alElegir={(i) => elegir(i, true)} />
        <ol className="-mx-2 mt-3 grid gap-1">{g.tomas.map((_, i) => <Linea key={i} g={g} i={i} activa={i === actual} refActiva={r} alElegir={() => elegir(i)} alGuardar={(c) => guardarToma(i, c)} alReferencia={setR} />)}</ol>

        <form className="mt-6 flex items-center gap-2 rounded-full border border-linea-2 bg-white p-1.5 pl-3" style={{ borderColor: "var(--linea-2)" }} onSubmit={async (e) => { e.preventDefault(); const x = pedido.trim(); if (!x) return; await pedir("guion", `Cambia el guion ${g.id} ("${g.titulo}"): ${x}. Actualízalo con guardar_guion usando el mismo id y conserva lo que no mencioné.`, { titulo: `Cambiar "${g.titulo}": ${x}`, datos: { guion_id: g.id } }).then(() => setPedido("")).catch((x2) => avisar(x2.message, { tipo: "mal" })); }}>
          <Cara id="tomas" tam={32} /><input value={pedido} onChange={(e) => setPedido(e.target.value)} aria-label="Pedirle un cambio a Tomás" placeholder="Pídele un cambio a Tomás: más corto, con un ejemplo de WhatsApp" className="min-w-0 flex-1 bg-transparent py-1.5 outline-none placeholder:text-[#8f7a86]" /><button type="submit" className="boton chico fuerte" disabled={!pedido.trim()}>Pedir</button>
        </form>

        <section className="mt-10"><div className="mb-3 flex items-center justify-between"><h3 className="t-3">Descripción</h3><button type="button" className="boton chico quieto" onClick={() => void copiar(texto, "Descripción copiada.")}><Copy size={15} />Copiar</button></div>
          <AreaCreciente valor={texto} cambiar={setDesc} aria-label="Descripción del video" min={3} className="entrada" />{desc !== null && desc !== g.descripcion && <div className="mt-3"><Boton tipo="fuerte chico" alHacer={async () => { await guardar({ descripcion: desc }); setDesc(null); avisar("Descripción guardada."); }}>Guardar</Boton></div>}</section>
        {g.porque && <section className="mt-9 flex gap-3 rounded-[22px] bg-rubor p-4"><Cara id="tomas" tam={34} /><p className="text-[14.5px] leading-snug"><strong className="font-semibold">Por qué este guion:</strong> {g.porque}</p></section>}
        {g.fuentes.length > 0 && <section className="mt-8"><h3 className="t-3 mb-2">De dónde salen los datos</h3><ul>{g.fuentes.map((f) => <li key={f.titulo} className="flex justify-between gap-4 border-t border-linea py-2.5 text-[14.5px] first:border-0">{f.url ? <a href={f.url} target="_blank" rel="noopener noreferrer" className="min-w-0 underline underline-offset-4">{f.titulo}</a> : <span>{f.titulo}</span>}<span className="menor flex-none">{f.fecha}</span></li>)}</ul></section>}
        <div className="mt-8"><Boton tipo="quieto chico" icono={<Archive size={15} />} className="-ml-3 text-humo" confirmar={{ titulo: "¿Archivar este guion?", detalle: "Sale de tus listas. No se borra nada de lo que ya publicaste.", si: "Archivar" }} alHacer={async () => { await api("/guiones", { id: g.id, estado: "archivado" }); ir("#/guiones"); await recargar(); avisar("Archivado."); }}>Archivar este guion</Boton></div>
      </article>
      <aside className="sticky top-6 max-lg:static max-lg:mx-auto max-lg:w-full max-lg:max-w-[320px] max-lg:[order:-1]"><Vista g={g} toma={actual} r={r} tiempo={tiempo} alTiempo={(s) => { setTiempo(s); const i = g.tomas.findIndex((t) => s >= t.desde && s < t.hasta); if (i >= 0 && i !== actual) { setToma(i); setR(0); } }} /></aside>
      {lee && <Teleprompter g={g} alCerrar={() => { setLee(false); if (ruta.q.get("ver")) history.replaceState(null, "", `#/guiones/${g.id}`); }} />}
    </div>
  );
}

function Tarjeta({ g, activa }: { g: Guion; activa: boolean }) {
  const { medio } = usePanel();
  return <li className="flex-none max-xl:w-[236px] max-md:w-full"><a href={`#/guiones/${g.id}`} aria-current={activa ? "true" : undefined} className={cx("flex h-full gap-3 rounded-[22px] p-2.5 no-underline transition-colors", activa ? "bg-white shadow-[var(--sombra)]" : "hover:bg-white/60 max-md:bg-white/70")}>
    <Portada className="!w-[42px] flex-none !rounded-[11px]" imagen={g.portada ? medio(g.portada) : undefined} texto={ganchoDe(g)} tono={g.id - 1} sinTexto />
    <span className="min-w-0 py-0.5"><strong className="line-clamp-2 text-[14.5px] font-semibold leading-[1.25]">{g.titulo}</strong><span className="menor mt-1 block !text-[12.5px]">{g.fecha ? `${fecha(g.fecha)}, ${hora(g.fecha)}` : "Sin fecha"}</span><span className="menor block !text-[12.5px]">{ESTADO_GUION[g.estado]}</span></span></a></li>;
}
export function Guiones() {
  const { d, ruta, api, recargar, abrirIdea } = usePanel(); const [nuevo, setNuevo] = useState(false);
  const vivos = useMemo(() => d.guiones.filter((g) => !["publicado", "archivado"].includes(g.estado)).sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9")), [d.guiones]); const hechos = d.guiones.filter((g) => g.estado === "publicado");
  const pide = ruta.id ? d.guiones.find((g) => g.id === Number(ruta.id)) : undefined; const g = pide || (ruta.id ? undefined : vivos[0]); const encargos = d.estado.encargos.filter((e) => e.agente === "tomas" && ["pendiente", "en_curso"].includes(e.estado));
  return (
    <>
      <Cabecera titulo={<>Tus <b>guiones</b></>} sub={vivos.length ? `${plural(vivos.length, "guion por grabar", "guiones por grabar")}. Cada toma trae al lado el video que muestra cómo editarla.` : "Pide uno y llega con tres primeras frases, las tomas y cómo se edita cada una."}><button type="button" className="boton fuerte" onClick={() => setNuevo(true)}><Plus size={17} />Pedir un guion</button></Cabecera>
      {encargos.length > 0 && <a href="#/oficina/tomas" className="mb-4 flex w-fit items-center gap-3 rounded-full bg-white/80 py-1.5 pl-1.5 pr-4 text-[14px] font-medium no-underline"><Cara id="tomas" tam={30} />{encargos[0].estado === "en_curso" ? "Tomás está escribiendo" : "Tomás tiene en cola"}: {encargos[0].titulo}</a>}
      {!d.guiones.length ? <Vacio sala="guiones" titulo="Todavía no hay guiones" detalle="Cuéntale la idea a Tomás como se la dirías a alguien. Él la convierte en guion y tú decides si se graba."><button type="button" className="boton fuerte" onClick={() => setNuevo(true)}>Pedir mi primer guion</button><Boton alHacer={async () => { if (!d.ajustes.ideas) { await api("/ajustes", { ideas: true }); await recargar(); } abrirIdea({ texto: "" }); }}>No se me ocurre nada</Boton></Vacio> : (
        <div className="grid grid-cols-[232px_minmax(0,1fr)] items-start gap-6 max-xl:grid-cols-1 max-xl:gap-4">
          <aside className={cx("sticky top-6 max-xl:static", ruta.id && "max-md:hidden")}><ul className="grid gap-1 max-xl:flex max-xl:overflow-x-auto max-xl:pb-2 max-md:grid">{vivos.map((x) => <Tarjeta key={x.id} g={x} activa={x.id === g?.id} />)}</ul>{hechos.length > 0 && <><h2 className="menor mb-2 mt-5 px-2.5 max-xl:mt-2">Publicados</h2><ul className="grid gap-1 max-xl:flex max-xl:overflow-x-auto max-md:grid">{hechos.map((x) => <Tarjeta key={x.id} g={x} activa={x.id === g?.id} />)}</ul></>}</aside>
          <div className={cx("min-w-0", !ruta.id && "max-md:hidden")}>{g ? <Detalle key={g.id} g={g} /> : <Vacio titulo={ruta.id ? "Ese guion ya no está" : "Todo grabado"} detalle={ruta.id ? "Puede que lo hayas archivado." : "Pide el siguiente cuando quieras."}><a className="boton" href="#/guiones">Ver los demás</a></Vacio>}</div>
        </div>
      )}
      {nuevo && <PedirGuion alCerrar={() => setNuevo(false)} />}
    </>
  );
}
export { Estado };
