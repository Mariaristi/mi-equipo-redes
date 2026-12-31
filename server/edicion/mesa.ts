// La mesa de edición: guarda cada proyecto, lo que Claude le va haciendo y tus notas.
// La usan el panel y las herramientas de Claude, que corren en programas distintos sobre la misma base.
import fs from 'node:fs';
import path from 'node:path';
import type { Apunte, DetalleEdicion, Edicion, EstadoEdicion, Paso, ResumenEdicion, Salida, Vuelta } from '../../pagina/src/panel/edicion/tipos.ts';
import { cuentas, planVacio, REDES_VIDEO, versionVacia, type Analisis, type ClipEd, type RedVideo } from '../../pagina/src/panel/edicion/linea.ts';
import { ErrorEdicion, lineaDe, type Hecho, type Mesa } from '../../pagina/src/panel/edicion/operaciones.ts';
import { MEDIOS } from '../config.mjs';
import { actualizar, ahora, correr, insertar, porId, todos, transaccion, uno } from '../db.mjs';
import { avisarCambio, CARPETAS, cerrarEncargo, crearEncargo, ErrorPedido, guardarPieza, notificar, salida, tomarEncargo } from '../nucleo.mjs';
import { analizar, oir, TALLER } from './analisis.ts';

const corto = (v: unknown, max: number) => String(v ?? '').trim().slice(0, max);
const VUELTAS = 12;

export function cruda(id: number | string): Edicion { const e = porId('ediciones', id) as Edicion | null; if (!e) throw new ErrorPedido(`No encontré la edición ${id}.`, { codigo: 404 }); return e; }
export function clipsDe(ids: number[]): ClipEd[] {
  if (!ids.length) return []; const l = todos(`SELECT id, archivo, nombre, carpeta, etiqueta, notas, duracion, ancho, alto, portada, analisis FROM clips WHERE id IN (${ids.map(() => '?').join(',')})`, ...ids) as ClipEd[]; const m = new Map(l.map((c) => [c.id, { ...c, analisis: c.analisis && typeof c.analisis === 'object' ? c.analisis : null }]));
  return ids.flatMap((id) => (m.has(id) ? [m.get(id)!] : []));
}
export const pasosDe = (id: number): Paso[] => (todos('SELECT * FROM edicion_pasos WHERE edicion_id = ? ORDER BY id DESC LIMIT 400', id) as Paso[]).reverse();
export function detalle(id: number | string): DetalleEdicion { const e = cruda(id); return { ...e, clips: clipsDe(e.clips_ids), pasos: pasosDe(e.id) }; }
export const mesaDe = (e: Edicion): Mesa => ({ plan: structuredClone(e.plan), versiones: structuredClone(e.versiones), clips: clipsDe(e.clips_ids) });
/** Cada cambio mueve el pulso: así la pantalla sabe, cinco veces por segundo, si hay algo nuevo que mostrar. */
export const pulso = (id: number): number => (uno('SELECT pulso FROM ediciones WHERE id = ?', id) as { pulso: number } | null)?.pulso ?? -1;
const latir = (id: number) => correr('UPDATE ediciones SET pulso = pulso + 1, actualizado = ? WHERE id = ?', ahora(), id);

export function resumenes(): ResumenEdicion[] {
  return (todos('SELECT * FROM ediciones ORDER BY actualizado DESC LIMIT 60') as Edicion[]).map((e) => {
    const clips = clipsDe(e.clips_ids); const l = lineaDe({ plan: e.plan, versiones: e.versiones, clips }); const usados = l.tramos.length ? l.tramos.map((t) => ({ clip: t.clip, en: (t.desde + (t.a - t.de) * t.vel * 0.4) })) : clips.slice(0, 12).map((c) => ({ clip: c.id, en: (c.duracion || 0) * 0.3 }));
    return { id: e.id, titulo: e.titulo, estado: e.estado, guion_id: e.guion_id, dura: cuentas(l).dura, clips: clips.length, notas: e.apuntes.filter((a) => a.estado === 'abierto').length, cuadros: usados.slice(0, 14), tiras: Object.fromEntries(clips.map((c) => [c.id, c.analisis?.tira || null])), portadas: Object.fromEntries(clips.map((c) => [c.id, c.portada || (c.duracion === null ? c.archivo : '')])), creado: e.creado, actualizado: e.actualizado };
  });
}

// ————— Crear, juntar clips y cambiar lo básico —————
const SIN_NOMBRE = /^Video del \d/;
/** Mientras nadie le ponga nombre, el video se llama por su día. El del archivo suele ser "IMG_2034". */
function nombreDelDia() { const n = `Video del ${new Date().toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}`; const hay = (uno('SELECT COUNT(*) AS n FROM ediciones WHERE titulo = ? OR titulo LIKE ?', n, `${n}, %`) as { n: number }).n; return hay ? `${n}, ${hay + 1}` : n; }
export function crearEdicion(x: { titulo?: string; pedido?: string; clips?: number[]; guion_id?: number | null }): DetalleEdicion {
  const g = x.guion_id ? (porId('guiones', x.guion_id) as { id: number; titulo: string } | null) : null; if (x.guion_id && !g) throw new ErrorPedido('No encontré ese guion.', { codigo: 404 });
  const id = insertar('ediciones', { titulo: corto(x.titulo, 120) || g?.titulo || nombreDelDia(), pedido: corto(x.pedido, 2000), guion_id: g?.id ?? null, plan: planVacio(), versiones: Object.fromEntries(REDES_VIDEO.map((r) => [r, versionVacia()])), creado: ahora(), actualizado: ahora() });
  if (x.clips?.length) sumarClips(id, x.clips); avisarCambio(); return detalle(id);
}
export function sumarClips(id: number, ids: number[]): DetalleEdicion {
  transaccion(() => { const e = cruda(id); const hay = new Set(e.clips_ids); const nuevos = [...new Set(ids.map(Number))].filter((i) => !hay.has(i) && porId('clips', i)); if (nuevos.length) actualizar('ediciones', e.id, { clips_ids: [...e.clips_ids, ...nuevos], ...(e.estado === 'lista' ? { estado: 'juntando' } : {}) }); latir(e.id); });
  avisarCambio(); return detalle(id);
}
export function sacarClip(id: number, clip: number): DetalleEdicion {
  transaccion(() => { const e = cruda(id); if (e.plan.cortes.some((c) => c.clip === clip) || e.plan.capas.some((c) => c.clip === clip) || e.plan.musica?.clip === clip) throw new ErrorPedido('Ese clip ya está en el video. Quita primero sus pedazos.', { codigo: 409 }); actualizar('ediciones', e.id, { clips_ids: e.clips_ids.filter((c) => c !== clip) }); latir(e.id); });
  avisarCambio(); return detalle(id);
}
export function cambiarEdicion(id: number, x: { titulo?: string; pedido?: string; guion_id?: number | null }): DetalleEdicion {
  const e = cruda(id); actualizar('ediciones', e.id, { titulo: x.titulo === undefined ? undefined : corto(x.titulo, 120) || e.titulo, pedido: x.pedido === undefined ? undefined : corto(x.pedido, 2000), guion_id: x.guion_id }); latir(e.id); avisarCambio(); return detalle(id);
}
export function borrarEdicion(id: number) {
  const e = cruda(id); const enUso = new Set((todos('SELECT medio FROM piezas') as { medio: string }[]).map((p) => p.medio)); correr('DELETE FROM ediciones WHERE id = ?', e.id); correr("UPDATE encargos SET estado = 'cancelado', cerrado = ? WHERE tipo = 'montaje' AND estado IN ('pendiente','error') AND json_extract(datos, '$.edicion_id') = ?", ahora(), e.id);
  for (const s of Object.values(e.salidas)) for (const f of [s?.video, s?.portada]) if (f && !enUso.has(f)) fs.rmSync(path.join(MEDIOS, path.basename(f)), { force: true });
  fs.rmSync(carpetaDe(e.id), { recursive: true, force: true }); avisarCambio();
}
export const carpetaDe = (id: number) => path.join(TALLER, `ed-${id}`);
export function estadoDe(id: number, estado: EstadoEdicion, mas: { avance?: string; error?: string } = {}) { actualizar('ediciones', id, { estado, avance: mas.avance ?? '', error: mas.error ?? '' }); latir(id); avisarCambio(); }
export function avanzar(id: number, avance: string) { actualizar('ediciones', id, { avance: corto(avance, 300) }); latir(id); }

// ————— El encargo de este video —————
// Se sigue solo: empieza con el primer cambio de Claude y termina cuando entrega. Así la pantalla no pide lo que ya pasó.
const encargoDe = (id: number) => uno("SELECT id, estado FROM encargos WHERE tipo = 'montaje' AND estado IN ('pendiente','en_curso') AND json_extract(datos, '$.edicion_id') = ?", id) as { id: number; estado: string } | null;
export function terminarEncargo(id: number, resultado: string) { const x = encargoDe(id); if (x) cerrarEncargo(x.id, { resultado, enlace: `#/montaje/${id}` }); }

// ————— La cinta: cada cosa que pasa, con su frase —————
export function anotar(id: number, p: { quien?: Paso['quien']; herramienta?: string; texto: string; datos?: Paso['datos']; estado?: Paso['estado'] }): number {
  const n = insertar('edicion_pasos', { edicion_id: id, quien: p.quien || 'claude', herramienta: p.herramienta || '', texto: corto(p.texto, 600), datos: p.datos || {}, estado: p.estado || 'hecho', creado: ahora(), cerrado: p.estado === 'en_curso' ? null : ahora() }); if ((p.quien || 'claude') === 'claude') { const x = encargoDe(id); if (x?.estado === 'pendiente') tomarEncargo(x.id); } latir(id); return n;
}
export function cerrarPaso(paso: number, x: { texto?: string; datos?: Paso['datos']; estado?: Paso['estado'] } = {}) {
  const p = porId('edicion_pasos', paso) as Paso | null; if (!p) return; actualizar('edicion_pasos', paso, { texto: x.texto === undefined ? undefined : corto(x.texto, 600), datos: x.datos ? { ...p.datos, ...x.datos } : undefined, estado: x.estado || 'hecho', cerrado: ahora() }); latir(p.edicion_id);
}

/** Un cambio sobre la mesa. Antes guarda cómo estaba, para poder volver. */
export function tocar(id: number, herramienta: string, hacer: (m: Mesa) => Hecho, { quien = 'claude' as Paso['quien'], paso = 0, diciendo = '' } = {}): Hecho & { rev: number } {
  try {
    const r = transaccion(() => {
      const e = cruda(id); if (e.estado === 'armando') throw new ErrorEdicion('El video se está armando. Espera a que termine para cambiarlo.'); const m = mesaDe(e); const h = hacer(m); const l = lineaDe(m);
      const p = paso || anotar(id, { quien, herramienta, texto: h.texto, estado: 'en_curso' }); cerrarPaso(p, { texto: h.texto, datos: { toca: h.toca, de: h.de, a: h.a, red: h.red, ...(diciendo ? { nota: corto(diciendo, 240) } : {}) } });
      const vuelta: Vuelta = { n: p, cuando: ahora(), plan: e.plan, versiones: e.versiones, dura: lineaDe({ ...m, plan: e.plan, versiones: e.versiones }).dura };
      actualizar('ediciones', id, { plan: m.plan, versiones: m.versiones, vueltas: [...e.vueltas, vuelta].slice(-VUELTAS), rev: e.rev + 1, ...(quien === 'claude' ? { estado: 'editando', error: '' } : ['aprobada', 'por_aprobar'].includes(e.estado) ? { estado: 'lista' } : {}) }); latir(id);
      return { ...h, rev: e.rev + 1, dura: l.dura };
    });
    avisarCambio(); return r;
  } catch (e) { if (paso) cerrarPaso(paso, { estado: 'error', datos: { nota: (e as Error).message } }); throw e; }
}
/** Vuelve a como estaba antes de un paso. Lo de ahora también queda guardado, por si te arrepientes. */
export function volver(id: number, n: number): DetalleEdicion {
  transaccion(() => { const e = cruda(id); const v = e.vueltas.find((x) => x.n === n); if (!v) throw new ErrorPedido('Esa versión ya no está guardada.', { codigo: 404 }); const p = anotar(id, { quien: 'tú', texto: 'Volviste a una versión anterior', datos: { toca: v.plan.cortes.map((c) => c.id) } }); actualizar('ediciones', id, { plan: v.plan, versiones: v.versiones, vueltas: [...e.vueltas, { n: p, cuando: ahora(), plan: e.plan, versiones: e.versiones, dura: lineaDe(mesaDe(e)).dura }].slice(-VUELTAS), rev: e.rev + 1, ...(['aprobada', 'por_aprobar'].includes(e.estado) ? { estado: 'lista' } : {}) }); latir(id); });
  avisarCambio(); return detalle(id);
}

// ————— Tus notas —————
export function apuntar(id: number, x: { texto: string; en?: number | null; red?: RedVideo | null }): DetalleEdicion {
  const t = corto(x.texto, 600); if (!t) throw new ErrorPedido('Escribe qué quieres cambiar.');
  transaccion(() => { const e = cruda(id); const a: Apunte = { id: Math.max(0, ...e.apuntes.map((q) => q.id)) + 1, red: x.red && REDES_VIDEO.includes(x.red) ? x.red : null, en: x.en === null || x.en === undefined ? null : Math.max(0, Number(x.en) || 0), texto: t, estado: 'abierto', respuesta: '', creado: ahora() }; actualizar('ediciones', id, { apuntes: [...e.apuntes, a] }); latir(id); });
  avisarCambio(); return detalle(id);
}
export function cambiarNota(id: number, nota: number, x: { respuesta?: string; estado?: Apunte['estado']; borrar?: boolean }): Edicion {
  transaccion(() => { const e = cruda(id); if (!e.apuntes.some((a) => a.id === nota)) throw new ErrorPedido(`No hay una nota ${nota}.`, { codigo: 404 }); actualizar('ediciones', id, { apuntes: x.borrar ? e.apuntes.filter((a) => a.id !== nota) : e.apuntes.map((a) => (a.id === nota ? { ...a, estado: x.estado || a.estado, respuesta: x.respuesta === undefined ? a.respuesta : corto(x.respuesta, 400) } : a)) }); latir(id); });
  avisarCambio(); return cruda(id);
}

// ————— Pedirle a Claude que edite —————
/** Deja el encargo. Lo atiende el botón del panel, si Claude tiene tu sesión, o un chat de Claude en esta carpeta con /editar. */
export function pedirEdicion(id: number, x: { pedido?: string } = {}) {
  const e = cruda(id); const clips = clipsDe(e.clips_ids); if (!clips.length) throw new ErrorPedido('Sube primero los clips.'); if (e.estado === 'armando') throw new ErrorPedido('El video se está armando. Espera a que termine.', { codigo: 409 }); if (x.pedido !== undefined) actualizar('ediciones', id, { pedido: corto(x.pedido, 2000) });
  const abiertas = e.apuntes.filter((a) => a.estado === 'abierto'); const ya = encargoDe(e.id);
  const pedido = [`Edita el video "${e.titulo}" (edición ${e.id}).`, corto(x.pedido ?? e.pedido, 2000), abiertas.length ? `Hay ${abiertas.length === 1 ? 'una nota abierta' : `${abiertas.length} notas abiertas`}: atiéndelas y respóndelas.` : ''].filter(Boolean).join('\n');
  const enc = ya || crearEncargo({ tipo: 'montaje', titulo: e.titulo, pedido, datos: { edicion_id: e.id }, origen: 'panel' }); actualizar('ediciones', id, { error: '', avance: '' }); latir(id); return enc as { id: number };
}

// ————— Entregar y aprobar —————
export function guardarSalida(id: number, red: RedVideo, s: Omit<Salida, 'pieza'>) {
  const viejo = transaccion(() => { const e = cruda(id); const antes = e.salidas[red]; actualizar('ediciones', id, { salidas: { ...e.salidas, [red]: { ...s, pieza: antes?.pieza ?? null } } }); latir(id); return antes; });
  const enUso = new Set((todos('SELECT medio FROM piezas') as { medio: string }[]).map((p) => p.medio)); for (const f of [viejo?.video, viejo?.portada]) if (f && !enUso.has(f) && f !== s.video && f !== s.portada) fs.rmSync(path.join(MEDIOS, path.basename(f)), { force: true });
}
/** Tu visto bueno al video. Cada red queda como una publicación que todavía espera tu clic final. */
export function aprobarEdicion(id: number, x: { redes?: RedVideo[]; fecha?: string } = {}) {
  const e = cruda(id); if (e.estado === 'armando' || e.estado === 'editando') throw new ErrorPedido('Claude todavía está trabajando en este video.', { codigo: 409 }); const redes = (x.redes || REDES_VIDEO).filter((r) => REDES_VIDEO.includes(r)); const faltan = redes.filter((r) => !e.salidas[r]); if (faltan.length) throw new ErrorPedido('Falta armar el video para esa red.', { codigo: 409 });
  if (redes.some((r) => e.salidas[r]!.rev !== e.rev)) throw new ErrorPedido('Cambiaste algo después de armar el video. Ármalo otra vez para que salga con esos cambios.', { codigo: 409 });
  const piezas = redes.map((red) => { const v = e.versiones[red]; const s = e.salidas[red]!; const texto = [v.descripcion, v.etiquetas.map((t) => `#${t}`).join(' ')].filter(Boolean).join('\n\n'); const previa = s.pieza ? (porId('piezas', s.pieza) as { id: number; estado: string } | null) : null; const sirve = previa && ['por_aprobar', 'aprobada', 'error'].includes(previa.estado); return { red, pieza: guardarPieza({ ...(sirve ? { id: previa.id } : { tipo: red === 'tiktok' ? 'video' : 'reel', red }), titulo: e.titulo, texto, medio: s.video, ...(x.fecha ? { fecha: x.fecha } : {}), guion_id: e.guion_id, envio: salida()[red] === 'solo' ? 'automatico' : undefined }) as { id: number } }; });
  transaccion(() => { const a = cruda(id); const s = { ...a.salidas }; for (const p of piezas) s[p.red] = { ...s[p.red]!, pieza: p.pieza.id }; actualizar('ediciones', id, { salidas: s, estado: 'aprobada', error: '', avance: '' }); anotar(id, { quien: 'tú', texto: 'Aprobaste el video' }); });
  if (e.guion_id) { const v = e.salidas.instagram || e.salidas.tiktok; if (v) actualizar('guiones', e.guion_id, { video: v.video, estado: 'editado', actualizado: ahora() }); }
  avisarCambio(); return detalle(id);
}
export function avisarLista(id: number) { const e = cruda(id); notificar({ clave: `edicion-${id}-${e.rev}`, tipo: 'encargo', agente: 'vera', titulo: `Tu video está listo: ${e.titulo}`, detalle: 'Míralo en las dos redes y dime si lo apruebas.', enlace: `#/montaje/${id}` }); }

// ————— Ordenar el material —————
export function ordenarClips(id: number, l: { clip: number; carpeta?: string; etiqueta?: string; nota?: string }[], paso = 0, titulo = '') {
  const e = cruda(id); const hay = new Set(e.clips_ids); const puestos: number[] = [];
  for (const x of l) { if (!hay.has(Number(x.clip))) throw new ErrorEdicion(`El clip ${x.clip} no está en esta edición.`); if (x.carpeta !== undefined && !CARPETAS.includes(x.carpeta)) throw new ErrorEdicion(`Las carpetas son: ${CARPETAS.join(', ')}.`); }
  for (const x of l) { actualizar('clips', Number(x.clip), { carpeta: x.carpeta, etiqueta: x.etiqueta === undefined ? undefined : corto(x.etiqueta, 60), notas: x.nota === undefined ? undefined : corto(x.nota, 600) }); puestos.push(Number(x.clip)); }
  const texto = `Ordenó ${puestos.length === 1 ? '1 clip' : `${puestos.length} clips`} en sus carpetas`; if (paso) cerrarPaso(paso, { texto, datos: { clips: puestos } }); else anotar(id, { herramienta: 'ordenar_clips', texto, datos: { clips: puestos } }); if (e.estado !== 'armando') actualizar('ediciones', id, { estado: 'editando', titulo: SIN_NOMBRE.test(e.titulo) && corto(titulo, 80) ? corto(titulo, 80) : undefined }); latir(id); avisarCambio(); return { texto, clips: puestos };
}

// ————— Preparar los clips: medirlos y oírlos en segundo plano —————
const conEstos = (clips: number[]) => (todos('SELECT id, clips_ids, estado FROM ediciones') as Pick<Edicion, 'id' | 'clips_ids' | 'estado'>[]).filter((e) => e.clips_ids.some((c) => clips.includes(c)));
function guardarAnalisis(clip: number, a: Analisis) { actualizar('clips', clip, { analisis: a }); for (const e of conEstos([clip])) { const listo = clipsDe(e.clips_ids).every((c) => c.analisis && !['falta', 'oyendo'].includes(c.analisis.oido)); if (listo && e.estado === 'juntando') { actualizar('ediciones', e.id, { estado: 'lista' }); avisarCambio(); } latir(e.id); } }
let preparando: Promise<void> | null = null;
/** Mide los clips que falten, de a dos, y después oye los que tienen voz, todos en una pasada. */
export function preparar(): Promise<void> {
  preparando ??= (async () => {
    for (;;) {
      const usados = new Set((todos('SELECT clips_ids FROM ediciones') as { clips_ids: number[] }[]).flatMap((e) => e.clips_ids)); const filas = clipsDe([...usados]);
      const medir = filas.filter((c) => !c.analisis); const cola = [...medir]; if (medir.length) { await Promise.all([0, 1].map(async () => { for (let c = cola.shift(); c; c = cola.shift()) { const uno = c; const a = await analizar(uno.archivo, uno.id).catch((e: Error): Analisis => ({ fps: 0, audio: false, hdr: false, lufs: null, silencios: [], cortes: [], ondas: [], palabras: [], idioma: '', proxy: path.basename(uno.archivo), tira: null, hoja: '', oido: 'no', error: e.message.slice(0, 200) })); guardarAnalisis(uno.id, a); } })); continue; }
      const oirlos = filas.filter((c) => c.analisis?.oido === 'falta'); if (!oirlos.length) return; for (const c of oirlos) guardarAnalisis(c.id, { ...c.analisis!, oido: 'oyendo' }); const oidos = new Set<number>();
      try { await oir(oirlos.map((c) => ({ id: c.id, archivo: path.join(MEDIOS, c.archivo) })), (cual, palabras, idioma) => { oidos.add(cual); const c = clipsDe([cual])[0]; if (c?.analisis) guardarAnalisis(cual, { ...c.analisis, palabras, idioma, oido: 'si' }); }); } catch (e) { console.error('[edición] no pude oír los clips:', (e as Error).message); }
      for (const c of oirlos) if (!oidos.has(c.id)) { const f = clipsDe([c.id])[0]; if (f?.analisis) guardarAnalisis(c.id, { ...f.analisis, oido: 'no' }); }
    }
  })().finally(() => { preparando = null; });
  return preparando;
}
/** Si el panel se cerró a la mitad de algo, lo deja en un punto desde el que se puede seguir. */
export function retomar() {
  for (const c of todos("SELECT id, analisis FROM clips WHERE analisis LIKE '%\"oido\":\"oyendo\"%'") as ClipEd[]) if (c.analisis) actualizar('clips', c.id, { analisis: { ...c.analisis, oido: 'falta' } });
  for (const e of todos("SELECT id, salidas FROM ediciones WHERE estado = 'armando'") as Edicion[]) estadoDe(e.id, Object.keys(e.salidas).length ? 'por_aprobar' : 'lista', { error: 'El panel se cerró mientras armaba el video. Vuelve a armarlo.' });
  correr("UPDATE edicion_pasos SET estado = 'error', cerrado = ? WHERE estado = 'en_curso'", ahora()); preparar().catch((e) => console.error('[edición]', e.message));
}
