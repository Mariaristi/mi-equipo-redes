// Lo que se le puede hacer a una edición. Claude usa estas mismas operaciones desde sus herramientas y tú desde la pantalla:
// reciben la mesa, la cambian y cuentan en una frase qué pasó.
import {
  anclar, cuentas, limpia, resolver, trozos, versionVacia,
  type Ancla, type CambioRed, type Capa, type ClipEd, type ColorTexto, type Corte, type Encuadre, type EstiloTexto, type Linea, type Lugar, type ModoSubtitulos, type Movimiento, type Plan, type PortadaRed, type RedVideo, type Texto, type TipoEfecto, type Version,
} from "./linea.ts";

export class ErrorEdicion extends Error { codigo = 422; }
export interface Mesa { plan: Plan; versiones: Record<RedVideo, Version>; clips: ClipEd[] }
/** Qué cambió y dónde: con eso la pantalla lleva el cursor de Claude hasta allá. */
export interface Hecho { texto: string; toca: string[]; de?: number; a?: number; red?: RedVideo; avisos: string[] }

const NOMBRE: Record<RedVideo, string> = { instagram: "Instagram", tiktok: "TikTok" };
export const segundos = (s: number, d = 1) => s.toFixed(d).replace(".", ",").replace(/,0+$/, "");
const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const num = (v: unknown, min: number, max: number, si: number) => { const n = typeof v === "string" ? Number(v.replace(",", ".")) : Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : si; };
const de = <T extends string>(v: unknown, opciones: readonly T[], si: T, que: string): T => { if (v === undefined || v === null) return si; if (!opciones.includes(v as T)) throw new ErrorEdicion(`${que}: usa ${opciones.map((x) => (x ? `"${x}"` : "vacío")).join(", ")}.`); return v as T; };
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const nuevoId = (m: Mesa, letra: string) => `${letra}${m.plan.sig++}`;
const encuadre = (e: Partial<Encuadre> | undefined, previo?: Encuadre): Encuadre => ({ x: num(e?.x, 0, 1, previo?.x ?? 0.5), y: num(e?.y, 0, 1, previo?.y ?? 0.5), escala: num(e?.escala, 1, 4, previo?.escala ?? 1) });

export const lineaDe = (m: Mesa, red?: RedVideo | null): Linea => resolver(m.plan, red ? m.versiones[red] : null, m.clips, red || "instagram");
function clipDe(m: Mesa, id: unknown): ClipEd { const c = m.clips.find((x) => x.id === Number(id)); if (!c) throw new ErrorEdicion(`El clip ${id} no está en esta edición. Hay: ${m.clips.map((x) => x.id).join(", ") || "ninguno"}.`); return c; }
function corteDe(m: Mesa, id: unknown): Corte { const c = m.plan.cortes.find((x) => x.id === id); if (!c) throw new ErrorEdicion(`No hay un corte "${id}". Hay: ${m.plan.cortes.map((x) => x.id).join(", ") || "ninguno"}.`); return c; }
/** Un segundo del video terminado, amarrado al corte donde cae. */
function ancla(m: Mesa, en: unknown, red?: RedVideo | null): Ancla {
  const l = lineaDe(m, red); if (!l.tramos.length) throw new ErrorEdicion("Primero monta el corte: todavía no hay nada en la línea de tiempo."); const t = num(en, 0, Infinity, 0);
  if (t >= l.dura) throw new ErrorEdicion(`El video dura ${segundos(l.dura)} segundos y pediste el segundo ${segundos(t)}.`);
  const a = anclar(l, t)!; return { corte: a.corte, en: r3(a.en * (red ? m.versiones[red].ritmo || 1 : 1)) };
}

// ————— Cortar —————
export interface PedidoCorte { clip: number; desde: number; hasta: number; vel?: number; modo?: Corte["modo"]; encuadre?: Partial<Encuadre>; movimiento?: Movimiento; mudo?: boolean }
/** Corre los bordes para que ninguna palabra quede partida. */
function sinPartir(c: ClipEd, desde: number, hasta: number): { desde: number; hasta: number; movio: boolean } {
  const p = c.analisis?.palabras || []; let d = desde; let h = hasta;
  const a = p.find((x) => d > x.d + 0.06 && d < x.h - 0.02); if (a) d = d - a.d < (a.h - a.d) * 0.6 ? Math.max(0, a.d - 0.04) : a.h + 0.01;
  const b = p.find((x) => h > x.d + 0.02 && h < x.h - 0.03); if (b) h = h - b.d > (b.h - b.d) * 0.4 ? b.h + 0.06 : b.d - 0.01;
  h = Math.min(h, c.duracion ?? h); return h - d >= 0.1 ? { desde: r3(d), hasta: r3(h), movio: Math.abs(d - desde) > 0.02 || Math.abs(h - hasta) > 0.02 } : { desde, hasta, movio: false };
}
function armarCorte(m: Mesa, x: Partial<PedidoCorte>, id: string, previo?: Corte): { corte: Corte; movio: boolean } {
  const c = clipDe(m, x.clip ?? previo?.clip); const foto = c.duracion === null; const tope = c.duracion ?? 20; const cruda = { desde: num(x.desde, 0, tope, previo?.desde ?? 0), hasta: num(x.hasta, 0, tope, previo?.hasta ?? Math.min(tope, foto ? 3 : tope)) };
  if (cruda.hasta - cruda.desde < 0.1) throw new ErrorEdicion(`El corte del clip ${c.id} queda vacío: va de ${segundos(cruda.desde)} a ${segundos(cruda.hasta)} y el clip dura ${segundos(tope)}.`);
  const mudo = x.mudo ?? previo?.mudo ?? false; const s = foto || mudo ? { ...cruda, movio: false } : sinPartir(c, cruda.desde, cruda.hasta); const acostado = (c.ancho || 9) > (c.alto || 16);
  return { movio: s.movio, corte: { id, clip: c.id, desde: s.desde, hasta: s.hasta, vel: num(x.vel, 0.5, 4, previo?.vel ?? 1), encuadre: encuadre(x.encuadre, previo?.encuadre), modo: de(x.modo, ["lleno", "completo"], previo?.modo ?? (acostado ? "completo" : "lleno"), "modo"), movimiento: de(x.movimiento, ["", "acercar", "alejar"], previo?.movimiento ?? "", "movimiento"), mudo } };
}
/** Lo que iba sobre un corte que ya no está se suelta: si no, reaparecería en otro lado. */
function soltar(m: Mesa): number {
  const hay = new Set(m.plan.cortes.map((c) => c.id)); const antes = m.plan.capas.length + m.plan.textos.length + m.plan.enfasis.length + m.plan.efectos.length; const si = (x: { ancla: Ancla }) => hay.has(x.ancla.corte);
  m.plan.capas = m.plan.capas.filter(si); m.plan.textos = m.plan.textos.filter(si); m.plan.enfasis = m.plan.enfasis.filter(si); m.plan.efectos = m.plan.efectos.filter(si); let red = 0;
  for (const v of Object.values(m.versiones)) { if (v.cortes) { v.cortes = v.cortes.filter((id) => hay.has(id)); if (!v.cortes.length) v.cortes = null; } const n = v.agregar.length; v.agregar = v.agregar.filter(si); red += n - v.agregar.length; }
  return antes - (m.plan.capas.length + m.plan.textos.length + m.plan.enfasis.length + m.plan.efectos.length) + red;
}
export function montar(m: Mesa, pedido: { cortes: PedidoCorte[] }): Hecho {
  if (!Array.isArray(pedido.cortes) || !pedido.cortes.length) throw new ErrorEdicion("Manda al menos un corte."); const viejos = [...m.plan.cortes]; const avisos: string[] = []; let movidos = 0;
  // Un pedazo que ya estaba conserva su nombre: así no se pierde lo que tiene encima.
  const cruce = (a: { desde: number; hasta: number }, b: { desde: number; hasta: number }) => Math.max(0, Math.min(a.hasta, b.hasta) - Math.max(a.desde, b.desde));
  const cortes = pedido.cortes.map((x) => { const armado = armarCorte(m, x, ""); if (armado.movio) movidos++; const c = armado.corte; let k = -1; let mejor = 0.5; viejos.forEach((v, i) => { const q = v.clip === c.clip ? cruce(v, c) / Math.min(v.hasta - v.desde, c.hasta - c.desde) : 0; if (q > mejor) { mejor = q; k = i; } }); c.id = k < 0 ? nuevoId(m, "c") : viejos.splice(k, 1)[0].id; return c; });
  const primera = !m.plan.cortes.length; m.plan.cortes = cortes; const sueltos = soltar(m); const l = lineaDe(m);
  if (movidos) avisos.push(`Corrí ${plural(movidos, "borde", "bordes")} para no partir palabras.`); if (sueltos) avisos.push(`Se ${sueltos === 1 ? "soltó 1 cosa que iba" : `soltaron ${sueltos} cosas que iban`} sobre cortes que ya no están.`);
  return { texto: `${primera ? "Primer corte" : "Corte nuevo"}: ${plural(cortes.length, "pedazo", "pedazos")}, ${segundos(l.dura)} segundos`, toca: cortes.map((c) => c.id), de: 0, a: l.dura, avisos };
}
export function ajustarCorte(m: Mesa, x: Partial<PedidoCorte> & { corte: string; mover_a?: number; partir_en?: number; eliminar?: boolean }): Hecho {
  const c = corteDe(m, x.corte); const i = m.plan.cortes.indexOf(c); const avisos: string[] = [];
  if (x.eliminar) { const l = lineaDe(m); const t = l.tramos.find((q) => q.id === c.id); m.plan.cortes.splice(i, 1); const s = soltar(m); if (s) avisos.push(`Se fue también lo que tenía encima (${s}).`); return { texto: `Sacó un pedazo de ${segundos((c.hasta - c.desde) / c.vel)} segundos`, toca: [], de: t?.de, a: t?.de, avisos }; }
  if (x.partir_en !== undefined) {
    const t = lineaDe(m).tramos.find((q) => q.id === c.id)!; const p = r3(c.desde + (num(x.partir_en, 0, Infinity, 0) - t.de) * c.vel); if (p <= c.desde + 0.1 || p >= c.hasta - 0.1) throw new ErrorEdicion(`Para partir ${c.id}, elige un segundo entre ${segundos(t.de + 0.1)} y ${segundos(t.a - 0.1)}.`);
    const b: Corte = { ...c, id: nuevoId(m, "c"), desde: p, encuadre: { ...c.encuadre } }; const parte = (p - c.desde) / c.vel; c.hasta = p; m.plan.cortes.splice(i + 1, 0, b);
    const pasar = (l: { ancla: Ancla }[]) => l.forEach((q) => { if (q.ancla.corte === c.id && q.ancla.en >= parte) q.ancla = { corte: b.id, en: r3(q.ancla.en - parte) }; }); pasar(m.plan.capas); pasar(m.plan.textos); pasar(m.plan.enfasis); pasar(m.plan.efectos);
    for (const v of Object.values(m.versiones)) { pasar(v.agregar); const k = v.cortes?.indexOf(c.id) ?? -1; if (k >= 0) v.cortes!.splice(k + 1, 0, b.id); }
    return { texto: `Partió un pedazo en dos`, toca: [c.id, b.id], de: t.de, a: t.a, avisos };
  }
  const { corte, movio } = armarCorte(m, x, c.id, c); m.plan.cortes[i] = corte; if (movio) avisos.push("Corrí el borde para no partir una palabra.");
  if (x.mover_a !== undefined) { m.plan.cortes.splice(i, 1); m.plan.cortes.splice(Math.round(num(x.mover_a, 0, m.plan.cortes.length, i)), 0, corte); }
  const t = lineaDe(m).tramos.find((q) => q.id === c.id)!; const dif = (corte.hasta - corte.desde) / corte.vel - (c.hasta - c.desde) / c.vel;
  return { texto: x.mover_a !== undefined ? "Cambió un pedazo de lugar" : Math.abs(dif) > 0.05 ? `${dif < 0 ? "Recortó" : "Alargó"} un pedazo ${segundos(Math.abs(dif))} segundos` : "Ajustó un pedazo", toca: [c.id], de: t.de, a: t.a, avisos };
}

// ————— Encimar —————
export function ponerCapa(m: Mesa, x: { id?: string; clip?: number; desde?: number; en?: number; dura?: number; modo?: Capa["modo"]; vel?: number; encuadre?: Partial<Encuadre>; movimiento?: Movimiento }): Hecho {
  const previo = x.id ? m.plan.capas.find((q) => q.id === x.id) : undefined; if (x.id && !previo) throw new ErrorEdicion(`No hay una capa "${x.id}".`); const c = clipDe(m, x.clip ?? previo?.clip); const avisos: string[] = [];
  const vel = num(x.vel, 0.5, 4, previo?.vel ?? 1); const desde = num(x.desde, 0, c.duracion ?? 0, previo?.desde ?? 0); let dura = num(x.dura, 0.3, 30, previo?.dura ?? 2.5); const queda = c.duracion === null ? Infinity : (c.duracion - desde) / vel;
  if (queda < 0.3) throw new ErrorEdicion(`Al clip ${c.id} no le queda imagen desde el segundo ${segundos(desde)}.`); if (dura > queda) { dura = r3(queda); avisos.push(`El clip solo alcanza para ${segundos(dura)} segundos desde ahí.`); }
  const capa: Capa = { id: previo?.id ?? nuevoId(m, "k"), clip: c.id, desde, ancla: x.en !== undefined || !previo ? ancla(m, x.en) : previo.ancla, dura, vel, modo: de(x.modo, ["lleno", "completo", "arriba", "tarjeta"], previo?.modo ?? ((c.ancho || 9) / (c.alto || 16) < 0.7 ? "lleno" : c.carpeta === "pantalla" ? "tarjeta" : "completo"), "modo"), encuadre: encuadre(x.encuadre, previo?.encuadre), movimiento: de(x.movimiento, ["", "acercar", "alejar"], previo?.movimiento ?? "", "movimiento") };
  if (previo) Object.assign(previo, capa); else m.plan.capas.push(capa); const p = lineaDe(m).capas.find((q) => q.id === capa.id);
  return { texto: `${previo ? "Ajustó" : "Puso encima"} "${c.nombre}"${p ? ` en el segundo ${segundos(p.de)}` : ""}`, toca: [capa.id], de: p?.de, a: p?.a, avisos };
}

// ————— Escribir —————
const ESTILOS = ["gancho", "impacto", "etiqueta", "cinta", "aviso", "numero"] as const; const LUGARES = ["arriba", "centro", "abajo"] as const; const COLORES = ["blanco", "rosa", "amarillo"] as const;
export interface PedidoTexto { id?: string; texto?: string; clave?: string; estilo?: EstiloTexto; en?: number; dura?: number; lugar?: Lugar; color?: ColorTexto; red?: RedVideo | null }
export function ponerTexto(m: Mesa, x: PedidoTexto): Hecho {
  const v = x.red ? m.versiones[x.red] : null; const enPlan = m.plan.textos.find((q) => q.id === x.id); const propio = v?.agregar.find((q) => q.id === x.id) || Object.values(m.versiones).flatMap((q) => q.agregar).find((q) => q.id === x.id); const previo = propio || enPlan; if (x.id && !previo) throw new ErrorEdicion(`No hay un texto "${x.id}".`);
  const texto = String(x.texto ?? previo?.texto ?? "").replace(/\s+/g, " ").trim().slice(0, 140); if (!texto) throw new ErrorEdicion("Falta qué dice el texto."); const estilo = de(x.estilo, ESTILOS, previo?.estilo ?? "etiqueta", "estilo"); const clave = String(x.clave ?? previo?.clave ?? "").trim().slice(0, 60);
  if (estilo === "gancho" && clave && !texto.toLowerCase().includes(clave.toLowerCase())) throw new ErrorEdicion(`En un gancho, la palabra clave ("${clave}") tiene que estar dentro del texto.`);
  const base = { texto, clave, estilo, lugar: de(x.lugar, LUGARES, previo?.lugar ?? (estilo === "etiqueta" ? "abajo" : "arriba"), "lugar"), color: de(x.color, COLORES, previo?.color ?? (estilo === "gancho" ? "amarillo" : "blanco"), "color"), dura: num(x.dura, 0.4, 30, previo?.dura ?? Math.min(5, Math.max(1.4, texto.length / 14 + 0.8))) }; const avisos: string[] = []; let id: string;
  if (v && enPlan && !propio) { // el texto es de todas las redes, pero en esta dice otra cosa
    const c: Version["cambiar"][string] = { ...(v.cambiar[enPlan.id] || {}) }; for (const k of ["texto", "clave", "estilo", "lugar", "color", "dura"] as const) if (x[k] !== undefined) Object.assign(c, { [k]: base[k] }); v.cambiar[enPlan.id] = c; id = enPlan.id;
  } else {
    const t: Texto = { id: previo?.id ?? nuevoId(m, "t"), ancla: x.en !== undefined || !previo ? ancla(m, x.en, x.red) : previo.ancla, ...base, dura: r3(base.dura * (v && x.dura !== undefined ? v.ritmo || 1 : 1)) }; id = t.id;
    if (previo) Object.assign(previo, t); else (v ? v.agregar : m.plan.textos).push(t);
  }
  const red = x.red || undefined; const l = lineaDe(m, red); const p = l.textos.find((q) => q.id === id);
  if (p) { const lee = (p.a - p.de) * 17; if (texto.length > lee) avisos.push(`"${texto.slice(0, 30)}" no alcanza a leerse: dale al menos ${segundos(texto.length / 17)} segundos.`); for (const q of l.textos) if (q.id !== id && q.de < p.a && q.a > p.de && (q.lugar === p.lugar || q.estilo === "impacto" || p.estilo === "impacto")) avisos.push(`Se cruza con el texto ${q.id} ("${q.texto.slice(0, 24)}") entre ${segundos(Math.max(q.de, p.de))} y ${segundos(Math.min(q.a, p.a))}.`); }
  return { texto: `${previo ? "Cambió" : "Escribió"} "${texto.length > 46 ? `${texto.slice(0, 44)}…` : texto}"${red ? ` para ${NOMBRE[red]}` : ""}`, toca: [id], de: p?.de, a: p?.a, red, avisos };
}
export function ponerSubtitulos(m: Mesa, x: { modo?: ModoSubtitulos; lugar?: Lugar; clave?: string[]; correcciones?: { de: string; a: string }[]; red?: RedVideo | null }): Hecho {
  const v = x.red ? m.versiones[x.red] : null; const s = v ? v.subtitulos : m.plan.subtitulos; const avisos: string[] = [];
  if (x.modo !== undefined) s.modo = de<ModoSubtitulos>(x.modo, ["palabra", "tres", "frase", "no"], "tres", "modo"); if (x.lugar !== undefined) s.lugar = de(x.lugar, LUGARES, "abajo", "lugar"); if (x.clave) s.clave = x.clave.map((k) => String(k).trim()).filter(Boolean).slice(0, 60);
  // Lo que se corrige vale para todas las redes: la palabra se dijo una sola vez.
  if (x.correcciones) { const l = m.plan.subtitulos.correcciones; for (const c of x.correcciones) { const q = { de: String(c.de || "").trim().slice(0, 80), a: String(c.a ?? "").trim().slice(0, 80) }; if (!q.de) continue; const i = l.findIndex((k) => limpia(k.de) === limpia(q.de)); if (i < 0) l.push(q); else l[i] = q; } }
  const red = x.red || undefined; const l = lineaDe(m, red); const n = l.bloques.reduce((a, b) => a + b.palabras.length, 0); if (l.subtitulos.modo !== "no" && !n) avisos.push("Todavía no hay palabras para subtitular: ningún clip del corte tiene voz, o falta oírlo.");
  const como: Record<ModoSubtitulos, string> = { palabra: "palabra por palabra", tres: "de a tres palabras", frase: "por frases", no: "sin subtítulos" };
  return { texto: l.subtitulos.modo === "no" ? `Quitó los subtítulos${red ? ` en ${NOMBRE[red]}` : ""}` : `Subtítulos ${como[l.subtitulos.modo]}${red ? ` en ${NOMBRE[red]}` : ""}: ${plural(n, "palabra", "palabras")}${x.correcciones?.length ? `, ${plural(x.correcciones.length, "corregida", "corregidas")}` : ""}`, toca: l.bloques.length ? ["subtitulos"] : [], de: l.bloques[0]?.de, a: l.bloques.at(-1)?.a, red, avisos };
}
export function ponerEnfasis(m: Mesa, x: { puntos: { en: number; dura?: number }[] }): Hecho {
  if (!x.puntos?.length) throw new ErrorEdicion("Di en qué segundos acercar la imagen."); const nuevos = x.puntos.map((p) => ({ id: nuevoId(m, "e"), ancla: ancla(m, p.en), dura: num(p.dura, 0.4, 6, 1.2) })); m.plan.enfasis.push(...nuevos); const l = lineaDe(m).enfasis.filter((e) => nuevos.some((q) => q.id === e.id));
  return { texto: `Acercó la imagen en ${plural(nuevos.length, "palabra", "palabras")} importante${nuevos.length === 1 ? "" : "s"}`, toca: nuevos.map((q) => q.id), de: l[0]?.de, a: l.at(-1)?.a, avisos: [] };
}
export function ponerSonido(m: Mesa, x: { musica?: { clip: number; volumen?: number; desde?: number } | null; efectos?: { en: number; tipo: TipoEfecto }[] }): Hecho {
  const partes: string[] = []; const toca: string[] = []; const avisos: string[] = [];
  if (x.musica === null) { m.plan.musica = null; partes.push("quitó la música"); }
  else if (x.musica) { const c = clipDe(m, x.musica.clip); if (!c.analisis?.audio) throw new ErrorEdicion(`"${c.nombre}" no tiene sonido.`); m.plan.musica = { clip: c.id, volumen: num(x.musica.volumen, 0, 60, 14), desde: num(x.musica.desde, 0, c.duracion ?? 0, 0) }; if (m.plan.musica.volumen > 20) avisos.push("Tu manual pide la música entre 10 y 20 %."); partes.push(`puso "${c.nombre}" bajito, al ${segundos(m.plan.musica.volumen)} %`); toca.push("musica"); }
  if (x.efectos) { const l = x.efectos.map((e) => ({ id: nuevoId(m, "s"), ancla: ancla(m, e.en), tipo: de(e.tipo, ["golpe", "barrido", "clic", "aparece"], "clic", "tipo") })); m.plan.efectos.push(...l); toca.push(...l.map((e) => e.id)); partes.push(`puso ${plural(l.length, "efecto", "efectos")} de sonido`); }
  if (!partes.length) throw new ErrorEdicion("Di qué música o qué efectos van."); const t = partes.join(" y "); return { texto: t[0].toUpperCase() + t.slice(1), toca, avisos };
}
export function quitar(m: Mesa, x: { ids: string[]; red?: RedVideo | null }): Hecho {
  const ids = new Set((x.ids || []).map(String)); if (!ids.size) throw new ErrorEdicion("Di qué quitar."); const v = x.red ? m.versiones[x.red] : null; let n = 0; const fuera = <T extends { id: string }>(l: T[]) => l.filter((q) => { const si = ids.has(q.id); if (si) n++; return !si; });
  if (v) { v.agregar = fuera(v.agregar); for (const id of ids) if ([...m.plan.cortes, ...m.plan.capas, ...m.plan.textos, ...m.plan.enfasis, ...m.plan.efectos].some((q) => q.id === id) && !v.quitar.includes(id)) { v.quitar.push(id); n++; } }
  else { m.plan.cortes = fuera(m.plan.cortes); m.plan.capas = fuera(m.plan.capas); m.plan.textos = fuera(m.plan.textos); m.plan.enfasis = fuera(m.plan.enfasis); m.plan.efectos = fuera(m.plan.efectos); for (const q of Object.values(m.versiones)) { q.agregar = fuera(q.agregar); for (const id of ids) delete q.cambiar[id]; } if (ids.has("musica") && m.plan.musica) { m.plan.musica = null; n++; } soltar(m); }
  if (!n) throw new ErrorEdicion(`No encontré ${[...ids].join(", ")}.`); return { texto: `Quitó ${plural(n, "cosa", "cosas")}${x.red ? ` en ${NOMBRE[x.red]}` : ""}`, toca: [], red: x.red || undefined, avisos: [] };
}

// ————— Adaptar a cada red —————
export interface PedidoRed { red: RedVideo; cortes?: string[] | null; ritmo?: number; subtitulos?: Version["subtitulos"]; quitar?: string[]; textos?: PedidoTexto[]; portada?: Partial<PortadaRed>; descripcion?: string; etiquetas?: string[]; cambios?: CambioRed[] }
export function adaptarRed(m: Mesa, x: PedidoRed): Hecho {
  if (!m.versiones[x.red]) throw new ErrorEdicion('La red es "instagram" o "tiktok".'); if (!m.plan.cortes.length) throw new ErrorEdicion("Primero monta el corte de base."); const v = m.versiones[x.red]; const avisos: string[] = []; const toca: string[] = [];
  if (x.cortes !== undefined) { v.cortes = x.cortes === null ? null : x.cortes.map((id) => corteDe(m, id).id); if (v.cortes && !v.cortes.length) throw new ErrorEdicion("La versión se quedaría sin cortes."); }
  if (x.ritmo !== undefined) v.ritmo = num(x.ritmo, 0.85, 1.35, 1);
  if (x.subtitulos) ponerSubtitulos(m, { ...x.subtitulos, red: x.red }); if (x.quitar?.length) avisos.push(...quitar(m, { ids: x.quitar, red: x.red }).avisos);
  for (const t of x.textos || []) { const h = ponerTexto(m, { ...t, red: x.red }); toca.push(...h.toca); avisos.push(...h.avisos); }
  if (x.portada) { const l = lineaDe(m, x.red); const texto = String(x.portada.texto ?? v.portada?.texto ?? "").trim().slice(0, 80); const clave = String(x.portada.clave ?? v.portada?.clave ?? "").trim(); v.portada = { en: num(x.portada.en, 0, Math.max(0, l.dura - 0.1), v.portada?.en ?? 0.5), texto, clave: texto.toLowerCase().includes(clave.toLowerCase()) ? clave : "" }; }
  if (x.descripcion !== undefined) v.descripcion = String(x.descripcion).trim().slice(0, 2200); if (x.etiquetas) v.etiquetas = [...new Set(x.etiquetas.map((e) => String(e).trim().replace(/^#+/, "").replace(/\s+/g, "")).filter(Boolean))].slice(0, 12);
  if (x.cambios) v.cambios = x.cambios.slice(0, 8).map((c) => { const que = String(c.que || "").trim().slice(0, 140); const porque = String(c.porque || "").trim().slice(0, 320); if (!que || !porque) throw new ErrorEdicion("Cada cambio dice qué y por qué."); return { que, porque, de: de(c.de, ["referente", "numeros", "tema", "regla", "estilo"], "estilo", "de"), id: c.id ? Number(c.id) : null, enlace: /^https:\/\//.test(String(c.enlace || "")) ? String(c.enlace) : "" }; });
  const l = lineaDe(m, x.red); return { texto: `Versión de ${NOMBRE[x.red]}: ${segundos(l.dura)} segundos${v.cambios.length ? `, ${plural(v.cambios.length, "cambio", "cambios")}` : ""}`, toca, red: x.red, de: 0, a: l.dura, avisos };
}

// ————— Lo que una editora miraría antes de entregar —————
export interface Punto { nivel: "bien" | "aviso" | "mal"; que: string; en?: number }
export function revisar(m: Mesa, red: RedVideo): Punto[] {
  const l = lineaDe(m, red); const v = m.versiones[red]; const p: Punto[] = []; if (!l.tramos.length) return [{ nivel: "mal", que: "No hay ningún corte todavía." }]; const planos = trozos(l); const c = cuentas(l);
  const t0 = l.textos.find((x) => x.de < 0.7); p.push(t0 ? { nivel: "bien", que: "La promesa se lee desde el comienzo.", en: t0.de } : { nivel: "aviso", que: "En el primer segundo no hay nada escrito: sin sonido no se entiende de qué va." });
  const largos = planos.filter((x) => x.a - x.de > 5 && !l.enfasis.some((e) => e.de > x.de && e.de < x.a)); if (largos.length) p.push({ nivel: "aviso", que: `${plural(largos.length, "plano dura", "planos duran")} más de 5 segundos sin que cambie nada.`, en: largos[0].de }); else p.push({ nivel: "bien", que: `Cambia de plano cada ${segundos(c.ritmo)} segundos.` });
  const porId = new Map(m.clips.map((x) => [x.id, x])); let callado = 0; let donde: number | undefined;
  for (const x of l.tramos) for (const s of porId.get(x.clip)?.analisis?.silencios || []) { if (x.mudo) continue; const a = Math.max(x.desde, s.en); const b = Math.min(x.desde + (x.a - x.de) * x.vel, s.en + s.dura); if (b - a > 0.6 && porId.get(x.clip)?.analisis?.palabras.length) { callado++; donde ??= x.de + (a - x.desde) / x.vel; } } if (callado) p.push({ nivel: "aviso", que: `${plural(callado, "silencio", "silencios")} de más de medio segundo.`, en: donde });
  for (const t of l.textos) if (t.texto.length > (t.a - t.de) * 17) p.push({ nivel: "aviso", que: `"${t.texto.slice(0, 32)}" no alcanza a leerse.`, en: t.de });
  if (l.subtitulos.modo === "no" && l.tramos.some((x) => porId.get(x.clip)?.analisis?.palabras.length)) p.push({ nivel: "aviso", que: "Hablas y no hay subtítulos." }); if (l.dura > 90) p.push({ nivel: "aviso", que: `Dura ${Math.round(l.dura)} segundos: es largo para empezar.` });
  if (!v.portada?.texto) p.push({ nivel: "aviso", que: "Falta la portada." }); if (!v.descripcion) p.push({ nivel: "aviso", que: "Falta la descripción." }); if (!v.cambios.length) p.push({ nivel: "aviso", que: `Falta decir qué cambia en ${NOMBRE[red]} y por qué.` });
  return p;
}
/** Una versión que vuelve a empezar desde el corte de base. */
export const versionDeCero = () => versionVacia();
