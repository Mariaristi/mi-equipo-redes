// Motor: permite que los botones del panel despierten a Claude con tu plan, sin pagar API.
// Va con lo mínimo: sin archivos, sin internet y sin terminal. Solo puede leer y dejar borradores en el equipo.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DATOS, llave, PUERTO, RAIZ } from './config.mjs';
import { ajuste, porId, uno } from './db.mjs';
import { agente } from './equipo.mjs';
import { avisarCambio, cerrarEncargo, ErrorPedido, tomarEncargo } from './nucleo.mjs';
import { comando } from './video.mjs';

// La aplicación de Claude para el computador trae su propio Claude Code. Su carpeta cambia de nombre con cada versión: se usa la más nueva.
function claudeDeLaApp() {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) return '';
  try { const base = path.join(process.env.LOCALAPPDATA, 'Claude-Data'); return fs.globSync('*/claude-code/*/*/claude.exe', { cwd: base }).map((f) => path.join(base, f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] || ''; } catch { return ''; }
}
async function buscarClaude() {
  const fijo = llave('CLAUDE_BIN'); if (fijo) return fs.existsSync(fijo) ? fijo : '';
  const candidatos = [path.join(os.homedir(), '.local', 'bin', process.platform === 'win32' ? 'claude.exe' : 'claude')];
  for (const c of candidatos) if (fs.existsSync(c)) return c;
  try { const { salida } = await comando(process.platform === 'win32' ? 'where' : 'which', ['claude'], { espera: 6000 }); const f = salida.split(/\r?\n/).find((l) => /\.exe$/i.test(l) || process.platform !== 'win32')?.trim(); if (f) return f; } catch { /* no está en la ruta */ }
  return claudeDeLaApp();
}

// Quita del entorno cualquier llave de API: el motor solo usa la sesión de tu plan.
const entorno = () => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(ANTHROPIC_|CLAUDE_CODE_|CLAUDECODE)/.test(k)) delete e[k]; return e; };
const correrClaude = (bin, args, espera, entrada = 'ignore') => new Promise((ok) => {
  const js = /\.m?js$/.test(bin);
  const p = spawn(js ? process.execPath : bin, js ? [bin, ...args] : args, { cwd: RAIZ, env: entorno(), windowsHide: true, stdio: [entrada, 'pipe', 'pipe'] });
  let salida = ''; let errores = '';
  const reloj = setTimeout(() => { p.kill(); errores = 'Tardó demasiado.'; }, espera);
  p.stdout.on('data', (d) => { salida += d; }); p.stderr.on('data', (d) => { errores += d; });
  p.on('error', (e) => { clearTimeout(reloj); ok({ codigo: -1, salida, errores: e.message }); });
  p.on('close', (codigo) => { clearTimeout(reloj); ok({ codigo, salida, errores }); });
});

let memoria = { hasta: 0, valor: null };
export async function estadoMotor({ fresco = false } = {}) {
  const encendido = ajuste('motor', { encendido: false }).encendido;
  if (!fresco && memoria.valor && memoria.hasta > Date.now()) return { ...memoria.valor, encendido };
  const bin = await buscarClaude();
  let valor = { instalado: Boolean(bin), conSesion: false };
  if (bin) { const r = await correrClaude(bin, ['auth', 'status', '--json'], 15e3); try { valor.conSesion = Boolean(JSON.parse(r.salida).loggedIn); } catch { /* versión sin ese comando */ } }
  memoria = { hasta: Date.now() + 5 * 60e3, valor };
  return { ...valor, encendido };
}

// Abre la página oficial de Claude para que entres con tu cuenta. El panel nunca ve tu clave: solo espera a que termines.
let entrando = null;
export async function conectarClaude() {
  const bin = await buscarClaude(); if (!bin) throw new ErrorPedido('Claude Code no está instalado en este computador.', { codigo: 409 });
  entrando ??= correrClaude(bin, ['auth', 'login'], 5 * 60e3, 'pipe').finally(() => { entrando = null; memoria.hasta = 0; avisarCambio(); }); return { ok: true };
}

const cuerpo = (archivo) => { try { return fs.readFileSync(path.join(RAIZ, archivo), 'utf8').replace(/^---[\s\S]*?---\s*/, ''); } catch { return ''; } };

let ocupado = false;
export const motorOcupado = () => ocupado;
export async function trabajar(id) {
  if (ocupado) return { ok: false, motivo: 'Ya hay un encargo en curso.' };
  const e = id ? porId('encargos', Number(id)) : uno("SELECT * FROM encargos WHERE estado = 'pendiente' ORDER BY id LIMIT 1");
  if (!e) return { ok: false, motivo: 'No hay encargos pendientes.' };
  ocupado = true;
  try {
    const bin = await buscarClaude();
    if (!bin) return { ok: false, motivo: 'Claude Code no está instalado en este computador.' };
    const a = agente(e.agente);
    tomarEncargo(e.id);
    const mcp = { mcpServers: { 'mi-equipo': { command: process.execPath, args: [path.join(RAIZ, 'server', 'mcp.mjs')], env: { EQUIPO_DATOS: DATOS, EQUIPO_PUERTO: String(PUERTO) } } } };
    const r = await correrClaude(bin, [
      '-p', `Atiende el encargo ${e.id} del equipo. Pídelo con tomar_encargo, haz el trabajo como ${a.nombre} y termina siempre con cerrar_encargo.`,
      '--append-system-prompt', `${cuerpo('.claude/skills/atender/SKILL.md')}\n\n${cuerpo(`.claude/agents/${e.agente}.md`)}`,
      '--tools', '', '--strict-mcp-config', '--mcp-config', JSON.stringify(mcp), '--allowedTools', 'mcp__mi-equipo', '--output-format', 'json', '--no-session-persistence',
    ], (e.tipo === 'montaje' ? 30 : 12) * 60e3); // editar un video toma más que escribir
    let fin = null; try { fin = JSON.parse(r.salida); } catch { /* salida sin formato */ }
    const ahora = porId('encargos', e.id);
    if (ahora.estado === 'hecho') return { ok: true };
    const dicho = String(fin?.result || r.errores || r.salida || 'Claude terminó sin cerrar el encargo.').trim().slice(0, 300);
    const sinSesion = /log ?in|not logged|authenticat/i.test(dicho);
    if (sinSesion) memoria.hasta = 0;
    cerrarEncargo(e.id, { estado: 'error', resultado: sinSesion ? 'Claude Code no tiene tu sesión abierta. Entra con tu cuenta desde Conexiones.' : dicho });
    return { ok: false, motivo: dicho };
  } finally { ocupado = false; avisarCambio(); }
}
