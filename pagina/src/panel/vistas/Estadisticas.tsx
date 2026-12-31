"use client";
// Estadísticas: cómo vas y qué repetir. Con pocos videos lo dice, en vez de adivinar.
import { ArrowDownRight, ArrowUpRight, Pencil, Plus, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePanel } from "../estado";
import { Barras, Linea, MapaHoras, MapaSemanas, Paletas, porDia } from "../graficas";
import { usePedirGuion } from "../piezas";
import type { Metrica, Resumen } from "../tipos";
import { Boton, Cabecera, Campo, Cara, LogoRed, Opciones, Portada, Vacio, Ventana } from "../ui";
import { corto, cx, decimal, deCampo, fecha, numero, paraCampo, plural, RED, veces, enFrase } from "../util";

const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const REDES: [string, string][] = [["", "Todas"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"]];
const PERIODOS: [string, string][] = [["30", "30 días"], ["90", "90 días"], ["365", "Un año"]];
const CAMPOS: [keyof Metrica, string][][] = [[["vistas", "Vistas"], ["me_gusta", "Me gusta"], ["comentarios", "Comentarios"]], [["compartidos", "Compartidos"], ["guardados", "Guardados"], ["seg_vistos", "Tiempo medio visto (s)"]]];

function Anotar({ previo, alGuardar, alCerrar }: { previo?: Metrica; alGuardar: () => Promise<void>; alCerrar: () => void }) {
  const { d, api, avisar } = usePanel(); const [b, setB] = useState<Record<string, unknown>>(() => ({ red: "tiktok", titulo: "", url: "", ...previo, publicado: paraCampo(previo?.publicado || new Date()) })); const v = (k: string) => String(b[k] ?? ""); const poner = (k: string, x: string) => setB({ ...b, [k]: x });
  const Numero = (k: string, n: string) => <Campo key={k} nombre={n}><input className="entrada" type="number" min={0} step="any" inputMode="numeric" value={v(k)} onChange={(e) => poner(k, e.target.value)} /></Campo>;
  return (
    <Ventana titulo={previo ? "Actualizar números" : "Anotar un video"} ancho={640} alCerrar={alCerrar} pie={<Boton tipo="fuerte" className="ml-auto" disabled={!v("titulo").trim() || !v("publicado")} alHacer={async () => { await api("/metricas", { ...b, publicado: deCampo(v("publicado")) }); alCerrar(); await alGuardar(); avisar("Anotado."); }}>Guardar</Boton>}>
      <div className="grid gap-5"><Opciones nombre="Red" valor={v("red")} lista={REDES.slice(1)} cambiar={(x) => poner("red", x)} chico />
        <Campo nombre="Título"><input className="entrada" list="mis-guiones" value={v("titulo")} onChange={(e) => poner("titulo", e.target.value)} /><datalist id="mis-guiones">{d.guiones.map((g) => <option key={g.id} value={g.titulo} />)}</datalist></Campo>
        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1"><Campo nombre="Publicado"><input className="entrada" type="datetime-local" value={v("publicado")} onChange={(e) => poner("publicado", e.target.value)} /></Campo>{Numero("duracion", "Dura (segundos)")}</div>
        {CAMPOS.map((f, i) => <div key={i} className="grid grid-cols-3 gap-4 max-sm:grid-cols-1">{f.map(([k, n]) => Numero(k, n))}</div>)}
        <p className="menor">En TikTok están en el video, en &quot;Más datos&quot;. Llena solo los que tengas: lo que falta queda vacío, no en cero.</p></div>
    </Ventana>
  );
}
function Cambio({ ahora, antes }: { ahora: number | null | undefined; antes: number | null | undefined }) {
  if (ahora == null || !antes) return null; const c = Math.round(((ahora - antes) / antes) * 100); if (!c) return <span className="menor !text-[12.5px]">igual</span>;
  return <span className={cx("inline-flex items-center text-[12.5px] font-semibold tabular-nums", c > 0 ? "text-menta-fuerte" : "text-humo")}>{c > 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{numero(Math.abs(c))} %</span>;
}
type Orden = "vistas" | "me_gusta" | "comentarios" | "compartidos" | "guardados" | "retencion" | "publicado";

export function Estadisticas() {
  const { d, modo, api, avisar, recargar, pedir, medio, cambiarModo } = usePanel(); const guionDe = usePedirGuion(); const [red, setRed] = useState(""); const [dias, setDias] = useState(modo === "muestra" ? "30" : "90"); const [r, setR] = useState<Resumen | null>(null); const [error, setError] = useState(""); const [anota, setAnota] = useState<Metrica | true | null>(null); const [mapa, setMapa] = useState("semanas"); const [orden, setOrden] = useState<Orden>("vistas"); const [todas, setTodas] = useState(false);
  const traer = useCallback(async () => { try { setR(await api<Resumen>(`/metricas?red=${red}&dias=${dias}`)); setError(""); } catch (e) { setError((e as Error).message); } }, [api, red, dias]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void traer(); }, [traer, d]);
  const conRed = Boolean(d.conexiones.buffer.canales?.length) || d.conexiones.instagram.lista; const alGuardar = async () => { await recargar(); await traer(); };
  const foto = useCallback((v: Metrica) => { const g = d.guiones.find((x) => x.titulo === v.titulo); const p = v.portada || g?.portada || ""; return <Portada className="!h-full !rounded-none" imagen={p ? (/^(https?:|data:|\/)/.test(p) ? p : medio(p)) : undefined} texto={v.titulo} tono={v.id} sinTexto />; }, [d.guiones, medio]);
  const con = useMemo(() => (r?.videos || []).filter((v) => v.vistas != null), [r]); const puntos = useMemo(() => con.map((v) => ({ clave: v.id, fecha: v.publicado, valor: v.vistas!, titulo: v.titulo, foto: foto(v), url: v.url || undefined, detalle: [r?.tipica && con.length > 2 ? `${veces(v.vistas! / r.tipica)} veces lo normal` : "", `${RED[v.red]}, ${fecha(v.publicado, { day: "numeric", month: "short" })}`].filter(Boolean) })), [con, r, foto]);
  const cabeza = (
    <Cabecera titulo={<>Cómo <b>vas</b></>} sub={conRed ? "Los números se actualizan solos mientras el panel esté abierto. Iris solo saca conclusiones cuando hay videos suficientes." : "Conecta tus redes y los números llegan solos. También puedes anotarlos a mano."}>
      {conRed && <Boton espera="Trayendo…" alHacer={async () => { const x = await api("/sincronizar", { que: "numeros" }); avisar(`${plural(x.numeros || 0, "video actualizado", "videos actualizados")}.`); await alGuardar(); }}>Actualizar</Boton>}
      <button type="button" className="boton" onClick={() => setAnota(true)}><Plus size={17} />Anotar un video</button>{con.length >= 5 && <Boton tipo="fuerte" alHacer={() => pedir("metricas", "Lee mis números: qué funcionó, por qué y qué pruebo en el próximo video.", { titulo: "Leer mis números" })}>Que Iris los lea</Boton>}
    </Cabecera>
  );
  const ventana = anota && <Anotar previo={anota === true ? undefined : anota} alCerrar={() => setAnota(null)} alGuardar={alGuardar} />;
  if (!r) return <>{cabeza}{error ? <p className="nota mal">{error}</p> : <p className="menor">Sumando…</p>}</>;
  const seguidoresRed = red || (new Set(r.seguidores.map((s) => s.red)).size === 1 ? r.seguidores[0]?.red : ""); const seg = r.seguidores.filter((s) => s.red === seguidoresRed).map((s) => ({ dia: s.dia, valor: s.seguidores }));
  if (!r.n && !r.videos.length && !red) return (
    <>{cabeza}<div className="tarjeta seda grid min-h-[380px] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-end gap-8 p-8 max-lg:grid-cols-1 max-sm:p-6"><div className="sombra-texto"><h2 className="t-2 max-w-[14ch]">Tu cuenta <b>apenas empieza</b></h2><p className="mt-4 max-w-[46ch] text-[16px]">Con el primer video ves tus vistas. Con cinco, Iris empieza a comparar. Con unos veinte se ve qué día y qué duración te sirven.</p></div>
      <div className="flex flex-wrap justify-end gap-2 max-lg:justify-start">{!conRed && <a className="boton fuerte" href="#/conexiones">Conectar mis redes</a>}{modo !== "muestra" && <button type="button" className="boton vidrio-b" onClick={() => cambiarModo("muestra")}>Verlo con datos de ejemplo</button>}</div></div>
      {seg.length > 1 && <section className="tarjeta relleno mt-4"><h2 className="t-3 mb-4">Seguidores en {RED[seguidoresRed]}</h2><Linea datos={seg} nombre="Seguidores" alto={150} /></section>}{ventana}</>
  );
  const t = r.totales; const a = r.antes?.n ? r.antes : null; const mejorVideo = r.ranking[0]; const comentado = [...con].sort((x, y) => (y.comentarios || 0) - (x.comentarios || 0))[0]; const conDur = con.filter((v) => v.duracion); const por = (x: number | null, k: number) => (x != null && t.vistas ? (x / t.vistas) * k : null); const porA = (x: number | null | undefined, k: number) => (x != null && a?.totales.vistas ? (x / a.totales.vistas) * k : null);
  const cifras: [string, string, number | null | undefined, number | null | undefined][] = ([["Me gusta", corto(t.me_gusta), t.me_gusta, a?.totales.me_gusta], ["Comentarios", corto(t.comentarios), t.comentarios, a?.totales.comentarios], ["Compartidos", corto(t.compartidos), t.compartidos, a?.totales.compartidos], ["Guardados", corto(t.guardados), t.guardados, a?.totales.guardados], ["Videos publicados", numero(r.n), r.n, a?.n], ["Un video normal", corto(r.tipica), r.tipica, a?.tipica], ["Me gusta por cada 100 vistas", t.me_gusta == null ? "—" : decimal(por(t.me_gusta, 100) || 0), por(t.me_gusta, 100), porA(a?.totales.me_gusta, 100)], ["Comentarios por cada 1.000", t.comentarios == null ? "—" : decimal(por(t.comentarios, 1000) || 0), por(t.comentarios, 1000), porA(a?.totales.comentarios, 1000)], ["Duración promedio", conDur.length ? `${Math.round(conDur.reduce((s, v) => s + v.duracion!, 0) / conDur.length)} s` : "—", null, null]] as [string, string, number | null, number | null][]).filter((x) => x[1] !== "—");
  const datos = con.map((v) => ({ fecha: v.publicado, valor: v.vistas!, titulo: v.titulo })); const diasBuenos = porDia(datos).filter((x) => x.n >= 2).sort((x, y) => y.vistas - x.vistas); const mejorDia = r.n >= 8 && diasBuenos.length > 1 && diasBuenos[0].vistas > (r.tipica || 0) * 1.15 ? diasBuenos[0].dia : undefined;
  const firme = <X extends { n: number; vistas: number }>(l: X[]) => { const x = l.filter((k) => k.n >= 2).sort((p, q) => q.vistas - p.vistas); return x.length > 1 && x[0].vistas > x[1].vistas * 1.12 ? x[0] : null; }; const dur = firme(r.duraciones); const formatos = r.formatos || []; const forma = firme(formatos);
  const filas = [...r.ranking].sort((x, y) => (orden === "publicado" ? y.publicado.localeCompare(x.publicado) : (y[orden] ?? -1) - (x[orden] ?? -1)));
  const Col = ({ k, n }: { k: Orden; n: string }) => <th scope="col" aria-sort={orden === k ? "descending" : undefined} className="px-2 pb-2 text-right font-medium"><button type="button" className={cx("border-0 bg-transparent p-0 hover:underline", orden === k ? "font-semibold text-tinta underline decoration-rosa decoration-2 underline-offset-4" : "text-humo")} onClick={() => setOrden(k)}>{n}</button></th>;
  return (
    <>
      {cabeza}
      <div className="mb-5 flex flex-wrap gap-3"><Opciones nombre="Red" valor={red} lista={REDES} cambiar={setRed} chico /><Opciones nombre="Periodo" valor={dias} lista={PERIODOS} cambiar={setDias} chico /></div>
      {error && <p className="nota mal mb-4">{error}</p>}
      {!r.n ? <Vacio titulo="Nada en este periodo" detalle="Cambia la red o amplía los días." /> : (
        <div className="grid grid-cols-12 items-start gap-4">
          <section className="tarjeta lisa col-span-8 flex flex-col justify-between self-stretch p-7 max-xl:col-span-12 max-sm:p-5"><div className="flex flex-wrap items-end gap-x-4 gap-y-1"><strong className="cifra text-[clamp(60px,8.4vw,124px)]">{corto(t.vistas)}</strong><span className="pb-2 leading-snug"><span className="block text-[17px] font-medium">vistas en {dias === "365" ? "el último año" : `los últimos ${dias} días`}</span><Cambio ahora={t.vistas} antes={a?.totales.vistas} /></span></div>
            <div className="mt-4"><Paletas puntos={puntos} marca={r.n > 2 ? r.tipica : null} alto={420} />{r.n > 2 && r.tipica ? <p className="menor mt-2 sm:hidden">La línea punteada es lo normal: {numero(r.tipica)} vistas.</p> : null}</div></section>
          <section className="tarjeta relleno col-span-4 flex flex-col self-stretch max-xl:col-span-12">
            {seg.length > 1 && <div className="mb-5 border-b border-linea pb-5"><div className="mb-3 flex items-baseline justify-between"><span><strong className="cifra text-[42px]">{corto(seg.at(-1)!.valor)}</strong> <span className="menor">seguidores en {RED[seguidoresRed]}</span></span></div><Linea datos={seg} nombre="Seguidores" /></div>}
            <dl className="mb-5 grid flex-1 grid-cols-2 content-between gap-x-5 gap-y-4 max-xl:grid-cols-4 max-md:grid-cols-2">{cifras.map(([n, v, x, y]) => <div key={n}><dt className="menor !text-[13px] leading-tight">{n}</dt><dd className="mt-1 flex items-baseline gap-1.5"><span className="cifra text-[27px]">{v}</span><Cambio ahora={x} antes={y} /></dd></div>)}</dl>
            {mejorVideo && <p className="menor mt-auto border-t border-linea pt-4">El mejor: <strong className="font-semibold text-tinta">{enFrase(mejorVideo.titulo)}</strong>, {corto(mejorVideo.vistas)} vistas.{comentado?.comentarios ? <> El más comentado: <strong className="font-semibold text-tinta">{enFrase(comentado.titulo)}</strong>, {numero(comentado.comentarios)}.</> : null}{a ? ` Los cambios son frente a los ${dias} días anteriores.` : ""}</p>}
          </section>

          <section className="tarjeta relleno col-span-7 max-xl:col-span-12"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="t-2 !text-[25px]">{mejorDia === undefined ? <>Cuándo <b>publicaste</b></> : <>El <b>{DIAS[mejorDia]}</b> es tu mejor día</>}</h2><Opciones nombre="Cómo verlo" valor={mapa} lista={[["semanas", "Por día"], ["horas", "Por hora"]]} cambiar={setMapa} chico /></div>{mapa === "semanas" ? <MapaSemanas videos={datos} mejor={mejorDia} /> : <MapaHoras mapa={r.mapa} />}</section>
          <section className="tarjeta relleno col-span-5 self-stretch max-xl:col-span-12"><h2 className="t-2 mb-5 !text-[25px]">{dur ? <>Te va mejor con <b>{dur.nombre.toLowerCase()}</b></> : <>Cuánto <b>duran</b></>}</h2>{r.duraciones.length ? <><Barras lista={r.duraciones.map((x) => ({ clave: x.nombre, nombre: x.nombre, nota: plural(x.n, "video", "videos"), valor: x.vistas }))} resalta={Boolean(dur)} /><p className="menor mt-4">Vistas de un video normal en cada duración.</p></> : <p className="menor">Anota la duración de tus videos para comparar.</p>}</section>

          {formatos.length > 0 && <section className="tarjeta relleno col-span-5 max-xl:col-span-12"><h2 className="t-2 mb-5 !text-[25px]">{forma ? <>Lo que más jala: <b>{forma.nombre.toLowerCase()}</b></> : <>Por <b>tipo de video</b></>}</h2><Barras lista={formatos.map((x) => { const v = r.ranking.find((k) => k.id === x.mejor); return { clave: x.nombre, nombre: x.nombre, nota: plural(x.n, "video", "videos"), valor: x.vistas, foto: v ? foto(v) : undefined }; })} resalta={Boolean(forma)} /></section>}
          <section className={cx("tarjeta crema relleno self-stretch max-xl:col-span-12", formatos.length ? "col-span-7" : "col-span-12")}><div className="mb-3 flex items-center gap-3"><Cara id="iris" tam={38} fondo="#fff" /><h2 className="t-3">Lo que dicen los números</h2></div><ul>{r.lecturas.map((l) => <li key={l.texto} className="border-t border-[rgba(92,68,38,.16)] py-3 text-[15.5px] leading-snug first:border-0">{l.texto}{r.n >= 5 && !l.firme && <span className="mt-0.5 block text-[13px] text-[#6b5636]">Todavía son pocos videos: tómalo como pista.</span>}</li>)}</ul></section>

          {d.propuestas.length > 0 && <section className="tarjeta petalo relleno col-span-12"><h2 className="t-2 mb-4 !text-[25px]">Lo que yo <b>grabaría ahora</b></h2><ol className="grid grid-cols-3 gap-3 max-xl:grid-cols-2 max-md:grid-cols-1">{d.propuestas.slice(0, 3).map((p) => <li key={p.titulo} className="flex flex-col rounded-[22px] bg-white p-5"><strong className="t-4">{p.titulo}</strong><p className="menor mb-4 mt-1.5">{p.porque}</p><Boton tipo="chico" className="mt-auto w-fit" alHacer={() => guionDe(p)}>Pedir guion</Boton></li>)}</ol></section>}

          <section className="tarjeta lisa relleno col-span-12 min-w-0"><h2 className="t-2 mb-4 !text-[25px]">Cada video, <b>en orden</b></h2><div className="overflow-x-auto"><table className="w-full min-w-[820px] border-collapse text-[14px]"><thead><tr className="text-[13px]"><th scope="col" className="pb-2 text-left font-medium text-humo">Video</th><Col k="publicado" n="Publicado" /><Col k="vistas" n="Vistas" /><Col k="me_gusta" n="Me gusta" /><Col k="comentarios" n="Coment." /><Col k="compartidos" n="Comp." /><Col k="guardados" n="Guard." /><Col k="retencion" n="Lo que ven" /><th aria-label="Acciones" /></tr></thead>
            <tbody>{filas.slice(0, todas ? 400 : 10).map((v) => <tr key={v.id} className="border-t border-linea"><td className="py-2.5 pr-3"><span className="flex items-center gap-3"><span className="block h-[46px] w-[28px] flex-none overflow-hidden rounded-[8px]">{foto(v)}</span><span className="min-w-0"><span className="line-clamp-1 font-semibold">{v.url ? <a href={v.url} target="_blank" rel="noopener noreferrer" className="no-underline hover:underline">{v.titulo}</a> : v.titulo}</span><span className="menor flex items-center gap-1.5 !text-[13px]"><LogoRed red={v.red} tam={12} />{v.veces && r.n > 2 ? `${veces(v.veces)} veces lo normal` : RED[v.red]}</span></span></span></td>
              <td className="px-2 text-right">{fecha(v.publicado, { day: "numeric", month: "short" })}</td>{[v.vistas, v.me_gusta, v.comentarios, v.compartidos, v.guardados].map((x, i) => <td key={i} className={cx("px-2 text-right tabular-nums", i === 0 && "font-semibold")}>{numero(x)}</td>)}<td className="px-2 text-right tabular-nums">{v.retencion ? `${Math.round(v.retencion * 100)} %` : "—"}</td>
              <td className="w-[72px] whitespace-nowrap text-right">{v.origen === "a mano" && <><button type="button" className="redondo chico quieto" aria-label={`Actualizar ${v.titulo}`} onClick={() => setAnota(v)}><Pencil size={14} /></button><button type="button" className="redondo chico quieto" aria-label={`Borrar ${v.titulo}`} onClick={async () => { try { await api(`/metricas/${v.id}`, undefined, "DELETE"); await alGuardar(); } catch (e) { avisar((e as Error).message, { tipo: "mal" }); } }}><X size={15} /></button></>}</td></tr>)}</tbody></table></div>{filas.length > 10 && !todas && <button type="button" className="boton chico mt-4" onClick={() => setTodas(true)}>Ver los {filas.length}</button>}</section>
        </div>
      )}
      {ventana}
    </>
  );
}
