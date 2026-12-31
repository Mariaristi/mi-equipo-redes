// El panel por fuera: solo atiende a este computador, no muestra llaves y no deja salir archivos.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { GUIONES } from '../server/semilla-ejemplo.mjs';

const RAIZ = path.join(import.meta.dirname, '..'); const DATOS = fs.mkdtempSync(path.join(import.meta.dirname, '.tmp-')); const PUERTO = 4600 + (process.pid % 300);
const ENTORNO = { ...process.env, EQUIPO_DATOS: DATOS, EQUIPO_ENV: path.join(DATOS, '.env'), EQUIPO_PUERTO: String(PUERTO), EQUIPO_PRUEBA: '1', EQUIPO_QUIETO: '1', BUFFER_API: 'http://127.0.0.1:9/x', INSTAGRAM_API: 'http://127.0.0.1:9/x', LINKEDIN_API: 'http://127.0.0.1:9/x', PERPLEXITY_API: 'http://127.0.0.1:9/x' };
const abrir = () => { const p = spawn(process.execPath, [path.join(RAIZ, 'server', 'index.mjs')], { env: ENTORNO, stdio: ['ignore', 'pipe', 'pipe'] }); p.dicho = ''; for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { p.dicho += d; }); return p; };
const hasta = async (cond, ms = 8000) => { const f = Date.now() + ms; while (Date.now() < f) { if (await cond()) return true; await new Promise((ok) => setTimeout(ok, 40)); } return false; };
let panel;
const pedir = (ruta, { metodo = 'GET', cuerpo, cabeceras = {} } = {}) => new Promise((ok, mal) => { const r = http.request({ host: '127.0.0.1', port: PUERTO, path: ruta, method: metodo, headers: { host: `localhost:${PUERTO}`, ...cabeceras } }, (x) => { const l = []; x.on('data', (d) => l.push(d)); x.on('end', () => { const t = Buffer.concat(l).toString('utf8'); let j; try { j = JSON.parse(t); } catch { j = null; } ok({ estado: x.statusCode, cab: x.headers, texto: t, j }); }); }); r.on('error', mal); r.end(cuerpo); });
const mandar = (ruta, c = {}, cabeceras = { 'x-equipo': '1' }) => pedir(ruta, { metodo: 'POST', cuerpo: JSON.stringify(c), cabeceras });

before(async () => { panel = abrir(); assert.ok(await hasta(() => panel.dicho.includes('está abierto')), panel.dicho); });
after(async () => { panel.kill(); await new Promise((ok) => panel.on('exit', ok)); fs.rmSync(DATOS, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 }); });

test('abre con todo sembrado', async () => { const { j } = await pedir('/api/todo'); assert.equal(j.guiones.length, GUIONES.length); assert.equal(j.estado.equipo.length, 10); assert.ok(j.guiones.every((g) => g.tomas.every((t) => t.refs.length)), 'cada toma muestra su referencia'); assert.equal((await pedir('/')).estado, 200); });

test('sin borradores arranca en cero, y nadie propone ideas hasta que las pides', async () => {
  const todo = async () => (await pedir('/api/todo')).j; const antes = await todo(); assert.deepEqual(antes.propuestas, []); assert.equal(antes.apartados, null);
  assert.equal((await mandar('/api/apartados/apartar')).estado, 200); const d = await todo(); const dice = (id) => d.estado.equipo.find((a) => a.id === id).frase;
  assert.equal(d.guiones.length + d.piezas.length + d.estado.pendientes.length, 0); assert.equal(d.apartados.guiones, GUIONES.length); assert.ok(!d.notificaciones.some((x) => x.enlace.startsWith('#/guiones')), 'no avisa de guiones que ya no se ven');
  assert.equal(dice('tomas'), 'Espera tu primera idea'); assert.equal(dice('luna'), 'Lista para tu primera historia'); assert.equal(dice('pipe'), 'Espera a que conectes tus redes'); assert.equal(dice('abril'), 'Lista para armar tu primera semana');
  await mandar('/api/ajustes', { ideas: true }); assert.ok((await todo()).propuestas.length); await mandar('/api/ajustes', { ideas: false });
  await mandar('/api/apartados/traer'); const j = await todo(); assert.equal(j.guiones.length, antes.guiones.length); assert.equal(j.piezas.length, antes.piezas.length); assert.equal(j.estado.cuenta.sinLeer, antes.estado.cuenta.sinLeer);
});

test('la edición se ve en vivo: cada cambio llega solo, y si se borra también avisa', async () => {
  const { j: e } = await mandar('/api/ediciones', { titulo: 'En vivo', clips: [] }); assert.equal(e.estado, 'juntando'); let dicho = ''; let cerro = false;
  const r = http.get({ host: '127.0.0.1', port: PUERTO, path: `/api/ediciones/${e.id}/vivo`, headers: { host: `localhost:${PUERTO}` } }, (x) => { x.setEncoding('utf8'); x.on('data', (d) => { dicho += d; }); x.on('end', () => { cerro = true; }); });
  const llegadas = () => dicho.split('\n\n').filter((b) => b.startsWith('event: edicion')).map((b) => JSON.parse(b.split('\ndata: ')[1])); assert.ok(await hasta(() => llegadas().length === 1), 'manda cómo está al abrir'); assert.deepEqual(llegadas()[0].clips, []);
  await mandar(`/api/ediciones/${e.id}/notas`, { texto: 'Más rápido', en: 3 }); assert.ok(await hasta(() => llegadas().length === 2)); assert.equal(llegadas()[1].apuntes[0].texto, 'Más rápido'); assert.ok(!('clips' in llegadas()[1]), 'los clips no se repiten si no cambiaron');
  await pedir(`/api/ediciones/${e.id}`, { metodo: 'DELETE', cabeceras: { 'x-equipo': '1' } }); assert.ok(await hasta(() => dicho.includes('event: borrada') && cerro)); r.destroy(); assert.equal((await pedir(`/api/ediciones/${e.id}/vivo`)).estado, 404);
  assert.equal((await pedir('/api/ediciones', { metodo: 'POST', cuerpo: '{}' })).estado, 403, 'otra página no puede abrir videos');
});

test('si el navegador se va a la mitad de un video, el archivo queda libre', async () => {
  const medios = path.join(DATOS, 'medios'); fs.writeFileSync(path.join(medios, 'largo.mp4'), Buffer.alloc(20e6));
  for (const range of [undefined, 'bytes=0-']) await new Promise((ok, mal) => { const r = http.get({ host: '127.0.0.1', port: PUERTO, path: '/medios/largo.mp4', headers: { host: `localhost:${PUERTO}`, ...(range && { range }) } }, (x) => { assert.equal(x.statusCode, range ? 206 : 200); x.once('data', () => { r.destroy(); ok(); }); }); r.on('error', (e) => (e.code === 'ECONNRESET' ? ok() : mal(e))); });
  const mover = () => { try { fs.renameSync(medios, medios + '-otra'); fs.renameSync(medios + '-otra', medios); return true; } catch { return false; } };
  assert.ok(await hasta(mover, 3000), 'un archivo quedó abierto'); fs.rmSync(path.join(medios, 'largo.mp4'));
});

test('en internet va solo la versión de ejemplo, con el mismo cerrojo del panel', async () => {
  const { CERROJO } = await import('../server/cerrojo.mjs'); const v = JSON.parse(fs.readFileSync(path.join(RAIZ, 'vercel.json'), 'utf8')); const cab = Object.fromEntries(v.headers.find((h) => h.source === '/(.*)').headers.map((h) => [h.key, h.value]));
  assert.equal(v.outputDirectory, 'vitrina'); assert.equal(cab['Content-Security-Policy'], CERROJO); assert.equal(cab['X-Robots-Tag'], 'noindex'); assert.equal((await pedir('/')).cab['content-security-policy'], CERROJO);
  assert.deepEqual(fs.readFileSync(path.join(RAIZ, '.vercelignore'), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#')), ['/*', '!/vitrina', '!/vercel.json']);
});

// Tailwind no lee lo que está en .gitignore: si nadie nombra esas piezas en globals.css, el muro sale gris.
test('el panel armado trae los estilos de todas sus piezas', () => {
  const css = fs.readdirSync(path.join(RAIZ, 'panel', '_next'), { recursive: true }).filter((f) => String(f).endsWith('.css')).map((f) => fs.readFileSync(path.join(RAIZ, 'panel', '_next', String(f)), 'utf8')).join('');
  for (const estilo of ['data-\\[loaded\\]\\:opacity-100', '.bg-cover']) assert.ok(css.includes(estilo), `falta ${estilo}`);
});

test('ninguna otra página puede usarlo', async () => {
  assert.equal((await pedir('/api/todo', { cabeceras: { host: 'pagina-mala.com' } })).estado, 403); assert.equal((await mandar('/api/ajustes', { nombre: 'x' }, {})).estado, 403); assert.equal((await mandar('/api/ajustes', { nombre: 'x' }, { 'x-equipo': '1', origin: 'https://pagina-mala.com' })).estado, 403); assert.equal((await mandar('/api/ajustes', { nombre: 'x' }, { 'x-equipo': '1', origin: 'null' })).estado, 403);
  assert.equal((await pedir('/api/todo', { cabeceras: { 'sec-fetch-site': 'cross-site' } })).estado, 403); assert.equal((await pedir('/api/todo', { cabeceras: { 'sec-fetch-site': 'same-site' } })).estado, 403); assert.equal((await pedir('/api/todo', { cabeceras: { 'sec-fetch-site': 'same-origin' } })).estado, 200); assert.equal((await mandar('/api/ajustes', { nombre: 'Mi nombre' }, { 'x-equipo': '1', origin: `http://localhost:${PUERTO}` })).estado, 200);
});

test('ninguna otra página puede mostrarlo dentro de sí, y solo corre su propio código', async () => {
  for (const r of ['/', '/INDEX.HTML', '/index.html']) { const x = await pedir(r); if (x.estado !== 200) continue; const c = x.cab['content-security-policy']; assert.match(c, /frame-ancestors 'none'/); assert.match(c, /default-src 'self'/); assert.doesNotMatch(c, /script-src|unsafe-eval/); assert.doesNotMatch(x.texto, /<script(?![^>]*src=)|\son[a-z]+=/i, 'sin código suelto en la página'); }
});

test('solo escucha en este computador', async () => { const { networkInterfaces } = await import('node:os'); const ip = Object.values(networkInterfaces()).flat().find((x) => x.family === 'IPv4' && !x.internal)?.address; if (!ip) return; await assert.rejects(new Promise((ok, mal) => { const r = http.get({ host: ip, port: PUERTO, timeout: 1500 }, ok); r.on('timeout', () => r.destroy(new Error('sin respuesta'))); r.on('error', mal); })); });

test('no deja leer archivos de afuera', async () => {
  fs.writeFileSync(path.join(DATOS, 'medios', '.oculto.mp4'), 'x');
  for (const r of ['/../server/config.mjs', '/..%2fpackage.json', '/..%5c.env', '/medios/..%2fequipo.db', '/medios/..%5c.env', '/medios/%2e%2e/equipo.db', '/medios/.oculto.mp4', '/C:/Windows/win.ini', '/medios/']) { const x = await pedir(r); assert.ok([404, 400].includes(x.estado), `${r} → ${x.estado}`); }
  assert.equal((await pedir('/%E0%A4%A')).estado, 400); assert.equal((await pedir('/api/no-existe')).estado, 404);
});

test('las llaves entran pero nunca vuelven a salir', async () => {
  const secreto = 'IGsecreto-que-no-debe-verse'; const r = await mandar('/api/conexiones/llaves', { INSTAGRAM_TOKEN: secreto }); assert.equal(r.j.instagram.lista, true); assert.ok(!r.texto.includes(secreto)); assert.ok(!(await pedir('/api/todo')).texto.includes(secreto)); assert.match(fs.readFileSync(path.join(DATOS, '.env'), 'utf8'), /IGsecreto/);
  assert.equal((await mandar('/api/conexiones/llaves', { CLAUDE_BIN: 'C:/malo.exe' })).estado, 422); assert.equal((await mandar('/api/conexiones/llaves', { INSTAGRAM_TOKEN: 'a\nCLAUDE_BIN=C:/malo.exe' })).estado, 500); assert.doesNotMatch(fs.readFileSync(path.join(DATOS, '.env'), 'utf8'), /malo/); await mandar('/api/conexiones/llaves', { INSTAGRAM_TOKEN: '' }); assert.ok(!fs.readFileSync(path.join(DATOS, '.env'), 'utf8').includes(secreto), 'desconectar la borra');
});

test('recibe videos e imágenes, y nada más', async () => {
  const cabeceras = { 'x-equipo': '1' }; const r = await pedir(`/api/medios?nombre=${encodeURIComponent('../../Mi vídeo (1).mp4')}`, { metodo: 'POST', cuerpo: '0123456789', cabeceras }); assert.match(r.j.nombre, /^mi-video-1-[0-9a-f]{6}\.mp4$/i); assert.equal(fs.readFileSync(path.join(DATOS, 'medios', r.j.nombre), 'utf8'), '0123456789');
  for (const nombre of ['virus.exe', 'pagina.html', 'x.svg', '']) assert.equal((await pedir(`/api/medios?nombre=${nombre}`, { metodo: 'POST', cuerpo: 'x', cabeceras })).estado, 422); assert.equal((await pedir('/api/medios?nombre=a.mp4', { metodo: 'POST', cuerpo: '', cabeceras })).estado, 422); assert.equal(fs.readdirSync(path.join(DATOS, 'medios')).filter((f) => f.endsWith('.parte')).length, 0);
  const p = await pedir(`/medios/${r.j.nombre}`, { cabeceras: { range: 'bytes=2-4' } }); assert.equal(p.estado, 206); assert.equal(p.texto, '234'); assert.equal(p.cab['content-range'], 'bytes 2-4/10'); assert.equal((await pedir(`/medios/${r.j.nombre}`, { cabeceras: { range: 'bytes=50-' } })).estado, 416);
});

test('pedidos enormes o rotos no lo tumban', async () => {
  assert.equal((await pedir('/api/ajustes', { metodo: 'POST', cuerpo: '{mal', cabeceras: { 'x-equipo': '1' } })).estado, 400); const g = await mandar('/api/ajustes', { nombre: 'a'.repeat(9e6) }); assert.equal(g.estado, 413); assert.match(g.j.error, /demasiado grande/);
  const pesado = await pedir('/api/medios?nombre=pesado.exe', { metodo: 'POST', cuerpo: Buffer.alloc(20e6), cabeceras: { 'x-equipo': '1' } }); assert.equal(pesado.estado, 422); assert.match(pesado.j.error, /MP4/);
  const tildes = 'ñandú 🙌 '.repeat(9000); await mandar('/api/cerebro/temas', { contenido: tildes }); assert.equal((await pedir('/api/todo')).j.cerebro.find((s) => s.seccion === 'temas').contenido, tildes.trim().slice(0, 12000).trim(), 'las tildes llegan enteras');
  for (const [r, c] of [['/api/piezas', { tipo: 'cohete' }], ['/api/piezas/99999/aprobar', {}], ['/api/guiones', {}], ['/api/encargos', { tipo: 'nada' }], ['/api/referencias/enlace', { url: 'https://example.com/x' }], ['/api/cuentas', { usuario: '<b>' }], ['/api/cerebro/inventada', { contenido: 'x' }], ['/api/comentarios/99999/enviar', {}]]) { const x = await mandar(r, c); assert.ok(x.estado >= 400 && x.estado < 500, `${r} → ${x.estado}`); assert.ok(x.j.error.length > 5); }
  assert.equal((await pedir('/api/todo')).estado, 200);
});

test('avisa al instante cuando algo cambia', async () => {
  const dicho = []; const r = http.get({ host: '127.0.0.1', port: PUERTO, path: '/api/eventos', headers: { host: `localhost:${PUERTO}` } }, (x) => x.on('data', (d) => dicho.push(String(d)))); assert.ok(await hasta(() => dicho.length)); await mandar('/api/encargos', { tipo: 'libre', pedido: 'Prueba' }); assert.ok(await hasta(() => dicho.join('').includes('event: cambio'))); r.destroy();
});

test('abrirlo dos veces no daña nada', async () => { const otro = abrir(); const salida = await new Promise((ok) => otro.on('exit', ok)); assert.equal(salida, 0); assert.match(otro.dicho, /ya estaba abierto/); assert.equal((await pedir('/api/todo')).estado, 200); });
