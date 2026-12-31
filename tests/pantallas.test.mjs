// Lo que llegó con el panel nuevo: material, ganchos aprobados, carruseles, comparaciones y quién leyó tu archivo.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { DATOS, limpiar, llaves } from './carpeta.mjs';
import { abrirSimulados, enBuffer } from './simulados.mjs';

const servicios = await abrirSimulados(); const MEDIOS = path.join(DATOS, 'medios');
const n = await import('../server/nucleo.mjs'); const { actualizar, ahora, correr, guardarAjuste, porId, todos } = await import('../server/db.mjs'); const { guardarMetrica, resumen } = await import('../server/metricas.mjs'); const { RUTAS } = await import('../server/api.mjs'); const { tic } = await import('../server/rutinas.mjs');
(await import('../server/semilla.mjs')).sembrar();
const llamar = async (metodo, ruta, c = {}) => { for (const [m, patron, hacer] of RUTAS) { const r = m === metodo && ruta.match(patron); if (r) return hacer({ p: r.slice(1), q: new URLSearchParams(), c }); } throw new Error(`Sin ruta ${ruta}`); };
const ff = (nombre, ...args) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args, path.join(MEDIOS, nombre)]); assert.equal(r.status, 0, String(r.stderr)); return nombre; };
const suelto = (nombre) => { fs.writeFileSync(path.join(MEDIOS, nombre), 'x'); return nombre; }; const existe = (f) => fs.existsSync(path.join(MEDIOS, f)); const en = (ms) => new Date(Date.now() + ms).toISOString();
const TOMA = { desde: 0, hasta: 3, dices: 'Uno', pantalla: 'x', editar: 'x', refs: [] }; const guion = (ganchos, mas = {}) => n.guardarGuion({ titulo: 'Con ganchos', ganchos, tomas: [TOMA], descripcion: '#prueba', ...mas }, 'Tomás'); const LAMINAS = [{ tipo: 'portada', titulo: 'Uno', texto: '' }, { tipo: 'idea', titulo: 'Dos', texto: 'b' }, { tipo: 'cierre', titulo: 'Tres', texto: 'c' }];

beforeEach(() => { llaves({ BUFFER_API_KEY: 'llave-de-prueba' }); guardarAjuste('salida', {}); });
after(async () => { servicios.closeAllConnections(); servicios.close(); await limpiar(); });

test('cada clip cae en su carpeta, y tú lo puedes mover', async () => {
  const voz = ['-f', 'lavfi', '-i', 'sine=frequency=220:duration=5']; const vertical = (s) => ['-f', 'lavfi', '-i', `testsrc=size=180x320:rate=15:duration=${s}`]; const cod = ['-pix_fmt', 'yuv420p', '-shortest'];
  const casos = [['hablo.mp4', [...vertical(5), ...voz, ...cod], 'hablando'], ['compu.mp4', ['-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=15:duration=5', '-pix_fmt', 'yuv420p'], 'pantalla'], ['mudo.mp4', [...vertical(5), '-pix_fmt', 'yuv420p'], 'apoyo'], ['meme.mp4', [...vertical(2), ...voz, ...cod], 'memes'], ['foto.jpg', ['-f', 'lavfi', '-i', 'testsrc=size=180x240', '-frames:v', '1'], 'fotos']];
  for (const [f, args, carpeta] of casos) { ff(f, ...args); const c = await llamar('POST', '/api/material', { archivo: f, nombre: `Clip ${f}` }); assert.equal(c.carpeta, carpeta, f); assert.equal(c.sugerida, carpeta); assert.ok(carpeta === 'fotos' ? !c.portada && c.duracion === null : existe(c.portada) && c.duracion > 1, f); }
  const uno = n.material().find((c) => c.archivo === 'mudo.mp4'); assert.equal((await llamar('POST', '/api/material', { archivo: 'mudo.mp4' })).id, uno.id, 'no lo repite'); assert.equal((await llamar('POST', `/api/material/${uno.id}`, { carpeta: 'manos', notas: 'La segunda mitad' })).carpeta, 'manos'); assert.equal(porId('clips', uno.id).nombre, 'Clip mudo.mp4');
  await assert.rejects(async () => llamar('POST', `/api/material/${uno.id}`, { carpeta: 'inventada' }), /no existe/); await assert.rejects(async () => llamar('POST', `/api/material/${uno.id}`, { nombre: ' ' }), /nombre/); await llamar('DELETE', `/api/material/${uno.id}`); assert.ok(!existe('mudo.mp4') && !existe(uno.portada));
  suelto('roto.mp4'); await assert.rejects(llamar('POST', '/api/material', { archivo: 'roto.mp4' }), /No pude leer/); assert.ok(!existe('roto.mp4'), 'no deja basura'); await assert.rejects(llamar('POST', '/api/material', { archivo: '../equipo.db' }), /No encontré/);
});

test('un clip que ya está en una publicación no se borra del disco', async () => {
  ff('usado.mp4', '-f', 'lavfi', '-i', 'testsrc=size=180x320:rate=15:duration=4', '-pix_fmt', 'yuv420p'); const c = await llamar('POST', '/api/material', { archivo: 'usado.mp4' }); n.guardarPieza({ tipo: 'reel', red: 'instagram', titulo: 'x', texto: 'x', medio: 'usado.mp4' }); n.borrarClip(c.id); assert.ok(existe('usado.mp4')); assert.ok(!existe(c.portada));
});

test('solo tú apruebas un gancho, y Tomás no te borra lo aprobado', async () => {
  const g = guion([{ texto: 'Primero', porque: 'a', aprobado: true }, { texto: 'Segundo', porque: 'b' }, { texto: 'Tercero', porque: 'c' }]); assert.ok(g.ganchos.every((x) => !x.aprobado), 'un agente no puede aprobar');
  await llamar('POST', `/api/guiones/${g.id}/ganchos/1`, { aprobado: true }); suelto('version-2.mp4'); await llamar('POST', `/api/guiones/${g.id}/ganchos/1`, { video: 'version-2.mp4' }); assert.deepEqual(porId('guiones', g.id).ganchos[1], { texto: 'Segundo', porque: 'b', aprobado: true, video: 'version-2.mp4' });
  n.guardarGuion({ id: g.id, ganchos: [{ texto: 'Nuevo', porque: 'x', aprobado: true }, { texto: 'Segundo', porque: 'mejor dicho' }] }, 'Tomás'); assert.deepEqual(porId('guiones', g.id).ganchos, [{ texto: 'Nuevo', porque: 'x' }, { texto: 'Segundo', porque: 'mejor dicho', aprobado: true, video: 'version-2.mp4' }]);
  assert.throws(() => n.cambiarGancho(g.id, 1, { video: 'no-esta.mp4' }), /No encontré el archivo/); assert.throws(() => n.cambiarGancho(g.id, 7, { aprobado: true }), /ya no existe/); assert.equal(n.cambiarGancho(g.id, 1, { aprobado: false }).ganchos[1].aprobado, undefined);
});

test('cada versión queda en el calendario esperando tu OK, una sola vez', async () => {
  const g = guion([{ texto: 'A', porque: '' }, { texto: 'B', porque: '' }]); const pedir = (i, c = {}) => llamar('POST', `/api/guiones/${g.id}/ganchos/${i}/salida`, c); await assert.rejects(async () => pedir(1), /Aprueba primero/); n.cambiarGancho(g.id, 1, { aprobado: true }); await assert.rejects(async () => pedir(1), /Sube primero el video/);
  suelto('version-b.mp4'); n.cambiarGancho(g.id, 1, { video: 'version-b.mp4' }); const fecha = en(864e5); const l = await pedir(1, { fecha }); assert.deepEqual(l.map((p) => [p.red, p.tipo, p.estado, p.medio, p.fecha, p.guion_id]).sort(), [['instagram', 'reel', 'por_aprobar', 'version-b.mp4', fecha, g.id], ['tiktok', 'video', 'por_aprobar', 'version-b.mp4', fecha, g.id]]); await assert.rejects(async () => pedir(1), /ya está en tu calendario/); await tic(); assert.ok(l.every((p) => porId('piezas', p.id).estado === 'por_aprobar'));
});

test('un carrusel sale completo y en orden, solo con tu OK', async () => {
  const g = guion(['Hola']); const c = await llamar('POST', '/api/carruseles', { guion_id: g.id, titulo: 'Mi carrusel', laminas: LAMINAS, estilo: 'crema', texto: 'Descripción' }); assert.equal(c.estado, 'borrador'); assert.deepEqual(c.laminas, LAMINAS); const medios = ['l1.jpg', 'l2.jpg', 'l3.jpg'].map(suelto);
  await assert.rejects(async () => llamar('POST', `/api/carruseles/${c.id}/salida`, { medios: medios.slice(0, 2) }), /Faltan láminas/); await assert.rejects(async () => llamar('POST', `/api/carruseles/${c.id}/salida`, { medios: [...medios.slice(0, 2), 'no-esta.jpg'] }), /Faltan láminas/);
  const p = await llamar('POST', `/api/carruseles/${c.id}/salida`, { medios, fecha: en(5 * 36e5) }); assert.equal(p.estado, 'por_aprobar'); assert.equal(p.guion_id, null, 'publicar láminas no cuenta como publicar el video'); assert.equal(porId('carruseles', c.id).estado, 'preparado'); assert.equal((await llamar('POST', `/api/carruseles/${c.id}/salida`, { medios })).id, p.id, 'prepararlo otra vez no lo duplica');
  const r = await n.aprobarPieza(p.id); const b = enBuffer().find((x) => x.id === r.externo_id).input; assert.equal(b.assets.length, 3); assert.ok(b.assets.every((a) => a.image.id)); assert.equal(new Set(b.assets.map((a) => a.image.id)).size, 3); assert.equal(b.metadata.instagram.type, 'post'); await assert.rejects(async () => llamar('POST', `/api/carruseles/${c.id}/salida`, { medios }), /Detenla primero/);
});

test('si cambias una lámina, el dibujo viejo no se cuela', async () => {
  const c = n.guardarCarrusel({ titulo: 'Otro', laminas: LAMINAS, texto: 'x' }); const medios = ['m1.jpg', 'm2.jpg', 'm3.jpg'].map(suelto); const p = n.salidaDeCarrusel(c.id, { medios }); n.guardarCarrusel({ id: c.id, texto: 'Otra descripción' }); assert.equal(porId('carruseles', c.id).estado, 'preparado'); n.guardarCarrusel({ id: c.id, laminas: [LAMINAS[0], { ...LAMINAS[1], titulo: 'Cambió' }, LAMINAS[2]] });
  assert.equal(porId('carruseles', c.id).estado, 'borrador'); assert.ok(existe('m1.jpg'), 'la publicación todavía las usa'); fs.rmSync(path.join(MEDIOS, 'm3.jpg')); assert.match(n.pieza(p.id).problemas[0], /Faltan láminas/); await assert.rejects(n.aprobarPieza(p.id), /Faltan láminas/); n.borrarCarrusel(c.id); assert.equal(porId('carruseles', c.id), null);
  for (const [x, dice] of [[{ titulo: 'x', laminas: [LAMINAS[0]] }, /entre 2 y 10/], [{ titulo: 'x', laminas: Array(11).fill(LAMINAS[1]) }, /entre 2 y 10/], [{ titulo: 'x', laminas: [LAMINAS[0], { tipo: 'idea', titulo: ' ' }] }, /lámina 2 está vacía/], [{ laminas: LAMINAS }, /título/], [{ titulo: 'x', laminas: LAMINAS, estilo: 'neón' }, /no existe/]]) assert.throws(() => n.guardarCarrusel(x), dice);
});

test('los números se comparan con el tiempo anterior, y sin datos no inventa', () => {
  correr('DELETE FROM metricas'); const hace = (d) => new Date(Date.now() - d * 864e5).toISOString(); const v = (titulo, dias, vistas) => guardarMetrica({ red: 'tiktok', externo_id: titulo, titulo, publicado: hace(dias), vistas, me_gusta: vistas / 10, duracion: 20 }); v('Hoy 1', 2, 300); v('Hoy 2', 5, 500); assert.equal(resumen({ dias: 30 }).antes, null);
  v('Antes 1', 35, 100); v('Antes 2', 50, 300); assert.equal(resumen({ dias: 30 }).antes, null, 'con dos videos no se compara'); v('Antes 3', 45, 200); v('Muy viejo', 80, 9999); const r = resumen({ dias: 30 }); assert.deepEqual([r.antes.n, r.antes.tipica, r.antes.totales.vistas, r.antes.totales.guardados], [3, 200, 600, null]); assert.equal(r.totales.vistas, 800); assert.equal(resumen({ red: 'instagram', dias: 30 }).antes, null); assert.deepEqual(r.formatos, []);
  const g = guion(['x'], { titulo: 'Hoy 2', formato: 'A cámara' }); assert.deepEqual(resumen({ dias: 30 }).formatos.map((x) => [x.nombre, x.n, x.vistas]), [['A cámara', 1, 500]]); assert.ok(g.id);
});

test('se sabe quién leyó tu archivo', () => {
  correr("UPDATE encargos SET estado = 'hecho'"); n.anotarLectura(); const e = n.crearEncargo({ tipo: 'linkedin', pedido: 'x' }); n.tomarEncargo(e.id); n.anotarLectura(); n.anotarLectura(); assert.deepEqual(n.lecturasCerebro().map((l) => l.quien), ['julia', 'Un chat de Claude']);
});

test('al subir el video, el guion se reconoce por su portada', async () => {
  const g = guion(['x']); ff('final.mp4', '-f', 'lavfi', '-i', 'testsrc=size=180x320:rate=15:duration=4', '-pix_fmt', 'yuv420p'); const r = await llamar('POST', `/api/guiones/${g.id}/video`, { nombre: 'final.mp4' }); assert.equal(r.estado, 'editado'); assert.ok(existe(r.portada)); actualizar('guiones', g.id, { portada: '' }); await (await import('../server/api.mjs')).completarPortadas(); assert.equal(porId('guiones', g.id).portada, r.portada); assert.ok(todos('SELECT * FROM guiones').length > 4 && ahora());
});

test('un cambio en la libreta se decide renglón por renglón, y lo que queda es exacto', async () => {
  const { compare } = await import('../pagina/src/lib/comparar.ts'); const deja = (a, b, si) => compare(a, b).parts.map((p) => (p.id >= 0 && si ? p.after : p.before)).join(''); const cambios = (a, b) => compare(a, b).parts.filter((p) => p.id >= 0).map((p) => [p.before.trim(), p.after.trim()]);
  const antes = '- Tuteo. Una idea por frase.\n- Primero se ve.\n- Sin urgencias falsas.\n- Muestro el error, no solo el resultado'; const luego = '- Tuteo. Una idea por frase.\n- Primero se ve.\n- Empiezo por lo que pasó, no por la teoría.';
  assert.deepEqual(cambios(antes, luego), [['- Sin urgencias falsas.', ''], ['- Muestro el error, no solo el resultado', ''], ['', '- Empiezo por lo que pasó, no por la teoría.']], 'no mezcla pedazos de renglones distintos');
  assert.deepEqual(cambios('- Hablo de tecnología todos los días\n- Nada más', '- Hablo de tecnología todos los lunes\n- Nada más'), [['días', 'lunes']], 'si el renglón es el mismo, solo marca la palabra'); assert.deepEqual(cambios('Hola a todos', 'Hola a todas'), [['todos', 'todas']]);
  const textos = ['', 'a', antes, luego, `${luego}\n`, `\n${antes}`, '- Uno\n- Dos\n- Tres', '- Dos\n- Tres', '- Tres\n- Uno', 'Un párrafo.\n\nOtro párrafo con más cosas.', 'Otro párrafo con más cosas.\n\n\nUn párrafo.', '- Uno y dos y tres palabras\n- Dos', '- Dos\n- Uno y dos y cuatro palabras'];
  for (const a of textos) for (const b of textos) { assert.equal(deja(a, b, false), a, 'dejar todo como estaba no cambia nada'); assert.equal(deja(a, b, true), b, 'aceptar todo da lo propuesto'); const { parts, count } = compare(a, b); assert.deepEqual(parts.filter((p) => p.id >= 0).map((p) => p.id), Array.from({ length: count }, (_, i) => i)); }
});
