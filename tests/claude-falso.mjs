// Se hace pasar por Claude Code: recibe los mismos argumentos y usa el conector del equipo de verdad.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import readline from 'node:readline';
const a = process.argv.slice(2); const modo = process.env.FALSO_MODO || 'bien'; const valor = (n) => a[a.indexOf(n) + 1];
if (process.env.FALSO_REGISTRO) fs.appendFileSync(process.env.FALSO_REGISTRO, `${JSON.stringify({ args: a, entorno: Object.keys(process.env).filter((k) => /^(ANTHROPIC_|CLAUDE_CODE_|CLAUDECODE)/.test(k)) })}\n`);
if (a[0] === 'auth') { console.log(JSON.stringify({ loggedIn: modo !== 'sin-sesion' })); process.exit(0); }
if (modo === 'sin-sesion') { console.log(JSON.stringify({ is_error: true, result: 'Not logged in · Please run /login' })); process.exit(1); }
if (modo === 'no-cierra') { console.log(JSON.stringify({ result: 'Me quedé pensando.' })); process.exit(0); }
const s = JSON.parse(valor('--mcp-config')).mcpServers['mi-equipo']; const p = spawn(s.command, s.args, { env: { ...process.env, ...s.env }, stdio: ['pipe', 'pipe', 'inherit'] });
const id = Number(valor('-p').match(/encargo (\d+)/)[1]); let k = 0; const esperan = {}; readline.createInterface({ input: p.stdout }).on('line', (l) => { const m = JSON.parse(l); esperan[m.id]?.(m.result); });
const usar = (name, args) => new Promise((ok) => { esperan[++k] = ok; p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: k, method: 'tools/call', params: { name, arguments: args } })}\n`); });
await usar('tomar_encargo', { id }); await usar('guardar_guion', { titulo: `Del encargo ${id}`, formato: 'x', porque: 'x', ganchos: [{ texto: 'a', porque: 'b' }], tomas: [{ desde: 0, hasta: 3, pantalla: 'x', editar: 'x', refs: [] }], descripcion: 'x' }); await usar('cerrar_encargo', { id, estado: 'hecho', resultado: 'Listo.' });
p.stdin.end(); console.log(JSON.stringify({ result: 'Listo.' }));
