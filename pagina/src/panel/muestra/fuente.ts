// El panel con datos de ejemplo. Todo pasa en la memoria del navegador: nada se guarda, nada sale a ninguna red.
// Responde lo mismo que server/api.mjs para que cada botón haga algo de verdad.
import { ErrorPanel, type Fuente, type Noticia } from "../fuente";
import type { Carrusel, Comentario, Encargo, Guion, Lamina, Metrica, Pendiente, Pieza, Propuesta, Red, Resumen, Todo } from "../tipos";
import { esSonido, esVideo, RED } from "../util";
import { REDES_VIDEO, type RedVideo } from "../edicion/linea";
import { ErrorEdicion, type Hecho, type Mesa } from "../edicion/operaciones";
import type { DetalleEdicion } from "../edicion/tipos";
import { AGENTES, ahora, ENCARGO, memoria } from "./datos";
import { A_MANO, anotar, edicionDeMuestra, edicionNueva, paraMesa, resumenDe, tocar } from "./edicion";

/* eslint-disable @typescript-eslint/no-explicit-any */
type C = Record<string, any>;
const LIMITE = { tiktok: 150, instagram: 1000, linkedin: 1250 } as Record<Red, number>;
const HUECO = /\{[^{}\n]{2,80}\}/;
const mediana = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const copia = <X>(x: X): X => structuredClone(x);
const varios = (n: number, uno: string, mas: string) => `${n} ${n === 1 ? uno : mas}`;

interface Medida { duracion: number | null; ancho: number | null; alto: number | null; portada?: string }
/** Cuánto dura y de qué tamaño es lo que soltaste. Se mide aquí mismo: el archivo no sale de tu navegador. */
const medir = (nombre: string, url: string) => new Promise<Medida>((ok) => {
  const nada = { duracion: null, ancho: null, alto: null }; const suena = esSonido(nombre); const r = setTimeout(() => ok(nada), 4000); const fin = (x: Medida) => { clearTimeout(r); ok(x); };
  if (!suena && !esVideo(nombre)) { const i = new Image(); i.onload = () => fin({ ...nada, ancho: i.naturalWidth, alto: i.naturalHeight }); i.onerror = () => fin(nada); i.src = url; return; }
  const v = document.createElement(suena ? "audio" : "video"); v.preload = "metadata"; v.onerror = () => fin(nada); v.muted = true;
  v.onloadedmetadata = () => {
    const x: Medida = { ...nada, duracion: Number.isFinite(v.duration) ? Math.round(v.duration * 100) / 100 : null }; if (!(v instanceof HTMLVideoElement)) { fin(x); return; } x.ancho = v.videoWidth; x.alto = v.videoHeight;
    v.onseeked = () => { const c = document.createElement("canvas"); c.width = 240; c.height = Math.round((240 * v.videoHeight) / (v.videoWidth || 1)); c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height); c.toBlob((b) => fin(b ? { ...x, portada: URL.createObjectURL(b) } : x), "image/jpeg", 0.8); }; v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
  }; v.src = url;
});

export function crearMuestra(vacia = false): Fuente {
  const m = memoria(vacia); const archivos = new Map<string, string>(); const medidas = new Map<string, Medida>(); let oyente: { cambio(): void; aviso(x: Noticia): void } | null = null; let ultimo = 1000;
  const nuevoId = () => ++ultimo;
  // Los videos en edición: el de ejemplo y los que abras tú mientras miras. Se olvidan al recargar.
  const ediciones: DetalleEdicion[] = vacia ? [] : [edicionDeMuestra(m.material, (min) => new Date(Date.now() - min * 6e4).toISOString())]; const mirando = new Map<number, Set<(e: DetalleEdicion) => void>>();
  const edicion = (id: string) => exigir(ediciones, id, "ese video"); const mostrar = (e: DetalleEdicion) => { e.actualizado = ahora(); for (const f of mirando.get(e.id) || []) f(copia(e)); return e; };
  const exigir = <X extends { id: number }>(l: X[], id: unknown, que: string): X => { const x = l.find((k) => k.id === Number(id)); if (!x) throw new ErrorPanel(`No encontré ${que}.`); return x; };
  const notificar = (agente: string, titulo: string, detalle: string, enlace: string, tipo = "encargo") => { m.notificaciones.unshift({ id: nuevoId(), tipo, agente, titulo, detalle, enlace, leida: 0, creado: ahora() }); };

  const problemas = (p: Pieza) => {
    const x: string[] = []; const hueco = p.texto.match(HUECO); const tope = p.red === "linkedin" ? 3000 : 2200;
    if (!p.texto && p.tipo !== "historia") x.push("Falta el texto."); if (hueco) x.push(`Falta completar ${hueco[0]}.`);
    if (p.texto.length > tope) x.push(`El texto tiene ${p.texto.length.toLocaleString("es-CO")} caracteres y el máximo es ${tope.toLocaleString("es-CO")}.`);
    if (!p.medio && p.red !== "linkedin" && p.tipo !== "historia") x.push("Falta el video."); if (p.enlace && !/^https:\/\//.test(p.enlace)) x.push("El enlace debe empezar por https://");
    return x;
  };
  const piezas = () => m.piezas.filter((p) => p.estado !== "rechazada").map((p) => ({ ...p, problemas: problemas(p) }));
  const enlaceDe = (p: Pieza) => (p.diseno?.carrusel ? `#/carruseles/${p.diseno.carrusel}` : p.tipo === "historia" ? `#/historias/${p.id}` : p.red === "linkedin" ? "#/linkedin" : "#/calendario");
  const pendientes = (): Pendiente[] => piezas().filter((p) => ["por_aprobar", "error", "aprobada"].includes(p.estado)).map((p) => ({
    clase: (p.estado === "aprobada" ? "a_mano" : "pieza") as Pendiente["clase"], id: p.id, titulo: p.titulo || p.texto.slice(0, 60), detalle: p.estado === "error" ? p.error : p.estado === "aprobada" ? "Aprobada: te toca publicarla" : p.problemas[0] || "", red: p.red, tipo: p.tipo, fecha: p.fecha, sale_solo: null, mal: p.estado === "error", listo: !p.problemas.length && p.estado === "por_aprobar", enlace: enlaceDe(p),
  })).sort((a, b) => (a.fecha || "9").localeCompare(b.fecha || "9"));

  const estado = (): Todo["estado"] => {
    const pend = pendientes(); const enc = m.encargos.filter((e) => ["pendiente", "en_curso", "error"].includes(e.estado)); const g = m.guiones.filter((x) => x.estado !== "archivado");
    const cuenta = { aprobar: pend.length, comentarios: m.comentarios.filter((c) => ["nuevo", "propuesto", "error"].includes(c.estado)).length, respuestasListas: m.comentarios.filter((c) => c.estado === "propuesto").length, porGrabar: g.filter((x) => x.estado === "listo").length, radar: m.radar.filter((r) => r.estado === "nuevo" && r.puntaje >= 60).length, estilo: m.cerebro.filter((s) => s.estado !== "confirmado").length, linkedin: pend.filter((p) => p.red === "linkedin").length, historias: pend.filter((p) => p.tipo === "historia").length, referencias: m.referencias.filter((r) => !r.desglose.length).length, videos: m.metricas.length, semana: piezas().filter((p) => p.fecha && ["por_aprobar", "aprobada", "programada"].includes(p.estado)).length, sinLeer: m.notificaciones.filter((x) => !x.leida).length };
    const grabados = g.filter((x) => x.estado === "grabado").length;
    const frase: Record<string, string> = {
      abril: cuenta.semana ? `${varios(cuenta.semana, "pieza", "piezas")} en el calendario` : g.length || m.piezas.length ? "La semana está vacía" : "Lista para armar tu primera semana", simon: cuenta.radar ? `${varios(cuenta.radar, "novedad", "novedades")} que valen la pena` : "Sin novedades fuertes por ahora", greta: cuenta.referencias ? `${varios(cuenta.referencias, "video", "videos")} por estudiar` : m.referencias.length ? varios(m.referencias.length, "video estudiado", "videos estudiados") : "Espera el primer video que te guste", tomas: cuenta.porGrabar ? `${varios(cuenta.porGrabar, "guion listo", "guiones listos")} para grabar` : g.length ? "Sin guiones pendientes" : "Espera tu primera idea", vera: grabados ? "Hay un corte por revisar" : g.some((x) => ["editado", "publicado"].includes(x.estado)) ? "Espera tu próxima grabación" : "Espera tu primera grabación",
      luna: cuenta.historias ? `${varios(cuenta.historias, "historia", "historias")} por aprobar` : m.piezas.some((p) => p.tipo === "historia") ? "Historias al día" : "Lista para tu primera historia", pipe: cuenta.comentarios ? `${varios(cuenta.comentarios, "comentario", "comentarios")} por responder` : vacia ? "Espera a que conectes tus redes" : "Sin comentarios pendientes", julia: cuenta.linkedin ? `${varios(cuenta.linkedin, "publicación", "publicaciones")} por aprobar` : m.piezas.some((p) => p.red === "linkedin") ? "LinkedIn al día" : "Espera algo que contar", iris: cuenta.videos ? varios(cuenta.videos, "video medido", "videos medidos") : "Aún no hay números que leer", olmo: !m.voz ? "Espera que le digas cómo hablas" : cuenta.estilo ? `${varios(cuenta.estilo, "parte de tu estilo", "partes de tu estilo")} sin confirmar` : "Tu estilo está completo",
    };
    const cantidad: Record<string, number> = { abril: cuenta.semana, simon: cuenta.radar, greta: cuenta.referencias, tomas: cuenta.porGrabar, vera: grabados, luna: cuenta.historias, pipe: cuenta.comentarios, julia: cuenta.linkedin, iris: cuenta.videos, olmo: cuenta.estilo };
    return { cuenta, nombre: m.ajustes.nombre, pendientes: pend, encargos: enc, equipo: AGENTES.map((a) => { const e = enc.find((x) => x.agente === a.id && x.estado === "en_curso") || enc.find((x) => x.agente === a.id && x.estado === "pendiente"); return { ...a, frase: e ? `${e.estado === "en_curso" ? "Trabajando" : "En cola"}: ${e.titulo}` : frase[a.id], trabaja: e?.estado === "en_curso", encola: e?.estado === "pendiente" ? 1 : 0, cantidad: cantidad[a.id] }; }) };
  };

  const propuestas = (): Propuesta[] => {
    const mejor = [...m.metricas].sort((a, b) => (b.vistas || 0) - (a.vistas || 0))[0]; const nuevo = m.radar.find((r) => r.estado !== "descartado" && r.estado !== "usado"); const pregunta = m.comentarios.find((c) => /[?¿]/.test(c.texto) && c.estado !== "enviado"); const x: Propuesta[] = [];
    if (mejor) x.push({ tipo: "Segunda parte", titulo: `Sigue la historia de "${mejor.titulo}"`, porque: `Fue el más visto, con ${(mejor.vistas || 0).toLocaleString("es-CO")} vistas.`, referencia: 3, pedido: `Escribe la segunda parte de "${mejor.titulo}".` });
    if (nuevo) x.push({ tipo: "Novedad en pantalla", titulo: nuevo.titulo, porque: `${nuevo.motivo}. Fuente: ${nuevo.fuente}.`, url: nuevo.url, radar_id: nuevo.id, referencia: 1, pedido: `Un guion que muestre en pantalla: ${nuevo.titulo}.` });
    x.push({ tipo: "La serie: mi equipo por dentro", titulo: vacia ? "Día 1: te presento a mi equipo" : "Día 2: te presento a Simón, el del radar", porque: "Una serie da motivos para volver.", referencia: 1, pedido: vacia ? "Escribe el día 1 de la serie: presenta a mi equipo." : "Escribe el día 2 de la serie: presenta a Simón." });
    if (pregunta) x.push({ tipo: "Responder en video", titulo: `"${pregunta.texto}"`, porque: `Lo preguntó ${pregunta.red === "linkedin" ? pregunta.autor : `@${pregunta.autor}`} en ${RED[pregunta.red]}.`, referencia: 1, pedido: `Un guion corto que responda: "${pregunta.texto}".` });
    x.push({ tipo: "Un plano y un texto", titulo: "Tu escritorio de noche y una frase", porque: "Se graba en diez minutos. Guárdalo para el día en que no tengas tiempo.", referencia: 2, pedido: "Un video de un solo plano, sin hablar." });
    return x;
  };

  const todo = (): Todo => copia({
    prueba: false, apartados: null, estado: estado(), propuestas: m.ajustes.ideas ? propuestas() : [], guiones: m.guiones.filter((g) => g.estado !== "archivado"), referencias: m.referencias, cuentas: m.cuentas, piezas: piezas(), comentarios: m.comentarios.filter((c) => c.estado !== "omitido"),
    radar: m.radar.filter((r) => r.estado === "nuevo"), guardados: m.radar.filter((r) => r.estado === "guardado"), radarEstado: { busquedas: m.busquedas, salud: vacia ? [] : [{ fuente: "Fuente de ejemplo", ok: true }, { fuente: "Diario de ejemplo", ok: true }], ultima: m.radar[0]?.publicado || null },
    cerebro: m.cerebro, cambios: m.cambios, correcciones: vacia ? 0 : 4, voz: m.voz, notificaciones: m.notificaciones, ajustes: m.ajustes,
    conexiones: { buffer: vacia ? { lista: false, canales: null, cupo: null } : { lista: true, canales: [{ red: "instagram", nombre: "tu_usuario", activo: true }, { red: "tiktok", nombre: "tu_usuario", activo: true }, { red: "linkedin", nombre: "Tu nombre", activo: true }], cupo: { quedan: 812, de: 1000, vuelve: null } }, instagram: { lista: false, vence: null, otrasCuentas: false }, linkedin: { lista: false, conApp: false, vence: null, vuelta: "" }, perplexity: { lista: false }, motor: { instalado: true, conSesion: true, encendido: m.motor, ocupado: m.encargos.some((e) => e.estado === "en_curso") } },
    limites: LIMITE, palabras: m.palabras, hechos: m.encargos.filter((e) => ["hecho", "cancelado"].includes(e.estado)).sort((a, b) => (b.cerrado || "").localeCompare(a.cerrado || "")).slice(0, 12), carruseles: m.carruseles, material: m.material, lecturas: m.lecturas,
    vistas: [...m.metricas].sort((a, b) => a.publicado.localeCompare(b.publicado)).slice(-7).map((x) => x.vistas || 0),
  });

  // Las mismas cuentas que hace el panel de verdad en server/metricas.mjs.
  const resumen = (red: string, dias: number): Resumen => {
    const entre = (a: number, b: number) => m.metricas.filter((v) => (!red || v.red === red) && +new Date(v.publicado) >= Date.now() - a * 864e5 && +new Date(v.publicado) < Date.now() - b * 864e5).sort((x, y) => x.publicado.localeCompare(y.publicado));
    const suma = (l: Metrica[], k: "vistas" | "me_gusta" | "comentarios" | "compartidos" | "guardados") => (l.length ? l.reduce((a, x) => a + (x[k] || 0), 0) : null); const totales = (l: Metrica[]) => ({ vistas: suma(l, "vistas"), me_gusta: suma(l, "me_gusta"), comentarios: suma(l, "comentarios"), compartidos: suma(l, "compartidos"), guardados: suma(l, "guardados") });
    const v = entre(dias, 0); const con = v.filter((x) => x.vistas != null); const tipica = mediana(con.map((x) => x.vistas!)); const previo = entre(2 * dias, dias);
    const ranking = con.map((x) => ({ ...x, veces: tipica ? x.vistas! / tipica : null, interaccion: x.vistas ? ((x.me_gusta || 0) + (x.comentarios || 0) + (x.compartidos || 0) + (x.guardados || 0)) / x.vistas : null, retencion: x.duracion && x.seg_vistos ? x.seg_vistos / x.duracion : null })).sort((a, b) => b.vistas! - a.vistas!);
    const grupo = (l: Metrica[], de: (x: Metrica) => string | undefined) => { const g = new Map<string, Metrica[]>(); for (const x of l) { const k = de(x); if (k) g.set(k, [...(g.get(k) || []), x]); } return [...g]; };
    const TRAMOS: [number, number, string][] = [[0, 15, "Hasta 15 s"], [15, 30, "16 a 30 s"], [30, 60, "31 a 60 s"], [60, 1e9, "Más de 1 min"]];
    return {
      n: con.length, tipica, totales: totales(v), antes: previo.length >= 3 && previo.length * 4 >= con.length ? { n: previo.length, tipica: mediana(previo.map((x) => x.vistas || 0)), totales: totales(previo) } : null, videos: v, ranking,
      duraciones: TRAMOS.map(([a, b, nombre]) => { const g = con.filter((x) => (x.duracion || 0) > a && (x.duracion || 0) <= b); return { nombre, n: g.length, vistas: mediana(g.map((x) => x.vistas!)) || 0 }; }).filter((g) => g.n),
      formatos: grupo(con, (x) => x.formato).map(([nombre, g]) => ({ nombre, n: g.length, vistas: mediana(g.map((x) => x.vistas!)) || 0, mejor: g.reduce((a, b) => (b.vistas! > a.vistas! ? b : a)).id })).sort((a, b) => b.vistas - a.vistas).slice(0, 6),
      mapa: grupo(con, (x) => { const f = new Date(x.publicado); return `${(f.getDay() + 6) % 7}-${Math.floor(f.getHours() / 4)}`; }).map(([k, g]) => { const [dia, franja] = k.split("-").map(Number); return { dia, franja, n: g.length, vistas: mediana(g.map((x) => x.vistas!)) || 0 }; }),
      seguidores: m.seguidores.filter((s) => !red || s.red === red), lecturas: con.length < 5 ? [{ firme: false, texto: `Hay ${varios(con.length, "video medido", "videos medidos")} aquí. Con 5 empiezo a comparar; antes sería adivinar.` }] : [{ firme: true, texto: `"${ranking[0].titulo}" fue el más visto. Vale la pena una segunda parte.`, video: ranking[0].id }, { firme: true, texto: "Los martes en la noche hacen más vistas que los demás días." }, { firme: false, texto: "Lo que más guardan son las listas." }],
    };
  };

  const guardarPieza = (c: C): Pieza => {
    const campos = ["tipo", "red", "titulo", "texto", "medio", "enlace", "diseno", "guion_id", "fecha", "envio"].filter((k) => c[k] !== undefined); const cambio = Object.fromEntries(campos.map((k) => [k, c[k]])) as Partial<Pieza>;
    if (c.id) { const p = exigir(m.piezas, c.id, "la pieza"); if (["programada", "publicada"].includes(p.estado)) throw new ErrorPanel("Esa pieza ya salió de tus manos. Detenla primero si quieres cambiarla."); Object.assign(p, cambio, { estado: "por_aprobar", error: "", actualizado: ahora() }); return p; }
    const p: Pieza = { id: nuevoId(), tipo: "post", red: "linkedin", titulo: "", texto: "", medio: "", enlace: "", diseno: {}, guion_id: null, estado: "por_aprobar", envio: "automatico", fecha: null, sale_solo: null, frenada: 0, via: "", externo_id: "", externo_url: "", error: "", autor: "tú", creado: ahora(), actualizado: ahora(), problemas: [], ...cambio }; m.piezas.push(p); return p;
  };
  const aprobar = (id: string, c: C) => {
    const p = exigir(m.piezas, id, "la pieza"); const x = problemas(p); if (x.length) throw new ErrorPanel(x[0], x); const ya = c.cuando === "ahora"; const fecha = ya ? ahora() : c.cuando || p.fecha;
    if (!ya && fecha && +new Date(fecha) < Date.now() - 3e5) throw new ErrorPanel("Esa hora ya pasó. Elige otra o publícala ahora.", ["La hora ya pasó."]);
    Object.assign(p, { estado: ya ? "publicada" : "programada", via: "buffer", fecha, error: "", actualizado: ahora() }); return { ...p, problemas: [], aviso: "Así se vería aprobada. En este ejemplo no sale nada a tus redes." };
  };
  const cambiarGuion = (g: Guion, x: Partial<Guion>) => { Object.assign(g, x, { actualizado: ahora() }); return g; };
  const salidas = (g: Guion, medio: string, titulo: string, c: C) => { const ya = m.piezas.filter((p) => p.guion_id === g.id && p.medio === medio && p.estado !== "rechazada").map((p) => p.red); const l = g.redes.filter((r) => !ya.includes(r)); if (!l.length) throw new ErrorPanel("Esa versión ya está en tu calendario."); return l.map((red) => guardarPieza({ tipo: red === "tiktok" ? "video" : "reel", red, titulo, texto: g.descripcion, medio, fecha: c.fecha || g.fecha, guion_id: g.id, envio: c.envio })); };
  const cambiarCerebro = (s: string, c: C) => { const x = m.cerebro.find((k) => k.seccion === s); if (!x) throw new ErrorPanel("Esa parte no existe."); if (c.contenido !== undefined && c.contenido !== x.contenido) m.cambios.unshift({ id: nuevoId(), seccion: s, autor: "tú", creado: ahora(), motivo: c.motivo || "", antes: x.contenido, despues: c.contenido }); const contenido = c.contenido ?? x.contenido; Object.assign(x, { contenido, estado: !contenido ? "vacio" : c.estado || "confirmado", origen: c.origen || (c.estado === "por_confirmar" ? x.origen : contenido === x.contenido ? "Lo confirmaste tú" : "Lo escribiste tú"), actualizado: ahora() }); return x; };

  // En el ejemplo, cada encargo pasa por los tres estados para que se vea trabajar al equipo. No escribe nada nuevo.
  const andar = (e: Encargo) => {
    setTimeout(() => { if (e.estado !== "pendiente") return; e.estado = "en_curso"; oyente?.cambio(); }, 1100);
    setTimeout(() => { if (e.estado !== "en_curso") return; const a = AGENTES.find((x) => x.id === e.agente)!; Object.assign(e, { estado: "hecho", cerrado: ahora(), resultado: `En tu panel, ${a.nombre} te deja aquí el borrador. ${vacia ? "Esta versión es para mostrar: no escribe nada." : "En este ejemplo no se escribe nada nuevo."}`, enlace: `#/${a.vista}` }); notificar(a.id, `${a.nombre} terminó: ${e.titulo}`, "Es un ejemplo: así te avisa cuando deja un borrador.", e.enlace); oyente?.cambio(); }, 6200);
  };
  const crearEncargo = (c: C): Encargo => { const e: Encargo = { id: nuevoId(), tipo: c.tipo, agente: ENCARGO[c.tipo] || "abril", titulo: String(c.titulo || c.pedido || "Pedido").slice(0, 140), pedido: c.pedido || "", estado: "pendiente", resultado: "", enlace: "", creado: ahora(), cerrado: null }; m.encargos.push(e); andar(e); return e; };

  const SOLO_EN_TU_PANEL = "Esto solo funciona en el panel de tu computador, con tus cuentas.";
  const RUTAS: [string, RegExp, (p: string[], c: C, q: URLSearchParams) => unknown][] = [
    ["GET", /^\/todo$/, () => todo()],
    ["GET", /^\/metricas$/, (_, __, q) => resumen(q.get("red") || "", Number(q.get("dias") || 90))],
    ["GET", /^\/audios$/, (_, __, q) => [["Tarde de oficina", "Ejemplo Uno", 34], ["Pasos cortos", "Ejemplo Dos", 21], ["Luz de escritorio", "Ejemplo Tres", 45]].filter(([t]) => String(t).toLowerCase().includes((q.get("q") || "").toLowerCase())).map(([titulo, artista, duracion], i) => ({ id: `a${i}`, titulo, artista, tipo: "original", duracion, volumen: 1 }))],

    ["POST", /^\/guiones$/, (_, c) => { const g = exigir(m.guiones, c.id, "ese guion"); const { id: _id, ...x } = c; void _id; return cambiarGuion(g, x); }],
    ["POST", /^\/guiones\/(\d+)\/video$/, ([id], c) => cambiarGuion(exigir(m.guiones, id, "ese guion"), { video: c.nombre, estado: "editado", revision: { cuando: ahora(), puntos: [{ nivel: "dato", que: "Este es un ejemplo", detalle: "En tu panel, aquí se miden el formato, los cortes y el volumen de tu video." }] } })],
    ["POST", /^\/guiones\/(\d+)\/salidas$/, ([id], c) => { const g = exigir(m.guiones, id, "ese guion"); if (!g.video) throw new ErrorPanel("Sube primero el video terminado."); return salidas(g, g.video, g.titulo, c); }],
    ["POST", /^\/guiones\/(\d+)\/ganchos\/(\d)$/, ([id, i], c) => { const g = exigir(m.guiones, id, "ese guion"); return cambiarGuion(g, { ganchos: g.ganchos.map((x, n) => (n === Number(i) ? { ...x, ...(c.aprobado !== undefined ? { aprobado: Boolean(c.aprobado) } : {}), ...(c.video !== undefined ? { video: c.video || undefined } : {}) } : x)) }); }],
    ["POST", /^\/guiones\/(\d+)\/ganchos\/(\d)\/salida$/, ([id, i], c) => { const g = exigir(m.guiones, id, "ese guion"); const x = g.ganchos[Number(i)]; const medio = x?.video || (Number(i) === g.gancho ? g.video : ""); if (!x?.aprobado) throw new ErrorPanel("Aprueba primero ese gancho."); if (!medio) throw new ErrorPanel("Sube primero el video que empieza con ese gancho."); return salidas(g, medio, `${g.titulo}, gancho ${Number(i) + 1}`, c); }],

    ["POST", /^\/carruseles$/, (_, c) => {
      const laminas = c.laminas as Lamina[] | undefined; if (laminas && (laminas.length < 2 || laminas.length > 10)) throw new ErrorPanel("Un carrusel lleva entre 2 y 10 láminas.");
      const vacia = laminas?.findIndex((l) => !l.titulo.trim() && !l.texto.trim()) ?? -1; if (vacia >= 0) throw new ErrorPanel(`La lámina ${vacia + 1} está vacía.`);
      if (c.id) { const x = exigir(m.carruseles, c.id, "el carrusel"); return Object.assign(x, c, { estado: "borrador", actualizado: ahora() }); }
      const x = { guion_id: null, estilo: "marfil", texto: "", laminas: [], titulo: "Carrusel", ...c, id: nuevoId(), medios: [], estado: "borrador", autor: "tú", creado: ahora(), actualizado: ahora() } as Carrusel; m.carruseles.unshift(x); return x;
    }],
    ["POST", /^\/carruseles\/(\d+)\/salida$/, ([id], c) => { const x = exigir(m.carruseles, id, "el carrusel"); const viva = m.piezas.find((p) => p.diseno?.carrusel === x.id && !["rechazada", "publicada"].includes(p.estado)); Object.assign(x, { medios: c.medios, estado: "preparado", actualizado: ahora() }); return guardarPieza({ ...(viva ? { id: viva.id } : { tipo: "post", red: "instagram" }), titulo: x.titulo, texto: x.texto, medio: c.medios[0], diseno: { carrusel: x.id, medios: c.medios }, fecha: c.fecha }); }],
    ["DELETE", /^\/carruseles\/(\d+)$/, ([id]) => { m.carruseles = m.carruseles.filter((x) => x.id !== Number(id)); return { ok: true }; }],

    ["POST", /^\/material$/, (_, c) => { const video = esVideo(c.archivo); const suena = esSonido(c.archivo); const x = { id: nuevoId(), archivo: c.archivo, nombre: c.nombre || "Sin nombre", carpeta: suena ? "sonidos" : video ? "hablando" : "fotos", sugerida: suena ? "sonidos" : video ? "hablando" : "fotos", duracion: null, ancho: null, alto: null, portada: "", guion_id: null, notas: "", creado: ahora(), ...medidas.get(c.archivo) }; m.material.unshift(x); return x; }],
    ["POST", /^\/material\/(\d+)$/, ([id], c) => { const x = exigir(m.material, id, "el clip"); if (c.nombre !== undefined && !String(c.nombre).trim()) throw new ErrorPanel("Ponle un nombre al clip."); for (const k of ["nombre", "carpeta", "notas", "guion_id"] as const) if (c[k] !== undefined) Object.assign(x, { [k]: c[k] }); return x; }],
    ["DELETE", /^\/material\/(\d+)$/, ([id]) => { m.material = m.material.filter((x) => x.id !== Number(id)); return { ok: true }; }],

    ["GET", /^\/ediciones$/, () => ediciones.map(resumenDe)],
    ["POST", /^\/ediciones$/, (_, c) => { const e = edicionNueva(nuevoId(), { titulo: c.titulo, pedido: c.pedido, guion_id: c.guion_id, clips: m.material.filter((x) => (c.clips as number[]).includes(x.id)).map((x) => paraMesa(x, false)) }, ahora()); ediciones.unshift(e); return e; }],
    ["GET", /^\/ediciones\/(\d+)$/, ([id]) => edicion(id)],
    ["POST", /^\/ediciones\/(\d+)$/, ([id], c) => { const e = edicion(id); if (c.titulo !== undefined) e.titulo = String(c.titulo).trim() || e.titulo; if (c.pedido !== undefined) e.pedido = String(c.pedido); return mostrar(e); }],
    ["DELETE", /^\/ediciones\/(\d+)$/, ([id]) => { ediciones.splice(ediciones.indexOf(edicion(id)), 1); return { ok: true }; }],
    ["POST", /^\/ediciones\/(\d+)\/clips$/, ([id], c) => { const e = edicion(id); const mas = m.material.filter((x) => (c.ids as number[]).includes(x.id) && !e.clips_ids.includes(x.id)); e.clips.push(...mas.map((x) => paraMesa(x, false))); e.clips_ids.push(...mas.map((x) => x.id)); return mostrar(e); }],
    ["DELETE", /^\/ediciones\/(\d+)\/clips\/(\d+)$/, ([id, clip]) => { const e = edicion(id); e.clips = e.clips.filter((x) => x.id !== Number(clip)); e.clips_ids = e.clips.map((x) => x.id); return mostrar(e); }],
    ["POST", /^\/ediciones\/(\d+)\/pedir$/, ([id], c) => { const e = edicion(id); if (c.pedido !== undefined) e.pedido = String(c.pedido); mostrar(e); return { encargo: 0, quien: "muestra" }; }],
    ["POST", /^\/ediciones\/(\d+)\/tocar$/, ([id], c) => { const e = edicion(id); const { que, ...x } = c; const h = A_MANO[que] as ((k: Mesa, y: unknown) => Hecho) | undefined; if (!h) throw new ErrorPanel("Ese cambio no existe."); try { tocar(e, que, (k) => h(k, x), ahora(), "tú"); } catch (y) { if (y instanceof ErrorEdicion) throw new ErrorPanel(y.message); throw y; } return mostrar(e); }],
    ["POST", /^\/ediciones\/(\d+)\/volver$/, ([id], c) => { const e = edicion(id); const v = e.vueltas.find((x) => x.n === Number(c.n)); if (!v) throw new ErrorPanel("Esa versión ya no está guardada."); const antes = { plan: e.plan, versiones: e.versiones }; const n = anotar(e, { quien: "tú", texto: "Volviste a una versión anterior", datos: { toca: v.plan.cortes.map((x) => x.id) } }, ahora()); Object.assign(e, { plan: v.plan, versiones: v.versiones, rev: e.rev + 1, vueltas: [...e.vueltas, { n, cuando: ahora(), ...antes, dura: v.dura }].slice(-12) }); return mostrar(e); }],
    ["POST", /^\/ediciones\/(\d+)\/notas$/, ([id], c) => { const e = edicion(id); e.apuntes.push({ id: Math.max(0, ...e.apuntes.map((x) => x.id)) + 1, red: c.red || null, en: c.en ?? null, texto: String(c.texto || "").trim(), estado: "abierto", respuesta: "", creado: ahora() }); return mostrar(e); }],
    ["POST", /^\/ediciones\/(\d+)\/notas\/(\d+)$/, ([id, n], c) => { const e = edicion(id); e.apuntes = c.borrar ? e.apuntes.filter((x) => x.id !== Number(n)) : e.apuntes.map((x) => (x.id === Number(n) ? { ...x, estado: c.estado || x.estado } : x)); return mostrar(e); }],
    ["POST", /^\/ediciones\/(\d+)\/armar$/, ([id]) => {
      const e = edicion(id); const rev = e.rev; Object.assign(e, { estado: "armando", avance: "Armando el de Instagram" }); mostrar(e); setTimeout(() => { e.avance = "Armando el de TikTok"; mostrar(e); }, 1700);
      setTimeout(() => { Object.assign(e, { estado: "por_aprobar", avance: "", salidas: Object.fromEntries(REDES_VIDEO.map((r) => [r, { video: "mi-equipo.mp4", portada: "", dura: resumenDe(e).dura, rev, lufs: null, pieza: null }])) }); anotar(e, { quien: "panel", herramienta: "armar", texto: "Armó los dos videos" }, ahora()); mostrar(e); oyente?.cambio(); }, 3600); return { ok: true };
    }],
    ["POST", /^\/ediciones\/(\d+)\/aprobar$/, ([id]) => { const e = edicion(id); for (const r of REDES_VIDEO as RedVideo[]) { const s = e.salidas[r]; if (!s) throw new ErrorPanel("Falta armar el video para esa red."); const v = e.versiones[r]; s.pieza = guardarPieza({ tipo: r === "tiktok" ? "video" : "reel", red: r, titulo: e.titulo, texto: [v.descripcion, v.etiquetas.map((x) => `#${x}`).join(" ")].filter(Boolean).join("\n\n"), medio: s.video }).id; } e.estado = "aprobada"; anotar(e, { quien: "tú", texto: "Aprobaste el video" }, ahora()); return mostrar(e); }],

    ["POST", /^\/piezas$/, (_, c) => guardarPieza(c)],
    ["POST", /^\/piezas\/(\d+)\/diseno$/, ([id], c) => Object.assign(exigir(m.piezas, id, "la pieza"), { medio: c.medio, actualizado: ahora() })],
    ["POST", /^\/piezas\/(\d+)\/aprobar$/, ([id], c) => aprobar(id, c)],
    ["POST", /^\/piezas\/(\d+)\/rechazar$/, ([id]) => { exigir(m.piezas, id, "la pieza").estado = "rechazada"; return { ok: true }; }],
    ["POST", /^\/piezas\/(\d+)\/detener$/, ([id]) => Object.assign(exigir(m.piezas, id, "la pieza"), { estado: "por_aprobar", via: "", actualizado: ahora() })],
    ["POST", /^\/piezas\/(\d+)\/publicada$/, ([id], c) => Object.assign(exigir(m.piezas, id, "la pieza"), { estado: "publicada", externo_url: c.url || "", fecha: ahora(), actualizado: ahora() })],

    ["POST", /^\/comentarios\/pegar$/, (_, c) => { let nuevos = 0; for (const linea of String(c.texto || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 100)) { const k = linea.match(/^@?([\w.]{2,40})\s*[:：]\s*(.+)$/); const id = nuevoId(); m.comentarios.unshift({ id, red: c.red, externo_id: `p${id}`, via: "pegado", video: c.video || "", autor: k ? k[1] : "", texto: k ? k[2] : linea, url: "", publicado: ahora(), respuesta: "", mia: 0, estado: "nuevo", sale_solo: null, error: "", creado: ahora(), actualizado: ahora() } as Comentario); nuevos++; } const faltan = m.comentarios.filter((x) => x.estado === "nuevo").length; if (nuevos) crearEncargo({ tipo: "respuestas", titulo: `Proponer respuestas a ${varios(faltan, "comentario", "comentarios")}` }); return { nuevos, faltan }; }],
    ["POST", /^\/comentarios\/(\d+)\/respuesta$/, ([id], c) => Object.assign(exigir(m.comentarios, id, "el comentario"), { respuesta: String(c.respuesta || "").trim(), estado: c.respuesta?.trim() ? "propuesto" : "nuevo", actualizado: ahora() })],
    ["POST", /^\/comentarios\/(\d+)\/enviar$/, ([id]) => { const x = exigir(m.comentarios, id, "el comentario"); if (!x.respuesta) throw new ErrorPanel("Escribe la respuesta primero."); if (x.respuesta.length > LIMITE[x.red]) throw new ErrorPanel(`En ${RED[x.red]} caben ${LIMITE[x.red]} caracteres.`); return Object.assign(x, { estado: x.via === "pegado" ? "copiado" : "enviado", actualizado: ahora() }); }],
    ["POST", /^\/comentarios\/(\d+)\/detener$/, ([id]) => Object.assign(exigir(m.comentarios, id, "el comentario"), { sale_solo: null })],
    ["POST", /^\/comentarios\/(\d+)\/omitir$/, ([id]) => { exigir(m.comentarios, id, "el comentario").estado = "omitido"; return { ok: true }; }],
    ["POST", /^\/palabras$/, (_, c) => { for (const x of c.lista as Todo["palabras"]) if (!x.respuestas.filter(Boolean).length) throw new ErrorPanel(`Escribe al menos una respuesta para ${x.palabra}.`); m.palabras = (c.lista as Todo["palabras"]).map((x) => ({ ...x, palabra: x.palabra.toUpperCase(), usos: x.usos || 0 })); return m.palabras; }],

    ["POST", /^\/encargos$/, (_, c) => crearEncargo(c)],
    ["POST", /^\/encargos\/(\d+)\/cancelar$/, ([id]) => Object.assign(exigir(m.encargos, id, "el encargo"), { estado: "cancelado", cerrado: ahora() })],
    ["POST", /^\/encargos\/(\d+)\/repetir$/, ([id]) => { const e = exigir(m.encargos, id, "el encargo"); Object.assign(e, { estado: "pendiente", cerrado: null }); andar(e); return e; }],
    ["POST", /^\/motor\/trabajar$/, () => { for (const e of m.encargos.filter((x) => x.estado === "pendiente" || x.estado === "en_curso")) andar(e); return { ok: true }; }],

    ["POST", /^\/radar\/actualizar$/, () => ({ nuevas: 0 })],
    ["POST", /^\/radar\/busquedas$/, (_, c) => { m.busquedas = c.busquedas; return m.busquedas; }],
    ["POST", /^\/radar\/(\d+)$/, ([id], c) => Object.assign(exigir(m.radar, id, "esa novedad"), { estado: c.estado })],

    ["POST", /^\/referencias\/archivo$/, (_, c) => { const x = { id: nuevoId(), titulo: c.titulo || "Video de referencia", autor: c.autor || "", red: "archivo", url: "", archivo: c.nombre, portada: "", hoja: "", duracion: null, cortes: [], desglose: [], leccion: "", transcripcion: "", datos: { nota: "En tu panel, aquí se miden los cortes y se transcribe lo que dice." }, estado: "lista", publicado: null, creado: ahora() }; m.referencias.unshift(x); return x; }],
    ["DELETE", /^\/referencias\/(\d+)$/, ([id]) => { if (m.guiones.some((g) => g.tomas.some((t) => t.refs.some((r) => r.id === Number(id))))) throw new ErrorPanel("Un guion está usando esta referencia. Quítala de ahí primero."); m.referencias = m.referencias.filter((x) => x.id !== Number(id)); return { ok: true }; }],
    ["POST", /^\/cuentas$/, (_, c) => { const usuario = String(c.usuario || "").trim().replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/, "").replace(/^@/, "").replace(/[/?].*$/, ""); if (!/^[\w.]{2,40}$/.test(usuario)) throw new ErrorPanel("Escribe el usuario como aparece en su perfil."); m.cuentas.push({ id: nuevoId(), usuario, red: c.red === "tiktok" ? "tiktok" : "instagram", motivo: "", datos: {}, revisado: null, creado: ahora() }); return { ok: true }; }],
    ["DELETE", /^\/cuentas\/(\d+)$/, ([id]) => { m.cuentas = m.cuentas.filter((x) => x.id !== Number(id)); return { ok: true }; }],

    ["POST", /^\/cerebro\/(\w+)$/, ([s], c) => cambiarCerebro(s, c)],
    ["POST", /^\/voz$/, (_, c) => { m.voz = { ejes: c.ejes, cuando: ahora() }; return cambiarCerebro("voz", { contenido: c.contenido, estado: "confirmado", motivo: "Resultado del comparador de voz", origen: "Lo elegiste en el comparador" }); }],
    ["POST", /^\/metricas$/, (_, c) => { const n = (k: string) => (c[k] === undefined || c[k] === null || c[k] === "" ? null : Number(c[k])); const x: Metrica = { id: Number(c.id) || nuevoId(), red: c.red, externo_id: "", titulo: c.titulo, url: c.url || "", portada: c.portada || "", publicado: c.publicado, duracion: n("duracion"), vistas: n("vistas"), alcance: n("alcance"), me_gusta: n("me_gusta"), comentarios: n("comentarios"), compartidos: n("compartidos"), guardados: n("guardados"), seg_vistos: n("seg_vistos"), origen: "a mano", formato: c.formato }; m.metricas = [...m.metricas.filter((k) => k.id !== x.id), x]; return { ok: true }; }],
    ["DELETE", /^\/metricas\/(\d+)$/, ([id]) => { m.metricas = m.metricas.filter((x) => x.id !== Number(id)); return { ok: true }; }],

    ["POST", /^\/notificaciones\/leer$/, (_, c) => { for (const x of m.notificaciones) if (c.ids === "todas" || [].concat(c.ids).includes(x.id as never)) x.leida = 1; return { ok: true }; }],
    ["POST", /^\/ajustes$/, (_, c) => { const a = m.ajustes; if (c.nombre !== undefined) a.nombre = String(c.nombre).trim(); if (c.ideas !== undefined) a.ideas = Boolean(c.ideas); if (c.usuario !== undefined) a.usuario = String(c.usuario).trim().replace(/^@/, ""); if (c.salida) Object.assign(a.salida, c.salida); if (c.reglas) Object.assign(a.reglas, c.reglas); if (c.rutina) { const r = a.rutinas.find((x) => x.id === c.rutina.id); if (r) r.encendida = Boolean(c.rutina.encendida); } if (c.motor !== undefined) m.motor = Boolean(c.motor); return { ok: true }; }],
    ["POST", /^\/motor\/entrar$/, () => ({ ok: true })],
    ["POST", /^\/conexiones\/motor\/probar$/, () => ({ detalle: "En este ejemplo tu equipo aparece conectado." })],
    ["POST", /^\/conexiones\/buffer\/probar$/, () => ({ detalle: "En este ejemplo aparecen conectadas las tres redes." })],
    ["POST", /^\/sincronizar$/, () => ({ comentarios: 0, numeros: m.metricas.length })],
  ];

  return {
    modo: vacia ? "cero" : "muestra",
    async api<R>(ruta: string, cuerpo?: unknown, metodo?: string): Promise<R> {
      const [camino, q = ""] = ruta.split("?"); const verbo = metodo || (cuerpo === undefined ? "GET" : "POST"); if (verbo !== "GET") await new Promise((ok) => setTimeout(ok, 280));
      const r = RUTAS.find(([v, patron]) => v === verbo && patron.test(camino)); if (!r) throw new ErrorPanel(SOLO_EN_TU_PANEL);
      const x = copia(r[2](camino.match(r[1])!.slice(1), (cuerpo || {}) as C, new URLSearchParams(q))); if (verbo !== "GET") oyente?.cambio(); return x as R;
    },
    async subir(archivo, avance = () => {}) { for (let i = 1; i <= 5; i++) { await new Promise((ok) => setTimeout(ok, 70)); avance(i / 5); } const nombre = `${nuevoId()}-${archivo.name}`; const url = URL.createObjectURL(archivo); archivos.set(nombre, url); medidas.set(nombre, await medir(archivo.name, url)); return { nombre, peso: archivo.size }; },
    medio: (n) => (!n ? "" : /^(https?:|blob:|data:)/.test(n) ? n : archivos.get(n) || `/muestra/${encodeURIComponent(n)}`),
    seguir(id, { edicion: llega, perdida }) { const e = ediciones.find((x) => x.id === id); if (!e) { const r = setTimeout(perdida, 0); return () => clearTimeout(r); } const s = mirando.get(id) || new Set(); mirando.set(id, s); const f = (x: DetalleEdicion) => llega(x); s.add(f); const r = setTimeout(() => f(copia(e)), 0); return () => { clearTimeout(r); s.delete(f); }; },
    escuchar(oye) { oyente = oye; for (const e of m.encargos.filter((x) => x.estado === "pendiente")) setTimeout(() => andar(e), 9000); return () => { oyente = null; }; },
  };
}
