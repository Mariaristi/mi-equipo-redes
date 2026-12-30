// Datos inventados para ver el panel lleno. "peor" agrega textos larguísimos, nombres raros y números enormes.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { MEDIOS } from '../server/config.mjs';
import { actualizar, ahora, correr, guardarAjuste, insertar, porId, todos } from '../server/db.mjs';
import { guardarMetrica } from '../server/metricas.mjs';
import * as n from '../server/nucleo.mjs';
import { simulado } from './simulados.mjs';

const H = 36e5; const D = 24 * H; const antes = (ms) => new Date(Date.now() - ms).toISOString(); const luego = (ms) => new Date(Date.now() + ms).toISOString();
const a = (dias, hora) => { const d = new Date(Date.now() - dias * D); d.setHours(hora, 12, 0, 0); return d.toISOString(); };

export function llenar({ peor = false } = {}) {
  guardarAjuste('nombre', peor ? 'María Fernanda de los Ángeles Villavicencio-Restrepo' : 'Prueba'); guardarAjuste('usuario', 'cuenta_prueba');
  guardarAjuste('voz', { ejes: { cercania: 2, ritmo: 1, entrada: -1, prueba: 2, humor: 0 }, cuando: ahora() });
  n.guardarCerebro('voz', { contenido: '- Cercanía: Habla de tú a tú.\n- Ritmo: Frases muy cortas.\n\nFrases que suenan a ti:\n- Te lo muestro, que así se entiende más fácil.', estado: 'confirmado' }); n.guardarCerebro('temas', { estado: 'confirmado' });
  n.guardarPalabras([{ palabra: 'EQUIPO', respuestas: ['¡Va! La lista está en el enlace de mi perfil.', 'Listo, te la dejé en el enlace de mi perfil.'], usos: 7 }, { palabra: 'IDIOMAS', respuestas: ['Son 14. La lista está en el enlace de mi perfil.'] }]);

  // Tres semanas de números inventados
  const V = [['Este botón me ahorra una hora', 1, 19, 14, 2300, 'tiktok'], ['Automaticé mis facturas en una tarde', 3, 12, 33, 940, 'tiktok'], ['Lo que nadie te dice de los agentes', 4, 19, 41, 610, 'tiktok'], ['Todo mi equipo cabe en una pantalla', 6, 19, 33, 8700, 'tiktok'], ['Claude me ordena el correo', 8, 12, 24, 1250, 'tiktok'], ['Tres errores armando mi primer agente', 10, 20, 58, 420, 'tiktok'], ['Mi escritorio de trabajo', 11, 9, 12, 310, 'tiktok'], ['Le dicté el día a mi celular', 13, 19, 28, 3100, 'tiktok'], ['Qué es un MCP, con plastilina', 15, 12, 47, 980, 'tiktok'], ['Lo probé una semana', 17, 21, 22, 1100, 'tiktok'], ['Antes y después: agendar citas', 19, 19, 19, 1900, 'tiktok'], ['Me equivoqué con este', 20, 8, 35, 260, 'tiktok']];
  V.forEach(([titulo, dias, hora, duracion, vistas, red], i) => guardarMetrica({ red, externo_id: `demo-${i}`, titulo, url: 'https://www.tiktok.com/@prueba/video/1', publicado: a(dias, hora), duracion, vistas, me_gusta: Math.round(vistas * 0.071), comentarios: Math.round(vistas * 0.009), compartidos: Math.round(vistas * 0.012), guardados: Math.round(vistas * (i === 8 ? 0.06 : 0.017)), seg_vistos: Math.round(duracion * (0.42 + ((i * 7) % 5) / 12) * 10) / 10, origen: i % 4 === 1 ? 'a mano' : 'Buffer' }));
  for (let i = 21; i >= 0; i--) { const dia = new Date(Date.now() - i * D).toLocaleDateString('en-CA'); correr('INSERT OR REPLACE INTO seguidores_dia (red, dia, seguidores) VALUES (?,?,?)', 'instagram', dia, Math.round(96 + (21 - i) * 9 + (i < 6 ? (6 - i) * 41 : 0))); }

  // Comentarios en todos los estados
  const c = [['tiktok', 'ana.pruebas', '¿Con qué hiciste la oficina?', 'Con código, hablándole a Claude. En el próximo video muestro cómo.', 'propuesto'], ['tiktok', 'dani_ejemplo', 'Equipo 🙌', null, 'nuevo'], ['instagram', 'laura.ficticia', '¿Eso funciona en el celular o toca tener computador? Es que yo solo tengo tablet y me da miedo pagar algo que después no me sirva', '', 'nuevo'], ['linkedin', 'Camilo Ejemplo', 'Muy bueno. ¿Sirve para un negocio de tres personas?', 'Sí, y es donde más se nota. Empieza por la tarea que más repites.', 'propuesto'], ['tiktok', 'otra_cuenta', 'Primero!', 'Jaja, gracias por llegar tan rápido.', 'enviado']];
  c.forEach(([red, autor, texto, respuesta, estado], i) => { n.agregarComentario({ red, externo_id: `demo-c${i}`, via: 'buffer', autor, texto, video: 'Todo mi equipo cabe en una pantalla', publicado: antes((i + 1) * 2.2 * H) }); simulado.comentariosBuffer.push([`demo-c${i}`, red, autor, texto, (i + 1) * 2.2]); const k = todos('SELECT id FROM comentarios ORDER BY id DESC LIMIT 1')[0]; if (respuesta) actualizar('comentarios', k.id, { respuesta, estado }); });

  // Piezas en varios estados
  const p = (x) => insertar('piezas', { autor: 'Julia', creado: ahora(), actualizado: ahora(), ...x });
  p({ tipo: 'post', red: 'linkedin', titulo: 'Conecté un formulario con WhatsApp', texto: 'Un negocio respondía pedidos dos horas tarde.\nConecté el formulario con WhatsApp y ahora responde en un minuto.\n\nNo fue magia: fueron tres pasos y un error que me costó media tarde.', estado: 'programada', via: 'buffer', externo_id: 'x1', fecha: luego(20 * H) });
  p({ tipo: 'post', red: 'linkedin', titulo: 'Qué aprendí en una semana de agentes', texto: 'Aprendí que un agente con dos tareas hace mal las dos.', estado: 'publicada', via: 'buffer', externo_url: 'https://www.linkedin.com/feed/update/prueba', fecha: antes(4 * D) });
  p({ tipo: 'post', red: 'linkedin', titulo: 'Hoy llegué a 500', texto: 'Quinientas personas en Instagram. Lo que funcionó: mostrar la pantalla en el primer segundo.', estado: 'error', error: 'Buffer respondió con un error (503).', fecha: luego(5 * H) });
  p({ tipo: 'post', red: 'linkedin', titulo: 'Un agente que revisa facturas', texto: 'Hice un agente que lee facturas y avisa cuando algo no cuadra.', estado: 'por_aprobar', sale_solo: luego(22 * 6e4), fecha: luego(22 * 6e4) });
  correr("UPDATE piezas SET estado = 'aprobada', via = 'a_mano' WHERE id = (SELECT id FROM piezas WHERE tipo = 'historia' ORDER BY id LIMIT 1)");

  // Encargos: uno andando, uno en cola, uno que falló
  const e1 = n.crearEncargo({ tipo: 'guion', titulo: 'Guion: lo nuevo de Claude en Excel', pedido: 'Escribe un guion.' }); actualizar('encargos', e1.id, { estado: 'en_curso', tomado: ahora() });
  n.crearEncargo({ tipo: 'respuestas', titulo: 'Proponer respuestas a 2 comentarios', pedido: 'Propón respuestas.' }); const e3 = n.crearEncargo({ tipo: 'radar', titulo: 'Investigar: novedades de CapCut', pedido: 'novedades' }); n.cerrarEncargo(e3.id, { estado: 'error', resultado: 'Perplexity no dio más búsquedas: revisa tu saldo.' });
  n.notificar({ clave: 'd2', tipo: 'salida', agente: 'abril', titulo: 'Publicada en TikTok: Este botón me ahorra una hora', detalle: 'Los primeros comentarios llegan rápido.', enlace: 'https://www.tiktok.com/' });
  correr('INSERT INTO cuentas (usuario, red, datos, revisado, creado) VALUES (?,?,?,?,?)', 'referente_ejemplo', 'instagram', JSON.stringify({ seguidores: 48200, publicaciones: 310, medida: 'vistas', tipica: 22000, destacados: [{ id: 'd3', texto: 'Así armé mi oficina con cuatro agentes', url: 'https://www.instagram.com/reel/ej3/', fecha: antes(4 * D), vistas: 310000, veces: 14.1 }, { id: 'd7', texto: 'El error que todos cometen', url: 'https://www.instagram.com/reel/ej7/', fecha: antes(8 * D), vistas: 61000, veces: 2.8 }] }), antes(3 * H), ahora()); correr('INSERT INTO cuentas (usuario, red, creado) VALUES (?,?,?)', 'otro.referente', 'tiktok', ahora());

  // Material, un carrusel y ganchos aprobados. Las imágenes son manchas de color hechas aquí mismo.
  const mancha = (nombre, i, lado = '270x480') => { const f = path.join(MEDIOS, nombre); if (!fs.existsSync(f)) spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `gradients=s=${lado}:c0=${['0xf6a9c4', '0xf4db7d', '0xf7c9b8', '0xe9b8dc', '0xfbe3ec'][i % 5]}:c1=${['0xd8487f', '0xef8f6b', '0xb8416f', '0x7d4a8f', '0xec86ae'][i % 5]}:x0=0:y0=0:x1=270:y1=480:seed=${i}`, '-frames:v', '1', f]); return nombre; };
  const CLIPS = [['Explico el agente', 'hablando', 21], ['Repito el cierre', 'hablando', 9], ['Claude arma la hoja', 'pantalla', 34], ['Buffer con las tres redes', 'pantalla', 18], ['Abro el computador', 'apoyo', 5], ['Café y teclado', 'apoyo', 6], ['Escritorio de noche', 'apoyo', 8], ['Escribo la lista', 'manos', 7], ['Cara de sorpresa', 'memes', 2], ['Foto de perfil', 'fotos', null], ['Set con luz', 'fotos', null]];
  CLIPS.forEach(([nombre, carpeta, duracion], i) => { const f = mancha(`demo-clip-${i}.jpg`, i, carpeta === 'pantalla' ? '480x270' : '270x480'); insertar('clips', { archivo: duracion ? `demo-clip-${i}.mp4` : f, nombre, carpeta, sugerida: carpeta, duracion, ancho: carpeta === 'pantalla' ? 1920 : 1080, alto: carpeta === 'pantalla' ? 1080 : 1920, portada: duracion ? f : '', guion_id: i < 3 ? 1 : null, notas: i === 1 ? 'La segunda toma quedó mejor.' : '', creado: antes(i * 3 * H) }); });
  n.guardarCarrusel({ guion_id: 2, titulo: 'Mi equipo, uno por uno', estilo: 'petalo', texto: 'Así reparto el trabajo. #ia', laminas: [{ tipo: 'portada', titulo: 'Todo mi equipo cabe en una pantalla', texto: '' }, { tipo: 'idea', titulo: 'Cada una hace una sola cosa', texto: 'Cuando un agente tiene dos tareas, hace mal las dos.' }, { tipo: 'idea', titulo: 'Ninguna publica sola', texto: 'Todo espera mi visto bueno.' }, { tipo: 'cierre', titulo: '¿Qué tarea le darías al primero?', texto: 'Cuéntamelo abajo.' }] }, 'Tomás');
  const conGancho = porId('guiones', 3); actualizar('guiones', 3, { ganchos: conGancho.ganchos.map((x, i) => (i < 2 ? { ...x, aprobado: true } : x)) }); guardarAjuste('lecturas_cerebro', [{ quien: 'tomas', cuando: antes(12 * 6e4) }, { quien: 'julia', cuando: antes(3 * H) }, { quien: 'Un chat de Claude', cuando: antes(26 * H) }]);

  if (peor) {
    const largo = 'Transformación-digital-hiperpersonalizada-con-agentes-autónomos-multicanal'; const parrafo = 'Este texto es larguísimo a propósito para ver si algo se rompe cuando alguien escribe sin parar y no deja ni un solo respiro. '.repeat(5);
    n.agregarComentario({ red: 'tiktok', externo_id: 'peor1', via: 'buffer', autor: 'usuario_con_un_nombre_absurdamente_largo_que_no_cabe_en_ningun_lado', texto: `https://example.com/${'a'.repeat(180)} ${parrafo}`, video: largo.repeat(2), publicado: antes(2 * 6e4) }); n.agregarComentario({ red: 'instagram', externo_id: 'peor2', via: 'buffer', autor: 'ا', texto: '🔥🔥🔥 مرحبا <script>alert(1)</script> "comillas" & otras cosas', publicado: antes(400 * D) });
    guardarMetrica({ red: 'instagram', externo_id: 'peor-m', titulo: `${largo} ${largo}`, url: 'https://www.instagram.com/reel/x/', publicado: a(2, 3), duracion: 89, vistas: 128456789, me_gusta: 9876543, comentarios: 123456, compartidos: 654321, guardados: 999999, seg_vistos: 80, origen: 'a mano' });
    p({ tipo: 'post', red: 'linkedin', titulo: `${largo} ${parrafo}`.slice(0, 200), texto: parrafo.repeat(6), enlace: `https://example.com/${'b'.repeat(160)}`, estado: 'por_aprobar', fecha: luego(3 * D) }); p({ tipo: 'post', red: 'linkedin', titulo: '', texto: 'x', estado: 'por_aprobar', fecha: null });
    for (let i = 0; i < 9; i++) p({ tipo: 'post', red: 'linkedin', titulo: `Relleno del mismo día número ${i + 1}`, texto: 'Relleno.', estado: 'por_aprobar', fecha: luego(26 * H + i * 6e5) }); for (let i = 0; i < 130; i++) n.notificar({ clave: `peor-${i}`, tipo: 'encargo', agente: 'simon', titulo: i % 9 ? `Notificación de relleno ${i}` : `${largo} ${largo}`, detalle: i % 5 ? '' : parrafo.slice(0, 190), enlace: '#/radar' });
    const g = porId('guiones', 1); insertar('guiones', { titulo: `${largo}: ${parrafo}`.slice(0, 230), formato: 'A cámara', porque: parrafo, duracion: 180, estado: 'listo', ganchos: [{ texto: parrafo.slice(0, 190), porque: parrafo.slice(0, 190) }], tomas: Array.from({ length: 22 }, (_, i) => ({ ...g.tomas[i % g.tomas.length], desde: i * 8, hasta: i * 8 + 8, dices: i % 3 ? parrafo.slice(0, 90 + i * 12) : largo })), descripcion: parrafo.repeat(3), creado: ahora(), actualizado: ahora(), fecha: luego(4 * D) });
    n.guardarCerebro('historias', { contenido: `${largo.repeat(3)}\n${parrafo.repeat(4)}` });
  }
  n.avisarCambio();
}
