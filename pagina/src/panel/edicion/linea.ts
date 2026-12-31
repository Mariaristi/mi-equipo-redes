// La línea de tiempo de una edición: qué se ve, qué se lee y qué suena en cada cuadro.
// La usan igual la pantalla, para mostrarlo en vivo, y el motor que arma el video. Por eso no toca ni el navegador ni el disco.

export type RedVideo = "instagram" | "tiktok";
export const REDES_VIDEO: RedVideo[] = ["instagram", "tiktok"];
export const ANCHO = 1080;
export const ALTO = 1920;
export const CUADROS = 30;

export interface Palabra { d: number; h: number; t: string }
export interface Tira { archivo: string; n: number; col: number; ancho: number; alto: number; cada: number }
export interface Analisis {
  fps: number; audio: boolean; hdr: boolean; /** Con qué tabla de color se grabó, para que el video final no cambie de tono. */ matriz?: "bt709" | "bt601" | ""; lufs: number | null; silencios: { en: number; dura: number }[]; cortes: number[];
  /** Volumen, 20 veces por segundo, de 0 a 100. */
  ondas: number[]; palabras: Palabra[]; idioma: string; proxy: string; tira: Tira | null; hoja: string; oido: "si" | "no" | "falta" | "oyendo"; error?: string;
}
export interface ClipEd { id: number; nombre: string; archivo: string; carpeta: string; etiqueta: string; notas: string; duracion: number | null; ancho: number | null; alto: number | null; portada: string; analisis: Analisis | null }

export interface Encuadre { x: number; y: number; escala: number }
export type Movimiento = "" | "acercar" | "alejar";
export type Lugar = "arriba" | "centro" | "abajo";
/** Un punto de la edición amarrado a un corte: si el corte se mueve o cambia de red, lo que va encima lo sigue. */
export interface Ancla { corte: string; en: number }
export interface Corte { id: string; clip: number; desde: number; hasta: number; vel: number; encuadre: Encuadre; modo: "lleno" | "completo"; movimiento: Movimiento; mudo: boolean }
export interface Capa { id: string; clip: number; desde: number; ancla: Ancla; dura: number; vel: number; modo: "lleno" | "completo" | "arriba" | "tarjeta"; encuadre: Encuadre; movimiento: Movimiento }
export type EstiloTexto = "gancho" | "impacto" | "etiqueta" | "cinta" | "aviso" | "numero";
export type ColorTexto = "blanco" | "rosa" | "amarillo";
export interface Texto { id: string; ancla: Ancla; dura: number; texto: string; clave: string; estilo: EstiloTexto; lugar: Lugar; color: ColorTexto }
export interface Enfasis { id: string; ancla: Ancla; dura: number }
export type TipoEfecto = "golpe" | "barrido" | "clic" | "aparece";
export interface Efecto { id: string; ancla: Ancla; tipo: TipoEfecto }
export type ModoSubtitulos = "palabra" | "tres" | "frase" | "no";
export interface Subtitulos { modo: ModoSubtitulos; lugar: Lugar; clave: string[]; correcciones: { de: string; a: string }[] }
export interface Musica { clip: number; volumen: number; desde: number }
export interface Plan { cortes: Corte[]; capas: Capa[]; textos: Texto[]; enfasis: Enfasis[]; subtitulos: Subtitulos; musica: Musica | null; efectos: Efecto[]; sig: number }

export interface CambioRed { que: string; porque: string; de: "referente" | "numeros" | "tema" | "regla" | "estilo"; id?: number | null; enlace?: string }
export interface PortadaRed { en: number; texto: string; clave: string }
/** Lo que una red cambia sobre el corte de base. Lo que no diga, queda igual. */
export interface Version {
  cortes: string[] | null; ritmo: number; subtitulos: Partial<Subtitulos>; quitar: string[]; cambiar: Record<string, Partial<Pick<Texto, "texto" | "clave" | "estilo" | "lugar" | "color" | "dura">>>; agregar: Texto[];
  portada: PortadaRed | null; descripcion: string; etiquetas: string[]; cambios: CambioRed[];
}
export const planVacio = (): Plan => ({ cortes: [], capas: [], textos: [], enfasis: [], subtitulos: { modo: "tres", lugar: "abajo", clave: [], correcciones: [] }, musica: null, efectos: [], sig: 1 });
export const versionVacia = (): Version => ({ cortes: null, ritmo: 1, subtitulos: {}, quitar: [], cambiar: {}, agregar: [], portada: null, descripcion: "", etiquetas: [], cambios: [] });

// ————— La línea ya resuelta para una red —————
export interface Tramo { id: string; clip: number; de: number; a: number; desde: number; vel: number; encuadre: Encuadre; modo: Corte["modo"]; movimiento: Movimiento; mudo: boolean }
export interface CapaPuesta { id: string; clip: number; de: number; a: number; desde: number; vel: number; modo: Capa["modo"]; encuadre: Encuadre; movimiento: Movimiento }
export interface TextoPuesto { id: string; de: number; a: number; texto: string; clave: string; estilo: EstiloTexto; lugar: Lugar; color: ColorTexto }
export interface PalabraPuesta { t: string; de: number; a: number; clave: boolean }
export interface Bloque { de: number; a: number; palabras: PalabraPuesta[] }
export interface Linea {
  red: RedVideo; dura: number; tramos: Tramo[]; capas: CapaPuesta[]; textos: TextoPuesto[]; bloques: Bloque[]; enfasis: { id: string; de: number; a: number }[]; efectos: { id: string; en: number; tipo: TipoEfecto }[];
  subtitulos: { modo: ModoSubtitulos; lugar: Lugar }; musica: Musica | null;
}

const cuadro = (s: number) => Math.round(s * CUADROS) / CUADROS;
export const limpia = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9%$]+/g, "");

/** Lo que el oído entendió mal, corregido: "cláudelos" por "Claude los". Sin reemplazo, la palabra se quita. */
export function corregir(palabras: Palabra[], correcciones: { de: string; a: string }[]): Palabra[] {
  let l = palabras;
  for (const c of correcciones) {
    const busca = c.de.split(/\s+/).map(limpia).filter(Boolean); if (!busca.length) continue; const pone = c.a.trim().split(/\s+/).filter(Boolean); const x: Palabra[] = [];
    for (let i = 0; i < l.length; i++) {
      if (!busca.every((b, k) => l[i + k] && limpia(l[i + k].t) === b)) { x.push(l[i]); continue; }
      const de = l[i].d; const a = l[i + busca.length - 1].h; const cola = l[i + busca.length - 1].t.match(/[.,;:!?…]+$/)?.[0] || ""; const paso = (a - de) / Math.max(1, pone.length);
      pone.forEach((t, k) => x.push({ t: k === pone.length - 1 && cola && !/[.,;:!?…]$/.test(t) ? t + cola : t, d: de + paso * k, h: de + paso * (k + 1) })); i += busca.length - 1;
    }
    l = x;
  }
  return l;
}

function agrupar(palabras: PalabraPuesta[], modo: ModoSubtitulos): Bloque[] {
  const max = modo === "palabra" ? 1 : modo === "tres" ? 3 : 7; const largo = modo === "tres" ? 21 : 36; const bloques: Bloque[] = []; let b: PalabraPuesta[] = [];
  const cerrar = () => { if (b.length) bloques.push({ de: b[0].de, a: b.at(-1)!.a, palabras: b }); b = []; };
  for (const p of palabras) {
    const u = b.at(-1); if (u && (p.de - u.a > 0.5 || b.reduce((n, x) => n + x.t.length + 1, 0) + p.t.length > largo)) cerrar();
    b.push(p);
    // La palabra clave remata el grupo: así cae en la segunda línea, con su fondo de color.
    if (b.length >= max || /[.?!…;:]$/.test(p.t) || (modo === "tres" && (p.clave || (/,$/.test(p.t) && b.length > 1)))) cerrar();
  }
  cerrar();
  return bloques.map((x, i) => ({ ...x, a: Math.min(bloques[i + 1]?.de ?? Infinity, x.a + 0.45) }));
}

export function resolver(plan: Plan, version: Version | null | undefined, clips: ClipEd[], red: RedVideo): Linea {
  const v = version || versionVacia(); const ritmo = v.ritmo || 1; const quitar = new Set(v.quitar); const porId = new Map(clips.map((c) => [c.id, c]));
  const elegidos = (v.cortes ? v.cortes.map((id) => plan.cortes.find((c) => c.id === id)).filter((c): c is Corte => Boolean(c)) : plan.cortes).filter((c) => !quitar.has(c.id));
  let t = 0; const tramos: Tramo[] = elegidos.map((c) => { const vel = c.vel * ritmo; const dura = Math.max(2 / CUADROS, cuadro((c.hasta - c.desde) / vel)); const x = { id: c.id, clip: c.clip, de: t, a: cuadro(t + dura), desde: c.desde, vel, encuadre: c.encuadre, modo: c.modo, movimiento: c.movimiento, mudo: c.mudo }; t = x.a; return x; });
  const dura = t; const lugar = new Map(tramos.map((x) => [x.id, x.de]));
  const puesto = (a: Ancla, d: number) => { const de = lugar.get(a.corte); if (de === undefined) return null; const x = cuadro(de + a.en / ritmo); const y = cuadro(Math.min(dura, x + d / ritmo)); return x < dura && y > x ? { de: x, a: y } : null; };
  const poner = <T extends { ancla: Ancla }, R>(l: T[], d: (x: T) => number, hacer: (x: T, p: { de: number; a: number }) => R) => l.flatMap((x) => { const p = puesto(x.ancla, d(x)); return p ? [hacer(x, p)] : []; });

  const capas = poner(plan.capas.filter((x) => !quitar.has(x.id)), (x) => x.dura, (x, p): CapaPuesta => ({ id: x.id, clip: x.clip, ...p, desde: x.desde, vel: x.vel * ritmo, modo: x.modo, encuadre: x.encuadre, movimiento: x.movimiento })).sort((a, b) => a.de - b.de);
  const base = [...plan.textos.filter((x) => !quitar.has(x.id)).map((x) => ({ ...x, ...(v.cambiar[x.id] || {}) })), ...v.agregar];
  const textos = poner(base, (x) => x.dura, (x, p): TextoPuesto => ({ id: x.id, ...p, texto: x.texto, clave: x.clave, estilo: x.estilo, lugar: x.lugar, color: x.color })).sort((a, b) => a.de - b.de);
  const enfasis = poner(plan.enfasis.filter((x) => !quitar.has(x.id)), (x) => x.dura, (x, p) => ({ id: x.id, ...p }));
  const efectos = poner(plan.efectos.filter((x) => !quitar.has(x.id)), () => 0.5, (x, p) => ({ id: x.id, en: p.de, tipo: x.tipo }));

  const s: Subtitulos = { ...plan.subtitulos, ...v.subtitulos }; const claves = new Set(s.clave.flatMap((x) => x.split(/\s+/)).map(limpia).filter(Boolean)); const dichas: PalabraPuesta[] = [];
  if (s.modo !== "no") for (const x of tramos) {
    const c = porId.get(x.clip); if (!c?.analisis?.palabras.length || x.mudo) continue; const hasta = x.desde + (x.a - x.de) * x.vel;
    for (const p of corregir(c.analisis.palabras, s.correcciones)) { const medio = (p.d + p.h) / 2; if (medio < x.desde || medio > hasta) continue; const de = Math.max(x.de, x.de + (p.d - x.desde) / x.vel); const a = Math.min(x.a, x.de + (p.h - x.desde) / x.vel); if (p.t.trim() && a > de) dichas.push({ t: p.t.trim(), de, a, clave: claves.has(limpia(p.t)) }); }
  }
  return { red, dura, tramos, capas, textos, bloques: agrupar(dichas, s.modo), enfasis, efectos, subtitulos: { modo: s.modo, lugar: s.lugar }, musica: plan.musica };
}

// ————— Preguntas a la línea —————
export const tramoEn = (l: Linea, t: number) => l.tramos.find((x) => t >= x.de - 1e-6 && t < x.a - 1e-6) || (t >= l.dura ? l.tramos.at(-1) : l.tramos[0]);
/** La capa que manda en ese momento: la última que empezó. */
export const capaEn = (l: Linea, t: number) => l.capas.findLast((x) => t >= x.de - 1e-6 && t < x.a - 1e-6);
/** De un segundo del video terminado al punto del corte donde cae. */
export function anclar(l: Linea, t: number): Ancla | null { const x = tramoEn(l, Math.max(0, Math.min(t, l.dura - 0.01))); return x ? { corte: x.id, en: Math.max(0, Math.round((t - x.de) * 1000) / 1000) } : null; }

const entre = (x: number) => Math.min(1, Math.max(0, x));
export const suave = (x: number) => { const k = entre(x); return k * k * (3 - 2 * k); };
export const EMPUJE = 0.08; export const ENFASIS = 0.06;
/** Cuánto se acerca la imagen: el movimiento del corte más los énfasis, de 100 a 106 % en 0,4 segundos y sin rebote. */
export function acercamiento(l: Linea, x: { de: number; a: number; movimiento: Movimiento }, t: number, conEnfasis = true) {
  const p = entre((t - x.de) / Math.max(0.001, x.a - x.de)); let z = x.movimiento === "acercar" ? 1 + EMPUJE * p : x.movimiento === "alejar" ? 1 + EMPUJE * (1 - p) : 1;
  if (conEnfasis) for (const e of l.enfasis) z *= 1 + ENFASIS * suave((t - e.de) / 0.4) * (1 - suave((t - e.a) / 0.3));
  return z;
}

/** La línea partida donde cambia lo que se ve: cada trozo se arma solo y después se pegan todos. */
export interface Trozo { de: number; a: number; tramo: Tramo; capa: CapaPuesta | null }
export function trozos(l: Linea): Trozo[] {
  const bordes = [...new Set([0, l.dura, ...l.tramos.flatMap((x) => [x.de, x.a]), ...l.capas.flatMap((x) => [x.de, x.a])].map((x) => Math.round(x * CUADROS)))].sort((a, b) => a - b);
  return bordes.slice(1).flatMap((b, i) => { const de = bordes[i] / CUADROS; const tramo = tramoEn(l, de + 0.001); return tramo && b > bordes[i] ? [{ de, a: b / CUADROS, tramo, capa: capaEn(l, de + 0.001) || null }] : []; });
}

// ————— Dónde va cada imagen dentro del cuadro. La pantalla y el video final usan estas mismas cuentas —————
export interface Region { x: number; y: number; w: number; h: number }
export const TODO_EL_CUADRO: Region = { x: 0, y: 0, w: ANCHO, h: ALTO };
/** La imagen se acerca hacia este punto: un poco arriba del centro, donde suele estar la cara. */
export const CENTRO = { x: 0.5, y: 0.4 };
export const RADIO_TARJETA = 44;
/** De qué tamaño queda una imagen en su región y desde dónde se dibuja. */
export function encajar(sw: number, sh: number, r: Region, e: Encuadre, modo: "lleno" | "completo") {
  const lleno = modo === "lleno"; const k = (lleno ? Math.max(r.w / sw, r.h / sh) : Math.min(r.w / sw, r.h / sh)) * e.escala; const w = sw * k; const h = sh * k;
  return { w, h, x: w > r.w || lleno ? -(w - r.w) * e.x : (r.w - w) / 2, y: h > r.h || lleno ? -(h - r.h) * e.y : (r.h - h) * e.y };
}
const par = (x: number) => Math.round(x / 2) * 2;
/** Una tarjeta muestra el clip completo, flotando sobre tu video. */
export function tarjeta(sw: number, sh: number): Region { const k = Math.min(940 / sw, 1040 / sh); const w = par(sw * k); const h = par(sh * k); return { x: par((ANCHO - w) / 2), y: par(730 - h / 2), w, h }; }
export function regiones(capa: CapaPuesta | null | undefined, sw = 9, sh = 16): { base: Region | null; encima: Region | null } {
  if (!capa) return { base: TODO_EL_CUADRO, encima: null }; if (capa.modo === "lleno" || capa.modo === "completo") return { base: null, encima: TODO_EL_CUADRO };
  if (capa.modo === "arriba") return { base: { x: 0, y: ALTO / 2, w: ANCHO, h: ALTO / 2 }, encima: { x: 0, y: 0, w: ANCHO, h: ALTO / 2 } }; return { base: TODO_EL_CUADRO, encima: tarjeta(sw, sh) };
}
/** El segundo del clip que se ve en el segundo `t` del video. */
export const segundoDe = (x: { de: number; desde: number; vel: number }, t: number) => x.desde + (t - x.de) * x.vel;

// ————— Lo que va dibujado encima: textos y subtítulos —————
/** La franja que no tapan los botones de cada red. Sale del manual de marca; en TikTok, los botones de la derecha piden más espacio. */
export const ZONA: Record<RedVideo, { x0: number; x1: number; y0: number; y1: number }> = { instagram: { x0: 65, x1: 1015, y0: 269, y1: 1248 }, tiktok: { x0: 65, x1: 929, y0: 269, y1: 1248 } };
export interface Escena { mitad: boolean; textos: { i: number; n: number; s: number }[]; bloque: { i: number; v: number[] } | null }
const ENTRA = 9; const SALE = 5; const BROTA = 4;
export const PASOS = { ENTRA, SALE, BROTA };
/** Qué hay que dibujar en el cuadro `n`. Dos cuadros con la misma escena se ven idénticos: así solo se dibujan los que cambian. */
export function escenaEn(l: Linea, n: number): Escena {
  const t = n / CUADROS + 1e-6; const textos: Escena["textos"] = [];
  l.textos.forEach((x, i) => { if (t < x.de || t >= x.a) return; const palabras = x.estilo === "gancho" || x.estilo === "cinta" ? x.texto.split(/\s+/).length + 1 : 1; textos.push({ i, n: Math.min(ENTRA + (palabras - 1) * 2, n - Math.round(x.de * CUADROS)), s: Math.min(SALE, Math.round(x.a * CUADROS) - 1 - n) }); });
  const tapa = textos.some((x) => l.textos[x.i].estilo === "impacto"); const i = tapa ? -1 : l.bloques.findIndex((b) => t >= b.de && t < b.a);
  const pasos = (de: number) => Math.max(0, Math.min(BROTA, n - Math.round(de * CUADROS) + 1));
  // En grupos de tres se ve el grupo entero desde el comienzo y se enciende la palabra que se está diciendo.
  return { mitad: capaEn(l, t)?.modo === "arriba", textos, bloque: i < 0 ? null : { i, v: l.bloques[i].palabras.map((p) => pasos(p.de)) } };
}
/** Los cuadros que de verdad cambian, con cuánto dura cada uno. */
export function cuadrosClave(l: Linea): { n: number; dura: number }[] {
  const total = Math.round(l.dura * CUADROS); const x: { n: number; dura: number }[] = []; let antes = "";
  for (let n = 0; n < total; n++) { const f = JSON.stringify(escenaEn(l, n)); if (f === antes) x[x.length - 1].dura++; else { x.push({ n, dura: 1 }); antes = f; } }
  return x;
}

// ————— Cuentas para mostrar —————
export function cuentas(l: Linea) { const planos = trozos(l).length; return { dura: l.dura, planos, ritmo: planos ? l.dura / planos : 0, textos: l.textos.length, palabras: l.bloques.reduce((n, b) => n + b.palabras.length, 0) }; }
/** El volumen del video terminado, listo para dibujar en `n` barras. */
export function ondasDe(l: Linea, clips: ClipEd[], n: number): number[] {
  const porId = new Map(clips.map((c) => [c.id, c])); const m = l.musica && porId.get(l.musica.clip)?.analisis?.ondas;
  return Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) / n) * l.dura; const x = tramoEn(l, t); const o = x && !x.mudo ? porId.get(x.clip)?.analisis?.ondas : null; const voz = o ? o[Math.min(o.length - 1, Math.floor((x!.desde + (t - x!.de) * x!.vel) * 20))] || 0 : 0; const fondo = m?.length ? (m[Math.floor((l.musica!.desde + t) * 20) % m.length] || 0) * (l.musica!.volumen / 100) : 0; return Math.max(voz, fondo); });
}
/** Lo que se dice en un clip, en frases con su comienzo y su final: por ahí se corta. */
export function frases(palabras: Palabra[]): { d: number; h: number; t: string }[] {
  const l: { d: number; h: number; t: string }[] = [];
  for (const p of palabras) { const u = l.at(-1); if (u && p.d - u.h < 0.4 && !/[.?!…]$/.test(u.t)) { u.t += ` ${p.t}`; u.h = p.h; } else l.push({ ...p }); }
  return l;
}
