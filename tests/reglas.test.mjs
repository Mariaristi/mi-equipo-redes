// La regla de oro: nada sale sin permiso, nada sale dos veces y nadie cambia algo a escondidas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { DATOS, limpiar, llaves } from './carpeta.mjs';
import { abrirSimulados, enBuffer, ENVIADO, fallar, publicarYa, simulado } from './simulados.mjs';

const servicios = await abrirSimulados();
const n = await import('../server/nucleo.mjs');
const { actualizar, ahora, ajuste, correr, guardarAjuste, insertar, porId, todos, uno } = await import('../server/db.mjs');
const { recuperar, revisarSalidas, tic } = await import('../server/rutinas.mjs');
const { RUTAS } = await import('../server/api.mjs');
const { sembrar } = await import('../server/semilla.mjs');
sembrar(); fs.writeFileSync(path.join(DATOS, 'medios', 'mi-video.mp4'), 'video de mentira');

const BUFFER = { BUFFER_API_KEY: 'llave-de-prueba' };
const H = 36e5; const en = (ms) => new Date(Date.now() + ms).toISOString();
const creadas = () => ENVIADO.filter((x) => x.servicio === 'buffer' && x.cuerpo.includes('mutation Crear')).length;
const avisos = (clave) => todos('SELECT * FROM notificaciones WHERE clave LIKE ?', `${clave}%`);
const publicacion = (texto, mas = {}, quien = 'Julia') => n.guardarPieza({ tipo: 'post', red: 'linkedin', titulo: texto.slice(0, 40), texto, fecha: en(5 * H), ...mas }, quien);
const llamar = (metodo, ruta, c = {}) => { for (const [m, patron, hacer] of RUTAS) { const r = m === metodo && ruta.match(patron); if (r) return hacer({ p: r.slice(1), q: new URLSearchParams(), c }); } throw new Error(`Sin ruta ${ruta}`); };

beforeEach(() => { llaves(BUFFER); guardarAjuste('salida', {}); guardarAjuste('radar_estado', { ultima: ahora() }); correr("UPDATE piezas SET sale_solo = NULL"); });
after(async () => { servicios.closeAllConnections(); servicios.close(); await limpiar(); });

test('lo que proponen los agentes espera: ni el reloj del panel lo saca', async () => {
  const antes = creadas(); const p = publicacion('Una idea de Julia'); await tic(); await tic();
  assert.equal(creadas(), antes); assert.equal(porId('piezas', p.id).estado, 'por_aprobar'); assert.equal(avisos(`ok-pieza-${p.id}`).length, 1);
});

test('no deja aprobar si quedó un dato entre llaves o si el texto se pasa', async () => {
  const p = publicacion('Me tomaba {cuánto tiempo} hacerlo'); await assert.rejects(n.aprobarPieza(p.id), /Falta completar \{cuánto tiempo\}/);
  const largo = publicacion('a'.repeat(3400)); await assert.rejects(n.aprobarPieza(largo.id), /3\.400 caracteres y el máximo es 3\.000/);
  const sinVideo = n.guardarPieza({ tipo: 'reel', red: 'instagram', titulo: 'x', texto: 'x' }); await assert.rejects(n.aprobarPieza(sinVideo.id), /Falta el video/);
});

test('aprobar para una hora la deja programada en Buffer a esa hora exacta', async () => {
  const p = publicacion('Sale mañana', { enlace: 'https://www.tiktok.com/@prueba' }); const r = await n.aprobarPieza(p.id); const b = enBuffer().find((x) => x.id === r.externo_id);
  assert.equal(r.estado, 'programada'); assert.equal(b.dueAt, p.fecha); assert.equal(b.input.mode, 'customScheduled'); assert.deepEqual(b.input.metadata.linkedin, { linkAttachment: { url: 'https://www.tiktok.com/@prueba' } });
  await assert.rejects(n.aprobarPieza(p.id), /ya está programada/);
});

test('una hora que ya pasó no se aprueba en silencio', async () => {
  const p = publicacion('Tarde', { fecha: en(-H) }); await assert.rejects(n.aprobarPieza(p.id), /ya pasó/); assert.equal(porId('piezas', p.id).estado, 'por_aprobar');
});

test('"publicar ya" solo cuenta como publicada cuando la red confirma, y Julia recibe el enlace', async () => {
  const g = n.guardarGuion({ titulo: 'Video de la prueba', ganchos: ['Hola'], tomas: [{ desde: 0, hasta: 3, pantalla: 'x', editar: 'x', refs: [] }] }, 'Tomás');
  const p = n.guardarPieza({ tipo: 'video', red: 'tiktok', titulo: 'Video de la prueba', texto: 'Mira esto', medio: 'mi-video.mp4', guion_id: g.id });
  const r = await n.aprobarPieza(p.id, { cuando: 'ahora' }); assert.equal(r.estado, 'programada'); assert.equal(avisos(`publicada-${p.id}`).length, 0); assert.equal(porId('guiones', g.id).estado, 'listo');
  await revisarSalidas(); assert.equal(porId('piezas', p.id).estado, 'programada', 'todavía va en camino');
  publicarYa(r.externo_id, { url: 'https://www.tiktok.com/@prueba/video/777' }); await revisarSalidas();
  const f = porId('piezas', p.id); assert.equal(f.estado, 'publicada'); assert.equal(f.externo_url, 'https://www.tiktok.com/@prueba/video/777'); assert.equal(porId('guiones', g.id).estado, 'publicado');
  const e = todos("SELECT * FROM encargos WHERE titulo LIKE 'Contar en LinkedIn: Video de la prueba'"); assert.equal(e.length, 1); assert.match(e[0].pedido, /video\/777/); assert.equal(e[0].datos.enlace, 'https://www.tiktok.com/@prueba/video/777');
  await revisarSalidas(); assert.equal(avisos(`publicada-${p.id}`).length, 1);
});

test('si otro chat cambia el texto mientras lo lees, no sale lo que no viste', async () => {
  const p = publicacion('El texto que leí'); await new Promise((ok) => setTimeout(ok, 5)); n.guardarPieza({ id: p.id, texto: 'Otro texto que nadie vio' }, 'Julia'); const antes = creadas();
  await assert.rejects(n.aprobarPieza(p.id, { visto: p.actualizado }), /Cambió mientras la leías/); assert.equal(creadas(), antes);
  await n.aprobarPieza(p.id, { visto: porId('piezas', p.id).actualizado }); assert.equal(creadas(), antes + 1);
});

test('dos clics seguidos la envían una sola vez', async () => {
  const p = publicacion('Doble clic'); const antes = creadas(); const r = await Promise.allSettled([n.aprobarPieza(p.id), n.aprobarPieza(p.id), n.aprobarPieza(p.id)]);
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1); assert.equal(creadas(), antes + 1);
});

test('nadie edita algo ya aprobado sin que vuelva a pedir permiso', async () => {
  const p = publicacion('Aprobada y lista'); await n.aprobarPieza(p.id); assert.throws(() => n.guardarPieza({ id: p.id, texto: 'Cambio colado' }, 'Julia'), /Detenla primero/);
  llaves({}); const q = publicacion('Para subir a mano'); assert.equal((await n.aprobarPieza(q.id)).estado, 'aprobada'); assert.equal(n.guardarPieza({ id: q.id, texto: 'Otro texto' }, 'Julia').estado, 'por_aprobar');
});

test('si la conexión se corta, repetir no publica dos veces', async () => {
  const p = publicacion('Esto se cortó a la mitad'); await n.rechazarPieza(publicacion('calienta la cuenta').id); await (await import('../server/conectores/buffer.mjs')).cuenta(); const antes = enBuffer().length;
  fallar('buffer', 'perder'); await assert.rejects(n.aprobarPieza(p.id), /quedó a medias/); assert.equal(enBuffer().length, antes + 1, 'Buffer sí la recibió');
  assert.equal(porId('piezas', p.id).estado, 'error'); assert.match(avisos(`error-pieza-${p.id}`)[0].titulo, /^No sé si salió/);
  n.guardarPieza({ id: p.id, fecha: en(6 * H) }); assert.match(porId('piezas', p.id).error, /quedó a medias/, 'cambiar la hora no borra la duda');
  const r = await n.aprobarPieza(p.id); assert.equal(enBuffer().length, antes + 1, 'no la creó otra vez'); assert.equal(r.estado, 'programada'); assert.equal(r.error, '');
});

test('si la conexión se corta antes de llegar, repetir sí la publica', async () => {
  const p = publicacion('Esta nunca llegó'); const antes = enBuffer().length; fallar('buffer', 'cortar'); await assert.rejects(n.aprobarPieza(p.id), /quedó a medias/);
  assert.equal(enBuffer().length, antes); await n.aprobarPieza(p.id); assert.equal(enBuffer().length, antes + 1);
});

test('si el panel se cierra a mitad de un envío, no lo repite solo', async () => {
  const p = publicacion('Se cerró el panel'); actualizar('piezas', p.id, { estado: 'enviando', actualizado: en(-10 * 6e4) }); const antes = creadas(); recuperar(); await tic();
  assert.equal(porId('piezas', p.id).estado, 'error'); assert.match(porId('piezas', p.id).error, /quedó a medias/); assert.equal(creadas(), antes);
});

test('si Buffer no responde lo dice, en vez de tratarlo como desconectado', async () => {
  guardarAjuste('buffer_cuenta', null); const p = publicacion('Sin internet'); fallar('buffer', 'cortar'); await assert.rejects(n.aprobarPieza(p.id), /No pude llegar a Buffer/); assert.equal(porId('piezas', p.id).estado, 'por_aprobar');
});

test('sin conexiones queda aprobada para subir a mano', async () => {
  llaves({}); const p = publicacion('A mano'); const r = await n.aprobarPieza(p.id); assert.equal(r.estado, 'aprobada'); assert.match(r.aviso, /publícala a mano/);
  n.marcarPublicada(p.id, 'https://www.linkedin.com/feed/update/1'); assert.equal(porId('piezas', p.id).estado, 'publicada'); assert.throws(() => n.marcarPublicada(p.id, 'javascript:alert(1)'), /https/);
});

test('"solo, con freno": avisa, espera, sale; y se puede detener', async () => {
  guardarAjuste('salida', { linkedin: 'solo', espera: 30 }); const p = publicacion('Sale sola'); const q = publicacion('La detengo'); const antes = creadas();
  assert.ok(new Date(porId('piezas', p.id).sale_solo) > new Date(Date.now() + 29 * 6e4)); assert.equal(avisos(`sola-${p.id}`).length, 1); await tic(); assert.equal(creadas(), antes, 'antes de tiempo no sale');
  n.detenerPieza(q.id); for (const x of [p, q]) if (porId('piezas', x.id).sale_solo) actualizar('piezas', x.id, { sale_solo: en(-1000) }); await tic();
  assert.equal(porId('piezas', p.id).estado, 'programada'); assert.equal(porId('piezas', q.id).estado, 'por_aprobar'); assert.equal(creadas(), antes + 1);
});

test('"solo, con freno": lo que escribes tú o lo que está incompleto siempre espera', () => {
  guardarAjuste('salida', { linkedin: 'solo' }); const mia = publicacion('Lo escribí yo', {}, 'tú'); assert.equal(mia.sale_solo, null);
  assert.equal(n.guardarPieza({ id: mia.id, texto: 'Lo retocó Julia' }, 'Julia').sale_solo, null); assert.equal(publicacion('Falta {el dato que falta}').sale_solo, null);
});

test('lo que detienes o cambias espera tu clic, aunque un agente lo retoque después', async () => {
  guardarAjuste('salida', { linkedin: 'solo', comentarios: 'solo', espera: 60 }); const p = publicacion('La detuve'); assert.match(avisos(`sola-${p.id}`)[0].titulo, /Se aprueba sola en una hora/); n.detenerPieza(p.id); assert.equal(n.guardarPieza({ id: p.id, texto: 'Otra versión de Julia' }, 'Julia').sale_solo, null);
  const q = publicacion('La cambié'); assert.ok(porId('piezas', q.id).sale_solo); assert.equal(n.guardarPieza({ id: q.id, texto: 'Con mis palabras' }).sale_solo, null); assert.equal(n.guardarPieza({ id: q.id, texto: 'Julia insiste' }, 'Julia').sale_solo, null);
  const r = publicacion('La bajé del calendario'); await n.aprobarPieza(r.id); await n.detenerProgramada(r.id); assert.equal(n.guardarPieza({ id: r.id, texto: 'Julia la retoca' }, 'Julia').sale_solo, null);
  const c = insertar('comentarios', { red: 'instagram', externo_id: 'freno-1', via: 'buffer', texto: 'Hola', creado: ahora(), actualizado: ahora() }); assert.ok(n.proponerRespuesta(c, 'Hola a ti', 'Pipe').sale_solo); assert.equal(n.detenerRespuesta(c).sale_solo, null); assert.equal(n.proponerRespuesta(c, 'Hola, hola', 'Pipe').sale_solo, null); assert.equal(porId('comentarios', c).estado, 'propuesto');
});

test('"solo, con freno" también vale para los videos que preparas desde un guion', () => {
  const g = n.guardarGuion({ titulo: 'Con freno', fecha: en(20 * H), descripcion: 'Texto', ganchos: ['a'], tomas: [{ desde: 0, hasta: 2, pantalla: 'x', editar: 'x', refs: [] }] }, 'Tomás'); actualizar('guiones', g.id, { video: 'mi-video.mp4' });
  guardarAjuste('salida', { tiktok: 'solo' }); const r = llamar('POST', `/api/guiones/${g.id}/salidas`, { envio: 'recordatorio' }); assert.deepEqual(r.map((x) => [x.red, x.envio]).sort(), [['instagram', 'recordatorio'], ['tiktok', 'automatico']], 'si sale solo, no pide que la subas tú'); assert.deepEqual(r.map((x) => [x.red, Boolean(x.sale_solo)]).sort(), [['instagram', false], ['tiktok', true]]);
  assert.equal(llamar('POST', `/api/guiones/${g.id}/salidas`).length, 0, 'no las duplica');
});

test('"solo, con freno" sin internet lo vuelve a intentar', async () => {
  guardarAjuste('salida', { linkedin: 'solo' }); const p = publicacion('Espera al internet'); actualizar('piezas', p.id, { sale_solo: en(-1000) }); guardarAjuste('buffer_cuenta', null); fallar('buffer', 'cortar', 6);
  await tic(); assert.equal(porId('piezas', p.id).estado, 'por_aprobar'); assert.ok(porId('piezas', p.id).sale_solo); fallar('buffer', 'cortar', 0); await tic(); assert.equal(porId('piezas', p.id).estado, 'programada');
});

test('detener una programada la quita de Buffer; si ya salió, lo reconoce', async () => {
  const p = publicacion('Me arrepentí'); const r = await n.aprobarPieza(p.id); await n.detenerProgramada(p.id); assert.equal(porId('piezas', p.id).estado, 'por_aprobar'); assert.ok(!enBuffer().some((x) => x.id === r.externo_id));
  const q = publicacion('Demasiado tarde'); const s = await n.aprobarPieza(q.id, { cuando: 'ahora' }); await assert.rejects(n.detenerProgramada(q.id), /Está saliendo/); publicarYa(s.externo_id, { url: 'https://www.linkedin.com/feed/update/9' });
  await assert.rejects(n.detenerProgramada(q.id), /ya salió/); assert.equal(porId('piezas', q.id).estado, 'publicada'); assert.equal(porId('piezas', q.id).externo_url, 'https://www.linkedin.com/feed/update/9');
});

test('LinkedIn directo: sale a su hora con el panel abierto y, si estaba cerrado, pregunta', async () => {
  llaves({ LINKEDIN_TOKEN: 'li-prueba', LINKEDIN_PERSONA: 'urn:li:person:abc123' }); const enviadas = () => ENVIADO.filter((x) => x.ruta === '/v2/ugcPosts').length; const antes = enviadas();
  const p = publicacion('Por la conexión directa'); const q = publicacion('El panel estaba cerrado'); for (const x of [p, q]) assert.equal((await n.aprobarPieza(x.id)).estado, 'programada'); await tic(); assert.equal(enviadas(), antes);
  actualizar('piezas', p.id, { fecha: en(-60e3) }); actualizar('piezas', q.id, { fecha: en(-5 * H) }); await tic();
  assert.equal(enviadas(), antes + 1); assert.equal(porId('piezas', p.id).estado, 'publicada'); assert.equal(porId('piezas', q.id).estado, 'por_aprobar'); assert.match(avisos(`tarde-${q.id}`)[0].titulo, /Se pasó la hora/);
});

test('si la red rechaza la publicación, queda el motivo y puedes corregirla', async () => {
  const p = publicacion('RECHAZAME por favor'); await assert.rejects(n.aprobarPieza(p.id), /Buffer no aceptó/); assert.equal(porId('piezas', p.id).estado, 'error');
  const r = n.guardarPieza({ id: p.id, texto: 'Ahora sí' }); assert.equal(r.estado, 'por_aprobar'); assert.equal(r.error, ''); assert.equal((await n.aprobarPieza(p.id)).estado, 'programada');
});

// ————— Comentarios —————
const comentario = (red, id, texto, via = 'buffer') => { n.agregarComentario({ red, externo_id: id, via, autor: 'alguien', texto }); return uno('SELECT * FROM comentarios WHERE externo_id = ?', id); };
const respuestas = () => ENVIADO.filter((x) => x.cuerpo.includes('mutation Responder')).length;

test('las palabras clave proponen, rotan las variantes y no envían', () => {
  n.guardarPalabras([{ palabra: 'equipo', respuestas: ['Uno', 'Dos'] }]); const antes = respuestas(); const textos = ['EQUIPO', 'quiero el Equípo!! 🙌', 'equipos'].map((t, i) => comentario('tiktok', `pal-${i}`, t));
  assert.deepEqual(textos.map((c) => [c.respuesta, c.estado]), [['Uno', 'propuesto'], ['Dos', 'propuesto'], ['', 'nuevo']]); assert.equal(respuestas(), antes);
});

test('una propuesta no pisa lo que ya escribiste ni revive lo que descartaste', () => {
  const c = comentario('tiktok', 'mio-1', '¿Cómo lo hiciste?'); n.proponerRespuesta(c.id, 'Propuesta de Pipe', 'Pipe'); n.proponerRespuesta(c.id, 'Mi respuesta'); assert.throws(() => n.proponerRespuesta(c.id, 'Otra de Pipe', 'Pipe'), /ya escribió/); assert.equal(porId('comentarios', c.id).respuesta, 'Mi respuesta');
  assert.equal(ajuste('correcciones', [])[0].despues, 'Mi respuesta', 'aprende de la corrección'); const d = comentario('tiktok', 'mio-2', 'spam'); n.omitirComentario(d.id); assert.throws(() => n.proponerRespuesta(d.id, 'Hola', 'Pipe'), /ya no espera/);
});

test('cada red tiene su límite y no se envían espacios por completar', async () => {
  const c = comentario('tiktok', 'lim-1', 'hola'); assert.throws(() => n.proponerRespuesta(c.id, 'a'.repeat(151), 'Pipe'), /150 caracteres/); n.proponerRespuesta(c.id, 'a'.repeat(151)); await assert.rejects(n.enviarRespuesta(c.id), /caben 150/);
  n.proponerRespuesta(c.id, 'Míralo en {tu enlace}'); await assert.rejects(n.enviarRespuesta(c.id), /por completar/);
});

test('la respuesta sale una sola vez y solo si es la que leíste', async () => {
  simulado.comentariosBuffer.push(['uno-1', 'tiktok', 'alguien', 'hola', 1]); const c = comentario('tiktok', 'uno-1', 'hola'); n.proponerRespuesta(c.id, 'Versión nueva', 'Pipe'); const antes = respuestas();
  await assert.rejects(n.enviarRespuesta(c.id, { visto: 'Versión vieja' }), /cambió mientras/); assert.equal(respuestas(), antes);
  const r = await Promise.allSettled([1, 2, 3].map(() => n.enviarRespuesta(c.id, { visto: 'Versión nueva' }))); assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1); assert.equal(respuestas(), antes + 1); assert.equal(porId('comentarios', c.id).estado, 'enviado');
});

test('respuestas "solas, con freno": esperan su tiempo y las pegadas a mano nunca salen', async () => {
  guardarAjuste('salida', { comentarios: 'solo', espera: 10 }); simulado.comentariosBuffer.push(['solo-1', 'tiktok', 'alguien', 'hola', 1]); const c = comentario('tiktok', 'solo-1', 'hola'); const m = comentario('tiktok', 'solo-2', 'pegado', 'pegado');
  n.proponerRespuesta(c.id, 'Respuesta', 'Pipe'); n.proponerRespuesta(m.id, 'Respuesta', 'Pipe'); assert.ok(porId('comentarios', c.id).sale_solo); assert.equal(porId('comentarios', m.id).sale_solo, null);
  const antes = respuestas(); await tic(); assert.equal(respuestas(), antes); actualizar('comentarios', c.id, { sale_solo: en(-1000) }); await tic(); assert.equal(respuestas(), antes + 1); assert.equal(porId('comentarios', c.id).estado, 'enviado');
});

// ————— Memoria y metas —————
test('un agente propone cambios de estilo, pero solo tú los confirmas', () => {
  n.guardarCerebro('voz', { contenido: 'Frases cortas.' }); assert.equal(uno("SELECT estado FROM cerebro WHERE seccion = 'voz'").estado, 'confirmado');
  const r = n.guardarCerebro('voz', { contenido: 'Frases largas.', estado: 'por_confirmar', autor: 'Olmo', motivo: 'Otro chat' }); assert.equal(r.estado, 'por_confirmar'); assert.equal(r.origen, 'Lo propuso Olmo'); assert.equal(n.guardarCerebro('voz', { contenido: 'Frases largas.\n- Y una mía', estado: 'por_confirmar' }).origen, 'Lo propuso Olmo', 'una línea tuya no vuelve tuya la página'); assert.equal(n.guardarCerebro('voz', { estado: 'confirmado' }).origen, 'Lo confirmaste tú'); assert.equal(n.guardarCerebro('voz', { contenido: 'Frases cortas.' }).origen, 'Lo escribiste tú'); n.guardarCerebro('voz', { contenido: 'Frases largas.', estado: 'por_confirmar', autor: 'Olmo', motivo: 'Otro chat' }); assert.equal(n.cambiosCerebro()[0].antes, 'Frases cortas.', 'lo anterior no se pierde');
});

test('las metas se celebran una vez, y no las que ya tenías al conectar', () => {
  n.hitoSeguidores('instagram', 640); assert.equal(avisos('hito-instagram').length, 0); n.hitoSeguidores('instagram', 990); n.hitoSeguidores('instagram', 1004); n.hitoSeguidores('instagram', 995); n.hitoSeguidores('instagram', 1010); assert.equal(avisos('hito-instagram').length, 1);
  n.hitoSeguidores('tiktok', 0); n.hitoSeguidores('tiktok', 101); assert.equal(avisos('hito-tiktok-100').length, 1); assert.equal(todos("SELECT * FROM encargos WHERE titulo LIKE 'Contar que llegué a 100 en TikTok'").length, 1);
});

// ————— Empezar en cero —————
test('apartar los borradores no borra nada, y vuelven como estaban', () => {
  const foto = () => [todos('SELECT id, estado, titulo, texto, medio FROM piezas ORDER BY id'), todos('SELECT id, estado, titulo, ganchos FROM guiones ORDER BY id')];
  const borrador = publicacion('Un borrador que nadie aprobó', { fecha: en(-H) }); const lista = publicacion('Esta ya la aprobé'); correr("UPDATE piezas SET estado = 'programada' WHERE id = ?", lista.id);
  const grabado = n.guiones()[0]; correr("UPDATE guiones SET video = 'mi-video.mp4', estado = 'grabado' WHERE id = ?", grabado.id);
  const antes = foto(); const x = llamar('POST', '/api/apartados/apartar'); assert.ok(x.guiones > 0 && x.piezas > 0); assert.deepEqual(n.apartados(), x);
  assert.ok(n.piezas().filter((p) => p.estado === 'por_aprobar').every((p) => p.guion_id && porId('guiones', p.guion_id).video), 'solo queda lo que sale de un video que ya grabaste'); assert.ok(!n.guiones().some((g) => g.estado === 'listo'));
  assert.equal(porId('guiones', grabado.id).estado, 'grabado', 'lo que ya grabaste se queda'); assert.equal(porId('piezas', lista.id).estado, 'programada', 'lo que ya aprobaste se queda');
  llamar('POST', '/api/apartados/traer'); assert.deepEqual(foto(), antes); assert.equal(porId('piezas', borrador.id).fecha, null, 'una hora que ya pasó no vuelve'); assert.equal(n.apartados(), null);
  assert.throws(() => llamar('POST', '/api/apartados/traer'), /No hay nada apartado/);
});
