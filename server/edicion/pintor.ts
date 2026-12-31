// El pintor: un navegador sin ventana que dibuja los textos con tus mismas letras y colores.
// Usa el Chrome o el Edge que ya tienes, con un perfil aparte y vacío, y solo abre este panel.
import { spawn, type ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import type { RedVideo } from '../../pagina/src/panel/edicion/linea.ts';
import { PUERTO } from '../config.mjs';
import { ErrorPedido } from '../nucleo.mjs';

export interface Trabajo { id: string; tipo: 'hoja' | 'capas' | 'portada'; edicion: number; red: RedVideo | null; tiempos?: number[]; alto?: number; textos?: boolean }
interface EnCurso { trabajo: Trabajo; destino: string; ok: (x: { archivos: string[]; dice: unknown }) => void; mal: (e: Error) => void; archivos: string[]; reloj: NodeJS.Timeout; tomado: boolean; alAvanzar?: (n: number) => void }

const NAVEGADORES = process.platform === 'win32'
  ? [process.env['PROGRAMFILES(X86)'], process.env.PROGRAMFILES, process.env.LOCALAPPDATA].flatMap((r) => (r ? [path.join(r, 'Microsoft/Edge/Application/msedge.exe'), path.join(r, 'Google/Chrome/Application/chrome.exe')] : []))
  : ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/chromium'];
export const navegador = () => process.env.EQUIPO_NAVEGADOR || NAVEGADORES.find((f) => fs.existsSync(f)) || '';

const llave = crypto.randomBytes(16).toString('hex'); const trabajos = new Map<string, EnCurso>(); let proceso: ChildProcess | null = null; /* Un tubo abierto con el navegador: si el panel se cae, el navegador se da cuenta y se cierra. */ let perfil = ''; let descanso: NodeJS.Timeout | null = null; let esperando: ((t: Trabajo | null) => void) | null = null;
export function cerrarPintor() { if (descanso) clearTimeout(descanso); descanso = null; const p = proceso; proceso = null; esperando?.(null); esperando = null; if (p) { p.kill(); const d = perfil; setTimeout(() => fs.rm(d, { recursive: true, force: true, maxRetries: 6, retryDelay: 400 }, () => {}), 600).unref(); } }
process.on('exit', () => proceso?.kill());
function abrir() {
  if (descanso) clearTimeout(descanso); descanso = setTimeout(cerrarPintor, 4 * 60e3); descanso.unref(); if (proceso) return; const bin = navegador(); if (!bin) throw new ErrorPedido('Para dibujar los textos necesito Chrome o Edge en este computador.'); perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'equipo-pintor-'));
  const p = spawn(bin, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${perfil}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync', '--disable-background-networking', '--disable-component-update', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=900,900', '--force-color-profile=srgb', `http://localhost:${PUERTO}/#/pintor?llave=${llave}`], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true });
  for (const t of [p.stdio[3], p.stdio[4]]) { t?.on('error', () => {}); (t as NodeJS.ReadableStream | null)?.resume?.(); }
  proceso = p; p.on('error', () => { if (proceso === p) proceso = null; }); p.on('exit', () => { if (proceso !== p) return; proceso = null; for (const t of trabajos.values()) t.mal(new Error('El navegador que dibuja los textos se cerró.')); });
}
const siguiente = () => [...trabajos.values()].find((t) => !t.tomado);
function repartir() { if (!esperando) return; const t = siguiente(); if (!t) return; t.tomado = true; const e = esperando; esperando = null; e(t.trabajo); }

/** Encarga un dibujo y espera los archivos. */
export function pintar(x: Omit<Trabajo, 'id'>, destino: string, { espera = 60e3, alAvanzar }: { espera?: number; alAvanzar?: (n: number) => void } = {}): Promise<{ archivos: string[]; dice: unknown }> {
  fs.mkdirSync(destino, { recursive: true }); const id = crypto.randomBytes(8).toString('hex');
  return new Promise((ok, mal) => {
    const fin = <T>(f: (x: T) => void) => (v: T) => { const t = trabajos.get(id); if (!t) return; clearTimeout(t.reloj); trabajos.delete(id); f(v); };
    const t: EnCurso = { trabajo: { ...x, id }, destino, ok: fin(ok), mal: fin(mal), archivos: [], tomado: false, alAvanzar, reloj: setTimeout(() => { t.mal(new Error('El dibujo de los textos tardó demasiado.')); cerrarPintor(); }, espera) };
    trabajos.set(id, t); try { abrir(); } catch (e) { t.mal(e as Error); return; } repartir();
  });
}
// ————— Lo que pide y entrega la página que dibuja —————
export function turno(clave: string | null): Promise<Trabajo | { nada: true }> {
  if (clave !== llave) throw new ErrorPedido('Esta página solo la usa el panel.', { codigo: 403 });
  return new Promise((ok) => { esperando?.(null); const e = (t: Trabajo | null) => { clearTimeout(reloj); ok(t || { nada: true }); }; const reloj = setTimeout(() => { if (esperando === e) esperando = null; ok({ nada: true }); }, 20e3); esperando = e; repartir(); });
}
export async function recibirDibujo(req: IncomingMessage, id: string, nombre: string) {
  const t = trabajos.get(id); if (!t || !/^[\w-]{1,40}\.(png|jpg)$/.test(nombre)) throw new ErrorPedido('Ese dibujo no se pidió.', { codigo: 404 }); const f = path.join(t.destino, nombre); let peso = 0;
  await pipeline(req, async function* (origen) { for await (const c of origen) { peso += c.length; if (peso > 40e6) throw new ErrorPedido('El dibujo es demasiado grande.', { codigo: 413 }); yield c; } }, fs.createWriteStream(f)); t.archivos.push(nombre); t.alAvanzar?.(t.archivos.length); return { ok: true };
}
export function terminarDibujo(id: string, x: { error?: string; dice?: unknown }) { const t = trabajos.get(id); if (!t) throw new ErrorPedido('Ese dibujo no se pidió.', { codigo: 404 }); if (x.error) t.mal(new Error(String(x.error).slice(0, 300))); else t.ok({ archivos: t.archivos, dice: x.dice }); return { ok: true }; }
