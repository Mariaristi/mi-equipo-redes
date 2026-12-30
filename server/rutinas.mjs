// Lo que el panel hace solo mientras está abierto: traer, recordar y sacar a tiempo lo que ya aprobaste.
import * as buffer from './conectores/buffer.mjs';
import * as instagram from './conectores/instagram.mjs';
import { llave } from './config.mjs';
import { actualizar, ahora, ajuste, correr, guardarAjuste, todos, uno } from './db.mjs';
import { RED } from './equipo.mjs';
import { estadoMotor, motorOcupado, trabajar } from './motor.mjs';
import { guardarMetrica, guardarSeguidores } from './metricas.mjs';
import { agregarComentario, aprobarPieza, avisarCambio, crearEncargo, enviarRespuesta, hitoSeguidores, marcarPublicada, notificar } from './nucleo.mjs';
import { actualizarRadar } from './radar.mjs';

export const RUTINAS = [
  { id: 'semana', nombre: 'Armar la semana', detalle: 'Abril propone los videos de la semana según el radar y tus números.', agente: 'abril', dia: 0, hora: 18, encendida: true, tipo: 'semana', pedido: 'Arma la semana que empieza mañana: qué videos hacer, en qué orden y por qué. Usa el radar, las referencias y los números.' },
  { id: 'historias', nombre: 'Historias de mañana', detalle: 'Luna deja listas dos historias para el día siguiente.', agente: 'luna', dia: null, hora: 17, encendida: false, tipo: 'historias', pedido: 'Prepara dos historias para mañana que continúen lo que se publicó hoy.' },
  { id: 'viernes', nombre: 'Resumen para LinkedIn', detalle: 'Julia cuenta lo que hiciste en la semana.', agente: 'julia', dia: 5, hora: 9, encendida: false, tipo: 'linkedin', pedido: 'Escribe el resumen de la semana para LinkedIn con lo que de verdad hice: revisa guiones publicados y encargos cerrados.' },
  { id: 'numeros', nombre: 'Lectura de números', detalle: 'Iris explica qué funcionó y qué repetir.', agente: 'iris', dia: 0, hora: 17, encendida: true, tipo: 'metricas', pedido: 'Lee las estadísticas de la semana y di qué repetir y qué dejar. Si la muestra es pequeña, dilo.', minimo: 5 },
];
export const rutinas = () => { const g = ajuste('rutinas', {}); return RUTINAS.map((r) => ({ ...r, encendida: g[r.id]?.encendida ?? r.encendida, ultima: g[r.id]?.ultima || null })); };
export function guardarRutina(id, cambio) { const g = ajuste('rutinas', {}); g[id] = { ...g[id], ...cambio }; guardarAjuste('rutinas', g); avisarCambio(); }

function rutinasDelDia() {
  const d = new Date(); const hoy = d.toDateString();
  for (const r of rutinas()) {
    if (!r.encendida || d.getHours() < r.hora || (r.dia !== null && r.dia !== d.getDay()) || r.ultima === hoy) continue;
    guardarRutina(r.id, { ultima: hoy });
    if (r.minimo && uno('SELECT COUNT(*) n FROM metricas WHERE vistas IS NOT NULL').n < r.minimo) continue;
    crearEncargo({ tipo: r.tipo, titulo: r.nombre, pedido: r.pedido, origen: 'rutina' });
  }
}

export async function sincronizarComentarios({ porInstagram = true, porBuffer = true } = {}) {
  let nuevos = 0; const conInstagram = Boolean(llave('INSTAGRAM_TOKEN'));
  if (conInstagram && porInstagram) {
    const yo = (await instagram.perfil()).usuario;
    for (const m of (await instagram.medios(15)).filter((x) => x.comments_count > 0)) {
      for (const c of await instagram.comentarios(m.id)) {
        if (c.username === yo || (c.replies?.data || []).some((r) => r.username === yo)) continue;
        if (agregarComentario({ red: 'instagram', externo_id: c.id, via: 'instagram', autor: c.username, texto: c.text, publicado: c.timestamp, url: m.permalink, video: (m.caption || '').split('\n')[0].slice(0, 120) })) nuevos++;
      }
    }
  }
  if (llave('BUFFER_API_KEY') && porBuffer) {
    for (const c of await buffer.comentariosSinResponder()) {
      if (conInstagram && c.serviceType === 'instagram') continue; // ya llegó por la conexión oficial
      if (!['instagram', 'tiktok', 'linkedin'].includes(c.serviceType)) continue;
      if (agregarComentario({ red: c.serviceType, externo_id: c.id, via: 'buffer', autor: c.author.username || c.author.name, texto: c.text, publicado: c.publishedAt, url: c.publicUrl })) nuevos++;
    }
  }
  if (nuevos) {
    notificar({ clave: `comentarios-${Date.now()}`, tipo: 'comentario', agente: 'pipe', titulo: nuevos === 1 ? 'Llegó 1 comentario' : `Llegaron ${nuevos} comentarios`, detalle: 'Pipe propone las respuestas; tú decides.', enlace: '#/comentarios' });
    if (uno("SELECT id FROM comentarios WHERE estado = 'nuevo'") && !uno("SELECT id FROM encargos WHERE tipo = 'respuestas' AND estado IN ('pendiente','en_curso')")) crearEncargo({ tipo: 'respuestas', origen: 'rutina', titulo: 'Proponer respuestas a los comentarios nuevos', pedido: 'Propón una respuesta para cada comentario nuevo, con mi voz.' });
  }
  return nuevos;
}

// Lo que ya debía haber salido por Buffer: ¿salió, falló o sigue en camino?
export async function revisarSalidas(publicaciones) {
  let cambios = 0; const enEspera = (id) => uno("SELECT * FROM piezas WHERE externo_id = ? AND estado = 'programada'", id);
  for (const p of publicaciones || await buffer.publicaciones({ estados: ['sent', 'error'], dias: 4 })) {
    const propia = enEspera(p.id); if (!propia) continue; cambios++;
    if (p.status === 'sent') marcarPublicada(propia.id, /^https:\/\//.test(p.externalLink || '') ? p.externalLink : '');
    else if (p.status === 'error') { actualizar('piezas', propia.id, { estado: 'error', error: p.error?.message || 'La red no la aceptó.' }); notificar({ clave: `buffer-error-${p.id}`, tipo: 'problema', agente: 'abril', titulo: `No salió: ${propia.titulo || RED[propia.red]}`, detalle: p.error?.message || 'Mírala en Buffer.', enlace: '#/calendario' }); }
  }
  return cambios;
}
export async function sincronizarNumeros({ porInstagram = true, porBuffer = true } = {}) {
  let medidos = 0;
  if (llave('INSTAGRAM_TOKEN') && porInstagram) {
    const p = await instagram.perfil({ fresco: true });
    if (p.seguidores != null) { guardarSeguidores('instagram', p.seguidores); hitoSeguidores('instagram', p.seguidores); }
    for (const m of await instagram.medios(25)) {
      const e = await instagram.estadisticas(m).catch((x) => { if (x.codigo === 401 || x.codigo === 429) throw x; return {}; });
      guardarMetrica({ red: 'instagram', externo_id: m.id, titulo: (m.caption || 'Sin texto').split('\n')[0].slice(0, 140), url: m.permalink, portada: m.thumbnail_url, publicado: m.timestamp, me_gusta: m.like_count, comentarios: m.comments_count, origen: 'Instagram', ...Object.fromEntries(Object.entries(e).filter(([, v]) => v != null)) });
      medidos++;
    }
  }
  if (llave('BUFFER_API_KEY') && porBuffer) {
    // Buffer pone 0 cuando la red no reportó el dato: por eso se toma el primero que traiga algo.
    const NOMBRES = { vistas: ['views', 'impressions'], alcance: ['reach'], me_gusta: ['likes', 'reactions'], comentarios: ['comments'], compartidos: ['shares', 'reposts'], guardados: ['saves', 'favorites'], seg_vistos: ['averageTimeWatched'] };
    const lista = await buffer.publicaciones({ estados: ['sent', 'error'] }); await revisarSalidas(lista);
    for (const p of lista) {
      const propia = uno('SELECT * FROM piezas WHERE externo_id = ?', p.id);
      if (p.status !== 'sent' || !p.metrics || (llave('INSTAGRAM_TOKEN') && p.channelService === 'instagram')) continue;
      const m = {}; for (const [k, tipos] of Object.entries(NOMBRES)) { const xs = tipos.map((t) => p.metrics.find((x) => x.type === t)?.value).filter((x) => x != null); if (xs.length) m[k] = xs.find((x) => x > 0) ?? (k === 'seg_vistos' ? null : 0); }
      guardarMetrica({ red: p.channelService, externo_id: p.id, titulo: propia?.titulo || p.text.split('\n')[0].slice(0, 140) || 'Sin texto', url: /^https:\/\//.test(p.externalLink || '') ? p.externalLink : '', publicado: p.sentAt, origen: 'Buffer', ...m });
      medidos++;
    }
  }
  avisarCambio();
  return medidos;
}

async function salidasPendientes() {
  const t = ahora();
  for (const p of todos("SELECT id FROM piezas WHERE estado = 'por_aprobar' AND sale_solo IS NOT NULL AND sale_solo <= ?", t)) await aprobarPieza(p.id, { por: 'automático' }).catch((e) => { if (e.reintentar && !e.enDuda && uno("SELECT id FROM piezas WHERE id = ? AND estado = 'por_aprobar'", p.id)) return; /* sin internet: se intenta en la próxima vuelta */ if (uno("SELECT id FROM piezas WHERE id = ? AND estado = 'error'", p.id)) return; /* ya se avisó */ actualizar('piezas', p.id, { sale_solo: null }); notificar({ clave: `sola-error-${p.id}-${Date.now()}`, tipo: 'problema', agente: 'abril', titulo: 'Una pieza no pudo salir sola', detalle: e.message, enlace: '#/calendario' }); });
  for (const c of todos("SELECT id FROM comentarios WHERE estado = 'propuesto' AND sale_solo IS NOT NULL AND sale_solo <= ?", t)) await enviarRespuesta(c.id).catch(() => {});
  for (const p of todos("SELECT * FROM piezas WHERE estado = 'programada' AND via = 'linkedin' AND fecha <= ?", t)) {
    actualizar('piezas', p.id, { estado: 'por_aprobar', via: '' });
    if (Date.now() - new Date(p.fecha) > 2 * 36e5) notificar({ clave: `tarde-${p.id}-${p.fecha}`, tipo: 'problema', agente: 'julia', titulo: `Se pasó la hora: ${p.titulo || 'LinkedIn'}`, detalle: 'El panel estaba cerrado. Elige otra hora o publícala ahora.', enlace: '#/linkedin' });
    else await aprobarPieza(p.id, { cuando: 'ahora' }).catch((e) => { if (e.problemas) notificar({ clave: `falta-${p.id}-${p.fecha}`, tipo: 'problema', agente: 'julia', titulo: `No salió: ${p.titulo || 'LinkedIn'}`, detalle: e.message, enlace: '#/linkedin' }); });
  }
}

function recordatorios() {
  const en1h = new Date(Date.now() + 36e5).toISOString();
  for (const p of todos("SELECT * FROM piezas WHERE estado IN ('programada','aprobada') AND fecha BETWEEN ? AND ?", ahora(), en1h)) notificar({ clave: `pronto-${p.id}-${p.fecha}`, tipo: 'salida', agente: 'abril', titulo: `Sale en menos de una hora: ${p.titulo || RED[p.red]}`, detalle: p.estado === 'aprobada' ? 'Esta la publicas tú a mano.' : 'Todo listo.', enlace: '#/calendario' });
  const manana = new Date(Date.now() + 36 * 36e5).toISOString();
  for (const g of todos("SELECT * FROM guiones WHERE estado = 'listo' AND fecha BETWEEN ? AND ?", ahora(), manana)) notificar({ clave: `grabar-${g.id}-${g.fecha}`, tipo: 'grabar', agente: 'tomas', titulo: `Toca grabar: ${g.titulo}`, detalle: 'Abre el teleprompter y grábalo hoy.', enlace: `#/guiones/${g.id}` });
  const v = llave('LINKEDIN_VENCE');
  if (v && new Date(v) - Date.now() < 7 * 864e5) notificar({ clave: `linkedin-vence-${v}`, tipo: 'problema', agente: 'julia', titulo: 'El permiso de LinkedIn vence pronto', detalle: 'Renuévalo con un clic en Conexiones.', enlace: '#/conexiones' });
}

const ultimas = {};
const toca = (que, minutos) => { if (Date.now() - (ultimas[que] || 0) < minutos * 60e3) return false; ultimas[que] = Date.now(); return true; };
const cuidar = async (servicio, tarea) => { try { await tarea(); } catch (e) { if (!e.reintentar) notificar({ clave: `falla-${servicio}-${new Date().toDateString()}`, tipo: 'problema', agente: 'abril', titulo: `Problema con ${servicio}`, detalle: e.message, enlace: '#/conexiones' }); } };

// Los comentarios importan sobre todo recién publicado: ahí se mira seguido, y el resto del día de vez en cuando.
function cadaCuanto() {
  const u = uno("SELECT MAX(f) f FROM (SELECT MAX(fecha) f FROM piezas WHERE estado = 'publicada' UNION ALL SELECT MAX(publicado) FROM metricas)")?.f;
  const horas = u ? (Date.now() - new Date(u)) / 36e5 : Infinity; const h = new Date().getHours();
  return (horas < 3 ? 10 : horas < 48 ? 30 : 120) * (h >= 23 || h < 6 ? 4 : 1);
}
// Después de la hora de salida se pregunta a los pocos minutos, y cada vez más espaciado.
async function seguirSalidas() {
  const p = uno("SELECT MAX(fecha) f FROM piezas WHERE estado = 'programada' AND via = 'buffer' AND envio = 'automatico' AND fecha <= ?", ahora())?.f; if (!p) return;
  const min = (Date.now() - new Date(p)) / 60e3; if (toca('salidas', min < 4 ? 1 : min < 16 ? 4 : min < 100 ? 20 : 180)) await cuidar('Buffer', () => revisarSalidas());
}

let andando = false;
export async function tic() {
  if (andando) return; andando = true;
  try {
    await salidasPendientes(); recordatorios(); rutinasDelDia();
    const u = ajuste('radar_estado', {}).ultima;
    if ((!u || Date.now() - new Date(u) > 3 * 36e5) && toca('radar', 20)) await cuidar('el radar', actualizarRadar);
    const cada = cadaCuanto();
    if (llave('INSTAGRAM_TOKEN')) {
      if (toca('comentarios-ig', cada)) await cuidar('los comentarios de Instagram', () => sincronizarComentarios({ porBuffer: false }));
      if (toca('numeros-ig', 60)) await cuidar('las estadísticas de Instagram', () => sincronizarNumeros({ porBuffer: false }));
    }
    if (llave('BUFFER_API_KEY')) {
      const freno = buffer.freno(); await seguirSalidas();
      if (freno === Infinity) { const c = buffer.cupo(); notificar({ clave: `cupo-buffer-${c?.vuelve.slice(0, 10) || new Date().toDateString()}`, tipo: 'problema', agente: 'abril', titulo: 'Quedan pocas consultas de Buffer', detalle: 'Dejo de traer comentarios y números sola hasta que se renueven. Publicar y responder sigue funcionando.', enlace: '#/conexiones' }); }
      else { if (toca('comentarios', cada * freno)) await cuidar('los comentarios', () => sincronizarComentarios({ porInstagram: false })); if (toca('numeros', 180 * freno)) await cuidar('las estadísticas', () => sincronizarNumeros({ porInstagram: false })); }
    }
    const vence = llave('INSTAGRAM_VENCE');
    if (llave('INSTAGRAM_TOKEN') && toca('renovar', 24 * 60) && (!vence || new Date(vence) - Date.now() < 20 * 864e5)) await cuidar('la llave de Instagram', instagram.renovar);
    if (ajuste('motor', { encendido: false }).encendido && !motorOcupado() && uno("SELECT id FROM encargos WHERE estado = 'pendiente'")) { const m = await estadoMotor(); if (m.conSesion) await trabajar(); }
  } finally { andando = false; }
}
// Si el panel se cerró a mitad de un envío no se reintenta solo: podría salir dos veces.
export function recuperar() {
  const vieja = new Date(Date.now() - 2 * 60e3).toISOString();
  correr("UPDATE piezas SET estado = 'error', error = 'El envío quedó a medias. Mira en la red si alcanzó a salir antes de volver a enviarla.' WHERE estado = 'enviando' AND actualizado < ?", vieja);
  correr("UPDATE comentarios SET estado = 'error', error = 'El envío quedó a medias. Mira si la respuesta alcanzó a salir.' WHERE estado = 'enviando' AND actualizado < ?", vieja);
}
export function arrancar() {
  recuperar(); const seguro = () => tic().catch((e) => console.error('[rutinas]', e.message));
  setTimeout(seguro, 800); setInterval(seguro, 30e3).unref();
}
