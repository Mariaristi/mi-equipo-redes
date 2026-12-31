// Análisis de video en este computador, con ffmpeg y whisper. No sube nada a internet.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { MEDIOS } from './config.mjs';

export function comando(bin, args, { espera = 120e3 } = {}) {
  return new Promise((ok, mal) => {
    const p = spawn(bin, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = ''; let errores = '';
    const reloj = setTimeout(() => { p.kill(); mal(new Error(`${bin} tardó más de ${Math.round(espera / 1000)} segundos.`)); }, espera);
    p.stdout.on('data', (d) => { salida += d; });
    p.stderr.on('data', (d) => { errores = (errores + d).slice(-400000); });
    p.on('error', (e) => { clearTimeout(reloj); mal(e.code === 'ENOENT' ? new Error(`Falta el programa ${bin} en este computador.`) : e); });
    p.on('close', (c) => { clearTimeout(reloj); c === 0 ? ok({ salida, errores }) : mal(new Error(`${bin} falló: ${errores.trim().split('\n').at(-1) || c}`)); });
  });
}

export async function sondear(archivo) {
  const { salida } = await comando('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', archivo], { espera: 30e3 });
  const j = JSON.parse(salida); const v = j.streams.find((s) => s.codec_type === 'video'); const a = j.streams.find((s) => s.codec_type === 'audio');
  if (!v) throw new Error('Ese archivo no tiene imagen.');
  const giro = Math.abs(Number(v.side_data_list?.find((s) => s.rotation !== undefined)?.rotation || 0)) % 180 === 90;
  const [n, d] = (v.avg_frame_rate || '0/1').split('/').map(Number);
  return { duracion: Number(j.format.duration || v.duration || 0), ancho: giro ? v.height : v.width, alto: giro ? v.width : v.height, fps: d ? Math.round((n / d) * 100) / 100 : 0, audio: Boolean(a), peso: Number(j.format.size || 0), codec: v.codec_name };
}

export async function cortes(archivo, umbral = 0.2) {
  const { errores } = await comando('ffmpeg', ['-hide_banner', '-nostats', '-i', archivo, '-vf', `scale=240:-2,select='gt(scene,${umbral})',showinfo`, '-an', '-f', 'null', '-']);
  const tiempos = [...errores.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1]));
  // Un destello o un barrido marca varios cuadros seguidos: cuenta como un solo corte.
  return tiempos.filter((t, i) => i === 0 || t - tiempos[i - 1] > 0.35).map((t) => Math.round(t * 10) / 10);
}

export async function portada(archivo, destino, en = 0.6) {
  await comando('ffmpeg', ['-v', 'error', '-y', '-ss', String(en), '-i', archivo, '-frames:v', '1', '-vf', 'scale=360:-2', '-q:v', '4', destino], { espera: 30e3 });
  return destino;
}
// Una sola imagen con un cuadro por segundo: así Claude puede "ver" el video completo.
export async function hojaDeContacto(archivo, destino, duracion) {
  const n = Math.min(60, Math.max(4, Math.ceil(duracion))); const col = Math.min(10, n);
  await comando('ffmpeg', ['-v', 'error', '-y', '-i', archivo, '-vf', `fps=${n / Math.max(duracion, 1)},scale=200:-2,tile=${col}x${Math.ceil(n / col)}`, '-frames:v', '1', '-q:v', '4', destino], { espera: 90e3 });
  return destino;
}

export async function sonido(archivo) {
  const { errores } = await comando('ffmpeg', ['-hide_banner', '-nostats', '-i', archivo, '-vn', '-af', 'silencedetect=noise=-38dB:d=0.7,ebur128', '-f', 'null', '-']);
  const lufs = [...errores.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1);
  const silencios = [...errores.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_duration: ([\d.]+)/g)].map((m) => ({ en: Math.round(m[1] * 10) / 10, dura: Math.round(m[2] * 10) / 10 }));
  return { lufs: lufs ? Number(lufs[1]) : null, silencios };
}

// En qué carpeta cae un clip. Son reglas simples y a la vista: la persona siempre puede moverlo.
const IMAGEN = /\.(jpe?g|png|webp)$/i; const SONIDO = /\.(mp3|m4a|wav)$/i;
export async function clasificarClip(nombre) {
  if (SONIDO.test(nombre)) { const { salida } = await comando('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(MEDIOS, nombre)], { espera: 20e3 }); return { ancho: null, alto: null, duracion: Math.round(Number(salida) * 10) / 10, portada: '', carpeta: 'sonidos' }; }
  const archivo = path.join(MEDIOS, nombre); const d = await sondear(archivo); const base = { ancho: d.ancho, alto: d.alto };
  if (IMAGEN.test(nombre)) return { ...base, duracion: null, portada: '', carpeta: 'fotos' };
  const p = `${path.parse(nombre).name}.portada.jpg`; const s = d.audio ? await sonido(archivo).catch(() => null) : null;
  const callado = s ? s.silencios.reduce((a, x) => a + x.dura, 0) / Math.max(d.duracion, 0.1) : 1; const habla = Boolean(s && s.lufs !== null && s.lufs > -40 && callado < 0.45);
  await portada(archivo, path.join(MEDIOS, p), Math.min(0.6, d.duracion / 2));
  return { ...base, duracion: Math.round(d.duracion * 10) / 10, portada: p, carpeta: d.ancho > d.alto ? 'pantalla' : d.duracion < 3.2 ? 'memes' : habla ? 'hablando' : 'apoyo' };
}

let whisperListo;
export async function hayWhisper() {
  whisperListo ??= comando(process.platform === 'win32' ? 'where' : 'which', ['whisper'], { espera: 8000 }).then(() => true, () => false);
  return whisperListo;
}
export async function transcribir(archivo) {
  if (!(await hayWhisper())) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'equipo-'));
  try {
    await comando('whisper', [archivo, '--model', 'small', '--fp16', 'False', '--output_format', 'json', '--output_dir', dir, '--verbose', 'False'], { espera: 12 * 60e3 });
    const j = JSON.parse(fs.readFileSync(path.join(dir, `${path.parse(archivo).name}.json`), 'utf8'));
    return { idioma: j.language, lineas: j.segments.map((s) => ({ desde: Math.round(s.start * 10) / 10, hasta: Math.round(s.end * 10) / 10, texto: s.text.trim() })) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

export async function analizarReferencia(nombre) {
  const archivo = path.join(MEDIOS, nombre); const base = path.parse(nombre).name;
  const datos = await sondear(archivo);
  const [c] = await Promise.all([
    cortes(archivo),
    portada(archivo, path.join(MEDIOS, `${base}.portada.jpg`), Math.min(0.6, datos.duracion / 2)),
    hojaDeContacto(archivo, path.join(MEDIOS, `${base}.hoja.jpg`), datos.duracion),
  ]);
  return { duracion: Math.round(datos.duracion * 10) / 10, cortes: c, portada: `${base}.portada.jpg`, hoja: `${base}.hoja.jpg`, datos };
}

// Revisión del video terminado: lo que una editora miraría antes de dejarlo salir.
export async function revisarCorte(nombre, { referencia, guion } = {}) {
  const archivo = path.join(MEDIOS, nombre);
  const d = await sondear(archivo);
  const [c, s] = await Promise.all([cortes(archivo), d.audio ? sonido(archivo) : { lufs: null, silencios: [] }]);
  const n1 = (x) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(1).replace('.', ','); const puntos = []; const decir = (nivel, que, detalle) => puntos.push({ nivel, que, detalle });
  const razon = d.ancho / d.alto;
  if (Math.abs(razon - 9 / 16) < 0.02) decir(d.ancho >= 1080 ? 'bien' : 'aviso', 'Formato vertical 9:16', `${d.ancho}×${d.alto}${d.ancho < 1080 ? '. Exporta a 1080×1920 para que no se vea blando.' : ''}`);
  else decir('mal', 'No es vertical 9:16', `Mide ${d.ancho}×${d.alto}. Saldrá con franjas o recortado.`);
  if (!d.audio) decir('aviso', 'No tiene sonido', 'Está bien si le vas a poner música; si hablas, falta la voz.');
  else if (s.lufs === null || s.lufs < -50) decir('mal', 'El sonido está en silencio', 'Revisa la exportación.');
  else if (s.lufs < -18) decir('aviso', 'La voz suena baja', `Mide ${n1(s.lufs)} LUFS. Súbele el volumen hasta que quede cerca de −14.`);
  else if (s.lufs > -10) decir('aviso', 'El sonido está muy alto', `Mide ${n1(s.lufs)} LUFS y puede distorsionar. Bájalo hasta que quede cerca de −14.`);
  else decir('bien', 'Volumen correcto', `Mide ${n1(s.lufs)} LUFS.`);
  const largos = s.silencios.filter((x) => x.en > 0.3 && x.en + x.dura < d.duracion - 0.4);
  if (largos.length) decir('aviso', `${largos.length === 1 ? 'Un silencio largo' : `${largos.length} silencios largos`}`, `Córtalos: ${largos.slice(0, 5).map((x) => `en el segundo ${n1(x.en)}, ${n1(x.dura)} s`).join('; ')}.`);
  else if (d.audio && s.lufs > -50) decir('bien', 'Sin silencios largos', 'La voz no se detiene más de 0,7 segundos.');
  const ritmo = d.duracion / (c.length + 1); const primero = c[0]; const deUnPlano = referencia?.duracion && !referencia.cortes?.length;
  if (deUnPlano) decir(c.length ? 'aviso' : 'bien', c.length ? `Tiene ${c.length === 1 ? 'un corte' : `${c.length} cortes`}` : 'Un solo plano', c.length ? 'Tu referencia es un solo plano, sin cortes. Si lo cambiaste a propósito, está bien.' : 'Igual que tu referencia.');
  else if (referencia?.duracion) {
    const suyo = referencia.duracion / ((referencia.cortes?.length || 0) + 1);
    decir(ritmo > suyo * 1.5 ? 'aviso' : 'bien', `Cambias de plano cada ${n1(ritmo)} s`, `Tu referencia lo hace cada ${n1(suyo)} s.`);
  } else decir('dato', c.length ? `Cambias de plano cada ${n1(ritmo)} s` : 'Un solo plano', c.length === 1 ? `Un corte en ${Math.round(d.duracion)} s.` : `${c.length || 'Ningún'} corte${c.length ? 's' : ''} en ${Math.round(d.duracion)} s.`);
  if (d.duracion > 12 && !deUnPlano) decir(primero === undefined || primero > 4 ? 'aviso' : 'bien', primero === undefined ? 'No hay ningún corte' : `Primer cambio en el segundo ${n1(primero)}`, primero === undefined || primero > 4 ? 'Los primeros segundos deciden si se quedan: mete un cambio antes del 3.' : 'Entra a tiempo.');
  if (guion?.duracion) { const dif = Math.round(d.duracion - guion.duracion); decir(Math.abs(dif) > guion.duracion * 0.35 ? 'aviso' : 'bien', `Dura ${Math.round(d.duracion)} s`, dif > 0 ? `${dif} s más que el guion.` : dif < 0 ? `${-dif} s menos que el guion.` : 'Igual que el guion.'); }
  if (d.peso > 300e6) decir('mal', 'Pesa demasiado', `${Math.round(d.peso / 1e6)} MB. Instagram recibe hasta 300 MB.`);
  return { cuando: new Date().toISOString(), datos: { ...d, duracion: Math.round(d.duracion * 10) / 10 }, cortes: c, lufs: s.lufs, puntos };
}
