// Rutas del panel. Todo es local: solo responde a este computador.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { ES_PRUEBA, guardarLlaves, llave, LLAVES_EDITABLES, MEDIOS } from './config.mjs';
import * as buffer from './conectores/buffer.mjs';
import * as instagram from './conectores/instagram.mjs';
import * as linkedin from './conectores/linkedin.mjs';
import * as perplexity from './conectores/perplexity.mjs';
import { actualizar, ahora, ajuste, correr, guardarAjuste, porId, todos } from './db.mjs';
import { RUTAS_EDICION } from './edicion/rutas.ts';
import { TIPOS_ENCARGO } from './equipo.mjs';
import { guardarMetrica, mediana, resumen } from './metricas.mjs';
import { propuestas } from './ideas.mjs';
import { conectarClaude, estadoMotor, motorOcupado, trabajar } from './motor.mjs';
import * as n from './nucleo.mjs';
import { actualizarRadar, busquedas, estadoRadar, investigar } from './radar.mjs';
import { guardarRutina, rutinas, sincronizarComentarios, sincronizarNumeros } from './rutinas.mjs';
import { analizarReferencia, clasificarClip, hayWhisper, portada, revisarCorte, transcribir } from './video.mjs';

const { ErrorPedido } = n;
const EXTENSIONES = new Set(['.mp4', '.mov', '.webm', '.jpg', '.jpeg', '.png', '.webp', '.mp3', '.m4a', '.wav']);

// Enlaces de referencia → reproductor oficial de cada red
export function leerEnlace(u) {
  let url; try { url = new URL(u); } catch { throw new ErrorPedido('Ese enlace no se entiende. Cópialo completo.'); }
  const h = url.hostname.replace(/^(www|m|vm|vt)\./, '');
  let m;
  if (h === 'tiktok.com') { m = url.pathname.match(/\/@([^/]+)\/(?:video|photo)\/(\d+)/); if (!m) throw new ErrorPedido('Ese enlace no llega a un video. En TikTok, abre el video, toca Compartir y copia su enlace.'); return { red: 'tiktok', autor: `@${m[1]}`, codigo: m[2], url: `https://www.tiktok.com/@${m[1]}/video/${m[2]}`, publicado: new Date(Number(BigInt(m[2]) >> 32n) * 1000).toISOString() }; }
  if (h === 'instagram.com') { m = url.pathname.match(/\/(?:[^/]+\/)?(reel|p|tv|reels)\/([\w-]+)/); if (!m) throw new ErrorPedido('Copia el enlace del reel, el que tiene /reel/.'); return { red: 'instagram', autor: '', codigo: m[2], url: `https://www.instagram.com/reel/${m[2]}/` }; }
  if (h === 'youtube.com' || h === 'youtu.be') { const id = h === 'youtu.be' ? url.pathname.slice(1, 12) : url.searchParams.get('v') || (url.pathname.match(/\/(?:shorts|embed)\/([\w-]{11})/) || [])[1]; if (!/^[\w-]{11}$/.test(id || '')) throw new ErrorPedido('No encontré el video en ese enlace de YouTube.'); return { red: 'youtube', autor: '', codigo: id, url: `https://www.youtube.com/watch?v=${id}` }; }
  throw new ErrorPedido('Por ahora leo enlaces de TikTok, Instagram y YouTube.');
}
// El botón Compartir del celular da un enlace corto. Se sigue hasta el largo, sin salir de TikTok.
const deTikTok = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && /(^|\.)tiktok\.com$/.test(x.hostname); } catch { return false; } };
export async function alargar(u) {
  let x = u; if (!deTikTok(u) || !/^https:\/\/(vm|vt)\.|\/t\//.test(u)) return u;
  for (let i = 0; i < 4 && !/\/(video|photo)\/\d+/.test(x); i++) {
    const r = await fetch(x, { redirect: 'manual', signal: AbortSignal.timeout(7000) }).catch(() => null); r?.body?.cancel().catch(() => {}); const sigue = r?.headers.get('location'); if (!sigue) break;
    const y = new URL(sigue, x).href; if (!deTikTok(y)) break; x = y;
  }
  return x;
}
async function fichaPublica(e) {
  const base = { tiktok: 'https://www.tiktok.com/oembed?url=', youtube: 'https://www.youtube.com/oembed?format=json&url=' }[e.red];
  if (!base) return {};
  try { const j = await (await fetch(base + encodeURIComponent(e.url), { signal: AbortSignal.timeout(7000) })).json(); return { titulo: j.title, autor: j.author_name, portada: j.thumbnail_url }; } catch { return {}; }
}

async function traerPortada(id, direccion) {
  const r = porId('referencias', id); if (!r || (r.portada && !/^https?:/.test(r.portada)) || r.archivo) return;
  try {
    const u = direccion || (await fichaPublica({ red: r.red, url: r.url })).portada; if (!/^https:\/\//.test(u || '')) return;
    const x = await fetch(u, { signal: AbortSignal.timeout(9000) }); const tipo = x.headers.get('content-type') || ''; const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[tipo.split(';')[0]]; if (!x.ok || !ext) return;
    const b = Buffer.from(await x.arrayBuffer()); if (b.length > 8e6) return;
    const nombre = `portada-${id}-${crypto.randomBytes(3).toString('hex')}${ext}`; fs.writeFileSync(path.join(MEDIOS, nombre), b); n.guardarReferencia({ id, portada: nombre });
  } catch { /* sin portada se ve el nombre de la red */ }
}
// Un cuadro del video terminado, para reconocer el guion de un vistazo.
async function portadaDeGuion(nombre) { const p = `${path.parse(nombre).name}.portada.jpg`; try { await portada(path.join(MEDIOS, nombre), path.join(MEDIOS, p)); return p; } catch { return ''; } }
export const completarPortadas = async () => {
  for (const r of n.referencias()) if (!r.portada && !r.archivo && r.url) await traerPortada(r.id);
  for (const g of n.guiones()) if (g.video && !g.portada && n.rutaMedio(g.video)) { const p = await portadaDeGuion(g.video); if (p) { actualizar('guiones', g.id, { portada: p }); n.avisarCambio(); } }
};

async function recibirArchivo(req, nombre) {
  const ext = path.extname(nombre || '').toLowerCase();
  if (!EXTENSIONES.has(ext)) throw new ErrorPedido('Sube un video MP4 o MOV, una imagen JPG o PNG, o una canción MP3.');
  const limpio = path.parse(nombre).name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48).toLowerCase() || 'archivo';
  const final = `${limpio}-${crypto.randomBytes(3).toString('hex')}${ext}`; const temporal = path.join(MEDIOS, `.${final}.parte`);
  let peso = 0; const TOPE = 600e6; if (Number(req.headers['content-length']) > TOPE) throw new ErrorPedido('El archivo pesa más de 600 MB.');
  const medidor = new Transform({ transform(c, _, ok) { peso += c.length; ok(peso > TOPE ? new ErrorPedido('El archivo pesa más de 600 MB.') : null, c); } });
  try { await pipeline(req, medidor, fs.createWriteStream(temporal)); if (!peso) throw new ErrorPedido('El archivo llegó vacío.'); fs.renameSync(temporal, path.join(MEDIOS, final)); } catch (e) { fs.rmSync(temporal, { force: true }); throw e; }
  return { nombre: final, peso };
}

async function analizarEnSegundoPlano(id) {
  const r = porId('referencias', id);
  try {
    const a = await analizarReferencia(r.archivo);
    n.guardarReferencia({ id, ...a, estado: 'lista' });
    if (a.datos.audio && await hayWhisper()) {
      n.guardarReferencia({ id, estado: 'transcribiendo' });
      const t = await transcribir(path.join(MEDIOS, r.archivo)).catch(() => null);
      n.guardarReferencia({ id, estado: 'lista', ...(t ? { transcripcion: t.lineas.map((l) => `[${l.desde}-${l.hasta}] ${l.texto}`).join('\n') } : {}) });
    }
    n.crearEncargo({ tipo: 'referencia', titulo: `Desarmar: ${r.titulo}`, pedido: `Desarma la referencia ${id} toma por toma: qué función cumple cada una y qué truco usa.`, datos: { referencia_id: id } });
  } catch (e) { n.guardarReferencia({ id, estado: 'error', datos: { error: e.message } }); }
}

const conexion = () => ({
  buffer: { lista: Boolean(llave('BUFFER_API_KEY')), canales: buffer.canalesGuardados(), cupo: buffer.cupo() },
  instagram: { lista: Boolean(llave('INSTAGRAM_TOKEN')), vence: llave('INSTAGRAM_VENCE') || null, otrasCuentas: instagram.puedeVerOtrasCuentas() },
  linkedin: { lista: linkedin.conectado(), conApp: Boolean(llave('LINKEDIN_CLIENT_ID') && llave('LINKEDIN_CLIENT_SECRET')), vence: llave('LINKEDIN_VENCE') || null, vuelta: linkedin.VUELTA },
  perplexity: { lista: Boolean(llave('PERPLEXITY_API_KEY')) },
});

async function todo() {
  return {
    prueba: ES_PRUEBA, estado: n.estado(), propuestas: ajuste('ideas', false) ? propuestas() : [], apartados: n.apartados(), guiones: n.guiones(), referencias: n.referencias(), cuentas: todos('SELECT * FROM cuentas ORDER BY id'),
    piezas: n.piezas(), comentarios: n.comentarios(), radar: n.radar({ limite: 80 }), guardados: n.radar({ estado: 'guardado' }), radarEstado: estadoRadar(),
    cerebro: n.cerebro(), cambios: n.cambiosCerebro(), correcciones: ajuste('correcciones', []).length, voz: ajuste('voz', null), notificaciones: n.notificaciones(),
    ajustes: { nombre: ajuste('nombre', ''), usuario: ajuste('usuario', ''), ideas: ajuste('ideas', false), salida: n.salida(), reglas: n.reglasLinkedin(), rutinas: rutinas() },
    conexiones: { ...conexion(), motor: { ...(await estadoMotor()), ocupado: motorOcupado() } }, limites: n.LIMITE_RESPUESTA, palabras: n.palabras(),
    hechos: todos("SELECT * FROM encargos WHERE estado IN ('hecho','cancelado') ORDER BY cerrado DESC LIMIT 12"),
    carruseles: n.carruseles(), material: n.material(), lecturas: n.lecturasCerebro(),
    vistas: todos('SELECT vistas FROM metricas WHERE vistas IS NOT NULL ORDER BY publicado DESC LIMIT 7').reverse().map((x) => x.vistas),
  };
}

const PROBAR = { buffer, instagram, linkedin, perplexity };
export const RUTAS = [
  ...RUTAS_EDICION,
  ['GET', /^\/api\/todo$/, () => todo()],
  ['GET', /^\/api\/metricas$/, ({ q }) => resumen({ red: q.get('red') || '', dias: Number(q.get('dias') || 90) })],

  ['GET', /^\/api\/audios$/, ({ q }) => buffer.audios(q.get('q') || '')],

  ['POST', /^\/api\/guiones$/, ({ c }) => n.guardarGuion(c)],
  ['POST', /^\/api\/guiones\/(\d+)\/video$/, async ({ p: [id], c }) => {
    const g = porId('guiones', Number(id)); if (!g) throw new ErrorPedido('No encontré ese guion.', { codigo: 404 });
    if (!n.rutaMedio(c.nombre)) throw new ErrorPedido('No encontré el archivo.');
    const refs = g.tomas.flatMap((t) => t.refs).map((r) => r.id); const ref = refs.map((x) => porId('referencias', x)).find((r) => r?.duracion);
    const revision = await revisarCorte(c.nombre, { referencia: ref, guion: g });
    actualizar('guiones', g.id, { video: c.nombre, portada: await portadaDeGuion(c.nombre), revision, estado: 'editado', actualizado: ahora() }); n.avisarCambio();
    return porId('guiones', g.id);
  }],
  ['POST', /^\/api\/guiones\/(\d+)\/salidas$/, ({ p: [id], c }) => {
    const g = porId('guiones', Number(id)); if (!g) throw new ErrorPedido('No encontré ese guion.', { codigo: 404 });
    if (!g.video) throw new ErrorPedido('Sube primero el video terminado.');
    const ya = todos("SELECT red FROM piezas WHERE guion_id = ? AND estado NOT IN ('rechazada','apartada')", g.id).map((x) => x.red);
    return g.redes.filter((r) => !ya.includes(r)).map((red) => n.guardarPieza({ tipo: red === 'tiktok' ? 'video' : 'reel', red, titulo: g.titulo, texto: g.descripcion, medio: g.video, fecha: c.fecha || g.fecha, guion_id: g.id, envio: n.salida()[red] === 'solo' ? 'automatico' : c.envio }, g.autor || 'tú', { callado: true }));
  }],

  ['POST', /^\/api\/guiones\/(\d+)\/ganchos\/(\d)$/, ({ p: [id, i], c }) => n.cambiarGancho(id, i, { aprobado: c.aprobado, video: c.video })],
  ['POST', /^\/api\/guiones\/(\d+)\/ganchos\/(\d)\/salida$/, ({ p: [id, i], c }) => n.salidaDeGancho(id, i, { fecha: c.fecha })],

  ['POST', /^\/api\/carruseles$/, ({ c }) => n.guardarCarrusel(c)],
  ['POST', /^\/api\/carruseles\/(\d+)\/salida$/, ({ p: [id], c }) => n.salidaDeCarrusel(id, { medios: c.medios, fecha: c.fecha })],
  ['DELETE', /^\/api\/carruseles\/(\d+)$/, ({ p: [id] }) => { n.borrarCarrusel(id); return { ok: true }; }],

  ['POST', /^\/api\/material$/, async ({ c }) => {
    if (!n.rutaMedio(c.archivo)) throw new ErrorPedido('No encontré el archivo.');
    const archivo = path.basename(String(c.archivo)); const ya = todos('SELECT * FROM clips WHERE archivo = ?', archivo)[0]; if (ya) return ya;
    let x; try { x = await clasificarClip(archivo); } catch (e) { fs.rmSync(path.join(MEDIOS, archivo), { force: true }); throw new ErrorPedido(`No pude leer ese archivo. ${/^Falta el programa/.test(e.message) ? e.message : 'Prueba a exportarlo otra vez en MP4.'}`); }
    return n.guardarClip({ ...x, archivo, nombre: c.nombre || path.parse(archivo).name });
  }],
  ['POST', /^\/api\/material\/(\d+)$/, ({ p: [id], c }) => n.guardarClip({ id: Number(id), nombre: c.nombre, carpeta: c.carpeta, notas: c.notas, guion_id: c.guion_id })],
  ['DELETE', /^\/api\/material\/(\d+)$/, ({ p: [id] }) => { n.borrarClip(id); return { ok: true }; }],

  ['POST', /^\/api\/piezas$/, ({ c }) => n.guardarPieza(c)],
  ['POST', /^\/api\/piezas\/(\d+)\/diseno$/, ({ p: [id], c }) => n.guardarDiseno(id, c.medio)],
  ['POST', /^\/api\/piezas\/(\d+)\/aprobar$/, ({ p: [id], c }) => n.aprobarPieza(id, { cuando: c.cuando, visto: c.visto })],
  ['POST', /^\/api\/piezas\/(\d+)\/rechazar$/, ({ p: [id], c }) => { n.rechazarPieza(id, c.motivo); return { ok: true }; }],
  ['POST', /^\/api\/piezas\/(\d+)\/detener$/, ({ p: [id] }) => (porId('piezas', Number(id))?.estado === 'programada' ? n.detenerProgramada(id) : n.detenerPieza(id))],
  ['POST', /^\/api\/piezas\/(\d+)\/publicada$/, ({ p: [id], c }) => n.marcarPublicada(id, c.url)],

  ['POST', /^\/api\/comentarios\/pegar$/, ({ c }) => {
    let nuevos = 0;
    for (const linea of String(c.texto || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 100)) {
      const m = linea.match(/^@?([\w.]{2,40})\s*[:：]\s*(.+)$/);
      if (n.agregarComentario({ red: c.red, video: c.video, autor: m ? m[1] : '', texto: m ? m[2] : linea })) nuevos++;
    }
    const faltan = todos("SELECT id FROM comentarios WHERE estado = 'nuevo'").length;
    if (nuevos && faltan) n.crearEncargo({ tipo: 'respuestas', titulo: `Proponer respuestas a ${faltan === 1 ? '1 comentario' : `${faltan} comentarios`}`, pedido: 'Propón una respuesta para cada comentario nuevo, con mi voz.' });
    n.avisarCambio(); return { nuevos, faltan };
  }],
  ['POST', /^\/api\/comentarios\/(\d+)\/respuesta$/, ({ p: [id], c }) => n.proponerRespuesta(id, c.respuesta)],
  ['POST', /^\/api\/comentarios\/(\d+)\/enviar$/, ({ p: [id], c }) => n.enviarRespuesta(id, { visto: c.visto })],
  ['POST', /^\/api\/comentarios\/(\d+)\/detener$/, ({ p: [id] }) => n.detenerRespuesta(id)],
  ['POST', /^\/api\/comentarios\/(\d+)\/omitir$/, ({ p: [id] }) => { n.omitirComentario(id); return { ok: true }; }],

  ['POST', /^\/api\/palabras$/, ({ c }) => n.guardarPalabras(c.lista)],

  ['POST', /^\/api\/encargos$/, ({ c }) => n.crearEncargo({ ...c, origen: 'panel' })],
  ['POST', /^\/api\/encargos\/(\d+)\/cancelar$/, ({ p: [id] }) => n.cerrarEncargo(id, { estado: 'cancelado' })],
  ['POST', /^\/api\/encargos\/(\d+)\/repetir$/, ({ p: [id] }) => n.cerrarEncargo(id, { estado: 'pendiente' })],
  ['POST', /^\/api\/motor\/entrar$/, () => conectarClaude()],
  ['POST', /^\/api\/motor\/trabajar$/, async () => { const m = await estadoMotor({ fresco: true }); if (!m.instalado) throw new ErrorPedido('Claude Code no está instalado en este computador. Mira cómo en Conexiones.', { codigo: 409 }); if (!m.conSesion) throw new ErrorPedido('Claude Code no tiene tu sesión abierta. Mira cómo en Conexiones.', { codigo: 409 }); trabajar().catch((e) => console.error('[motor]', e.message)); return { ok: true }; }],

  ['POST', /^\/api\/radar\/actualizar$/, () => actualizarRadar()],
  ['POST', /^\/api\/radar\/investigar$/, ({ c }) => { if (!String(c.pregunta || '').trim()) throw new ErrorPedido('Escribe qué quieres investigar.'); return investigar(String(c.pregunta).slice(0, 300)); }],
  ['POST', /^\/api\/radar\/busquedas$/, ({ c }) => { const lista = (c.busquedas || []).map((b) => ({ tema: String(b.tema || b.busca).slice(0, 60), busca: String(b.busca || '').slice(0, 120).trim(), palabras: (b.palabras || []).map((x) => String(x).toLowerCase().trim()).filter(Boolean).slice(0, 20) })).filter((b) => b.busca).slice(0, 12); guardarAjuste('radar_busquedas', lista); n.avisarCambio(); return busquedas(); }],
  ['POST', /^\/api\/radar\/(\d+)$/, ({ p: [id], c }) => n.marcarRadar(id, c.estado)],

  ['POST', /^\/api\/referencias\/enlace$/, async ({ c }) => {
    const e = leerEnlace(await alargar(String(c.url || '').trim())); const ya = todos('SELECT * FROM referencias WHERE url = ?', e.url)[0]; if (ya) return ya;
    const f = await fichaPublica(e);
    const r = n.guardarReferencia({ titulo: c.titulo || (f.titulo || `Video de ${e.autor || e.red}`).split('\n')[0].slice(0, 90), autor: e.autor || f.autor, red: e.red, url: e.url, publicado: e.publicado, datos: { codigo: e.codigo, notas: String(c.notas || '').slice(0, 600) } });
    if (f.portada) await traerPortada(r.id, f.portada); return porId('referencias', r.id);
  }],
  ['POST', /^\/api\/referencias\/archivo$/, ({ c }) => {
    if (!n.rutaMedio(c.nombre)) throw new ErrorPedido('No encontré el archivo.');
    const r = n.guardarReferencia({ titulo: c.titulo || 'Video de referencia', autor: c.autor || '', red: c.red || 'archivo', archivo: c.nombre, estado: 'analizando' });
    analizarEnSegundoPlano(r.id); return r;
  }],
  ['POST', /^\/api\/referencias\/(\d+)$/, ({ p: [id], c }) => n.guardarReferencia({ id: Number(id), titulo: c.titulo, autor: c.autor, leccion: c.leccion, desglose: c.desglose })],
  ['DELETE', /^\/api\/referencias\/(\d+)$/, ({ p: [id] }) => {
    const r = porId('referencias', Number(id)); if (!r) throw new ErrorPedido('No la encontré.', { codigo: 404 });
    if (n.guiones().some((g) => g.tomas.some((t) => t.refs.some((x) => x.id === r.id)))) throw new ErrorPedido('Un guion está usando esta referencia. Quítala de ahí primero.', { codigo: 409 });
    correr('DELETE FROM referencias WHERE id = ?', r.id); for (const f of [r.archivo, r.hoja, r.portada]) if (f && !/^https?:/.test(f) && n.rutaMedio(f)) fs.rmSync(n.rutaMedio(f), { force: true });
    n.avisarCambio(); return { ok: true };
  }],

  ['POST', /^\/api\/cuentas$/, ({ c }) => {
    const usuario = String(c.usuario || '').trim().replace(/^https?:\/\/(www\.)?(instagram|tiktok)\.com\/@?/, '').replace(/^@/, '').replace(/[/?].*$/, '');
    if (!/^[\w.]{2,40}$/.test(usuario)) throw new ErrorPedido('Escribe el usuario como aparece en su perfil.');
    correr('INSERT OR IGNORE INTO cuentas (usuario, red, motivo, creado) VALUES (?,?,?,?)', usuario, c.red === 'tiktok' ? 'tiktok' : 'instagram', String(c.motivo || '').slice(0, 200), ahora()); n.avisarCambio(); return { ok: true };
  }],
  ['POST', /^\/api\/cuentas\/(\d+)\/revisar$/, async ({ p: [id] }) => {
    const k = porId('cuentas', Number(id)); if (!k) throw new ErrorPedido('No la encontré.', { codigo: 404 });
    if (k.red !== 'instagram') throw new ErrorPedido('TikTok no deja leer cuentas ajenas por su API. Pega aquí los enlaces de sus videos.');
    const d = await instagram.descubrir(k.usuario);
    const medios = (d.media?.data || []).map((m) => ({ id: m.id, texto: (m.caption || '').split('\n')[0].slice(0, 140), url: m.permalink, fecha: m.timestamp, me_gusta: m.like_count ?? null, comentarios: m.comments_count ?? null, vistas: m.view_count ?? null }));
    const medida = medios.some((m) => m.vistas) ? 'vistas' : 'me_gusta'; const tipica = mediana(medios.map((m) => m[medida]));
    const destacados = medios.map((m) => ({ ...m, veces: tipica && m[medida] ? m[medida] / tipica : null })).filter((m) => m.veces >= 1.8).sort((a, b) => b.veces - a.veces).slice(0, 5);
    actualizar('cuentas', k.id, { datos: { seguidores: d.followers_count, publicaciones: d.media_count, medida, tipica, destacados }, revisado: ahora() }); n.avisarCambio(); return porId('cuentas', k.id);
  }],
  ['DELETE', /^\/api\/cuentas\/(\d+)$/, ({ p: [id] }) => { correr('DELETE FROM cuentas WHERE id = ?', Number(id)); n.avisarCambio(); return { ok: true }; }],

  ['POST', /^\/api\/cerebro\/(\w+)$/, ({ p: [s], c }) => n.guardarCerebro(s, { contenido: c.contenido, estado: c.estado })],
  ['POST', /^\/api\/voz$/, ({ c }) => { guardarAjuste('voz', { ejes: c.ejes, cuando: ahora() }); return n.guardarCerebro('voz', { contenido: c.contenido, estado: 'confirmado', motivo: 'Resultado del comparador de voz', origen: 'Lo elegiste en el comparador' }); }],

  ['POST', /^\/api\/metricas$/, ({ c }) => { guardarMetrica({ ...c, externo_id: undefined, origen: 'a mano' }); n.avisarCambio(); return { ok: true }; }],
  ['DELETE', /^\/api\/metricas\/(\d+)$/, ({ p: [id] }) => { correr("DELETE FROM metricas WHERE id = ? AND origen = 'a mano'", Number(id)); n.avisarCambio(); return { ok: true }; }],

  ['POST', /^\/api\/notificaciones\/leer$/, ({ c }) => { n.leerNotificaciones(c.ids === 'todas' ? 'todas' : [].concat(c.ids || [])); return { ok: true }; }],
  ['POST', /^\/api\/ajustes$/, ({ c }) => {
    if (c.nombre !== undefined) guardarAjuste('nombre', String(c.nombre).trim().slice(0, 60));
    if (c.usuario !== undefined) guardarAjuste('usuario', String(c.usuario).trim().replace(/^@/, '').slice(0, 60));
    if (c.salida) { const s = n.salida(); for (const k of Object.keys(s)) if (c.salida[k] !== undefined) s[k] = k === 'espera' ? Math.min(1440, Math.max(5, Number(c.salida[k]) || 30)) : c.salida[k] === 'solo' ? 'solo' : 'ok'; guardarAjuste('salida', s); }
    if (c.reglas) guardarAjuste('reglas_linkedin', { ...n.reglasLinkedin(), ...c.reglas });
    if (c.rutina) guardarRutina(c.rutina.id, { encendida: Boolean(c.rutina.encendida) });
    if (c.motor !== undefined) guardarAjuste('motor', { encendido: Boolean(c.motor) });
    if (c.ideas !== undefined) guardarAjuste('ideas', Boolean(c.ideas));
    n.avisarCambio(); return { ok: true };
  }],

  ['POST', /^\/api\/apartados\/apartar$/, () => n.apartarBorradores() || { guiones: 0, piezas: 0 }],
  ['POST', /^\/api\/apartados\/traer$/, () => n.traerBorradores()],

  ['POST', /^\/api\/conexiones\/llaves$/, ({ c }) => {
    const cambios = {}; for (const [k, v] of Object.entries(c)) { if (!LLAVES_EDITABLES.includes(k)) throw new ErrorPedido('Esa llave no existe.'); cambios[k] = v; }
    if (cambios.INSTAGRAM_TOKEN !== undefined) cambios.INSTAGRAM_VENCE = cambios.INSTAGRAM_TOKEN ? new Date(Date.now() + 60 * 864e5).toISOString() : '';
    if (cambios.LINKEDIN_CLIENT_ID === '') Object.assign(cambios, { LINKEDIN_CLIENT_SECRET: '', LINKEDIN_TOKEN: '', LINKEDIN_PERSONA: '', LINKEDIN_VENCE: '' });
    guardarLlaves(cambios); if (cambios.BUFFER_API_KEY) correr("UPDATE notificaciones SET leida = 1 WHERE clave = 'bienvenida-conexion'"); n.avisarCambio(); return conexion();
  }],
  ['POST', /^\/api\/conexiones\/(\w+)\/probar$/, async ({ p: [s] }) => {
    if (s === 'motor') { const m = await estadoMotor({ fresco: true }); return { detalle: !m.instalado ? 'No encontré Claude Code en este computador.' : m.conSesion ? 'Claude Code está listo con tu sesión.' : 'Claude Code está instalado, pero falta entrar con tu cuenta.', ...m }; }
    if (!PROBAR[s]) throw new ErrorPedido('No conozco esa conexión.'); return PROBAR[s].probar();
  }],
  ['POST', /^\/api\/sincronizar$/, async ({ c }) => ({ comentarios: c.que === 'numeros' ? 0 : await sincronizarComentarios(), numeros: c.que === 'comentarios' ? 0 : await sincronizarNumeros() })],
];
export const tiposEncargo = TIPOS_ENCARGO;
export { recibirArchivo };
