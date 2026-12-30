"use client";
// Revisar una pieza: verla como va a salir, corregirla y decidir. Es la única puerta hacia tus redes.
import { Download, Music2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Disco, ElegirAudio } from "./Audios";
import { usePanel } from "./estado";
import { CambioAfuera, conectada, useFreno } from "./piezas";
import type { Audio, Pieza } from "./tipos";
import { Boton, Campo, Estado, estadoPieza, Marca, Opciones, Portada, RedNombre, Ventana } from "./ui";
import { aLas, cuando, deCampo, esVideo, huecos, numero, paraCampo, RED, TIPO, TOPE } from "./util";

export function TarjetaLinkedin({ texto, enlace, fecha, nombre }: { texto: string; enlace?: string; fecha?: string | null; nombre: string }) {
  const largo = texto.length > 210 || texto.split("\n").length > 4;
  return (
    <div>
      <div className="rounded-[22px] border border-linea bg-white p-4 text-[14px] leading-[1.45]"><div className="mb-3 flex items-center gap-2.5"><span className="grid size-10 place-items-center rounded-full font-semibold text-white" style={{ background: "var(--seda)" }}>{(nombre || "T")[0].toUpperCase()}</span><span className="leading-tight"><strong className="block font-semibold">{nombre || "Tú"}</strong><span className="menor !text-[12.5px]">{fecha ? cuando(fecha) : "Ahora"}</span></span></div>
        <p className="max-h-[320px] overflow-y-auto whitespace-pre-wrap break-words">{texto || "Aquí se ve tu texto."}</p>{enlace && <div className="mt-3 truncate rounded-xl bg-rubor px-3 py-2.5 text-[13px] font-semibold">{enlace.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}</div>}</div>
      {largo && <p className="menor mt-2.5">En el inicio de LinkedIn se ven más o menos las tres primeras líneas. Ahí tiene que estar lo bueno.</p>}
    </div>
  );
}
// Un carrusel se revisa completo: todas sus láminas, en el orden en que salen.
function Laminas({ medios, titulo }: { medios: string[]; titulo: string }) {
  const { medio } = usePanel(); const [i, setI] = useState(0);
  return (
    <div><div className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-[22px]" tabIndex={0} aria-label={`Láminas de ${titulo}`} onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{medios.map((m, n) => <Portada key={m} imagen={medio(m)} etiqueta={`Lámina ${n + 1} de ${medios.length}`} className="!aspect-[4/5] w-full flex-none snap-center" />)}</div>
      <p className="menor mt-2.5 text-center tabular-nums">Lámina {i + 1} de {medios.length}</p></div>
  );
}
interface Borrador { texto: string; enlace: string; fecha: string; envio: string; audio: Audio | null }
const deP = (p: Pieza): Borrador => ({ texto: p.texto, enlace: p.enlace || "", fecha: paraCampo(p.fecha), envio: p.envio, audio: p.diseno?.audio || null });
const firma = (b: Borrador) => JSON.stringify([b.texto, b.enlace, b.fecha, b.envio, b.audio]);

function Editor({ p, cerrar }: { p: Pieza; cerrar: () => void }) {
  const { d, api, recargar, avisar, copiar, medio } = usePanel(); const frenar = useFreno(); const [b, setB] = useState<Borrador>(() => deP(p)); const [base, setBase] = useState(() => firma(deP(p))); const [url, setUrl] = useState(""); const [elige, setElige] = useState(false); const guardando = useRef(false);
  const suya = firma(deP(p)); const cambio = firma(b) !== suya; const [otra, setOtra] = useState(false);
  if (suya !== base) { setBase(suya); if (firma(b) === base) setB(deP(p)); else if (firma(b) !== suya) setOtra(true); }
  const tocar = (x: Partial<Borrador>) => { setB({ ...b, ...x }); frenar("piezas", p); };
  const editable = ["por_aprobar", "aprobada", "error"].includes(p.estado); const conRed = conectada(d, p.red); const estado = estadoPieza(p); const llevaAudio = p.red === "instagram" && p.tipo === "reel" && d.conexiones.buffer.lista; const canal = d.conexiones.buffer.canales?.find((c) => c.red === p.red); const tope = TOPE[p.red];
  const guardar = async () => { if (!cambio) return p; guardando.current = true; try { const r = await api<Pieza>("/piezas", { id: p.id, texto: b.texto, enlace: b.enlace, fecha: deCampo(b.fecha), envio: b.envio, ...(llevaAudio ? { audio: b.audio } : {}) }); setBase(firma(deP(r))); setOtra(false); return r; } finally { guardando.current = false; } };
  const hacer = (fn: () => Promise<unknown>, cierra = true) => async () => { await fn(); await recargar(); if (cierra) cerrar(); };
  const aprobar = (ya: boolean) => hacer(async () => { const { actualizado: visto } = await guardar(); const r = await api(`/piezas/${p.id}/aprobar`, { cuando: ya ? "ahora" : deCampo(b.fecha) || "ahora", visto }); avisar(r.aviso || (r.estado === "publicada" ? "Publicada." : ya ? "Va saliendo. Te aviso cuando esté arriba." : `Programada para ${cuando(r.fecha).toLowerCase()}.`)); });
  const falta = [...huecos(b.texto).map((x) => `Falta completar ${x}.`), ...p.problemas.filter((x) => !/^Falta completar|caracteres/.test(x)), ...(b.texto.length > tope ? [`Te pasaste por ${numero(b.texto.length - tope)} caracteres.`] : [])]; const vencida = Boolean(b.fecha && new Date(b.fecha) < new Date());
  const pendiente = editable && p.estado !== "aprobada";
  return (
    <Ventana titulo={p.titulo || `${TIPO[p.tipo]} para ${RED[p.red]}`} ancho={940} alCerrar={cerrar}
      encabezado={<div className="mt-2.5 flex flex-wrap items-center gap-2 text-[14px] font-medium"><RedNombre red={p.red} /><span className="text-humo">{TIPO[p.tipo]}</span><Estado estado={estado} />{p.sale_solo && <Marca tono="crema">Se aprueba sola {aLas(p.sale_solo)}</Marca>}{p.guion_id && <a className="liga text-[14px]" href={`#/guiones/${p.guion_id}`}>Ver el guion</a>}</div>}
      pie={<>
        {pendiente && <Boton tipo="fuerte" espera="Enviando…" disabled={falta.length > 0 || !b.fecha || vencida} alHacer={aprobar(false)}>{b.fecha && !vencida ? `Aprobar para ${cuando(deCampo(b.fecha)).toLowerCase()}` : "Elige una hora"}</Boton>}
        {pendiente && conRed && <Boton disabled={falta.length > 0} espera="Publicando…" confirmar={{ titulo: `¿La publico ya en ${RED[p.red]}?`, detalle: "Sale en cuanto confirmes. Si te arrepientes, tendrás que borrarla desde la red.", si: "Publicar ya" }} alHacer={aprobar(true)}>Publicar ya</Boton>}
        {editable && cambio && <Boton alHacer={hacer(async () => { await guardar(); avisar("Guardada."); }, false)}>Guardar</Boton>}
        {p.sale_solo && <Boton alHacer={hacer(() => api(`/piezas/${p.id}/detener`, {}), false)}>Que espere mi OK</Boton>}
        {estado === "programada" && <Boton confirmar={{ titulo: "¿Detenerla?", detalle: "Se quita de la programación y vuelve a esperar tu OK.", si: "Detener" }} alHacer={hacer(async () => { await api(`/piezas/${p.id}/detener`, {}); avisar("Detenida. Volvió a esperar tu OK."); }, false)}>Detener</Boton>}
        {p.tipo === "historia" && <a className="boton" href={`#/historias/${p.id}`}>Cambiar el diseño</a>}{p.diseno?.carrusel && <a className="boton" href={`#/carruseles/${p.diseno.carrusel}`}>Abrir el carrusel</a>}
        {editable && <Boton tipo="quieto" className="ml-auto" confirmar={{ titulo: "¿Descartarla?", detalle: "Sale de tus listas. Tu equipo aprende que este tipo de texto no va contigo.", si: "Descartar", peligro: true }} alHacer={hacer(async () => { await api(`/piezas/${p.id}/rechazar`, {}); avisar("Descartada."); })}>Descartar</Boton>}
      </>}>
      <div className="grid grid-cols-[minmax(0,300px)_minmax(0,1fr)] items-start gap-7 max-md:grid-cols-1">
        <div className="max-md:mx-auto max-md:w-full max-md:max-w-[300px]">{p.red === "linkedin" ? <TarjetaLinkedin texto={b.texto} enlace={b.enlace} fecha={deCampo(b.fecha)} nombre={d.estado.nombre} />
          : (p.diseno?.medios?.length || 0) > 1 ? <Laminas medios={p.diseno.medios!} titulo={p.titulo} /> : p.medio ? (esVideo(p.medio) ? <div className="marco-9-16"><video src={medio(p.medio)} controls playsInline preload="metadata" /></div> : <Portada imagen={medio(p.medio)} etiqueta={p.titulo} className={p.tipo === "post" ? "!aspect-[4/5]" : ""} />) : <div className="hueco grid aspect-[9/16] place-items-center p-6 text-center"><p className="menor">{p.tipo === "historia" ? "Sin diseño todavía" : "Sin video todavía"}</p></div>}</div>
        <div className="grid gap-5">
          {p.error && <p className="nota mal">{p.error}</p>}{otra && editable && cambio && <CambioAfuera alVer={() => { setB(deP(p)); setOtra(false); }} />}{falta.map((x) => <p key={x} className="nota">{x}</p>)}
          {editable && p.tipo !== "historia" && <Campo nombre={p.red === "linkedin" ? "Texto" : "Descripción"} ayuda={`${numero(b.texto.length)} de ${numero(tope)}`}><textarea className="entrada" rows={9} value={b.texto} onChange={(e) => tocar({ texto: e.target.value })} /></Campo>}
          {editable && p.red === "linkedin" && <Campo nombre="Enlace (opcional)"><input className="entrada" type="url" inputMode="url" placeholder="https://" value={b.enlace} onChange={(e) => tocar({ enlace: e.target.value })} /></Campo>}
          {editable && <Campo nombre="Cuándo sale" ayuda={vencida ? <span className="font-semibold text-rojo">Esa hora ya pasó.</span> : undefined}><input className="entrada" type="datetime-local" value={b.fecha} onChange={(e) => tocar({ fecha: e.target.value })} /></Campo>}
          {editable && p.red !== "linkedin" && <div className="campo"><span>Cómo sale</span><Opciones nombre="Cómo sale" valor={b.envio} lista={[["automatico", "Sola"], ["recordatorio", "Me avisa y la subo yo"]]} cambiar={(envio) => tocar({ envio })} chico /><small>{comoSale(p, b.envio, canal)}</small>{canal && sinComentarios(p, b.envio, d.conexiones.instagram.lista)}</div>}
          {editable && llevaAudio && <div className="campo"><span>Música de fondo</span>{b.audio ? <div className="flex items-center gap-3 rounded-[20px] bg-rubor p-2.5"><Disco a={b.audio} /><span className="min-w-0 flex-1"><strong className="block truncate text-[15px] font-semibold">{b.audio.titulo}</strong><span className="menor block truncate">{b.audio.artista}</span></span><button type="button" className="boton chico" onClick={() => setElige(true)}>Cambiar</button><button type="button" className="redondo chico quieto" aria-label="Quitar la música" onClick={() => tocar({ audio: null })}><X size={16} /></button></div> : <button type="button" className="boton w-fit" onClick={() => setElige(true)}><Music2 size={16} />Elegir un audio en tendencia</button>}
            {b.audio && b.envio === "automatico" && <label className="flex items-center gap-3 text-[14px]">Volumen<input type="range" min={0} max={100} step={5} value={b.audio.volumen} onChange={(e) => tocar({ audio: { ...b.audio!, volumen: Number(e.target.value) } })} className="flex-1 accent-[#ec5594]" /><span className="w-12 text-right tabular-nums">{b.audio.volumen} %</span></label>}
            <small>{!b.audio ? "Opcional. Sin música sale el sonido de tu video." : b.envio === "automatico" ? "Tu voz queda al 100 %. Entre 10 y 20 % acompaña sin taparte." : "El nombre te llega con el aviso, para que la pongas en la app."}</small></div>}
          {editable && !conRed && <p className="nota fria">{RED[p.red]} no está conectado. Al aprobarla te dejo todo listo para publicarla a mano. <a href="#/conexiones" className="liga">Conectarlo</a></p>}
          {estado === "saliendo" && <p>{RED[p.red]} la está recibiendo. Te aviso cuando esté arriba.</p>}
          {estado === "programada" && <p>Sale {cuando(p.fecha).toLowerCase()} {p.via === "buffer" ? (p.envio === "recordatorio" ? "Buffer te avisa en el celular a esa hora." : "La publica Buffer, aunque apagues el computador.") : "El panel debe estar abierto a esa hora."}</p>}
          {["aprobada", "en_celular"].includes(estado) && <div className="rounded-[24px] bg-crema p-5"><h3 className="t-3 mb-2">{estado === "en_celular" ? "Te espera en el celular" : "Publícala en tres pasos"}</h3>
            <ol className="grid list-decimal gap-1.5 pl-5 text-[15px]">{estado === "en_celular" ? <><li>Abre el aviso de Buffer.</li><li>Publícala en {RED[p.red]}.</li><li>Vuelve y márcala aquí:</li></> : <><li>{(p.diseno?.medios?.length || 0) > 1 ? <>Descarga las láminas, en orden: {p.diseno.medios!.map((m, n) => <a key={m} className="liga mr-2" href={medio(m)} download={m}>{n + 1}</a>)}</> : p.medio ? <a className="liga" href={medio(p.medio)} download={p.medio}>Descarga {esVideo(p.medio) ? "el video" : "la imagen"} <Download size={14} className="inline" /></a> : `Abre ${RED[p.red]}`}</li>{p.texto && <li><button type="button" className="liga" onClick={() => void copiar(p.enlace ? `${p.texto}\n\n${p.enlace}` : p.texto, "Texto copiado.")}>Copia el texto</button></li>}<li>Publícala y pega aquí el enlace:</li></>}</ol>
            <div className="mt-3 flex flex-wrap gap-2"><input className="entrada min-w-0 flex-1" type="url" aria-label="Enlace de la publicación" placeholder="https:// (opcional)" value={url} onChange={(e) => setUrl(e.target.value)} /><Boton tipo="fuerte" alHacer={hacer(async () => { await api(`/piezas/${p.id}/publicada`, { url }); avisar("Marcada como publicada."); })}>Ya la publiqué</Boton></div></div>}
          {p.estado === "publicada" && p.externo_url && <a href={p.externo_url} target="_blank" rel="noopener noreferrer" className="liga w-fit">Verla publicada</a>}
        </div>
      </div>
      {elige && <ElegirAudio alCerrar={() => setElige(false)} alElegir={(audio) => tocar({ audio })} />}
    </Ventana>
  );
}
function comoSale(p: Pieza, envio: string, canal?: { avisaAlCelular?: boolean }) {
  if (envio === "recordatorio") return canal && !canal.avisaAlCelular ? "Instala la app de Buffer en tu celular y entra con tu cuenta: por ahí llega el aviso con todo listo para pegar." : "Llega a tu celular con todo listo para pegar. Así puedes ponerle stickers o audio en tendencia desde la app.";
  return p.red === "tiktok" ? "Sale a la hora programada. TikTok no deja ponerle audio en tendencia desde afuera." : "Sale a la hora programada. Los stickers solo se ponen en la app.";
}
// Buffer no trae los comentarios de lo que la persona termina de subir desde la app.
function sinComentarios(p: Pieza, envio: string, conInstagram: boolean) {
  if (envio !== "recordatorio" || p.tipo === "historia" || (p.red === "instagram" && conInstagram)) return null;
  return <small className="!text-[#7d5a00]">{p.red === "tiktok" ? "Los comentarios de lo que subes tú no llegan solos: respóndelos en TikTok o pégalos en Comunidad." : "Los comentarios de lo que subes tú no llegan por Buffer. Para traerlos, conecta también Instagram directo."}</small>;
}
export function Revisar({ id }: { id: number }) {
  const { d, abrirPieza, avisar } = usePanel(); const p = d.piezas.find((x) => x.id === Number(id)); const falta = !p;
  useEffect(() => { if (falta) { avisar("Esa publicación ya no está.", { tipo: "mal" }); abrirPieza(null); } }, [falta, avisar, abrirPieza]);
  return p ? <Editor key={p.id} p={p} cerrar={() => abrirPieza(null)} /> : null;
}
