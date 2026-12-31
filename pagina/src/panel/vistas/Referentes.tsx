"use client";
// Estilos: los videos que te gustan, desarmados toma por toma, y las cuentas que sigues de cerca.
import { ExternalLink, Play, Plus, Trash2, Upload, X } from "lucide-react";
import { useState } from "react";
import { usePanel } from "../estado";
import { portadaDe, Reproductor, Ritmo } from "../Reproductor";
import type { Cuenta, Referencia } from "../tipos";
import { Boton, Cabecera, Campo, LogoRed, Opciones, SoltarArchivos, Vacio, Ventana, VIDEOS } from "../ui";
import { corto, cx, fecha, hace, numero, plural, RED, segundos, veces } from "../util";

const SITUACION: Record<string, string> = { analizando: "Midiendo cortes…", transcribiendo: "Escuchando lo que dice…", error: "No se pudo leer" };

function Agregar({ modo = "enlace", alCerrar }: { modo?: "enlace" | "archivo"; alCerrar: () => void }) {
  const { api, subir, recargar, avisar, ir } = usePanel(); const [b, setB] = useState({ modo, url: "", titulo: "", autor: "", notas: "" }); const [archivo, setArchivo] = useState<File | null>(null); const [avance, setAvance] = useState(0); const poner = (x: Partial<typeof b>) => setB({ ...b, ...x });
  const guardar = async () => {
    let r: Referencia;
    if (b.modo === "enlace") r = await api("/referencias/enlace", { url: b.url, titulo: b.titulo, notas: b.notas });
    else { if (!archivo) return; setAvance(0.01); try { const f = await subir(archivo, setAvance); r = await api("/referencias/archivo", { nombre: f.nombre, titulo: b.titulo || archivo.name.replace(/\.\w+$/, ""), autor: b.autor }); } finally { setAvance(0); } }
    alCerrar(); await recargar(); avisar(b.modo === "enlace" ? "Guardado en tus estilos." : "Guardado. Lo estoy midiendo."); ir(`#/referentes/${r.id}`);
  };
  return (
    <Ventana titulo="Agregar un video que te gusta" alCerrar={alCerrar} pie={<Boton tipo="fuerte" className="ml-auto" disabled={b.modo === "enlace" ? !b.url.trim() : !archivo} espera={avance ? `Subiendo ${Math.round(avance * 100)} %` : "Guardando…"} alHacer={guardar}>Agregar</Boton>}>
      <div className="grid gap-5"><Opciones nombre="Cómo lo agregas" valor={b.modo} lista={[["enlace", "Con el enlace"], ["archivo", "Con el video"]]} cambiar={(v) => poner({ modo: v })} chico />
        {b.modo === "enlace" ? <Campo nombre="Enlace de TikTok, Instagram o YouTube" ayuda="Se guarda y se ve aquí. Para medir sus cortes hace falta el video: graba tu pantalla mientras lo ves y súbelo."><input className="entrada" type="url" inputMode="url" placeholder="https://" value={b.url} onChange={(e) => poner({ url: e.target.value })} /></Campo>
          : <div className="campo"><span>El video</span><SoltarArchivos aceptar={VIDEOS} disabled={avance > 0} className="hueco px-5 py-6 text-center hover:bg-white data-encima:bg-petalo" alElegir={(f) => setArchivo(f[0])}><strong className="font-semibold">{archivo ? archivo.name : "Suelta aquí la grabación de tu pantalla"}</strong><span className="menor mt-1 block">Mido los cortes, saco los cuadros y transcribo lo que dice. Se queda en tu computador.</span></SoltarArchivos></div>}
        <Campo nombre="Ponle un nombre"><input className="entrada" placeholder="El del escritorio con el café" value={b.titulo} onChange={(e) => poner({ titulo: e.target.value })} /></Campo>
        {b.modo === "archivo" ? <Campo nombre="De quién es"><input className="entrada" placeholder="@usuario" value={b.autor} onChange={(e) => poner({ autor: e.target.value })} /></Campo> : <Campo nombre="¿Qué te gustó? (opcional)"><textarea className="entrada" rows={2} value={b.notas} onChange={(e) => poner({ notas: e.target.value })} /></Campo>}</div>
    </Ventana>
  );
}
function Ficha({ r }: { r: Referencia }) {
  const { medio } = usePanel(); const foto = portadaDe(r, medio); const dato = r.estado !== "lista" ? SITUACION[r.estado] || r.estado : r.desglose.length ? plural(r.desglose.length, "toma", "tomas") : r.archivo ? "Por desarmar" : "Solo para ver";
  return <li><a href={`#/referentes/${r.id}`} className="group block no-underline"><span className="marco-9-16 alza block shadow-[var(--sombra)]">{foto ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={foto} alt="" loading="lazy" className="transition-transform duration-500 group-hover:scale-[1.03]" /> : <span className="absolute inset-0 flex flex-col justify-between bg-[linear-gradient(165deg,#f5e6e6,#f5f0e8)] p-4 text-[#6b1630]"><Play size={22} /><span className="gancho line-clamp-5 text-[22px] !leading-[1.05]">{r.titulo}</span></span>}{r.duracion ? <span className="absolute right-2.5 top-2.5 rounded-full bg-black/45 px-2.5 py-1 text-[12.5px] font-semibold text-white backdrop-blur-sm">{Math.round(r.duracion)} s</span> : null}</span><strong className="mt-3 line-clamp-2 text-[14.5px] font-semibold leading-snug">{r.titulo}</strong><span className="menor mt-0.5 block truncate">{r.autor || RED[r.red]}, {dato.toLowerCase()}</span></a></li>;
}
function UnaCuenta({ k }: { k: Cuenta }) {
  const { d, api, recargar, avisar } = usePanel(); const vistas = k.datos.medida === "vistas";
  return (
    <li className="tarjeta relleno"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="t-3"><a className="no-underline hover:underline" href={k.red === "tiktok" ? `https://www.tiktok.com/@${k.usuario}` : `https://www.instagram.com/${k.usuario}/`} target="_blank" rel="noopener noreferrer">@{k.usuario}</a></h3><p className="menor mt-1 flex flex-wrap items-center gap-x-2"><LogoRed red={k.red} tam={13} />{[k.datos.seguidores && `${corto(k.datos.seguidores)} seguidores`, k.revisado && `revisada ${hace(k.revisado)}`].filter(Boolean).join(", ") || RED[k.red]}</p></div>
      <span className="flex flex-none items-center gap-1">{k.red === "instagram" && d.conexiones.instagram.otrasCuentas && <Boton tipo="chico" espera="Revisando…" alHacer={async () => { await api(`/cuentas/${k.id}/revisar`, {}); await recargar(); }}>Ver qué le funciona</Boton>}<button type="button" className="redondo chico quieto" aria-label={`Quitar @${k.usuario}`} onClick={async () => { try { await api(`/cuentas/${k.id}`, undefined, "DELETE"); await recargar(); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } }}><X size={16} /></button></span></div>
      {k.motivo && <p className="mt-2 text-[14.5px] text-humo">{k.motivo}</p>}
      {k.datos.destacados?.length ? <ol className="mt-3">{k.datos.destacados.map((m) => <li key={m.id} className="flex gap-3.5 border-t border-linea py-2.5"><strong className="cifra w-[52px] flex-none text-[22px]" title="Veces lo normal de esa cuenta">{m.veces ? `${veces(m.veces)}×` : "—"}</strong><span className="min-w-0"><a href={m.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-[14.5px] font-medium leading-snug no-underline hover:underline">{m.texto || "Sin texto"}</a><span className="menor !text-[13px]">{numero(vistas ? m.vistas : m.me_gusta)} {vistas ? "vistas" : "me gusta"}, {fecha(m.fecha, { day: "numeric", month: "short" })}</span></span></li>)}</ol> : k.revisado ? <p className="menor mt-3">Ningún video reciente se salió de lo normal.</p> : null}</li>
  );
}
function Cuentas() {
  const { d, api, recargar } = usePanel(); const [usuario, setUsuario] = useState(""); const [red, setRed] = useState("instagram"); const agregar = async () => { await api("/cuentas", { usuario, red }); setUsuario(""); await recargar(); };
  return (
    <section id="cuentas" className="mt-12"><h2 className="t-2 mb-4 !text-[27px]">Cuentas que <b>sigues de cerca</b></h2>
      <form className="mb-4 flex flex-wrap items-center gap-2.5" onSubmit={(e) => e.preventDefault()}><Opciones nombre="Red" valor={red} lista={[["instagram", "Instagram"], ["tiktok", "TikTok"]]} cambiar={setRed} chico /><input className="entrada !w-[320px] max-w-full !rounded-full" aria-label="Usuario" placeholder="@usuario de tu competencia o referente" value={usuario} onChange={(e) => setUsuario(e.target.value)} /><Boton disabled={!usuario.trim()} alHacer={agregar}>Agregar</Boton></form>
      {d.cuentas.length ? <ul className="grid grid-cols-2 items-start gap-4 max-lg:grid-cols-1">{d.cuentas.map((k) => <UnaCuenta key={k.id} k={k} />)}</ul> : <p className="menor">Agrega aquí a tu competencia y a quienes admiras.</p>}
      {!d.conexiones.instagram.otrasCuentas && <p className="menor mt-4 max-w-[76ch]">Con Instagram conectado por Facebook puedo ver qué publicaciones de estas cuentas se salieron de lo normal. TikTok no permite leer cuentas ajenas: de ahí trae los enlaces. <a className="liga" href="#/conexiones?ver=instagram">Ver cómo</a></p>}
    </section>
  );
}

function Detalle({ r }: { r: Referencia }) {
  const { medio, pedir, api, ir, recargar } = usePanel(); const [i, setI] = useState(0); const [sube, setSube] = useState(false); const k = Math.min(i, Math.max(0, r.desglose.length - 1)); const t = r.desglose[k];
  const limites = [0, ...r.cortes, r.duracion || 0]; const tramos = r.desglose.length ? r.desglose.map((b) => ({ desde: b.desde, hasta: b.hasta, nombre: b.funcion })) : limites.slice(1).map((f, n) => ({ desde: limites[n], hasta: f, corto: "" }));
  return (
    <>
      <Cabecera volver={{ href: "#/referentes", texto: "Todos los estilos" }} titulo={r.titulo} sub={<>{r.autor || RED[r.red]}{r.publicado && `, ${fecha(r.publicado, { day: "numeric", month: "short", year: "numeric" })}`}{r.url && <> <a className="liga ml-1 inline-flex items-center gap-1" href={r.url} target="_blank" rel="noopener noreferrer">Ver en {RED[r.red]}<ExternalLink size={13} /></a></>}</>}>
        <Boton tipo="fuerte" alHacer={() => pedir("guion", `Escribe un guion con la estructura de la referencia ${r.id} ("${r.titulo}"). Toma el ritmo y la función de cada toma, no sus frases.`, { titulo: `Guion con la estructura de "${r.titulo}"`, datos: { referencia_id: r.id } })}>Pedir un guion así</Boton>
        <Boton tipo="quieto" icono={<Trash2 size={16} />} confirmar={{ titulo: "¿Quitar esta referencia?", detalle: r.archivo ? "Se borra de este panel junto con la copia del video que está en su carpeta. El original no se toca." : "Se borra de este panel.", si: "Quitar", peligro: true }} alHacer={async () => { await api(`/referencias/${r.id}`, undefined, "DELETE"); ir("#/referentes"); await recargar(); }}>Quitar</Boton>
      </Cabecera>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(220px,320px)] items-start gap-7 max-md:grid-cols-1">
        <div className="grid min-w-0 gap-4 max-md:order-2">
          {r.leccion && <section className="tarjeta crema p-7 max-sm:p-5"><h2 className="t-4 mb-2">Lo que te sirve de aquí</h2><p className="text-[18px] leading-[1.5] tracking-[-.006em]">{r.leccion}</p></section>}
          {r.estado === "error" ? <p className="nota mal">{r.datos.error || "No pude leer el video."}</p> : SITUACION[r.estado] && <p className="nota fria">{SITUACION[r.estado]}</p>}
          {r.duracion ? <section className="tarjeta relleno"><div className="mb-3 flex items-baseline justify-between gap-3"><h2 className="t-3">{r.cortes.length ? `Un plano cada ${(r.duracion / (r.cortes.length + 1)).toFixed(1).replace(".", ",")} segundos` : "Un solo plano"}</h2><span className="menor flex-none">{r.cortes.length ? plural(r.cortes.length, "corte", "cortes") : "Sin cortes"} en {Math.round(r.duracion)} s</span></div><Ritmo tramos={tramos} activo={r.desglose.length ? k : -1} alElegir={r.desglose.length ? setI : undefined} /></section> : null}
          {r.desglose.length ? <ol className="tarjeta lisa p-2.5">{r.desglose.map((b, n) => <li key={n}><button type="button" aria-pressed={n === k} onClick={() => setI(n)} className={cx("grid w-full grid-cols-[52px_minmax(0,1fr)] gap-3 rounded-[20px] border-0 px-3.5 py-3.5 text-left transition-colors", n === k ? "bg-petalo" : "bg-transparent hover:bg-rubor")}><span className="pt-0.5 text-[13.5px] tabular-nums text-humo">{segundos(b.desde)}</span><span><strong className="block text-[15.5px] font-semibold">{b.funcion}</strong>{b.dice && <span className="mt-1 block text-[15px]">&ldquo;{b.dice}&rdquo;</span>}{b.pantalla && <span className="menor mt-1 block !text-[14px]">{b.pantalla}</span>}{b.truco && <span className={cx("mt-2 block text-[14px] font-medium leading-snug", n === k ? "text-[#7a1c38]" : "text-rosa-fuerte")}>{b.truco}</span>}</span></button></li>)}</ol>
            : r.archivo ? <Vacio titulo="Todavía sin desarmar" detalle="Greta lo mira cuadro por cuadro y te dice qué hace cada toma y cómo repetir la técnica."><Boton tipo="fuerte" alHacer={() => pedir("referencia", `Desarma la referencia ${r.id} toma por toma: qué función cumple cada una y qué truco usa.`, { titulo: `Desarmar: ${r.titulo}`, datos: { referencia_id: r.id } })}>Que Greta lo desarme</Boton></Vacio> : <Vacio titulo="De este solo tengo el enlace" detalle="Las redes no dejan bajar videos ajenos. Si quieres desarmarlo toma por toma, graba tu pantalla mientras lo ves y sube esa grabación."><button type="button" className="boton" onClick={() => setSube(true)}><Upload size={16} />Subir la grabación</button></Vacio>}
          {r.transcripcion && <details className="tarjeta relleno"><summary className="t-4 cursor-pointer">Lo que dice</summary><pre className="mt-3 max-h-[340px] overflow-auto whitespace-pre-wrap font-sans text-[14px] leading-relaxed text-humo">{r.transcripcion}</pre></details>}
          {(r.datos.notas || r.datos.nota) && <p className="menor">{r.datos.notas || r.datos.nota}</p>}
        </div>
        <aside className="sticky top-6 max-md:static max-md:order-1 max-md:mx-auto max-md:w-[250px]"><div className="rounded-[34px] bg-white p-2 shadow-[var(--sombra-alta)]"><Reproductor r={r} desde={t?.desde} hasta={t?.hasta} className="!rounded-[27px]" /></div>{t && <p className="mt-3 flex items-baseline justify-between px-2 text-[14px]"><strong className="font-semibold">{t.funcion}</strong><span className="menor tabular-nums">{segundos(t.desde)} a {segundos(t.hasta)}</span></p>}{r.hoja && <a className="liga ml-2 mt-2 inline-block text-[14px]" href={medio(r.hoja)} target="_blank" rel="noopener noreferrer">Ver todos los cuadros</a>}</aside>
      </div>
      {sube && <Agregar modo="archivo" alCerrar={() => setSube(false)} />}
    </>
  );
}
export function Referentes() {
  const { d, ruta } = usePanel(); const [agrega, setAgrega] = useState(false);
  if (ruta.id) { const r = d.referencias.find((x) => x.id === Number(ruta.id)); return r ? <Detalle key={r.id} r={r} /> : <Vacio titulo="Esa referencia ya no está"><a className="boton" href="#/referentes">Ver todas</a></Vacio>; }
  const l = [...d.referencias].sort((a, b) => Number(Boolean(b.archivo)) - Number(Boolean(a.archivo)) || a.id - b.id);
  return (
    <>
      <Cabecera titulo={<>Los videos que <b>te gustan</b></>} sub="Greta los desarma y Tomás usa sus fragmentos para mostrarte cómo editar cada toma. Se estudia la estructura; no se copian frases ni personajes."><button type="button" className="boton fuerte" onClick={() => setAgrega(true)}><Plus size={17} />Agregar video</button></Cabecera>
      {l.length ? <ul className="grid grid-cols-[repeat(auto-fill,minmax(168px,1fr))] gap-x-4 gap-y-7 max-sm:grid-cols-2">{l.map((r) => <Ficha key={r.id} r={r} />)}</ul> : <Vacio sala="referentes" titulo="Sin estilos todavía" detalle="Trae los videos que te gustan: con ellos se arma el estilo de tus guiones." />}
      <Cuentas />{agrega && <Agregar alCerrar={() => setAgrega(false)} />}
    </>
  );
}
