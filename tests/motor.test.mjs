// Los botones que despiertan a Claude: con lo mínimo, uno a la vez y explicando bien cuando no se puede.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, beforeEach, test } from 'node:test';
import { DATOS, limpiar, llaves } from './carpeta.mjs';

Object.assign(process.env, { FALSO_REGISTRO: path.join(DATOS, 'registro.txt'), ANTHROPIC_API_KEY: 'no-debe-usarse', CLAUDE_CODE_ENTRYPOINT: 'x' });
const n = await import('../server/nucleo.mjs'); const { porId, uno, ajuste, guardarAjuste, ahora } = await import('../server/db.mjs'); const { estadoMotor, trabajar } = await import('../server/motor.mjs'); const { tic } = await import('../server/rutinas.mjs'); (await import('../server/semilla.mjs')).sembrar();
const FALSO = path.join(import.meta.dirname, 'claude-falso.mjs'); const registro = () => fs.readFileSync(process.env.FALSO_REGISTRO, 'utf8').trim().split('\n').map((l) => JSON.parse(l)); const encargo = () => n.crearEncargo({ tipo: 'guion', pedido: 'Un guion' });
beforeEach(() => { llaves({ CLAUDE_BIN: FALSO }); process.env.FALSO_MODO = 'bien'; }); after(limpiar);

test('hace el encargo completo y queda guardado', async () => {
  const e = encargo(); assert.deepEqual(await trabajar(e.id), { ok: true }); assert.equal(porId('encargos', e.id).estado, 'hecho'); assert.ok(uno('SELECT id FROM guiones WHERE titulo = ?', `Del encargo ${e.id}`));
  const { args, entorno } = registro().at(-1); const v = (k) => args[args.indexOf(k) + 1]; assert.equal(v('--tools'), '', 'sin archivos, terminal ni internet'); assert.ok(args.includes('--strict-mcp-config')); assert.equal(v('--allowedTools'), 'mcp__mi-equipo'); assert.ok(!args.some((x) => /dangerously|bypass/i.test(x))); assert.deepEqual(entorno, [], 'nunca usa una llave de API');
  assert.match(v('--append-system-prompt'), /Eres Tomás, el guionista/); assert.match(v('--append-system-prompt'), /Aquí no se publica ni se responde nada/); assert.doesNotMatch(v('--append-system-prompt'), /^---|description:/m);
});

test('uno a la vez', async () => { const [a, b] = [encargo(), encargo()]; const r = await Promise.all([trabajar(a.id), trabajar(b.id)]); assert.equal(r[0].ok, true); assert.match(r[1].motivo, /Ya hay un encargo/); assert.equal(porId('encargos', b.id).estado, 'pendiente'); await trabajar(b.id); assert.equal(porId('encargos', b.id).estado, 'hecho'); });

test('si no cierra, sin sesión o sin instalar, lo explica', async () => {
  process.env.FALSO_MODO = 'no-cierra'; let e = encargo(); assert.equal((await trabajar(e.id)).ok, false); assert.equal(porId('encargos', e.id).resultado, 'Me quedé pensando.'); process.env.FALSO_MODO = 'sin-sesion'; e = encargo(); await trabajar(e.id); assert.match(porId('encargos', e.id).resultado, /no tiene tu sesión abierta/); assert.equal((await estadoMotor({ fresco: true })).conSesion, false);
  llaves({ CLAUDE_BIN: path.join(DATOS, 'no-existe.exe') }); e = encargo(); assert.match((await trabajar(e.id)).motivo, /no está instalado/); assert.equal(porId('encargos', e.id).estado, 'pendiente', 'no se pierde'); assert.equal((await estadoMotor({ fresco: true })).instalado, false);
});

test('solo trabaja sin que lo llamen si lo encendiste', async () => {
  guardarAjuste('radar_estado', { ultima: ahora() }); guardarAjuste('rutinas', Object.fromEntries(['semana', 'historias', 'viernes', 'numeros'].map((x) => [x, { encendida: false }]))); await estadoMotor({ fresco: true }); const pendientes = () => uno("SELECT COUNT(*) n FROM encargos WHERE estado = 'pendiente'").n; encargo(); const antes = pendientes(); assert.equal(ajuste('motor', null), null); await tic(); assert.equal(pendientes(), antes); guardarAjuste('motor', { encendido: true }); await tic(); assert.equal(pendientes(), antes - 1);
});
