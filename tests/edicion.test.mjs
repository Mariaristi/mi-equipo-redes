// La sala de edición: lo que Claude le hace al video, lo que tú le cambias y lo que hace falta para que salga.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { DATOS, limpiar } from './carpeta.mjs';

const MEDIOS = path.join(DATOS, 'medios');
const n = await import('../server/nucleo.mjs'); const { actualizar, ahora, insertar, porId, todos } = await import('../server/db.mjs'); const { RUTAS } = await import('../server/api.mjs');
const mesa = await import('../server/edicion/mesa.ts'); const { HERRAMIENTAS_EDICION } = await import('../server/edicion/herramientas.ts'); const { comprobar, queFunciona, REGLAS } = await import('../server/edicion/saber.ts'); const op = await import('../pagina/src/panel/edicion/operaciones.ts');
after(limpiar);

const llamar = async (metodo, ruta, c = {}) => { for (const [m, patron, hacer] of RUTAS) { const r = m === metodo && ruta.match(patron); if (r) return hacer({ p: r.slice(1), q: new URLSearchParams(), c }); } throw new Error(`Sin ruta ${ruta}`); };
const usar = async (name, a) => HERRAMIENTAS_EDICION.find((h) => h.name === name).hacer(a);
/** Clips ya medidos y oídos, sin gastar tiempo en oírlos de verdad: una palabra cada medio segundo. */
let van = 0;
function clip({ duracion = 8, voz = true, carpeta = 'hablando', ancho = 1080, alto = 1920 } = {}) {
  const i = ++van; const archivo = `clip-${i}.mp4`; fs.writeFileSync(path.join(MEDIOS, archivo), 'x'); const palabras = voz ? Array.from({ length: Math.floor(duracion * 2) }, (_, k) => ({ d: k * 0.5, h: k * 0.5 + 0.4, t: `palabra${k}` })) : [];
  return insertar('clips', { archivo, nombre: `Clip ${i}`, carpeta, sugerida: carpeta, duracion, ancho, alto, portada: '', creado: ahora(), analisis: { fps: 30, audio: true, hdr: false, lufs: -18, silencios: [], cortes: [], ondas: [], palabras, idioma: 'es', proxy: archivo, tira: null, hoja: '', oido: voz ? 'si' : 'no' } });
}
const abrir = (mas = {}) => { const clips = [clip(), clip()]; return { clips, e: mesa.crearEdicion({ clips, ...mas }) }; };
const cambios = (red) => [{ que: 'El título', porque: 'Se entiende sin sonido', de: 'regla', enlace: REGLAS[red][0].enlace }];
const completar = async (id) => { for (const red of ['instagram', 'tiktok']) await usar('adaptar_red', { edicion: id, red, portada: { en: 0.5, texto: 'Portada', clave: '' }, descripcion: `Para ${red}`, etiquetas: ['#ia', 'ia', 'herramientas'], cambios: cambios(red) }); };
/** Como si el panel ya hubiera armado los dos videos. */
const armado = (id) => { for (const red of ['instagram', 'tiktok']) { const f = `armado-${id}-${red}-${mesa.cruda(id).rev}.mp4`; fs.writeFileSync(path.join(MEDIOS, f), 'x'); mesa.guardarSalida(id, red, { video: f, portada: '', dura: 4, rev: mesa.cruda(id).rev, lufs: -14, creado: ahora() }); } mesa.estadoDe(id, 'por_aprobar'); };
const existe = (f) => fs.existsSync(path.join(MEDIOS, f));

test('el video se llama por su día hasta que alguien le pone nombre', async () => {
  const { e, clips } = abrir(); assert.match(e.titulo, /^Video del \d+ de \w+$/); const otra = abrir().e; assert.equal(otra.titulo, `${e.titulo}, 2`);
  await usar('ordenar_clips', { edicion: e.id, titulo: 'Mi oficina', clips: [{ clip: clips[0], carpeta: 'hablando', etiqueta: 'Abro' }] }); assert.equal(mesa.cruda(e.id).titulo, 'Mi oficina'); assert.equal(porId('clips', clips[0]).etiqueta, 'Abro');
  await llamar('POST', `/api/ediciones/${otra.id}`, { titulo: 'El nombre que puse yo' }); await usar('ordenar_clips', { edicion: otra.id, titulo: 'Otro', clips: [{ clip: otra.clips_ids[0], carpeta: 'manos', etiqueta: 'x' }] }); assert.equal(mesa.cruda(otra.id).titulo, 'El nombre que puse yo', 'Claude no cambia el que puso la persona');
  await assert.rejects(async () => usar('ordenar_clips', { edicion: e.id, clips: [{ clip: 999, carpeta: 'manos', etiqueta: 'x' }] }), /no está en esta edición/); await assert.rejects(async () => usar('ordenar_clips', { edicion: e.id, clips: [{ clip: clips[0], carpeta: 'inventada', etiqueta: 'x' }] }), /carpetas son/);
});

test('un corte no parte palabras y conserva lo que llevaba encima', async () => {
  const { e, clips: [a, b] } = abrir(); const r = await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0.2, hasta: 3.1 }, { clip: b, desde: 0, hasta: 2 }] }); assert.ok(r.ojo.some((x) => /no partir palabras/.test(x)));
  for (const c of mesa.cruda(e.id).plan.cortes) for (const p of mesa.clipsDe([c.clip])[0].analisis.palabras) for (const borde of [c.desde, c.hasta]) assert.ok(!(borde > p.d + 0.06 && borde < p.h - 0.03), `${borde} cae dentro de "${p.t}"`);
  await usar('poner_texto', { edicion: e.id, textos: [{ texto: 'Sobre el segundo', estilo: 'etiqueta', en: 4, dura: 1 }] }); const [uno, dos] = mesa.cruda(e.id).plan.cortes; const t = () => mesa.cruda(e.id).plan.textos[0]; assert.equal(t().ancla.corte, dos.id);
  await usar('montar', { edicion: e.id, cortes: [{ clip: b, desde: dos.desde, hasta: dos.hasta }, { clip: a, desde: uno.desde, hasta: uno.hasta }] }); assert.equal(t().ancla.corte, dos.id, 'el texto se va con su pedazo'); assert.deepEqual(mesa.cruda(e.id).plan.cortes.map((c) => c.id), [dos.id, uno.id]);
  await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: uno.desde, hasta: uno.hasta }] }); assert.equal(mesa.cruda(e.id).plan.textos.length, 0, 'sin su pedazo, no reaparece en otro lado');
  await assert.rejects(async () => usar('montar', { edicion: e.id, cortes: [{ clip: 999, desde: 0, hasta: 1 }] }), /no está en esta edición/); await assert.rejects(async () => usar('poner_texto', { edicion: e.id, textos: [{ texto: 'Tarde', en: 90 }] }), /El video dura/);
});

test('un video, dos versiones: lo que cambia en una red no toca la otra', async () => {
  const { e, clips: [a, b] } = abrir(); await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0, hasta: 4 }, { clip: b, desde: 0, hasta: 3 }] }); await usar('poner_texto', { edicion: e.id, textos: [{ texto: 'Mi título base', clave: 'título', estilo: 'gancho', en: 0, dura: 2 }] });
  const [c1] = mesa.cruda(e.id).plan.cortes; const t = mesa.cruda(e.id).plan.textos[0].id; const linea = (red) => op.lineaDe(mesa.mesaDe(mesa.cruda(e.id)), red); const antes = linea('instagram');
  await usar('adaptar_red', { edicion: e.id, red: 'tiktok', cortes: [c1.id], ritmo: 1.1, subtitulos: { modo: 'tres' }, textos: [{ id: t, texto: 'Cómo se hace un título', clave: 'título' }], descripcion: 'x', etiquetas: ['#uno', 'uno', 'dos palabras'], cambios: cambios('tiktok') });
  assert.deepEqual(linea('instagram'), antes); assert.equal(linea('tiktok').textos[0].texto, 'Cómo se hace un título'); assert.ok(linea('tiktok').dura < antes.dura / 1.5); assert.deepEqual(mesa.cruda(e.id).versiones.tiktok.etiquetas, ['uno', 'dospalabras']);
  await usar('quitar_de_edicion', { edicion: e.id, ids: [t], red: 'tiktok' }); assert.equal(linea('tiktok').textos.length, 0); assert.equal(linea('instagram').textos.length, 1);
  await usar('poner_subtitulos', { edicion: e.id, correcciones: [{ de: 'palabra0', a: 'Claude' }] }); for (const red of ['instagram', 'tiktok']) assert.equal(linea(red).bloques[0].palabras[0].t, 'Claude', 'lo que se oyó mal se corrige en las dos');
});

test('cada razón se puede comprobar: ni referentes sin ver, ni números que no hay', () => {
  const sinVer = insertar('referencias', { titulo: 'Solo el enlace', autor: '@alguien', red: 'tiktok', url: 'https://example.com', desglose: [], cortes: [], creado: ahora() }); const visto = insertar('referencias', { titulo: 'Desarmado', autor: '@otra', red: 'tiktok', url: '', desglose: [{ desde: 0, hasta: 1, funcion: 'gancho', truco: 'x' }], cortes: [], creado: ahora() });
  const c = (x) => () => comprobar('tiktok', [{ que: 'Algo', porque: 'Porque sí', ...x }]); assert.throws(c({ de: 'referente' }), /id del referente/); assert.throws(c({ de: 'referente', id: sinVer }), /solo hay un enlace/); assert.doesNotThrow(c({ de: 'referente', id: visto }));
  assert.throws(c({ de: 'numeros' }), /no hay números/); assert.throws(c({ de: 'regla', enlace: 'https://example.com/inventada' }), /lleva el enlace/); assert.doesNotThrow(c({ de: 'regla', enlace: REGLAS.tiktok[0].enlace })); assert.throws(c({ de: 'tema', id: 987 }), /no encontré la novedad/);
  const s = queFunciona('tiktok'); assert.deepEqual(s.referentes.map((r) => r.autor), ['@otra']); assert.ok(s.sin_desarmar.some((x) => x.includes('@alguien'))); assert.match(s.tus_numeros, /Todavía no hay videos/); for (const r of [...REGLAS.tiktok, ...REGLAS.instagram]) assert.match(r.enlace, /^https:\/\//);
});

test('puedes volver a como estaba, y arrepentirte', async () => {
  const { e, clips: [a] } = abrir(); await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0, hasta: 4 }] }); await usar('poner_texto', { edicion: e.id, textos: [{ texto: 'Uno', en: 0 }] }); await usar('poner_texto', { edicion: e.id, textos: [{ texto: 'Dos', en: 2 }] });
  const textos = () => mesa.cruda(e.id).plan.textos.map((t) => t.texto); const pasos = () => mesa.pasosDe(e.id); const dos = pasos().find((p) => /"Dos"/.test(p.texto)); await llamar('POST', `/api/ediciones/${e.id}/volver`, { n: dos.id }); assert.deepEqual(textos(), ['Uno']);
  const vuelta = pasos().at(-1); assert.equal(vuelta.quien, 'tú'); await llamar('POST', `/api/ediciones/${e.id}/volver`, { n: vuelta.id }); assert.deepEqual(textos(), ['Uno', 'Dos']); await assert.rejects(async () => llamar('POST', `/api/ediciones/${e.id}/volver`, { n: 1e6 }), /ya no está guardada/);
  for (let i = 0; i < 20; i++) await usar('poner_enfasis', { edicion: e.id, puntos: [{ en: 1 }] }); assert.ok(mesa.cruda(e.id).vueltas.length <= 12, 'guarda las últimas, no todas');
});

test('el encargo se sigue solo: empieza con el primer cambio, termina al entregar y avisa una vez', async () => {
  const { e, clips: [a] } = abrir({ titulo: 'Con encargo' }); const enc = mesa.pedirEdicion(e.id, { pedido: 'Que sea corto' }); const estado = () => porId('encargos', enc.id).estado; assert.equal(estado(), 'pendiente'); assert.match(porId('encargos', enc.id).pedido, /Que sea corto/); assert.equal(mesa.pedirEdicion(e.id).id, enc.id, 'pedir dos veces no lo repite');
  mesa.anotar(e.id, { quien: 'tú', texto: 'Algo mío' }); assert.equal(estado(), 'pendiente', 'lo tuyo no cuenta como que Claude empezó'); await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0, hasta: 4 }] }); assert.equal(estado(), 'en_curso');
  mesa.estadoDe(e.id, 'armando'); mesa.terminarEncargo(e.id, 'Quedó en 4 segundos'); const x = porId('encargos', enc.id); assert.equal(x.estado, 'hecho'); assert.equal(x.enlace, `#/montaje/${e.id}`); mesa.avisarLista(e.id); mesa.avisarLista(e.id);
  assert.deepEqual(todos('SELECT titulo FROM notificaciones WHERE enlace = ?', `#/montaje/${e.id}`).map((q) => q.titulo), ['Tu video está listo: Con encargo']);
});

test('no se entrega a medias, y dice qué falta', async () => {
  const { e, clips: [a] } = abrir(); await assert.rejects(usar('entregar_edicion', { edicion: e.id, resumen: 'Listo' }), /no hay ningún corte.*En Instagram falta la portada, la descripción, qué cambia y por qué/); await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0, hasta: 4 }] }); await completar(e.id);
  mesa.apuntar(e.id, { texto: 'Quita la risa', en: 2, red: 'tiktok' }); await assert.rejects(usar('entregar_edicion', { edicion: e.id, resumen: 'Listo' }), /Notas sin atender: 1 \("Quita la risa"\)/); await usar('atender_nota', { edicion: e.id, nota: 1, respuesta: 'La quité' }); const [nota] = mesa.cruda(e.id).apuntes; assert.deepEqual([nota.estado, nota.respuesta, nota.red, nota.en], ['hecho', 'La quité', 'tiktok', 2]); assert.throws(() => mesa.apuntar(e.id, { texto: '  ' }), /Escribe qué/);
});

test('aprobar deja dos publicaciones esperando tu clic: nada sale solo', async () => {
  const { e, clips: [a] } = abrir({ titulo: 'Para aprobar' }); const aprobar = () => llamar('POST', `/api/ediciones/${e.id}/aprobar`); await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0, hasta: 4 }] }); await completar(e.id); await assert.rejects(aprobar, /Claude todavía está trabajando/); mesa.estadoDe(e.id, 'lista'); await assert.rejects(aprobar, /Falta armar el video/);
  armado(e.id); await llamar('POST', `/api/ediciones/${e.id}/tocar`, { que: 'poner_enfasis', puntos: [{ en: 1 }] }); assert.equal(mesa.cruda(e.id).estado, 'lista', 'si lo cambias, ya no está para aprobar'); await assert.rejects(aprobar, /Ármalo otra vez/); const viejo = mesa.cruda(e.id).salidas.instagram.video; armado(e.id); assert.ok(!existe(viejo), 'el video anterior no ocupa espacio');
  await aprobar(); const piezas = () => todos("SELECT * FROM piezas WHERE titulo = 'Para aprobar' ORDER BY red"); assert.deepEqual(piezas().map((p) => [p.red, p.tipo, p.estado, p.fecha, p.externo_id, p.texto]), [['instagram', 'reel', 'por_aprobar', null, '', 'Para instagram\n\n#ia #herramientas'], ['tiktok', 'video', 'por_aprobar', null, '', 'Para tiktok\n\n#ia #herramientas']]); assert.equal(mesa.cruda(e.id).estado, 'aprobada');
  const usado = mesa.cruda(e.id).salidas.instagram.video; await usar('poner_enfasis', { edicion: e.id, puntos: [{ en: 2 }] }); armado(e.id); assert.ok(existe(usado), 'el que ya está en una publicación no se borra'); await aprobar(); assert.equal(piezas().length, 2, 'aprobar otra vez actualiza, no repite'); assert.equal(piezas()[0].medio, mesa.cruda(e.id).salidas.instagram.video);
});

test('mientras se arma nadie lo cambia, y si el panel se cierra se puede seguir', async () => {
  const { e, clips: [a, b] } = abrir(); await usar('montar', { edicion: e.id, cortes: [{ clip: a, desde: 0, hasta: 4 }] }); const paso = mesa.anotar(e.id, { texto: 'A medias', estado: 'en_curso' }); mesa.estadoDe(e.id, 'armando');
  await assert.rejects(async () => llamar('POST', `/api/ediciones/${e.id}/tocar`, { que: 'poner_enfasis', puntos: [{ en: 1 }] }), /se está armando/); assert.throws(() => mesa.pedirEdicion(e.id), /se está armando/); assert.throws(() => mesa.aprobarEdicion(e.id), /todavía está trabajando/);
  mesa.retomar(); assert.equal(mesa.cruda(e.id).estado, 'lista'); assert.match(mesa.cruda(e.id).error, /se cerró mientras armaba/); assert.equal(porId('edicion_pasos', paso).estado, 'error');
  await assert.rejects(async () => llamar('DELETE', `/api/ediciones/${e.id}/clips/${a}`), /ya está en el video/); assert.deepEqual((await llamar('DELETE', `/api/ediciones/${e.id}/clips/${b}`)).clips_ids, [a]); await assert.rejects(async () => llamar('POST', `/api/ediciones/${e.id}/tocar`, { que: 'publicar' }), /no existe/);
});

test('borrar un video no se lleva tus clips ni lo que ya está en una publicación', async () => {
  const { e, clips } = abrir({ titulo: 'Para borrar' }); await usar('montar', { edicion: e.id, cortes: [{ clip: clips[0], desde: 0, hasta: 4 }] }); await completar(e.id); mesa.pedirEdicion(e.id); armado(e.id); const s = mesa.cruda(e.id).salidas; n.guardarPieza({ tipo: 'reel', red: 'instagram', titulo: 'x', texto: 'x', medio: s.instagram.video });
  await llamar('DELETE', `/api/ediciones/${e.id}`); assert.equal(porId('ediciones', e.id), null); assert.equal(todos('SELECT id FROM edicion_pasos WHERE edicion_id = ?', e.id).length, 0); assert.ok(existe(s.instagram.video)); assert.ok(!existe(s.tiktok.video)); for (const c of clips) assert.ok(porId('clips', c) && existe(porId('clips', c).archivo));
});

test('un clip nuevo se vuelve a medir antes de seguir', () => {
  const { e } = abrir(); mesa.estadoDe(e.id, 'lista'); const nuevo = clip(); assert.equal(mesa.sumarClips(e.id, [nuevo, nuevo, 9999]).estado, 'juntando'); assert.deepEqual(mesa.cruda(e.id).clips_ids, [...e.clips_ids, nuevo], 'ni repetidos ni inventados'); actualizar('clips', nuevo, { notas: 'x' });
});
