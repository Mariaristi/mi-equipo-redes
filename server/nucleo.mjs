// Las reglas del equipo. Las usan igual el panel (HTTP) y los chats de Claude (MCP).
// Regla de oro: un agente puede proponer; publicar solo pasa por aprobarPieza() o enviarRespuesta().
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { MEDIOS } from './config.mjs';
import { actualizar, ahora, ajuste, correr, guardarAjuste, insertar, porId, todos, transaccion, uno } from './db.mjs';
import { AGENTES, agente, RED, TIPOS_ENCARGO } from './equipo.mjs';
import * as buffer from './conectores/buffer.mjs';
import * as instagram from './conectores/instagram.mjs';
import * as linkedin from './conectores/linkedin.mjs';
import { llave } from './config.mjs';

export const bus = new EventEmitter();
export const avisarCambio = () => bus.emit('cambio');

export class ErrorPedido extends Error {
  constructor(mensaje, { codigo = 422, problemas } = {}) { super(mensaje); this.codigo = codigo; this.problemas = problemas; }
}
const exigir = (tabla, id, nombre) => { const f = porId(tabla, id); if (!f) throw new ErrorPedido(`No encontré ${nombre} ${id}.`, { codigo: 404 }); return f; };
const texto = (v, max = 6000) => String(v ?? '').trim().slice(0, max);
const miles = (n) => n.toLocaleString('es-CO');
const fechaIso = (v) => { if (v === null || v === '') return null; const d = new Date(v); if (Number.isNaN(d.getTime())) throw new ErrorPedido('Esa fecha no se entiende. Usa por ejemplo 2027-01-05T08:00.'); return d.toISOString(); };

// ————— Notificaciones —————
export function notificar({ clave, tipo, agente: quien = '', titulo, detalle = '', enlace = '' }) {
  const r = correr('INSERT OR IGNORE INTO notificaciones (clave, tipo, agente, titulo, detalle, enlace, creado) VALUES (?,?,?,?,?,?,?)', clave || null, tipo, quien, titulo, detalle, enlace, ahora());
  if (r.changes) { bus.emit('notificacion', { tipo, titulo, detalle, enlace }); avisarCambio(); }
  return Boolean(r.changes);
}
export const notificaciones = (limite = 80) => todos('SELECT * FROM notificaciones WHERE leida < 2 ORDER BY leida, creado DESC, id DESC LIMIT ?', limite);
export function leerNotificaciones(ids) {
  if (ids === 'todas') correr('UPDATE notificaciones SET leida = 1 WHERE leida = 0');
  else for (const id of ids) correr('UPDATE notificaciones SET leida = 1 WHERE id = ?', Number(id));
  avisarCambio();
}

// ————— Cerebro (tu estilo) —————
export const cerebro = () => todos('SELECT * FROM cerebro ORDER BY orden');
export function guardarCerebro(seccion, { contenido, estado, motivo = '', autor = 'tú', origen }) {
  const antes = uno('SELECT * FROM cerebro WHERE seccion = ?', seccion);
  if (!antes) throw new ErrorPedido(`La sección "${seccion}" no existe. Hay: ${cerebro().map((s) => s.seccion).join(', ')}.`, { codigo: 404 });
  const nuevo = contenido === undefined ? antes.contenido : texto(contenido, 12000);
  const nuevoEstado = !nuevo ? 'vacio' : estado || (autor === 'tú' ? 'confirmado' : 'por_confirmar');
  const igual = nuevo === antes.contenido; // una línea tuya en una página a lápiz no vuelve tuya la página
  const deDonde = autor !== 'tú' ? (igual ? antes.origen : `Lo propuso ${autor}`) : nuevoEstado === 'por_confirmar' ? antes.origen : igual ? 'Lo confirmaste tú' : 'Lo escribiste tú';
  transaccion(() => {
    correr('UPDATE cerebro SET contenido = ?, estado = ?, origen = ?, actualizado = ? WHERE seccion = ?', nuevo, nuevoEstado, origen ?? deDonde, ahora(), seccion);
    if (nuevo !== antes.contenido) insertar('cerebro_cambios', { seccion, antes: antes.contenido, despues: nuevo, motivo: texto(motivo, 300), autor, creado: ahora() });
  });
  if (autor !== 'tú' && nuevo !== antes.contenido) notificar({ clave: `cerebro-${seccion}-${Date.now()}`, tipo: 'estilo', agente: 'olmo', titulo: `Cambio propuesto en "${antes.titulo}"`, detalle: motivo || 'Léelo y confirma si suena a ti.', enlace: '#/estilo' });
  avisarCambio();
  return uno('SELECT * FROM cerebro WHERE seccion = ?', seccion);
}
export const cambiosCerebro = () => todos('SELECT * FROM cerebro_cambios ORDER BY id DESC LIMIT 30');
// Quién leyó tu archivo antes de escribir. Si no venía con un encargo, fue un chat tuyo.
export const lecturasCerebro = () => ajuste('lecturas_cerebro', []);
export function anotarLectura() {
  const e = uno("SELECT agente FROM encargos WHERE estado = 'en_curso' ORDER BY tomado DESC LIMIT 1"); const quien = e?.agente || 'Un chat de Claude';
  guardarAjuste('lecturas_cerebro', [{ quien, cuando: ahora() }, ...lecturasCerebro().filter((l) => l.quien !== quien)].slice(0, 12)); avisarCambio();
}

// Cada vez que corriges a un agente queda el antes y el después: así aprende cómo escribes.
export function anotarCorreccion(tipo, antes, despues, motivo = '') {
  if (texto(antes) === texto(despues) && !motivo) return;
  const lista = ajuste('correcciones', []);
  lista.unshift({ tipo, antes: texto(antes, 1500), despues: texto(despues, 1500), motivo: texto(motivo, 300), creado: ahora() });
  guardarAjuste('correcciones', lista.slice(0, 40));
}

// ————— Encargos —————
export function crearEncargo({ tipo, pedido = '', datos = {}, origen = 'panel', titulo }) {
  const t = TIPOS_ENCARGO[tipo];
  if (!t) throw new ErrorPedido(`No conozco el encargo "${tipo}". Hay: ${Object.keys(TIPOS_ENCARGO).join(', ')}.`);
  const id = insertar('encargos', { tipo, agente: t.agente, titulo: texto(titulo || pedido || t.nombre, 140), pedido: texto(pedido), datos, origen, creado: ahora() });
  avisarCambio(); bus.emit('encargo', id);
  return porId('encargos', id);
}
export const encargos = (estados = ['pendiente', 'en_curso', 'error']) => todos(`SELECT * FROM encargos WHERE estado IN (${estados.map(() => '?').join(',')}) ORDER BY id`, ...estados);
export function tomarEncargo(id) {
  const e = id ? exigir('encargos', id, 'el encargo') : uno("SELECT * FROM encargos WHERE estado = 'pendiente' ORDER BY id LIMIT 1");
  if (!e) return null;
  if (!['pendiente', 'error', 'en_curso'].includes(e.estado)) throw new ErrorPedido(`El encargo ${e.id} ya está ${e.estado}.`, { codigo: 409 });
  actualizar('encargos', e.id, { estado: 'en_curso', tomado: ahora() }); avisarCambio();
  return { ...porId('encargos', e.id), instrucciones: `Trabajas como ${agente(e.agente).nombre} (${agente(e.agente).oficio}).` };
}
export function cerrarEncargo(id, { estado = 'hecho', resultado = '', enlace = '' }) {
  const e = exigir('encargos', id, 'el encargo');
  if (!['hecho', 'error', 'cancelado', 'pendiente'].includes(estado)) throw new ErrorPedido('Un encargo se cierra como hecho, error o cancelado.');
  actualizar('encargos', e.id, { estado, resultado: texto(resultado, 2000), enlace: texto(enlace, 300), cerrado: estado === 'pendiente' ? null : ahora() });
  const a = agente(e.agente);
  // Un video entregado avisa cuando ya está armado, que es cuando se puede ver.
  const seArma = e.tipo === 'montaje' && ['armando', 'por_aprobar'].includes(uno('SELECT estado FROM ediciones WHERE id = ?', e.datos?.edicion_id ?? 0)?.estado);
  if (estado === 'hecho' && !seArma) notificar({ clave: `encargo-${e.id}-${Date.now()}`, tipo: 'encargo', agente: e.agente, titulo: `${a.nombre} terminó: ${e.titulo}`, detalle: texto(resultado, 200), enlace: enlace || `#/${a.vista}` });
  if (estado === 'error') notificar({ clave: `encargo-${e.id}-${Date.now()}`, tipo: 'problema', agente: e.agente, titulo: `${a.nombre} no pudo terminar un encargo`, detalle: texto([e.titulo, resultado].filter(Boolean).join('. '), 240), enlace: '#/oficina?ver=encargos' });
  avisarCambio();
  return porId('encargos', e.id);
}

// ————— Guiones —————
export const ESTADOS_GUION = ['idea', 'listo', 'grabado', 'editado', 'publicado', 'archivado'];
export const guiones = () => todos("SELECT * FROM guiones WHERE estado <> 'archivado' ORDER BY COALESCE(fecha, '9999'), id");
export function guardarGuion(g, autor = 'tú') {
  const previo = g.id ? exigir('guiones', g.id, 'el guion') : null;
  const d = {};
  for (const k of ['titulo', 'formato', 'porque', 'descripcion']) if (g[k] !== undefined) d[k] = texto(g[k], k === 'descripcion' ? 2200 : 600);
  if (!previo && !d.titulo) throw new ErrorPedido('El guion necesita un título.');
  if (g.estado !== undefined) { if (!ESTADOS_GUION.includes(g.estado)) throw new ErrorPedido(`Estado desconocido. Usa: ${ESTADOS_GUION.join(', ')}.`); d.estado = g.estado; }
  if (g.fecha !== undefined) d.fecha = fechaIso(g.fecha);
  if (g.redes !== undefined) d.redes = g.redes.filter((r) => ['instagram', 'tiktok'].includes(r));
  // El visto bueno y la versión en video de cada gancho son tuyos: un agente no los pone, y si reescribe el guion solo se conservan en las frases que no cambió.
  if (g.ganchos !== undefined) d.ganchos = g.ganchos.slice(0, 5).map((x) => {
    const y = typeof x === 'string' ? { texto: x } : x; const t = texto(y.texto, 200); const suyo = autor === 'tú' ? y : previo?.ganchos.find((k) => k.texto === t) || {};
    return { texto: t, porque: texto(y.porque, 200), ...(suyo.aprobado ? { aprobado: true } : {}), ...(suyo.video ? { video: path.basename(String(suyo.video)) } : {}) };
  });
  if (g.gancho !== undefined) d.gancho = Math.max(0, Math.min(Number(g.gancho) || 0, (d.ganchos || previo?.ganchos || [0]).length - 1));
  if (g.tomas !== undefined) {
    let previa = 0;
    d.tomas = g.tomas.map((t, i) => {
      const desde = Number(t.desde ?? previa); const hasta = Number(t.hasta ?? desde + 3);
      if (!(hasta > desde)) throw new ErrorPedido(`La toma ${i + 1} termina antes de empezar.`);
      previa = hasta;
      const refs = (t.refs || []).map((r) => {
        const ref = porId('referencias', r.id);
        if (!ref) throw new ErrorPedido(`La toma ${i + 1} usa la referencia ${r.id}, que no existe.`);
        return { id: ref.id, desde: Number(r.desde || 0), hasta: Number(r.hasta || 0), que: texto(r.que, 200) };
      });
      return { desde, hasta, dices: texto(t.dices, 800), pantalla: texto(t.pantalla, 600), texto: texto(t.texto, 200), editar: texto(t.editar, 600), refs };
    });
    d.duracion = Math.round(d.tomas.at(-1)?.hasta || 0);
  }
  // Elegir otro gancho cambia la primera frase del video. No cuenta como corrección de tu voz: solo elegiste.
  let soloGancho = false;
  if (previo && d.gancho !== undefined && d.gancho !== previo.gancho && d.tomas === undefined && previo.tomas.length) {
    const nuevo = (d.ganchos || previo.ganchos)[d.gancho]?.texto; const primera = previo.tomas[0];
    if (nuevo) { d.tomas = [{ ...primera, ...(primera.dices ? { dices: nuevo } : { texto: nuevo }) }, ...previo.tomas.slice(1)]; soloGancho = true; }
  }
  if (g.fuentes !== undefined) d.fuentes = g.fuentes.map((f) => ({ titulo: texto(f.titulo, 200), url: /^https?:\/\//.test(f.url || '') ? f.url : '', fecha: texto(f.fecha, 40) }));
  if (g.avisos !== undefined) d.avisos = g.avisos.map((a) => texto(a, 300));
  if (previo && autor === 'tú' && d.tomas && !soloGancho) {
    const linea = (ts) => ts.map((t) => t.dices).join('\n');
    if (linea(previo.tomas) !== linea(d.tomas)) anotarCorreccion('guion', linea(previo.tomas), linea(d.tomas));
  }
  let id = previo?.id;
  if (previo) actualizar('guiones', id, { ...d, actualizado: ahora() });
  else {
    id = insertar('guiones', { estado: 'listo', ...d, autor, creado: ahora(), actualizado: ahora() });
    if (autor !== 'tú') notificar({ clave: `guion-${id}`, tipo: 'guion', agente: 'tomas', titulo: `Guion nuevo: ${d.titulo}`, detalle: d.porque || '', enlace: `#/guiones/${id}` });
  }
  avisarCambio();
  return porId('guiones', id);
}

// Un mismo video con distintas primeras frases: apruebas las que te gustan, subes cada versión y sale cada una en su día.
const ganchoDe = (id, i) => { const g = exigir('guiones', id, 'el guion'); const x = g.ganchos[Number(i)]; if (!x) throw new ErrorPedido('Ese gancho ya no existe. Mira el guion otra vez.', { codigo: 404 }); return [g, x]; };
export function cambiarGancho(id, i, { aprobado, video }) {
  const [g, x] = ganchoDe(id, i); const nuevo = { ...x };
  if (video !== undefined) { if (video && !rutaMedio(video)) throw new ErrorPedido('No encontré el archivo.'); if (video) nuevo.video = path.basename(String(video)); else delete nuevo.video; }
  if (aprobado !== undefined) { if (aprobado) nuevo.aprobado = true; else delete nuevo.aprobado; }
  actualizar('guiones', g.id, { ganchos: g.ganchos.map((k, n) => (n === Number(i) ? nuevo : k)), actualizado: ahora() }); avisarCambio();
  return porId('guiones', g.id);
}
export function salidaDeGancho(id, i, { fecha } = {}) {
  const [g, x] = ganchoDe(id, i); const medio = x.video || (Number(i) === g.gancho ? g.video : '');
  if (!x.aprobado) throw new ErrorPedido('Aprueba primero ese gancho.');
  if (!medio) throw new ErrorPedido('Sube primero el video que empieza con ese gancho.');
  const ya = todos("SELECT red FROM piezas WHERE guion_id = ? AND medio = ? AND estado NOT IN ('rechazada','apartada')", g.id, medio).map((p) => p.red);
  const redes = g.redes.filter((r) => !ya.includes(r)); if (!redes.length) throw new ErrorPedido('Esa versión ya está en tu calendario.', { codigo: 409 });
  return redes.map((red) => guardarPieza({ tipo: red === 'tiktok' ? 'video' : 'reel', red, titulo: `${g.titulo}, gancho ${Number(i) + 1}`, texto: g.descripcion, medio, fecha: fecha || g.fecha, guion_id: g.id }));
}

// ————— Carruseles: láminas que salen de un guion —————
const TIPOS_LAMINA = ['portada', 'idea', 'cierre'];
export const ESTILOS_LAMINA = ['marfil', 'rosado', 'vinotinto', 'champana', 'petalo', 'crema', 'blanco', 'seda', 'noche'];
export const carruseles = () => todos('SELECT * FROM carruseles ORDER BY actualizado DESC, id DESC');
export function guardarCarrusel(c, autor = 'tú') {
  const previo = c.id ? exigir('carruseles', c.id, 'el carrusel') : null; const d = {};
  if (c.titulo !== undefined) d.titulo = texto(c.titulo, 200);
  if (c.texto !== undefined) d.texto = texto(c.texto, 2200);
  if (c.estilo !== undefined) { if (!ESTILOS_LAMINA.includes(c.estilo)) throw new ErrorPedido(`Ese estilo no existe. Hay: ${ESTILOS_LAMINA.join(', ')}.`); d.estilo = c.estilo; }
  if (c.guion_id !== undefined) d.guion_id = c.guion_id ? exigir('guiones', c.guion_id, 'el guion').id : null;
  if (c.laminas !== undefined) {
    if (!Array.isArray(c.laminas) || c.laminas.length < 2 || c.laminas.length > 10) throw new ErrorPedido('Un carrusel lleva entre 2 y 10 láminas.');
    d.laminas = c.laminas.map((l, i) => { const x = { tipo: TIPOS_LAMINA.includes(l?.tipo) ? l.tipo : 'idea', titulo: texto(l?.titulo, 160), texto: texto(l?.texto, 320) }; if (!x.titulo && !x.texto) throw new ErrorPedido(`La lámina ${i + 1} está vacía.`); return x; });
  }
  if (!previo && !d.estilo) d.estilo = 'marfil';
  if (!previo && (!d.titulo || !d.laminas)) throw new ErrorPedido('El carrusel necesita un título y sus láminas.');
  // Si cambia lo que se ve, las imágenes que ya estaban dibujadas dejan de servir.
  const otro = previo && ((d.laminas && JSON.stringify(d.laminas) !== JSON.stringify(previo.laminas)) || (d.estilo && d.estilo !== previo.estilo));
  let id = previo?.id;
  if (previo) { actualizar('carruseles', id, { ...d, ...(otro ? { estado: 'borrador', medios: [] } : {}), actualizado: ahora() }); if (otro) borrarSueltos(previo.medios); }
  else id = insertar('carruseles', { ...d, autor, creado: ahora(), actualizado: ahora() });
  if (autor !== 'tú') notificar({ clave: `carrusel-${id}-${Date.now()}`, tipo: 'guion', agente: 'tomas', titulo: `${previo ? 'Carrusel corregido' : 'Carrusel nuevo'}: ${d.titulo || previo.titulo}`, detalle: 'Míralo y decide si lo publicas.', enlace: `#/carruseles/${id}` });
  avisarCambio();
  return porId('carruseles', id);
}
// Las láminas las dibuja el navegador. Al llegar, el carrusel queda como una publicación que espera tu OK.
export function salidaDeCarrusel(id, { medios = [], fecha } = {}) {
  const c = exigir('carruseles', id, 'el carrusel'); const l = [].concat(medios).map((m) => path.basename(String(m)));
  if (l.length !== c.laminas.length || l.some((m) => !rutaMedio(m))) throw new ErrorPedido('Faltan láminas por dibujar. Inténtalo otra vez.');
  const viva = todos("SELECT * FROM piezas WHERE estado NOT IN ('rechazada','apartada','publicada')").find((p) => p.diseno?.carrusel === c.id);
  const p = guardarPieza({ ...(viva ? { id: viva.id } : { tipo: 'post', red: 'instagram' }), titulo: c.titulo, texto: c.texto, medio: l[0], diseno: { carrusel: c.id, medios: l }, ...(fecha !== undefined ? { fecha } : {}) });
  actualizar('carruseles', c.id, { medios: l, estado: 'preparado', actualizado: ahora() }); borrarSueltos(c.medios); avisarCambio();
  return p;
}
export function borrarCarrusel(id) { const c = exigir('carruseles', id, 'el carrusel'); correr('DELETE FROM carruseles WHERE id = ?', c.id); borrarSueltos(c.medios); avisarCambio(); }
// Borra archivos que ya nadie usa: ni una publicación, ni un guion, ni tu material.
function borrarSueltos(nombres = []) {
  const usados = new Set([...todos('SELECT medio, diseno FROM piezas').flatMap((p) => [p.medio, ...(p.diseno?.medios || [])]), ...todos('SELECT medios FROM carruseles').flatMap((c) => c.medios), ...todos('SELECT video, portada, ganchos FROM guiones').flatMap((g) => [g.video, g.portada, ...g.ganchos.map((x) => x.video)]), ...todos('SELECT archivo, portada FROM clips').flatMap((c) => [c.archivo, c.portada]), ...todos('SELECT salidas FROM ediciones').flatMap((e) => Object.values(e.salidas).flatMap((s) => [s.video, s.portada])), ...todos('SELECT archivo, portada, hoja FROM referencias').flatMap((r) => [r.archivo, r.portada, r.hoja])]);
  for (const f of nombres) if (f && !usados.has(f) && rutaMedio(f)) fs.rmSync(rutaMedio(f), { force: true });
}

// ————— Material: lo que grabas, repartido en carpetas —————
export const CARPETAS = ['hablando', 'pantalla', 'apoyo', 'manos', 'memes', 'fotos', 'sonidos'];
// El análisis de cada clip pesa y solo lo usa la sala de edición: aquí no viaja.
export const material = () => todos('SELECT id, archivo, nombre, carpeta, sugerida, etiqueta, duracion, ancho, alto, portada, guion_id, notas, creado FROM clips ORDER BY id DESC');
export function guardarClip(c) {
  const previo = c.id ? exigir('clips', c.id, 'el clip') : null; const d = {};
  if (c.nombre !== undefined) { d.nombre = texto(c.nombre, 120); if (!d.nombre) throw new ErrorPedido('Ponle un nombre al clip.'); }
  if (c.carpeta !== undefined) { if (!CARPETAS.includes(c.carpeta)) throw new ErrorPedido('Esa carpeta no existe.'); d.carpeta = c.carpeta; }
  if (c.notas !== undefined) d.notas = texto(c.notas, 600);
  if (c.guion_id !== undefined) d.guion_id = c.guion_id ? exigir('guiones', c.guion_id, 'el guion').id : null;
  if (previo) { actualizar('clips', previo.id, d); avisarCambio(); return porId('clips', previo.id); }
  const id = insertar('clips', { ...d, archivo: c.archivo, sugerida: c.carpeta, duracion: c.duracion ?? null, ancho: c.ancho ?? null, alto: c.alto ?? null, portada: c.portada || '', creado: ahora() }); avisarCambio();
  return porId('clips', id);
}
export function borrarClip(id) {
  const c = exigir('clips', id, 'el clip'); const usa = todos('SELECT id, titulo, clips_ids, plan FROM ediciones').filter((e) => e.clips_ids.includes(c.id));
  const puesto = usa.find((e) => [...e.plan.cortes, ...e.plan.capas, ...(e.plan.musica ? [e.plan.musica] : [])].some((x) => x.clip === c.id)); if (puesto) throw new ErrorPedido(`Este clip está en el video "${puesto.titulo}". Sácalo de ahí primero.`, { codigo: 409 });
  for (const e of usa) correr('UPDATE ediciones SET clips_ids = ?, pulso = pulso + 1 WHERE id = ?', e.clips_ids.filter((x) => x !== c.id), e.id);
  for (const f of ['mp4', 'tira.jpg']) fs.rmSync(path.join(MEDIOS, 'taller', `clip-${c.id}.${f}`), { force: true }); correr('DELETE FROM clips WHERE id = ?', c.id); borrarSueltos([c.archivo, c.portada]); avisarCambio();
}

// ————— Referencias —————
export const referencias = () => todos('SELECT * FROM referencias ORDER BY id DESC');
export function guardarReferencia(r) {
  const previo = r.id ? exigir('referencias', r.id, 'la referencia') : null;
  const d = {};
  for (const k of ['titulo', 'autor', 'red', 'leccion', 'transcripcion']) if (r[k] !== undefined) d[k] = texto(r[k], k === 'transcripcion' ? 20000 : 1500);
  if (r.desglose !== undefined) d.desglose = r.desglose.map((b) => ({ desde: Number(b.desde || 0), hasta: Number(b.hasta || 0), funcion: texto(b.funcion, 60), dice: texto(b.dice, 400), pantalla: texto(b.pantalla, 400), truco: texto(b.truco, 400) }));
  if (r.datos !== undefined) d.datos = { ...(previo?.datos || {}), ...r.datos };
  if (r.url !== undefined) d.url = texto(r.url, 500);
  if (r.publicado !== undefined) d.publicado = fechaIso(r.publicado);
  for (const k of ['archivo', 'portada', 'hoja', 'duracion', 'cortes', 'estado']) if (r[k] !== undefined) d[k] = r[k];
  if (previo) { actualizar('referencias', previo.id, d); avisarCambio(); return porId('referencias', previo.id); }
  if (!d.titulo) throw new ErrorPedido('La referencia necesita un título.');
  const id = insertar('referencias', { ...d, creado: ahora() }); avisarCambio();
  return porId('referencias', id);
}

// ————— Piezas: todo lo que puede salir a una red —————
const LIMITES = { linkedin: 3000, instagram: 2200, tiktok: 2200 };
const HUECO = /\{[^{}\n]{2,80}\}|\[(?:tu|pon|completa|confirma|aquí)[^\]\n]*\]/i;
export const rutaMedio = (nombre) => { const p = path.join(MEDIOS, path.basename(String(nombre || ''))); return nombre && fs.existsSync(p) ? p : ''; };

export function problemasDePieza(p) {
  const x = [];
  if (!p.texto && p.tipo !== 'historia') x.push('Falta el texto.');
  const hueco = (p.texto || '').match(HUECO);
  if (hueco) x.push(`Falta completar ${hueco[0]}.`);
  if ((p.texto || '').length > LIMITES[p.red]) x.push(`El texto tiene ${miles(p.texto.length)} caracteres y el máximo es ${miles(LIMITES[p.red])}.`);
  if ([p.medio, ...(p.diseno?.medios || [])].some((m) => m && !rutaMedio(m))) x.push(p.diseno?.carrusel ? 'Faltan láminas. Abre el carrusel y prepáralo otra vez.' : 'El archivo ya no está en la carpeta de medios.');
  if (!p.medio && (p.red !== 'linkedin')) x.push(p.tipo === 'historia' ? 'Ábrela para terminar el diseño.' : 'Falta el video.');
  if (p.enlace && !/^https:\/\//.test(p.enlace)) x.push('El enlace debe empezar por https://');
  return x;
}
const conProblemas = (p) => ({ ...p, problemas: problemasDePieza(p) });
export const piezas = () => todos("SELECT * FROM piezas WHERE estado NOT IN ('rechazada','apartada') ORDER BY COALESCE(fecha, '9999'), id").map(conProblemas);
export const pieza = (id) => conProblemas(exigir('piezas', id, 'la pieza'));

function audioLimpio(a) {
  if (!a) return null;
  if (!a.id || !['music', 'originalSound'].includes(a.tipo) || !(a.duracion > 0)) throw new ErrorPedido('Ese audio no está completo. Elígelo otra vez de la lista.');
  return { id: texto(a.id, 80), titulo: texto(a.titulo, 160), artista: texto(a.artista, 120), tipo: a.tipo, duracion: Math.round(a.duracion), volumen: Math.min(100, Math.max(0, Math.round(Number(a.volumen ?? 15)))) };
}
export function guardarPieza(p, autor = 'tú', { callado = false } = {}) {
  const previo = p.id ? exigir('piezas', p.id, 'la pieza') : null;
  if (previo && ['programada', 'publicada', 'enviando'].includes(previo.estado)) throw new ErrorPedido('Esa pieza ya salió de tus manos. Detenla primero si quieres cambiarla.', { codigo: 409 });
  const d = {};
  if (p.tipo !== undefined) { if (!['reel', 'video', 'post', 'historia'].includes(p.tipo)) throw new ErrorPedido('El tipo debe ser reel, video, post o historia.'); d.tipo = p.tipo; }
  if (p.red !== undefined) { if (!LIMITES[p.red]) throw new ErrorPedido('La red debe ser instagram, tiktok o linkedin.'); d.red = p.red; }
  if (p.titulo !== undefined) d.titulo = texto(p.titulo, 200);
  if (p.texto !== undefined) d.texto = texto(p.texto, 6000);
  if (p.enlace !== undefined) d.enlace = texto(p.enlace, 500);
  if (p.medio !== undefined) d.medio = p.medio ? path.basename(String(p.medio)) : '';
  if (p.diseno !== undefined) {
    d.diseno = p.diseno;
    // Si cambia el diseño, la imagen vieja ya no sirve: el navegador la vuelve a dibujar.
    if (previo?.medio && p.medio === undefined && JSON.stringify(previo.diseno) !== JSON.stringify(p.diseno)) d.medio = '';
  }
  if (p.audio !== undefined) d.diseno = { ...(d.diseno ?? previo?.diseno ?? {}), audio: audioLimpio(p.audio) };
  if (p.fecha !== undefined) d.fecha = fechaIso(p.fecha);
  if (p.guion_id !== undefined) d.guion_id = p.guion_id;
  if (p.envio !== undefined) d.envio = p.envio === 'recordatorio' ? 'recordatorio' : 'automatico';
  if (previo && autor === 'tú' && d.texto !== undefined && previo.autor !== 'tú') anotarCorreccion(previo.red, previo.texto, d.texto);
  let id = previo?.id;
  if (previo) actualizar('piezas', id, { ...d, ...(previo.estado === 'error' || previo.estado === 'aprobada' ? { estado: 'por_aprobar', error: previo.error.includes(EN_DUDA) ? previo.error : '' } : {}), ...(autor === 'tú' ? { sale_solo: null, frenada: true } : {}), actualizado: ahora() });
  else {
    if (!d.tipo || !d.red) throw new ErrorPedido('Dime el tipo (reel, video, post, historia) y la red.');
    id = insertar('piezas', { ...d, autor, estado: 'por_aprobar', creado: ahora(), actualizado: ahora() });
  }
  if (autor !== 'tú') programarSalidaSola(id, { callado });
  avisarCambio();
  return pieza(id);
}

// Automatización con freno: si lo activaste para esa red, la pieza se aprueba sola después de una espera, y puedes detenerla.
// "frenada" es memoria: lo que la persona detuvo o retocó espera su clic aunque después un agente lo vuelva a cambiar.
export const SALIDA = { linkedin: 'ok', instagram: 'ok', tiktok: 'ok', historias: 'ok', comentarios: 'ok', espera: 30 };
export const salida = () => ({ ...SALIDA, ...ajuste('salida', {}) });
const duracion = (min) => (min < 60 ? `${min} minutos` : min === 60 ? 'una hora' : `${min / 60} horas`);
const cuando = (d) => new Date(d).toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).replace(',', '');
function programarSalidaSola(id, { callado = false } = {}) {
  const p = pieza(id); const s = salida();
  const modo = p.autor === 'tú' || p.frenada ? 'ok' : p.tipo === 'historia' ? s.historias : s[p.red]; // lo que empezaste tú siempre espera tu clic
  if (modo !== 'solo' || p.problemas.length || p.estado !== 'por_aprobar') {
    if (!callado && (modo !== 'solo' || p.problemas.length)) notificar({ clave: `ok-pieza-${id}`, tipo: 'aprobar', agente: p.red === 'linkedin' ? 'julia' : p.tipo === 'historia' ? 'luna' : 'tomas', titulo: `Espera tu OK: ${p.titulo || RED[p.red]}`, detalle: p.problemas[0] || 'Léela y decide.', enlace: vistaDePieza(p) });
    return;
  }
  const hora = new Date(Date.now() + s.espera * 60e3);
  actualizar('piezas', id, { sale_solo: hora.toISOString() });
  notificar({ clave: `sola-${id}-${hora.getTime()}`, tipo: 'aprobar', agente: 'abril', titulo: `Se aprueba sola en ${duracion(s.espera)}: ${p.titulo || RED[p.red]}`, detalle: p.fecha ? `Si no la detienes, sale el ${cuando(p.fecha)}` : 'Si no la detienes, sale enseguida.', enlace: vistaDePieza(p) });
}
// La imagen de una historia la dibuja el navegador. Al llegar, la pieza queda completa y sigue la regla de salida que elegiste.
export function guardarDiseno(id, medio) {
  const p = exigir('piezas', id, 'la pieza');
  if (!rutaMedio(medio)) throw new ErrorPedido('No encontré la imagen.');
  if (!['por_aprobar', 'aprobada', 'error'].includes(p.estado)) throw new ErrorPedido('Esa historia ya salió.', { codigo: 409 });
  const vieja = p.medio && p.medio !== path.basename(medio) ? rutaMedio(p.medio) : '';
  actualizar('piezas', p.id, { medio: path.basename(medio), actualizado: ahora() });
  if (vieja && !uno('SELECT id FROM piezas WHERE medio = ?', p.medio)) fs.rmSync(vieja, { force: true });
  if (p.autor !== 'tú' && !p.frenada && !p.sale_solo && salida().historias === 'solo') programarSalidaSola(p.id);
  avisarCambio();
  return pieza(p.id);
}
const vistaDePieza = (p) => (p.diseno?.carrusel ? `#/carruseles/${p.diseno.carrusel}` : p.tipo === 'historia' ? '#/historias' : p.red === 'linkedin' ? '#/linkedin' : p.guion_id ? `#/guiones/${p.guion_id}` : '#/calendario');

export function detenerPieza(id) { const p = exigir('piezas', id, 'la pieza'); if (p.estado !== 'por_aprobar') throw new ErrorPedido('Esa pieza ya no está esperando.', { codigo: 409 }); actualizar('piezas', p.id, { sale_solo: null, frenada: true, actualizado: ahora() }); avisarCambio(); return pieza(id); }

// Por dónde sale: Buffer, la conexión directa de LinkedIn o a mano. Si Buffer está conectado pero no responde se dice, en vez de tratarlo como si no existiera.
async function rutaPara(red) {
  const directo = red === 'linkedin' && linkedin.conectado() ? 'linkedin' : '';
  if (!llave('BUFFER_API_KEY')) return directo;
  try { return (await buffer.canalDe(red)) ? 'buffer' : directo; } catch (e) { if (directo) return directo; throw e; }
}

// visto: la versión que la persona tenía en pantalla. Si otro chat la cambió mientras la leía, no sale algo que no vio.
export async function aprobarPieza(id, { cuando, por = 'tú', visto } = {}) {
  const p = pieza(id);
  if (visto && visto !== p.actualizado) throw new ErrorPedido('Cambió mientras la leías. Mírala otra vez antes de aprobarla.', { codigo: 409 });
  if (!['por_aprobar', 'aprobada', 'error'].includes(p.estado)) throw new ErrorPedido(`Esa pieza ya está ${p.estado}.`, { codigo: 409 });
  if (p.problemas.length) throw new ErrorPedido(p.problemas[0], { problemas: p.problemas });
  let fecha = cuando === 'ahora' ? null : cuando ? fechaIso(cuando) : p.fecha;
  if (cuando !== 'ahora' && fecha && new Date(fecha) < new Date(Date.now() - 5 * 60e3)) throw new ErrorPedido('Esa hora ya pasó. Elige otra o publícala ahora.', { problemas: ['La hora ya pasó.'] });
  const via = await rutaPara(p.red); const dudosa = p.error.includes(EN_DUDA);
  const usada = correr("UPDATE piezas SET estado = 'enviando', fecha = ?, sale_solo = NULL, error = '', actualizado = ? WHERE id = ? AND estado = ? AND actualizado = ?", fecha || ahora(), ahora(), p.id, p.estado, p.actualizado);
  if (!usada.changes) throw new ErrorPedido('Esa pieza se está enviando o cambió hace un momento. Mírala otra vez.', { codigo: 409 });
  if (!via) { actualizar('piezas', p.id, { estado: 'aprobada', via: 'a_mano', fecha }); avisarCambio(); return { ...pieza(id), aviso: 'Aprobada. Como esa red no está conectada, publícala a mano y márcala cuando salga.' }; }
  if (via === 'linkedin' && fecha && new Date(fecha) > new Date(Date.now() + 60e3)) {
    actualizar('piezas', p.id, { estado: 'programada', via }); avisarCambio();
    return { ...pieza(id), aviso: 'Programada. Por la conexión directa de LinkedIn el panel debe estar abierto a esa hora.' };
  }
  await despachar(p.id, via, por, dudosa);
  return pieza(id);
}

// Un envío que se cortó a la mitad quizá sí salió. Al repetirlo se mira primero si Buffer ya lo tiene, para no publicarlo dos veces.
export const EN_DUDA = 'quedó a medias';
async function yaLlego(envio) {
  const x = await buffer.buscarIgual(envio); if (!x || uno('SELECT id FROM piezas WHERE externo_id = ?', x.id)) return null;
  return { id: x.id, url: /^https:\/\//.test(x.externalLink || '') ? x.externalLink : '', estado: x.status };
}

async function despachar(id, via, por = 'tú', dudosa = false) {
  const p = porId('piezas', id);
  try {
    const envio = { red: p.red, tipo: p.tipo, texto: p.texto, enlace: p.enlace, archivo: rutaMedio(p.medio), archivos: (p.diseno?.medios || []).map(rutaMedio), fecha: p.fecha, envio: p.envio, audio: p.diseno?.audio || null, sticker: p.diseno?.sticker || '' };
    const r = via === 'buffer' ? (dudosa && await yaLlego(envio)) || await buffer.publicar(envio) : await linkedin.publicar(envio);
    const futura = via === 'buffer' && (p.envio === 'recordatorio' || (p.fecha && new Date(p.fecha) > new Date(Date.now() + 60e3)));
    const salio = !futura && (via !== 'buffer' || r.estado === 'sent'); // Buffer tarda un momento: solo cuenta como publicada cuando la red la confirma
    actualizar('piezas', id, { estado: salio ? 'publicada' : 'programada', via, externo_id: r.id, externo_url: r.url || '', error: '', actualizado: ahora() });
    if (salio) alPublicar(porId('piezas', id));
    else if (futura || por !== 'tú') notificar({ clave: `programada-${id}-${r.id}`, tipo: 'salida', agente: 'abril', titulo: `Programada: ${p.titulo || RED[p.red]}`, detalle: por === 'tú' ? 'Buffer la publica aunque apagues el computador.' : 'Se aprobó sola, como lo pediste.', enlace: '#/calendario' });
  } catch (e) {
    if (e.enDuda) e.message = `El envío ${EN_DUDA}. ${e.message} ${via === 'buffer' && p.texto ? 'Si lo repites, primero reviso si alcanzó a salir.' : 'Mira en la red si alcanzó a salir antes de repetirlo.'}`;
    actualizar('piezas', id, { estado: 'error', error: e.message, actualizado: ahora() });
    notificar({ clave: `error-pieza-${id}-${Date.now()}`, tipo: 'problema', agente: 'abril', titulo: `${e.enDuda ? 'No sé si salió' : 'No salió'}: ${p.titulo || RED[p.red]}`, detalle: e.message, enlace: vistaDePieza(p) });
    throw e;
  } finally { avisarCambio(); }
}

export function rechazarPieza(id, motivo = '') {
  const p = exigir('piezas', id, 'la pieza');
  if (!['por_aprobar', 'aprobada', 'error'].includes(p.estado)) throw new ErrorPedido('Esa pieza ya salió.', { codigo: 409 });
  actualizar('piezas', p.id, { estado: 'rechazada', sale_solo: null, actualizado: ahora() });
  anotarCorreccion(`${p.red} descartado`, p.texto, '', motivo || 'Sin motivo');
  avisarCambio();
}
export async function detenerProgramada(id) {
  const p = exigir('piezas', id, 'la pieza');
  if (p.estado !== 'programada') throw new ErrorPedido('Esa pieza no está programada.', { codigo: 409 });
  if (p.via === 'buffer' && p.externo_id) {
    if (p.fecha && new Date(p.fecha) <= new Date()) { // ya era su hora: primero se mira si alcanzó a salir, para no publicarla dos veces
      const x = (await buffer.publicaciones({ estados: ['sent', 'sending'], dias: 4 })).find((q) => q.id === p.externo_id);
      if (x?.status === 'sent') { marcarPublicada(p.id, /^https:\/\//.test(x.externalLink || '') ? x.externalLink : ''); throw new ErrorPedido('Esa ya salió. Si no la quieres, bórrala desde la red.', { codigo: 409 }); }
      if (x) throw new ErrorPedido('Está saliendo en este momento. Espera un minuto y mira cómo quedó.', { codigo: 409 });
    }
    await buffer.borrar(p.externo_id);
  }
  actualizar('piezas', p.id, { estado: 'por_aprobar', externo_id: '', via: '', frenada: true, actualizado: ahora() }); avisarCambio();
  return pieza(id);
}
export function marcarPublicada(id, url = '') {
  const p = exigir('piezas', id, 'la pieza');
  if (url && !/^https:\/\//.test(url)) throw new ErrorPedido('Pega el enlace completo, con https://');
  actualizar('piezas', p.id, { estado: 'publicada', externo_url: texto(url, 500), fecha: p.fecha && new Date(p.fecha) < new Date() ? p.fecha : ahora(), actualizado: ahora() });
  alPublicar(porId('piezas', id)); avisarCambio();
  return pieza(id);
}

// Lo que pasa después de publicar: avanza el guion y, si lo pediste, Julia lo cuenta en LinkedIn.
export const REGLAS_LINKEDIN = { video: true, hito: true, viernes: false };
export const reglasLinkedin = () => ({ ...REGLAS_LINKEDIN, ...ajuste('reglas_linkedin', {}) });
function alPublicar(p) {
  notificar({ clave: `publicada-${p.id}`, tipo: 'salida', agente: 'abril', titulo: `Publicada en ${RED[p.red]}: ${p.titulo || 'sin título'}`, detalle: 'Los primeros comentarios llegan rápido: pásate en un rato.', enlace: p.externo_url || '#/calendario' });
  if (p.guion_id) {
    const g = porId('guiones', p.guion_id);
    if (g && g.estado !== 'publicado') {
      actualizar('guiones', g.id, { estado: 'publicado', actualizado: ahora() });
      if (reglasLinkedin().video) crearEncargo({ tipo: 'linkedin', origen: 'regla', titulo: `Contar en LinkedIn: ${g.titulo}`, pedido: `Acabo de publicar el video "${g.titulo}"${p.externo_url ? ` (${p.externo_url})` : ''}. Escribe la publicación para LinkedIn: qué hice, qué aprendí y el enlace.`, datos: { guion_id: g.id, enlace: p.externo_url } });
    }
  }
}
export function hitoSeguidores(red, total) {
  const metas = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  const alcanzada = metas.filter((m) => total >= m).at(-1) || 0; const hitos = ajuste('hitos', {}); const antes = hitos[red];
  if (antes !== undefined && alcanzada <= antes) return;
  guardarAjuste('hitos', { ...hitos, [red]: alcanzada });
  if (antes === undefined) return; // los que ya tenías al conectar la cuenta no son noticia
  const clave = `hito-${red}-${alcanzada}`;
  if (notificar({ clave, tipo: 'hito', agente: 'iris', titulo: `Llegaste a ${alcanzada.toLocaleString('es-CO')} en ${RED[red]}`, detalle: 'Buen momento para contarlo.', enlace: '#/estadisticas' }) && reglasLinkedin().hito)
    crearEncargo({ tipo: 'linkedin', origen: 'regla', titulo: `Contar que llegué a ${alcanzada.toLocaleString('es-CO')} en ${RED[red]}`, pedido: `Llegué a ${alcanzada} seguidores en ${RED[red]}. Escríbelo sin alardear: qué funcionó de verdad y qué no.` });
}

// ————— Comentarios —————
export const LIMITE_RESPUESTA = { tiktok: 150, instagram: 1000, linkedin: 1250 };
export const comentarios = () => todos("SELECT * FROM comentarios WHERE estado <> 'omitido' ORDER BY CASE estado WHEN 'propuesto' THEN 0 WHEN 'error' THEN 0 WHEN 'nuevo' THEN 1 ELSE 2 END, COALESCE(publicado, creado) DESC LIMIT 300");
export function agregarComentario(c) {
  if (!LIMITE_RESPUESTA[c.red]) throw new ErrorPedido('La red debe ser instagram, tiktok o linkedin.');
  const t = texto(c.texto, 2200); if (!t) throw new ErrorPedido('El comentario está vacío.');
  const externo = c.externo_id || `pegado-${texto(c.autor, 80)}-${t}`.slice(0, 400);
  const r = correr('INSERT OR IGNORE INTO comentarios (red, externo_id, via, video, autor, texto, url, publicado, creado, actualizado) VALUES (?,?,?,?,?,?,?,?,?,?)', c.red, externo, c.via || 'pegado', texto(c.video, 200), texto(c.autor, 80), t, /^https:\/\//.test(c.url || '') ? c.url : '', c.publicado || null, ahora(), ahora());
  if (r.changes) responderPorPalabra(porId('comentarios', r.lastInsertRowid));
  return Boolean(r.changes);
}
// Palabra clave → respuesta. Si alguien comenta la palabra que pediste en el video, la respuesta queda propuesta al instante.
const sencillo = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const palabras = () => ajuste('palabras', []);
export function guardarPalabras(lista) {
  const limpia = (lista || []).slice(0, 30).map((x) => ({ palabra: texto(x.palabra, 40).toUpperCase(), respuestas: (x.respuestas || []).map((r) => texto(r, 1000)).filter(Boolean).slice(0, 6), usos: Number(x.usos) || 0 })).filter((x) => x.palabra);
  for (const x of limpia) { if (!x.respuestas.length) throw new ErrorPedido(`Escribe al menos una respuesta para ${x.palabra}.`); if (x.respuestas.some((r) => HUECO.test(r))) throw new ErrorPedido(`A la respuesta de ${x.palabra} le falta completar algo entre llaves.`); }
  guardarAjuste('palabras', limpia); avisarCambio(); return limpia;
}
function responderPorPalabra(c) {
  const lista = palabras(); const suyo = ` ${sencillo(c.texto).replace(/[^a-z0-9ñ]+/g, ' ')} `;
  const x = lista.find((k) => suyo.includes(` ${sencillo(k.palabra)} `)); if (!x) return false;
  // Rota entre las variantes para que no se lean como un robot, y solo usa las que caben en esa red.
  const caben = x.respuestas.filter((r) => r.length <= LIMITE_RESPUESTA[c.red]); if (!caben.length) return false;
  const elegida = caben[x.usos % caben.length]; x.usos++; guardarAjuste('palabras', lista);
  proponerRespuesta(c.id, elegida, 'Pipe'); return true;
}
export function proponerRespuesta(id, respuesta, autor = 'tú') {
  const c = exigir('comentarios', id, 'el comentario');
  if (['enviado', 'enviando'].includes(c.estado)) throw new ErrorPedido('Ese comentario ya tiene respuesta.', { codigo: 409 });
  if (autor !== 'tú' && ['omitido', 'copiado'].includes(c.estado)) throw new ErrorPedido('Ese comentario ya no espera respuesta.', { codigo: 409 });
  if (autor !== 'tú' && c.mia && c.respuesta) throw new ErrorPedido('La persona ya escribió su propia respuesta. Déjala como está.', { codigo: 409 });
  const t = texto(respuesta, 2000); const max = LIMITE_RESPUESTA[c.red];
  if (autor !== 'tú' && t.length > max) throw new ErrorPedido(`En ${RED[c.red]} la respuesta admite ${miles(max)} caracteres y esta tiene ${miles(t.length)}.`);
  if (autor === 'tú' && c.respuesta && !c.mia) anotarCorreccion('comentario', c.respuesta, t);
  const s = salida();
  const sola = autor !== 'tú' && !c.frenada && s.comentarios === 'solo' && c.via !== 'pegado' ? new Date(Date.now() + s.espera * 60e3).toISOString() : null;
  actualizar('comentarios', c.id, { respuesta: t, mia: autor === 'tú' && Boolean(t), estado: t ? 'propuesto' : 'nuevo', sale_solo: sola, error: '', actualizado: ahora() }); avisarCambio();
  return porId('comentarios', c.id);
}
export async function enviarRespuesta(id, { visto } = {}) {
  const c = exigir('comentarios', id, 'el comentario');
  if (visto !== undefined && texto(visto, 2000) !== c.respuesta) throw new ErrorPedido('La respuesta cambió mientras la leías. Mírala otra vez antes de enviarla.', { codigo: 409 });
  if (!c.respuesta) throw new ErrorPedido('Escribe la respuesta primero.');
  if (c.respuesta.length > LIMITE_RESPUESTA[c.red]) throw new ErrorPedido(`La respuesta tiene ${miles(c.respuesta.length)} caracteres y en ${RED[c.red]} caben ${miles(LIMITE_RESPUESTA[c.red])}.`);
  if (HUECO.test(c.respuesta)) throw new ErrorPedido('Quedó un espacio por completar en la respuesta.');
  const tomado = correr("UPDATE comentarios SET estado = 'enviando', actualizado = ? WHERE id = ? AND estado IN ('propuesto','error') AND respuesta = ?", ahora(), c.id, c.respuesta);
  if (!tomado.changes) throw new ErrorPedido('Esa respuesta ya se envió o se está enviando.', { codigo: 409 });
  try {
    if (c.via === 'buffer') await buffer.responder(c.externo_id, c.respuesta);
    else if (c.via === 'instagram') await instagram.responder(c.externo_id, c.respuesta);
    actualizar('comentarios', c.id, { estado: c.via === 'pegado' ? 'copiado' : 'enviado', sale_solo: null, error: '', actualizado: ahora() });
  } catch (e) { if (e.enDuda) e.message = `${e.message} Mira si la respuesta alcanzó a salir antes de repetirla.`; actualizar('comentarios', c.id, { estado: 'error', error: e.message, sale_solo: null, actualizado: ahora() }); throw e; } finally { avisarCambio(); }
  return porId('comentarios', c.id);
}
export function detenerRespuesta(id) { const c = exigir('comentarios', id, 'el comentario'); if (c.estado !== 'propuesto') throw new ErrorPedido('Esa respuesta ya no está esperando.', { codigo: 409 }); actualizar('comentarios', c.id, { sale_solo: null, frenada: true, actualizado: ahora() }); avisarCambio(); return porId('comentarios', c.id); }
export function omitirComentario(id) { exigir('comentarios', id, 'el comentario'); actualizar('comentarios', id, { estado: 'omitido', sale_solo: null, actualizado: ahora() }); avisarCambio(); }

// ————— Radar —————
export const radar = ({ estado = 'nuevo', limite = 60, buscar = '' } = {}) => todos(`SELECT * FROM radar WHERE estado = ? ${buscar ? 'AND (titulo LIKE ? OR resumen LIKE ?)' : ''} ORDER BY puntaje DESC, publicado DESC LIMIT ?`, ...(buscar ? [estado, `%${buscar}%`, `%${buscar}%`] : [estado]), limite);
export function marcarRadar(id, estado) { if (!['nuevo', 'guardado', 'descartado', 'usado'].includes(estado)) throw new ErrorPedido('Estado desconocido.'); exigir('radar', id, 'la novedad'); actualizar('radar', id, { estado }); avisarCambio(); return porId('radar', id); }

// ————— Resumen para Inicio y para los agentes —————
export function pendientes() {
  const lista = [];
  const porAprobar = piezas().filter((p) => p.estado === 'por_aprobar' || p.estado === 'error');
  for (const p of porAprobar) lista.push({ clase: 'pieza', id: p.id, titulo: p.titulo || p.texto.slice(0, 60), detalle: p.estado === 'error' ? p.error : p.problemas[0] || '', red: p.red, tipo: p.tipo, fecha: p.fecha, sale_solo: p.sale_solo, mal: p.estado === 'error', listo: !p.problemas.length && p.estado !== 'error', enlace: vistaDePieza(p) });
  const aMano = piezas().filter((p) => p.estado === 'aprobada');
  for (const p of aMano) lista.push({ clase: 'a_mano', id: p.id, titulo: p.titulo || p.texto.slice(0, 60), detalle: 'Aprobada: te toca publicarla', red: p.red, tipo: p.tipo, fecha: p.fecha, listo: false, enlace: vistaDePieza(p) });
  return lista.sort((a, b) => String(a.fecha || '9').localeCompare(String(b.fecha || '9')));
}

// ————— Empezar en cero: apartar lo que dejó el equipo, sin borrar nada —————
// Solo mueve lo que nadie ha grabado ni aprobado, y anota cómo estaba cada cosa para poder traerla igual.
export const apartados = () => { const a = ajuste('apartados', null); return a && a.guiones.length + a.piezas.length ? { guiones: a.guiones.length, piezas: a.piezas.length } : null; };
export function apartarBorradores() {
  const ya = ajuste('apartados', null) || { guiones: [], piezas: [], avisos: [] };
  transaccion(() => {
    const g = todos("SELECT id, estado FROM guiones WHERE estado IN ('idea','listo') AND COALESCE(video, '') = ''");
    const p = todos("SELECT id, estado FROM piezas WHERE estado = 'por_aprobar' AND (guion_id IS NULL OR guion_id NOT IN (SELECT id FROM guiones WHERE COALESCE(video, '') <> ''))");
    for (const x of g) correr("UPDATE guiones SET estado = 'archivado' WHERE id = ?", x.id);
    for (const x of p) correr("UPDATE piezas SET estado = 'apartada', sale_solo = NULL WHERE id = ?", x.id);
    const suyos = new Set([...(guiones().length ? [] : ['#/guiones']), ...g.flatMap((x) => [`#/guiones/${x.id}`, `#/ganchos/${x.id}`]), ...p.map((x) => `#/historias/${x.id}`)]);
    const a = todos('SELECT id, leida, enlace FROM notificaciones WHERE leida < 2').filter((x) => suyos.has(x.enlace)).map(({ id, leida }) => ({ id, leida }));
    for (const x of a) correr('UPDATE notificaciones SET leida = 2 WHERE id = ?', x.id);
    guardarAjuste('apartados', { guiones: [...ya.guiones, ...g], piezas: [...ya.piezas, ...p], avisos: [...ya.avisos, ...a] });
  });
  avisarCambio(); return apartados();
}
export function traerBorradores() {
  const a = ajuste('apartados', null); if (!a) throw new ErrorPedido('No hay nada apartado.', { codigo: 409 });
  transaccion(() => {
    // Una fecha que ya pasó no sirve: vuelve sin fecha para elegirla otra vez.
    for (const x of a.guiones) correr("UPDATE guiones SET estado = ?, fecha = CASE WHEN fecha < ? THEN NULL ELSE fecha END WHERE id = ? AND estado = 'archivado'", x.estado, ahora(), x.id);
    for (const x of a.piezas) correr("UPDATE piezas SET estado = ?, fecha = CASE WHEN fecha < ? THEN NULL ELSE fecha END WHERE id = ? AND estado = 'apartada'", x.estado, ahora(), x.id);
    for (const x of a.avisos) correr('UPDATE notificaciones SET leida = ? WHERE id = ? AND leida = 2', x.leida, x.id);
    guardarAjuste('apartados', null);
  });
  avisarCambio(); return { guiones: a.guiones.length, piezas: a.piezas.length };
}

export function estado() {
  const cuantos = (sql, ...p) => uno(sql, ...p).n;
  const enc = encargos(); const pend = pendientes();
  const g = guiones(); const p = piezas(); const refs = cuantos('SELECT COUNT(*) n FROM referencias'); const conRed = buffer.canalesGuardados().length > 0 || Boolean(llave('INSTAGRAM_TOKEN'));
  const cuenta = {
    aprobar: pend.length,
    comentarios: cuantos("SELECT COUNT(*) n FROM comentarios WHERE estado IN ('nuevo','propuesto','error')"),
    respuestasListas: cuantos("SELECT COUNT(*) n FROM comentarios WHERE estado = 'propuesto'"),
    porGrabar: g.filter((x) => x.estado === 'listo').length,
    radar: cuantos("SELECT COUNT(*) n FROM radar WHERE estado = 'nuevo' AND puntaje >= 60"),
    estilo: cuantos("SELECT COUNT(*) n FROM cerebro WHERE estado <> 'confirmado'"),
    linkedin: pend.filter((p) => p.red === 'linkedin').length,
    historias: pend.filter((p) => p.tipo === 'historia').length,
    referencias: cuantos("SELECT COUNT(*) n FROM referencias WHERE desglose = '[]'"),
    videos: cuantos('SELECT COUNT(*) n FROM metricas'),
    semana: p.filter((x) => x.fecha && ['por_aprobar', 'aprobada', 'programada'].includes(x.estado)).length,
    sinLeer: cuantos('SELECT COUNT(*) n FROM notificaciones WHERE leida = 0'),
  };
  // Lo que hace cada quien sale de los datos. Lo que todavía no ha empezado se dice distinto de lo que está al día.
  const activo = (id) => enc.find((e) => e.agente === id && e.estado === 'en_curso') || enc.find((e) => e.agente === id && e.estado === 'pendiente');
  const plural = (n, uno_, varios) => (n === 1 ? `1 ${uno_}` : `${n} ${varios}`);
  const frases = {
    abril: cuenta.semana ? `${plural(cuenta.semana, 'pieza', 'piezas')} en el calendario` : g.length || p.length ? 'La semana está vacía' : 'Lista para armar tu primera semana',
    simon: cuenta.radar ? `${plural(cuenta.radar, 'novedad', 'novedades')} que valen la pena` : 'Sin novedades fuertes por ahora',
    greta: cuenta.referencias ? `${plural(cuenta.referencias, 'video', 'videos')} por estudiar` : refs ? plural(refs, 'video estudiado', 'videos estudiados') : 'Espera el primer video que te guste',
    tomas: cuenta.porGrabar ? `${plural(cuenta.porGrabar, 'guion listo', 'guiones listos')} para grabar` : g.length ? 'Sin guiones pendientes' : 'Espera tu primera idea',
    vera: g.some((x) => x.estado === 'grabado') ? 'Hay un corte por revisar' : g.some((x) => ['editado', 'publicado'].includes(x.estado)) ? 'Espera tu próxima grabación' : 'Espera tu primera grabación',
    luna: cuenta.historias ? `${plural(cuenta.historias, 'historia', 'historias')} por aprobar` : p.some((x) => x.tipo === 'historia') ? 'Historias al día' : 'Lista para tu primera historia',
    pipe: cuenta.comentarios ? `${plural(cuenta.comentarios, 'comentario', 'comentarios')} por responder` : conRed ? 'Sin comentarios pendientes' : 'Espera a que conectes tus redes',
    julia: cuenta.linkedin ? `${plural(cuenta.linkedin, 'publicación', 'publicaciones')} por aprobar` : p.some((x) => x.red === 'linkedin') ? 'LinkedIn al día' : 'Espera algo que contar',
    iris: cuenta.videos ? `${plural(cuenta.videos, 'video medido', 'videos medidos')}` : 'Aún no hay números que leer',
    olmo: !ajuste('voz', null) ? 'Espera que le digas cómo hablas' : cuenta.estilo ? `${plural(cuenta.estilo, 'parte de tu estilo', 'partes de tu estilo')} sin confirmar` : 'Tu estilo está completo',
  };
  const conTrabajo = { abril: cuenta.semana, simon: cuenta.radar, greta: cuenta.referencias, tomas: cuenta.porGrabar, vera: g.filter((x) => x.estado === 'grabado').length, luna: cuenta.historias, pipe: cuenta.comentarios, julia: cuenta.linkedin, iris: cuenta.videos, olmo: cuenta.estilo };
  return {
    cuenta, nombre: ajuste('nombre', ''),
    equipo: AGENTES.map((a) => { const e = activo(a.id); return { ...a, frase: e ? `${e.estado === 'en_curso' ? 'Trabajando' : 'En cola'}: ${e.titulo}` : frases[a.id], trabaja: e?.estado === 'en_curso', encola: e?.estado === 'pendiente', cantidad: conTrabajo[a.id] || 0 }; }),
    pendientes: pend, encargos: enc,
  };
}
