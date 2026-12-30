// Cada conexión, contra un servicio de mentira que se porta como el de verdad.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { DATOS, limpiar, llaves } from './carpeta.mjs';
import { abrirSimulados, enBuffer, ENVIADO, fallar, publicarYa, simulado } from './simulados.mjs';

const servicios = await abrirSimulados();
const { ahora, ajuste, guardarAjuste, todos, uno } = await import('../server/db.mjs');
const { llave } = await import('../server/config.mjs');
const n = await import('../server/nucleo.mjs');
const rutinas = await import('../server/rutinas.mjs');
const [buffer, instagram, linkedin, perplexity] = await Promise.all(['buffer', 'instagram', 'linkedin', 'perplexity'].map((x) => import(`../server/conectores/${x}.mjs`)));
(await import('../server/semilla.mjs')).sembrar();
const medio = (nombre, bytes) => { const f = path.join(DATOS, 'medios', nombre); fs.writeFileSync(f, ''); fs.truncateSync(f, bytes); return f; };
const video = medio('reel.mp4', 5000); const imagen = medio('historia.jpg', 900);
const ultimo = (servicio) => ENVIADO.filter((x) => x.servicio === servicio).at(-1); const en = (ms) => new Date(Date.now() + ms).toISOString();
const BUFFER = { BUFFER_API_KEY: 'llave-de-prueba' }; const deBuffer = async (o) => { const r = await buffer.publicar(o); return enBuffer().find((p) => p.id === r.id).input; };

beforeEach(() => { llaves(BUFFER); Object.assign(simulado, { conFacebook: true, gastadas: 0 }); guardarAjuste('radar_estado', { ultima: ahora() }); });
after(async () => { servicios.closeAllConnections(); servicios.close(); await limpiar(); });

// ————— Buffer —————
test('Buffer: un video grande sube por partes y llega completo', async () => {
  const f = medio('grande.mov', 95 * 1024 * 1024 + 7); const antes = ENVIADO.length; await buffer.publicar({ red: 'tiktok', tipo: 'video', texto: 'Grande', archivo: f }); const subidas = ENVIADO.slice(antes).filter((x) => x.servicio === 'subidas');
  assert.deepEqual(subidas.map((x) => x.metodo), ['POST', 'PATCH']); assert.equal(subidas.reduce((a, x) => a + x.peso, 0), 95 * 1024 * 1024 + 7); assert.equal(subidas[1].cabeceras['upload-offset'], String(90 * 1024 * 1024));
});

test('Buffer: cada tipo de publicación sale como debe', async () => {
  const historia = await deBuffer({ red: 'instagram', tipo: 'historia', archivo: imagen, envio: 'recordatorio', sticker: 'Encuesta: Sí / No', fecha: en(36e5) });
  assert.equal(historia.schedulingType, 'notification'); assert.equal(historia.metadata.instagram.type, 'story'); assert.equal(historia.metadata.instagram.shouldShareToFeed, false); assert.deepEqual(historia.metadata.instagram.stickerFields, { other: 'Sticker: Encuesta: Sí / No' }); assert.ok(historia.assets[0].image.id);
  const reel = await deBuffer({ red: 'instagram', tipo: 'reel', texto: 'Reel', archivo: video, audio: { id: 'a1', titulo: 'Canción', artista: 'Grupo', tipo: 'music', duracion: 31000, volumen: 15 } });
  assert.equal(reel.schedulingType, 'automatic'); assert.equal(reel.mode, 'shareNow'); assert.equal(reel.metadata.instagram.audio.audioVolume, 15); assert.equal(reel.metadata.instagram.audio.displayArtist, 'Grupo'); assert.ok(reel.assets[0].video.id);
  const aviso = await deBuffer({ red: 'instagram', tipo: 'reel', texto: 'Reel', archivo: video, envio: 'recordatorio', audio: { titulo: 'Canción', artista: 'Grupo' } }); assert.deepEqual(aviso.metadata.instagram.stickerFields, { music: 'Canción · Grupo' }); assert.equal(aviso.metadata.instagram.audio, undefined);
});

test('Buffer: los audios en tendencia piden Facebook y lo explica', async () => {
  const l = await buffer.audios(''); assert.equal(l.length, 4); assert.equal(l[2].artista, '@creadora_ejemplo'); assert.equal((await buffer.audios('café')).length, 1); simulado.conFacebook = false; await assert.rejects(buffer.audios('otra búsqueda'), /entrando con Facebook/);
});

test('Buffer: los errores se entienden', async () => {
  await buffer.cuenta(); await assert.rejects(buffer.responder('no-existe', 'Hola'), /ya no está/); fallar('buffer', { estado: 429, cuerpo: { errors: [{ message: 'x', extensions: { code: 'RATE_LIMIT_EXCEEDED', window: '30d' } }] } }); await assert.rejects(buffer.responder('cb1', 'Hola'), /Se acabaron las consultas/);
  fallar('buffer', { estado: 429, cuerpo: { errors: [{ message: 'x', extensions: { code: 'RATE_LIMIT_EXCEEDED', window: '15m' } }] } }); await assert.rejects(buffer.responder('cb1', 'Hola'), (e) => /bajar el ritmo/.test(e.message) && !e.enDuda);
  fallar('buffer', { estado: 200, cuerpo: { errors: [{ message: 'x', extensions: { code: 'FORBIDDEN' } }] } }); await assert.rejects(buffer.responder('cb1', 'Hola'), /faltan permisos/); llaves({ BUFFER_API_KEY: 'otra' }); await assert.rejects(buffer.probar(), /no aceptó la llave/); llaves({}); await assert.rejects(buffer.probar(), /Falta conectar/);
});

test('Buffer: cuenta las consultas y afloja antes de quedarse sin ellas', async () => {
  await buffer.probar(); assert.equal(buffer.cupo().de, 3000); assert.equal(buffer.freno(), 1); simulado.gastadas = 545; await buffer.probar(); assert.equal(buffer.freno(), Infinity, 'el día casi se acaba');
  const dia = simulado.cupo['24h']; simulado.cupo['24h'] = [1e5, 86400]; simulado.gastadas = 2000; await buffer.probar(); assert.ok(buffer.freno() > 1 && buffer.freno() < 12, `freno ${buffer.freno()}`); simulado.gastadas = 2700; await buffer.probar(); assert.equal(buffer.freno(), Infinity);
  const antes = ENVIADO.length; await rutinas.tic(); assert.equal(ENVIADO.slice(antes).filter((x) => /query (Comentarios|Publicaciones)/.test(x.cuerpo)).length, 0, 'deja de preguntar sola'); assert.equal(todos("SELECT * FROM notificaciones WHERE clave LIKE 'cupo-buffer%'").length, 1);
  const p = n.guardarPieza({ tipo: 'post', red: 'linkedin', titulo: 'x', texto: 'Publicar sigue funcionando', fecha: en(36e5) }); assert.equal((await n.aprobarPieza(p.id)).estado, 'programada'); guardarAjuste('buffer_cupo', {}); simulado.cupo['24h'] = dia;
});

test('Buffer: los canales se recuerdan para no gastar consultas', async () => {
  await buffer.cuenta({ fresco: true }); const antes = ENVIADO.length; for (let i = 0; i < 5; i++) await buffer.canalDe('tiktok'); assert.equal(ENVIADO.length, antes); assert.deepEqual(buffer.canalesGuardados().map((c) => c.red).sort(), ['instagram', 'linkedin', 'tiktok']); llaves({ BUFFER_API_KEY: 'otra' }); assert.equal(buffer.canalesGuardados().length, 0, 'otra llave, otra cuenta');
});

// ————— Instagram —————
test('Instagram: comentarios, respuestas y números de la cuenta propia', async () => {
  llaves({ INSTAGRAM_TOKEN: 'IGprueba' }); assert.match((await instagram.probar()).detalle, /@cuenta_prueba, 512 seguidores/); const nuevos = await rutinas.sincronizarComentarios(); assert.equal(nuevos, 2, 'no trae los propios');
  const c = uno("SELECT * FROM comentarios WHERE externo_id = 'ci1'"); assert.equal(c.via, 'instagram'); assert.equal(await rutinas.sincronizarComentarios(), 0, 'no los repite'); n.proponerRespuesta(c.id, 'Sí, desde la app.'); await n.enviarRespuesta(c.id); assert.equal(ultimo('ig').ruta, '/v27.0/ci1/replies'); assert.match(ultimo('ig').cuerpo, /message=S/);
  await rutinas.sincronizarNumeros(); const m = uno("SELECT * FROM metricas WHERE externo_id = 'ig1'"); assert.deepEqual([m.vistas, m.alcance, m.guardados, m.compartidos, m.seg_vistos], [5230, 4102, 118, 61, 9.4]); assert.equal(uno("SELECT seguidores FROM seguidores_dia WHERE red = 'instagram'").seguidores, 512);
});

test('Instagram: renueva la llave sola y nunca la pone en la dirección, salvo donde Meta lo exige', async () => {
  llaves({ INSTAGRAM_TOKEN: 'IGprueba' }); await instagram.renovar(); assert.equal(llave('INSTAGRAM_TOKEN'), 'IGnueva-de-prueba'); assert.ok(new Date(llave('INSTAGRAM_VENCE')) > new Date(Date.now() + 50 * 864e5)); await instagram.medios();
  for (const x of ENVIADO.filter((k) => k.servicio === 'ig')) if (x.ruta !== '/refresh_access_token') assert.equal(x.query.access_token, undefined);
});

test('Instagram: mirar a otras cuentas pide la llave de Facebook', async () => {
  llaves({ INSTAGRAM_TOKEN: 'IGprueba' }); await assert.rejects(instagram.descubrir('referente'), /Facebook Login/); llaves({ INSTAGRAM_TOKEN: 'EAAprueba' }); assert.equal((await instagram.descubrir('referente')).followers_count, 48200); llaves({ INSTAGRAM_TOKEN: 'mala' }); await assert.rejects(instagram.probar(), /venció o cambió/);
});

test('con Buffer e Instagram a la vez, nada llega repetido', async () => {
  llaves({ ...BUFFER, INSTAGRAM_TOKEN: 'IGprueba' }); simulado.comentariosBuffer.push(['repetido', 'instagram', 'laura', '¿Eso funciona en el celular?', 1]); await rutinas.sincronizarComentarios(); assert.equal(uno("SELECT COUNT(*) n FROM comentarios WHERE externo_id = 'repetido'").n, 0); assert.ok(uno("SELECT id FROM comentarios WHERE externo_id = 'cb1'"));
});

// ————— LinkedIn —————
const permiso = async () => { const r = await fetch(linkedin.direccionDePermiso(), { redirect: 'manual' }); return Object.fromEntries(new URL(r.headers.get('location')).searchParams); };
test('LinkedIn: el permiso se da en su página y queda guardado', async () => {
  assert.throws(() => linkedin.direccionDePermiso(), /Client ID/); llaves({ LINKEDIN_CLIENT_ID: 'id-prueba', LINKEDIN_CLIENT_SECRET: 'secreto-prueba' }); const v = await permiso(); assert.equal(await linkedin.terminarPermiso(v), 'Persona de Prueba'); assert.ok(linkedin.conectado()); assert.equal(llave('LINKEDIN_PERSONA'), 'urn:li:person:abc123');
  await assert.rejects(linkedin.terminarPermiso(v), /venció o no salió de este panel/, 'el mismo permiso no sirve dos veces'); await assert.rejects(linkedin.terminarPermiso({ code: 'codigo-prueba', state: 'inventado' }), /no salió de este panel/); assert.match((await linkedin.probar()).detalle, /Persona de Prueba/);
});

test('LinkedIn: texto con enlace, imagen y el aviso de que no acepta video', async () => {
  llaves({ LINKEDIN_TOKEN: 'li-prueba', LINKEDIN_PERSONA: 'urn:li:person:abc123' }); const r = await linkedin.publicar({ texto: 'Hola', enlace: 'https://www.tiktok.com/@prueba' }); assert.match(r.url, /^https:\/\/www\.linkedin\.com\/feed\/update\/urn:li:share:/); let c = JSON.parse(ultimo('li').cuerpo).specificContent['com.linkedin.ugc.ShareContent']; assert.equal(c.shareMediaCategory, 'ARTICLE'); assert.equal(c.media[0].originalUrl, 'https://www.tiktok.com/@prueba');
  await linkedin.publicar({ texto: 'Con foto', archivo: imagen }); c = JSON.parse(ultimo('li').cuerpo).specificContent['com.linkedin.ugc.ShareContent']; assert.equal(c.shareMediaCategory, 'IMAGE'); await assert.rejects(linkedin.publicar({ texto: 'x', archivo: video }), /Para video usa Buffer/);
  llaves({ LINKEDIN_TOKEN: 'vencido', LINKEDIN_PERSONA: 'urn:li:person:abc123' }); await assert.rejects(linkedin.publicar({ texto: 'x' }), /venció/); llaves({ LINKEDIN_TOKEN: 'li-prueba', LINKEDIN_PERSONA: 'x', LINKEDIN_VENCE: en(-1000) }); assert.equal(linkedin.conectado(), false);
});

// ————— Perplexity y números —————
test('Perplexity: limpia lo que trae y explica la llave mala', async () => {
  llaves({ PERPLEXITY_API_KEY: 'pplx-prueba' }); const r = await perplexity.buscar('novedades de Claude'); assert.equal(r.length, 2); assert.equal(r[0].resumen, 'Un resumen de prueba con formato'); assert.equal(r[1].publicado, null); assert.equal(JSON.parse(ultimo('pplx').cuerpo).country, 'CO'); llaves({ PERPLEXITY_API_KEY: 'mala' }); await assert.rejects(perplexity.buscar('x'), /no aceptó/);
});

test('los números de Buffer llegan con su video y sin inventar ceros', async () => {
  await n.aprobarPieza(n.guardarPieza({ tipo: 'video', red: 'tiktok', titulo: 'Con números', texto: 'Con números', medio: 'reel.mp4' }).id, { cuando: 'ahora' }); const p = uno("SELECT * FROM piezas WHERE titulo = 'Con números'"); publicarYa(p.externo_id, { metricas: [{ type: 'views', value: 1200 }, { type: 'likes', value: 90 }, { type: 'comments', value: 0 }, { type: 'averageTimeWatched', value: 0 }] }); await rutinas.sincronizarNumeros();
  const m = uno('SELECT * FROM metricas WHERE externo_id = ?', p.externo_id); assert.deepEqual([m.titulo, m.vistas, m.me_gusta, m.comentarios, m.guardados, m.seg_vistos, m.origen], ['Con números', 1200, 90, 0, null, null, 'Buffer']);
});
