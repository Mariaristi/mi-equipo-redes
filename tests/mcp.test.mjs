// Lo que ve un chat de Claude al conectarse al equipo, y que agentes y habilidades hablen de herramientas que existen.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { after, test } from 'node:test';
import { limpiar } from './carpeta.mjs';

const RAIZ = path.join(import.meta.dirname, '..');
const { todos, uno, porId } = await import('../server/db.mjs');
const { AGENTES, TIPOS_ENCARGO } = await import('../server/equipo.mjs');
const conf = JSON.parse(fs.readFileSync(path.join(RAIZ, '.mcp.json'), 'utf8')).mcpServers['mi-equipo'];
const claude = spawn(conf.command === 'node' ? process.execPath : conf.command, conf.args.map((a) => a.replace(/\$\{CLAUDE_PROJECT_DIR(:-[^}]*)?\}/, RAIZ)), { env: process.env, stdio: ['pipe', 'pipe', 'pipe'] });
let id = 0; const esperan = new Map(); const raras = []; let quejas = ''; claude.stderr.on('data', (d) => { quejas += d; });
readline.createInterface({ input: claude.stdout }).on('line', (l) => { let m; try { m = JSON.parse(l); } catch { raras.push(l); return; } esperan.get(m.id)?.(m); });
const pedir = (method, params) => new Promise((ok) => { const n = ++id; esperan.set(n, ok); claude.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: n, method, params })}\n`); });
const usar = async (name, args = {}) => { const { result } = await pedir('tools/call', { name, arguments: args }); const t = result.content[0].text; return result.isError ? { error: t } : (() => { try { return JSON.parse(t); } catch { return t; } })(); };
after(async () => { claude.stdin.end(); await new Promise((ok) => claude.on('exit', ok)); await limpiar(); });

test('se presenta y dice las reglas', async () => {
  const { result: r } = await pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '1' } }); assert.equal(r.protocolVersion, '2025-06-18'); assert.match(r.instructions, /solo se dejan borradores/); claude.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`); assert.deepEqual((await pedir('ping')).result, {});
  assert.equal((await pedir('initialize', { protocolVersion: '2099-01-01' })).result.protocolVersion, '2025-11-25'); assert.equal((await pedir('no/existe')).error.code, -32601);
});

let nombres;
test('ninguna herramienta publica, responde ni aprueba', async () => {
  const { tools } = (await pedir('tools/list')).result; nombres = new Set(tools.map((t) => t.name)); assert.equal(nombres.size, tools.length); assert.deepEqual([...nombres].filter((x) => /publicar|enviar|aprobar|responder|borrar|llave|ajuste/.test(x)), []);
  for (const t of tools) { assert.equal(t.inputSchema.type, 'object'); assert.ok(t.description.length > 15, t.name); assert.equal(t.annotations.destructiveHint, false); assert.ok(!('hacer' in t)); }
});

test('agentes y habilidades solo nombran herramientas que existen', () => {
  const sueltas = new Set(['Read', 'WebSearch', 'WebFetch']); const leer = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8'); const cabeza = (t) => { const m = t.match(/^---\n([\s\S]*?)\n---\n/); assert.ok(m, 'cabecera'); return Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()])); };
  const menciones = (t, donde) => { for (const [, x] of t.matchAll(/`([a-z]+_[a-z_]+)`/g)) if (!['ultimas_correcciones'].includes(x)) assert.ok(nombres.has(x), `${donde} menciona ${x}`); };
  assert.deepEqual(fs.readdirSync(path.join(RAIZ, '.claude/agents')).map((f) => f.replace('.md', '')).sort(), AGENTES.map((a) => a.id).sort());
  for (const a of AGENTES) { const t = leer(`.claude/agents/${a.id}.md`); const c = cabeza(t); assert.equal(c.name, a.id); assert.ok(c.description.length > 60); for (const h of c.tools.split(',').map((x) => x.trim())) assert.ok(sueltas.has(h) || h === 'mcp__mi-equipo__*' || nombres.has(h.replace('mcp__mi-equipo__', '')), `${a.id}: ${h}`); const permitidas = c.tools.includes('*') ? null : new Set(c.tools.split(',').map((x) => x.trim().replace('mcp__mi-equipo__', ''))); menciones(t, a.id); if (permitidas) for (const [, x] of t.matchAll(/`([a-z]+_[a-z_]+)`/g)) if (nombres.has(x)) assert.ok(permitidas.has(x), `${a.id} usa ${x} sin permiso`); for (const x of ['tomar_encargo', 'cerrar_encargo']) assert.ok(!permitidas || permitidas.has(x), `${a.id} necesita ${x}`); assert.match(t, new RegExp(`Eres ${a.nombre}`)); }
  for (const s of fs.readdirSync(path.join(RAIZ, '.claude/skills'))) { const t = leer(`.claude/skills/${s}/SKILL.md`); const c = cabeza(t); assert.equal(c.name, s); assert.ok(c.description.length > 60 && c.description.length < 1500); assert.equal(c['allowed-tools'], undefined, 'no salta permisos'); menciones(t, s); }
  for (const [, s] of leer('CLAUDE.md').matchAll(/`\/([a-z-]+)`/g)) assert.ok(fs.existsSync(path.join(RAIZ, '.claude/skills', s)), `CLAUDE.md nombra /${s}`); for (const [, s] of leer('LÉEME.md').matchAll(/`\/([a-z-]+)[` ]/g)) assert.ok(fs.existsSync(path.join(RAIZ, '.claude/skills', s)), `LÉEME nombra /${s}`);
});

test('un encargo de guion, de principio a fin', async () => {
  const cerebro = await usar('leer_cerebro'); assert.equal(cerebro.secciones.length, 10); assert.match(cerebro.aviso, /no lo afirmes/); assert.match(await usar('crear_encargo', { tipo: 'guion', pedido: 'Un guion de prueba' }), /para Tomás/); const e = await usar('tomar_encargo'); assert.equal(e.agente, 'tomas'); assert.match(e.instrucciones, /Tomás/); const refs = await usar('listar_referencias'); const una = await usar('ver_referencia', { id: refs.at(-1).id }); assert.ok(una.desglose.length);
  const toma = { desde: 0, hasta: 4, dices: 'Claude ya lee tu Excel.', pantalla: 'La hoja', editar: 'Corte directo', refs: [{ id: una.id, desde: 0, hasta: 2, que: 'La entrada' }] }; const guion = { titulo: 'Prueba', formato: 'A cámara', porque: 'Prueba', ganchos: [{ texto: 'a', porque: 'b' }], tomas: [toma], descripcion: '#prueba' };
  assert.match((await usar('guardar_guion', { ...guion, tomas: [{ ...toma, refs: [{ id: 999, desde: 0, hasta: 1, que: 'x' }] }] })).error, /no existe/); assert.match((await usar('guardar_guion', { titulo: 'x' })).error, /Falta: formato/); assert.match(await usar('guardar_guion', guion), /guardado: Prueba/); assert.match(await usar('cerrar_encargo', { id: e.id, estado: 'hecho', resultado: 'Quedó el guion.' }), /hecho/);
  assert.equal(porId('encargos', e.id).estado, 'hecho'); assert.equal(uno("SELECT autor FROM guiones WHERE titulo = 'Prueba'").autor, 'Tomás'); assert.equal(todos("SELECT * FROM notificaciones WHERE titulo LIKE 'Tomás terminó%'").length, 1); assert.match((await usar('tomar_encargo', { id: e.id })).error, /ya está hecho/);
});

test('las propuestas quedan esperando a la persona', async () => {
  assert.match(await usar('proponer_publicacion', { tipo: 'post', red: 'linkedin', titulo: 'Con hueco', texto: 'Me tomaba {cuánto}' }), /Le falta: Falta completar \{cuánto\}/); assert.match((await usar('proponer_publicacion', { tipo: 'historia', red: 'instagram', titulo: 'x' })).error, /diseno/);
  await usar('proponer_publicacion', { tipo: 'historia', red: 'instagram', titulo: 'Historia', diseno: { plantilla: 'pregunta', titulo: '¿Qué pruebo?', fondo: 'pino', sticker: 'Caja de preguntas' } }); const h = uno("SELECT * FROM piezas WHERE titulo = 'Historia'"); assert.equal(h.estado, 'por_aprobar'); assert.equal(h.envio, 'recordatorio');
  assert.match(await usar('registrar_logro', { que_hizo: 'Conecté mi calendario con Claude', enlace: 'https://example.com' }), /solo si la persona lo aprueba/); await usar('proponer_estilo', { seccion: 'voz', contenido: 'Frases cortas.', motivo: 'Otro chat', origen: 'Chat de prueba' }); const v = uno("SELECT * FROM cerebro WHERE seccion = 'voz'"); assert.deepEqual([v.estado, v.origen], ['por_confirmar', 'Chat de prueba']); assert.match((await usar('proponer_estilo', { seccion: 'nada', contenido: 'x', motivo: 'x' })).error, /no existe/);
});

test('todo lo que es de lectura responde', async () => {
  for (const x of [...nombres].filter((k) => /^(ver|leer|listar)_/.test(k) && !['ver_referencia', 'ver_guion', 'ver_audios', 'ver_edicion'].includes(k))) { const r = await usar(x); assert.ok(r && !r.error, `${x}: ${r?.error}`); } assert.match((await usar('ver_audios')).error, /conecta tu Instagram|Falta conectar/); assert.equal((await pedir('tools/call', { name: 'publicar_ya', arguments: {} })).error.code, -32602); assert.ok((await usar('ver_propuestas')).length >= 3);
});

test('cada tipo de encargo tiene dueño, y nada ensucia la conversación con Claude', async () => {
  for (const t of Object.values(TIPOS_ENCARGO)) assert.ok(AGENTES.some((a) => a.id === t.agente)); claude.stdin.write('esto no es json\n\n'); assert.deepEqual((await pedir('ping')).result, {}); assert.deepEqual(raras, []); assert.equal(quejas.replace(/.*ExperimentalWarning.*\n?|.*--trace-warnings.*\n?/g, ''), '');
});
