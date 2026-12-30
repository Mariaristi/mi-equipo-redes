"use client";
// Tu archivo: lo que leen todos antes de escribir. Lo que es suposición se ve como suposición.
import { Copy, Plus } from "lucide-react";
import { useState } from "react";
import { usePanel } from "../estado";
import { Marca as Logo } from "../Logo";
import type { Seccion } from "../tipos";
import { AreaCreciente, Boton, Cabecera, Cara, Marca, Opciones } from "../ui";
import { cx, hace, plural } from "../util";

const ESTADO: Record<string, [string, string]> = { confirmado: ["Confirmado", "menta"], por_confirmar: ["Por confirmar", "crema"], vacio: ["Vacío", ""] };
const GUIA: Record<string, string> = {
  historias: "Responde aunque sea una:\n- ¿Qué te pasó para que empezaras con la IA?\n- ¿Qué te salió mal y hoy te da risa?\n- ¿Qué te preguntan siempre cuando cuentas a qué te dedicas?\n- ¿Qué trabajo te habría gustado no hacer nunca más?",
  funciona: "Se llena con tus números. También puedes escribir lo que ya sabes que le gusta a tu gente.", quien: "¿Qué haces, desde cuándo y para quién?", limites: "¿De qué no hablas? ¿Qué palabras no usarías nunca?",
};
const archivo = (nombre: string) => `${(nombre.split(" ")[0] || "yo").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")}.md`;
function Texto({ t }: { t: string }) {
  const g: { lista: boolean; l: string[] }[] = []; for (const x of t.split("\n")) { if (!x.trim()) { g.push({ lista: false, l: [] }); continue; } const li = /^\s*[-•]\s+/.test(x); const u = g.at(-1); if (u && u.l.length && u.lista === li) u.l.push(x.replace(/^\s*[-•]\s+/, "")); else g.push({ lista: li, l: [x.replace(/^\s*[-•]\s+/, "")] }); }
  return <div className="grid gap-2.5 text-[15.5px] leading-[1.6]">{g.filter((x) => x.l.length).map((x, i) => (x.lista ? <ul key={i} className="grid list-disc gap-1.5 pl-5 marker:text-rosa">{x.l.map((y, k) => <li key={k}>{y}</li>)}</ul> : <p key={i}>{x.l.map((y, k) => <span key={k} className="block">{y}</span>)}</p>))}</div>;
}

function Parte({ s }: { s: Seccion }) {
  const { api, recargar, avisar } = usePanel(); const [abre, setAbre] = useState<"" | "todo" | "linea">(""); const [t, setT] = useState(""); const [nombre, tono] = ESTADO[s.estado]; const cerrar = () => { setAbre(""); setT(""); };
  const guardar = async (c: Record<string, unknown>, dicho: string) => { await api(`/cerebro/${s.seccion}`, c); cerrar(); await recargar(); avisar(dicho); };
  return (
    <section id={`parte-${s.seccion}`} className="scroll-mt-6 border-t border-linea py-6 first:border-0 first:pt-0"><div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="t-3 !text-[21px]">{s.titulo}</h2><Marca tono={tono}>{nombre}</Marca></div>
      {abre === "todo" ? <><textarea autoFocus className="entrada !text-[15.5px] !leading-[1.6]" rows={8} aria-label={s.titulo} placeholder={GUIA[s.seccion]} value={t} onChange={(e) => setT(e.target.value)} /><div className="mt-3 flex gap-2"><Boton tipo="fuerte chico" alHacer={() => guardar({ contenido: t, estado: "confirmado" }, "Guardado. Desde ahora lo usan todos.")}>Guardar</Boton><button type="button" className="boton quieto chico" onClick={cerrar}>Cancelar</button></div></> : <>
        {s.contenido ? <Texto t={s.contenido} /> : <p className="whitespace-pre-line text-[15px] leading-[1.6] text-humo">{GUIA[s.seccion] || "Vacío por ahora."}</p>}
        {abre === "linea" && <div className="mt-3 flex items-start gap-2 rounded-[18px] bg-rubor py-2.5 pl-4 pr-2.5"><AreaCreciente autoFocus valor={t} cambiar={setT} maxLength={400} aria-label={`Línea nueva en ${s.titulo}`} placeholder="Escríbela como la dirías" className="py-1 text-[15px]" /><Boton tipo="fuerte chico" disabled={!t.trim()} alHacer={() => guardar({ contenido: `${s.contenido.trimEnd()}${s.contenido.trim() ? "\n" : ""}- ${t.trim()}`, estado: s.estado === "por_confirmar" ? "por_confirmar" : "confirmado" }, s.estado === "por_confirmar" ? "Agregada. El resto de esta parte sigue por confirmar." : "Agregada. Desde ahora la usan todos.")}>Agregar</Boton></div>}
        <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-2">{s.estado === "por_confirmar" && <Boton tipo="fuerte chico" alHacer={() => guardar({ estado: "confirmado" }, "Confirmado. Ya lo pueden usar como un hecho.")}>Así es</Boton>}<button type="button" className="boton chico" onClick={() => { setT(s.contenido); setAbre("todo"); }}>{s.estado === "vacio" ? "Escribirlo" : "Cambiar"}</button>{abre !== "linea" && s.contenido && <button type="button" className="boton quieto chico" onClick={() => { setT(""); setAbre("linea"); }}><Plus size={14} />Agregar una línea</button>}{s.seccion === "voz" && <a className="boton quieto chico" href="#/estilo/voz">Hacer el comparador</a>}{s.origen && <span className="menor ml-auto !text-[13px]">{s.origen}</span>}</div></>}
    </section>
  );
}

// ————— Comparador de voz: diez parejas, cinco rasgos —————
const PARES: [string, string, string][] = [
  ["cercania", "Te lo muestro, que así se entiende más fácil.", "A continuación, el proceso explicado paso a paso."], ["ritmo", "Abrí Claude. Le pedí un equipo. Me lo armó.", "Abrí Claude una noche, sin mucho plan, y terminé con un equipo entero trabajando para mí."],
  ["entrada", "¿Cuánto tiempo pierdes contestando lo mismo?", "Contesto los mismos diez mensajes todos los días."], ["prueba", "Mira la pantalla: llega el correo y la fila se llena sola.", "La semana pasada perdí dos horas copiando datos. Por eso hice esto."],
  ["humor", "Les puse nombre a mis agentes. Sí, ya les tengo cariño.", "Cada agente tiene un nombre y una sola función."], ["ritmo", "Funciona. A medias. Te digo qué le falta.", "Funciona, aunque todavía le falta una parte que te explico en un momento."],
  ["cercania", "Me equivoqué, y te cuento en qué.", "Estos fueron los errores del proyecto."], ["humor", "Mi agente trabaja los domingos. Yo no.", "El agente también funciona los fines de semana."],
  ["entrada", "¿Y si Instagram hablara otro idioma por ti?", "Instagram ya puede doblar tus videos."], ["prueba", "Esto es lo que hace en ocho segundos.", "Te cuento cómo se me ocurrió."],
];
const RASGOS: Record<string, [string, string, string, string]> = {
  cercania: ["Cercanía", "Habla de tú a tú, como en un audio para alguien de confianza.", "Explica con orden y distancia, sin confianzas.", "De tú a tú al abrir; con orden al explicar."], ritmo: ["Ritmo", "Frases muy cortas. Una idea y punto.", "Frases largas, con hilo, como quien cuenta una historia.", "Alterna: una frase larga y después una corta que remata."],
  entrada: ["Entrada", "Abre con una pregunta que la persona ya se ha hecho.", "Abre afirmando algo concreto, sin preguntar.", "A veces pregunta y a veces afirma: que decida el tema."], prueba: ["Prueba", "Primero muestra la pantalla; la explicación va después.", "Primero cuenta qué pasó; la demostración va después.", "Una línea de historia y enseguida la pantalla."],
  humor: ["Humor", "Se permite un chiste seco, sobre todo de sí.", "Va directo, sin chistes.", "Un guiño de humor por video, no más."],
};
const nuevo = () => ({ i: 0, r: [] as number[], propias: [] as string[], orden: PARES.map(() => Math.random() < 0.5) });
function Comparador() {
  const { api, recargar, avisar, ir } = usePanel(); const [x, setX] = useState(nuevo); const [propia, setPropia] = useState("");
  if (x.i >= PARES.length) {
    const p: Record<string, number> = {}; x.r.forEach((v, i) => { p[PARES[i][0]] = (p[PARES[i][0]] || 0) + v; }); const lineas = Object.entries(RASGOS).map(([k, [n, a, b, m]]) => [n, p[k] > 0 ? a : p[k] < 0 ? b : m]); const elegidas = x.r.map((v, i) => (v ? PARES[i][v > 0 ? 1 : 2] : null)).filter(Boolean);
    const contenido = `${lineas.map(([n, t]) => `- ${n}: ${t}`).join("\n")}\n\nFrases que suenan a ti:\n${[...x.propias.map((y) => `- ${y} (la escribiste tú)`), ...elegidas.slice(0, 6).map((y) => `- ${y}`)].join("\n")}`;
    return <><Cabecera volver={{ href: "#/estilo", texto: "Tu archivo" }} titulo={<>Así <b>suenas</b></>} sub="Léelo en voz alta. Si algo no va contigo, cámbialo después en tu archivo." /><dl className="grid grid-cols-2 gap-4 max-md:grid-cols-1">{lineas.map(([n, t], i) => <div key={n} className={cx("tarjeta relleno", ["petalo", "crema", "lisa", "durazno", "lila"][i], i === 0 && "col-span-2 max-md:col-span-1")}><dt className="menor !text-[#5f4b57]">{n}</dt><dd className="mt-1.5 text-[19px] font-medium leading-snug tracking-[-.014em]">{t}</dd></div>)}</dl><div className="mt-6 flex gap-2"><Boton tipo="fuerte" alHacer={async () => { await api("/voz", { ejes: p, contenido }); await recargar(); avisar("Guardado. Tomás ya escribe así."); ir("#/estilo"); }}>Guardar en mi archivo</Boton><button type="button" className="boton quieto" onClick={() => setX(nuevo())}>Hacerlo otra vez</button></div></>;
  }
  const [, a, b] = PARES[x.i]; const caras: [string, number][] = x.orden[x.i] ? [[a, 1], [b, -1]] : [[b, -1], [a, 1]]; const elegir = (v: number) => { const mia = propia.trim(); setX({ ...x, i: x.i + 1, r: [...x.r, v], propias: mia ? [...x.propias, mia] : x.propias }); setPropia(""); };
  return (
    <>
      <Cabecera volver={{ href: "#/estilo", texto: "Tu archivo" }} titulo={<>¿Cuál <b>dirías tú</b>?</>} sub="Elige sin pensarlo mucho. No hay buenas ni malas." />
      <div className="mb-5 h-1.5 overflow-hidden rounded-full bg-petalo" role="progressbar" aria-valuemin={0} aria-valuemax={PARES.length} aria-valuenow={x.i} aria-label={`Pareja ${x.i + 1} de ${PARES.length}`}><i className="block h-full rounded-full bg-rosa transition-[width] duration-500" style={{ width: `${(x.i / PARES.length) * 100}%` }} /></div>
      <div key={x.i} className="vista grid grid-cols-2 gap-4 max-md:grid-cols-1">{caras.map(([t, v], k) => <button key={t} type="button" onClick={() => elegir(v)} className={cx("tarjeta alza grid min-h-[230px] content-center p-8 text-left max-sm:min-h-[150px] max-sm:p-6", k ? "crema" : "petalo")}><span className="text-[clamp(21px,2vw,29px)] font-medium leading-[1.24] tracking-[-.02em]">{t}</span></button>)}</div>
      <form className="mt-5 flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (propia.trim()) elegir(0); }}><label className="campo min-w-[260px] flex-1"><span>¿Ninguna? Escríbela como la dirías</span><input className="entrada" maxLength={200} value={propia} onChange={(e) => setPropia(e.target.value)} /></label>{propia.trim() && <button type="submit" className="boton fuerte">Seguir con la mía</button>}</form>
      <div className="mt-5 flex items-center gap-2">{x.i > 0 && <button type="button" className="boton quieto chico" onClick={() => setX({ ...x, i: x.i - 1, r: x.r.slice(0, -1) })}>Anterior</button>}<button type="button" className="boton quieto chico" onClick={() => elegir(0)}>Las dos me sirven</button><span className="menor ml-auto tabular-nums">{x.i + 1} de {PARES.length}</span></div>
    </>
  );
}

function Contarle() {
  const { d, api, recargar, avisar, pedir } = usePanel(); const [t, setT] = useState(""); const [donde, setDonde] = useState(() => d.cerebro.find((s) => s.estado === "vacio")?.seccion || d.cerebro[0]?.seccion || "");
  const agregar = async () => { const x = t.trim(); if (!x) return; if (donde === "olmo") await pedir("estilo", `Agrega esto a mi archivo, en la parte que le toque: "${x}"`, { titulo: `Sobre mí: ${x}` }); else { const s = d.cerebro.find((k) => k.seccion === donde)!; await api(`/cerebro/${s.seccion}`, { contenido: `${s.contenido.trimEnd()}${s.contenido.trim() ? "\n" : ""}- ${x}`, estado: s.estado === "por_confirmar" ? "por_confirmar" : "confirmado" }); await recargar(); avisar(`Quedó en "${s.titulo}".`); } setT(""); };
  return (
    <div className="sticky bottom-5 z-10 mt-5 rounded-[28px] bg-white p-2.5 shadow-[var(--sombra-alta),0_44px_0_24px_#fff7fa] [clip-path:inset(-60px_-30px_-24px_-30px)] max-md:bottom-[94px] max-sm:static max-sm:shadow-[var(--sombra)] max-sm:[clip-path:none]"><AreaCreciente valor={t} cambiar={setT} maxLength={400} aria-label="Cuéntale algo nuevo sobre ti" placeholder="Cuéntale algo nuevo sobre ti" className="px-4 pb-1.5 pt-2 text-[16px]" /><div className="flex flex-wrap items-center gap-2"><select className="entrada !min-h-[38px] !w-auto !rounded-full !border-0 !bg-rubor !py-1.5 !text-[14px]" aria-label="En qué parte" value={donde} onChange={(e) => setDonde(e.target.value)}>{d.cerebro.map((s) => <option key={s.seccion} value={s.seccion}>{s.titulo}</option>)}<option value="olmo">Que Olmo decida</option></select><Boton tipo="fuerte chico" className="ml-auto" disabled={!t.trim()} alHacer={agregar}>Agregar al archivo</Boton></div></div>
  );
}
export function Estilo() {
  const { d, ruta, api, recargar, avisar, copiar } = usePanel(); const [modo, setModo] = useState("leer");
  if (ruta.id === "voz") return <Comparador />;
  const ok = d.cerebro.filter((s) => s.estado === "confirmado").length; const nombre = archivo(d.ajustes.nombre); const lecturas = d.lecturas || []; const cuando = d.cerebro.map((s) => s.actualizado || "").sort().at(-1);
  const portada = [["nombre", d.ajustes.nombre || "sin escribir"], ["usuario", d.ajustes.usuario ? `@${d.ajustes.usuario.replace(/^@/, "")}` : "sin escribir"], ["confirmado", `${ok} de ${d.cerebro.length} partes`]]; const md = `---\n${portada.map(([a, b]) => `${a}: ${b}`).join("\n")}\n---\n\n${d.cerebro.map((s) => `## ${s.titulo}${s.estado === "por_confirmar" ? " (por confirmar)" : ""}\n\n${s.contenido || "_Vacío._"}`).join("\n\n")}\n`; const orden = 'Lee mi chat "[nombre del chat]" y propón en mi equipo lo que aprendas de mi estilo';
  return (
    <>
      <Cabecera titulo={<b>{nombre}</b>} sub="El archivo que todos leen antes de escribir. Lo que dice por confirmar es una suposición: hasta que lo confirmes, nadie lo trata como un hecho."><Opciones nombre="Cómo verlo" valor={modo} lista={[["leer", "Leer"], ["md", "Markdown"]]} cambiar={setModo} chico /><button type="button" className="boton" onClick={() => void copiar(md, "Archivo copiado.")}><Copy size={15} />Copiar el archivo</button>{!d.voz && <a className="boton fuerte" href="#/estilo/voz">Descubrir cómo sueno</a>}</Cabecera>
      <div className="grid grid-cols-[190px_minmax(0,1fr)_290px] items-start gap-6 max-xl:grid-cols-[minmax(0,1fr)_280px] max-lg:grid-cols-1">
        <nav aria-label="En este archivo" className="sticky top-6 max-xl:hidden"><h2 className="menor mb-2 px-3">En este archivo</h2><ul>{d.cerebro.map((s) => <li key={s.seccion}><button type="button" className="flex w-full items-center gap-2.5 rounded-full border-0 bg-transparent px-3 py-2 text-left text-[14.5px] font-medium hover:bg-white/80" onClick={() => document.getElementById(`parte-${s.seccion}`)?.scrollIntoView({ behavior: "smooth" })}><i className={cx("size-2 flex-none rounded-full", s.estado === "confirmado" ? "bg-[#3aa06d]" : s.estado === "vacio" ? "border border-bruma" : "bg-mantequilla")} title={ESTADO[s.estado][0]} />{s.titulo}</button></li>)}</ul></nav>
        <div className="min-w-0">
          <article className="tarjeta lisa p-8 max-sm:p-5">{modo === "md" ? <pre className="overflow-x-auto whitespace-pre-wrap text-[14px] leading-[1.65]" style={{ fontFamily: "ui-monospace, Consolas, monospace" }}>{md}</pre> : <><header className="mb-7 flex items-center gap-5 border-b border-linea pb-7 max-sm:gap-4"><span className="grid size-[92px] flex-none place-items-center rounded-[28px] bg-petalo max-sm:size-[68px]"><Logo tam={56} /></span><dl className="grid min-w-0 gap-1 text-[14.5px]">{portada.map(([a, b]) => <div key={a} className="flex gap-2"><dt className="w-[92px] flex-none text-humo">{a}</dt><dd className="truncate font-medium">{b}</dd></div>)}</dl></header><div>{d.cerebro.map((s) => <Parte key={s.seccion} s={s} />)}</div></>}</article>
          <Contarle />
        </div>
        <aside className="grid gap-4">
          <section className="tarjeta relleno"><h2 className="t-3">Quién lo ha leído</h2>{lecturas.length ? <ul className="mt-2">{lecturas.slice(0, 5).map((l) => { const a = d.estado.equipo.find((x) => x.id === l.quien); return <li key={l.quien + l.cuando} className="flex items-center gap-2.5 py-1.5 text-[14.5px]"><Cara id={a?.id || "olmo"} tam={28} fondo={a ? undefined : "#e5f0fc"} /><strong className="font-semibold">{a?.nombre || l.quien}</strong><span className="menor ml-auto">{hace(l.cuando)}</span></li>; })}</ul> : <p className="menor mt-2">Cuando alguien del equipo lo lea antes de escribir, aparece aquí.</p>}</section>
          <section className="tarjeta crema relleno"><div className="flex items-baseline justify-between"><h2 className="t-3">Cuánto te conoce</h2><span className="text-[14px] font-semibold tabular-nums">{ok} de {d.cerebro.length}</span></div><div className="my-3 h-1.5 overflow-hidden rounded-full bg-[rgba(95,69,0,.14)]"><i className="block h-full rounded-full bg-noche transition-[width] duration-500" style={{ width: `${(ok / Math.max(1, d.cerebro.length)) * 100}%` }} /></div><p className="text-[13.5px] leading-snug text-[#5f4500]">{d.correcciones ? `Has corregido ${plural(d.correcciones, "texto", "textos")}. Olmo compara lo que te propusieron con lo que dejaste.` : "Cada vez que corriges un texto, Olmo guarda el antes y el después. Así aprende."}</p></section>
          {d.cambios.length > 0 && <section className="tarjeta relleno"><h2 className="t-3 mb-1">Qué cambió</h2><ul>{d.cambios.slice(0, 6).map((c) => <li key={c.id} className="border-t border-linea py-3 first:border-0"><strong className="block text-[14.5px] font-semibold">{d.cerebro.find((s) => s.seccion === c.seccion)?.titulo || c.seccion}</strong><span className="menor block !text-[13px]">{c.autor === "tú" ? "Lo cambiaste tú" : `Lo propuso ${d.estado.equipo.find((a) => a.id === c.autor)?.nombre || c.autor}`}, {hace(c.creado)}</span>{c.motivo && <p className="mt-1 text-[13.5px] leading-snug">{c.motivo}</p>}{c.antes && c.antes !== c.despues && <Boton tipo="quieto chico" className="-ml-3 mt-1" alHacer={async () => { await api(`/cerebro/${c.seccion}`, { contenido: c.antes }); await recargar(); avisar("Volvió a como estaba."); }}>Volver al anterior</Boton>}</li>)}</ul></section>}
          <section className="tarjeta relleno"><h2 className="t-3">Traer algo de otro chat</h2><p className="menor mb-3 mt-1.5">Si ya le explicaste algo a Claude en otra conversación, no lo repitas. Abre un chat en esta carpeta y pídele:</p><p className="rounded-[16px] bg-rubor px-3.5 py-3 text-[14px] leading-snug">{orden}</p><button type="button" className="boton chico mt-3" onClick={() => void copiar(orden)}><Copy size={14} />Copiar</button></section>
          {cuando && <p className="menor px-2">Último cambio: {hace(cuando)}.</p>}
        </aside>
      </div>
    </>
  );
}
