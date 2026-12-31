// Lo que el panel mide de cada clip antes de editar: una copia liviana para verlo sin trabas, sus cuadros, su volumen y lo que dices.
// Todo pasa en este computador, con ffmpeg y whisper.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Analisis, Palabra, Tira } from '../../pagina/src/panel/edicion/linea.ts';
import { MEDIOS } from '../config.mjs';
import { comando, hayWhisper, sondear } from '../video.mjs';

export const TALLER = path.join(MEDIOS, 'taller');
export const esImagen = (n: string) => /\.(jpe?g|png|webp)$/i.test(n);
export const esSonido = (n: string) => /\.(mp3|m4a|wav|aac|ogg)$/i.test(n);
const r2 = (x: number) => Math.round(x * 100) / 100;

/** Los videos en HDR del celular se ven lavados si no se pasan a color normal. */
export const COLOR = 'zscale=t=linear:npl=203,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv';
/** Si es HDR y con qué tabla de color viene. Un video en alta sin etiqueta se lee como bt709, igual que lo hace cualquier reproductor. */
async function color(archivo: string, alto: number): Promise<{ hdr: boolean; matriz: 'bt709' | 'bt601' }> {
  const { salida } = await comando('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=color_space,color_transfer', '-of', 'default=nw=1', archivo], { espera: 20e3 }); const de = salida.match(/color_space=(\S+)/)?.[1] || '';
  return { hdr: /arib-std-b67|smpte2084/.test(salida), matriz: /bt470bg|smpte170m/.test(de) || (!/bt709|bt2020/.test(de) && alto < 700) ? 'bt601' : 'bt709' };
}

async function volumen(archivo: string) {
  const crudo = path.join(TALLER, `.${process.pid}-${Math.random().toString(36).slice(2)}.pcm`);
  try {
    const [, { errores }] = await Promise.all([
      comando('ffmpeg', ['-v', 'error', '-y', '-i', archivo, '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', crudo]),
      comando('ffmpeg', ['-hide_banner', '-nostats', '-i', archivo, '-vn', '-af', 'silencedetect=noise=-36dB:d=0.35,ebur128', '-f', 'null', '-']),
    ]);
    const b = fs.readFileSync(crudo); const m = new Int16Array(b.buffer, b.byteOffset, Math.floor(b.length / 2)); const cada = 400; const picos: number[] = []; let tope = 1;
    for (let i = 0; i < m.length; i += cada) { let s = 0; const fin = Math.min(m.length, i + cada); for (let k = i; k < fin; k++) s += m[k] * m[k]; const x = Math.sqrt(s / Math.max(1, fin - i)); picos.push(x); if (x > tope) tope = x; }
    const lufs = [...errores.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1); const total = m.length / 8000;
    const silencios = [...errores.matchAll(/silence_start: (-?[\d.]+)(?:[\s\S]*?silence_duration: ([\d.]+))?/g)].map((x) => { const en = Math.max(0, Number(x[1])); return { en: r2(en), dura: r2(x[2] ? Number(x[2]) : total - en) }; }).filter((x) => x.dura > 0.2);
    return { ondas: picos.map((x) => Math.round((x / tope) ** 0.6 * 100)), lufs: lufs && Number(lufs[1]) > -69 ? Number(lufs[1]) : null, silencios };
  } finally { fs.rmSync(crudo, { force: true }); }
}

/** Un cuadro cada tanto, en una sola imagen: sirve de película en la línea de tiempo y para que Claude vea el clip. */
async function tira(archivo: string, base: string, dura: number, hdr: boolean): Promise<Tira> {
  const n = Math.max(4, Math.min(60, Math.ceil(dura * 2))); const col = Math.min(10, n); const cada = dura / n; const alto = 160; const nombre = `taller/${base}.tira.jpg`;
  await comando('ffmpeg', ['-v', 'error', '-y', '-i', archivo, '-vf', `${hdr ? `${COLOR},` : ''}fps=${n}/${dura.toFixed(3)}:round=up,scale=-2:${alto},tile=${col}x${Math.ceil(n / col)}`, '-frames:v', '1', '-q:v', '5', path.join(MEDIOS, nombre)], { espera: 120e3 });
  const m = await sondear(path.join(MEDIOS, nombre)); return { archivo: nombre, n, col, ancho: Math.round(m.ancho / col), alto, cada: Math.round(cada * 1000) / 1000 };
}

export async function analizar(nombre: string, id: number): Promise<Analisis> {
  fs.mkdirSync(TALLER, { recursive: true }); const archivo = path.join(MEDIOS, path.basename(nombre)); const base = `clip-${id}`; const vacio: Analisis = { fps: 0, audio: false, hdr: false, lufs: null, silencios: [], cortes: [], ondas: [], palabras: [], idioma: '', proxy: '', tira: null, hoja: '', oido: 'no' };
  if (esImagen(nombre)) return { ...vacio, proxy: path.basename(nombre) };
  if (esSonido(nombre)) { const v = await volumen(archivo); return { ...vacio, audio: true, ...v, proxy: path.basename(nombre) }; }
  const d = await sondear(archivo); const { hdr, matriz } = await color(archivo, Math.min(d.ancho, d.alto)).catch(() => ({ hdr: false, matriz: 'bt709' as const })); const acostado = d.ancho > d.alto; const proxy = `taller/${base}.mp4`;
  // La copia liviana lleva un cuadro completo cada medio segundo: así se salta a cualquier punto sin esperar.
  await comando('ffmpeg', ['-v', 'error', '-y', '-i', archivo, '-vf', `${hdr ? `${COLOR},` : ''}scale=${acostado ? '-2:720' : '720:-2'}:in_color_matrix=${hdr ? 'bt709' : matriz}:out_color_matrix=bt709:out_range=tv,fps=30,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '25', '-g', '15', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', path.join(MEDIOS, proxy)], { espera: 10 * 60e3 });
  const liviana = path.join(MEDIOS, proxy);
  const [t, v, c] = await Promise.all([tira(liviana, base, d.duracion, false), d.audio ? volumen(liviana) : { ondas: [], lufs: null, silencios: [] }, comando('ffmpeg', ['-hide_banner', '-nostats', '-i', liviana, '-vf', "scale=240:-2,select='gt(scene,0.28)',showinfo", '-an', '-f', 'null', '-'])]);
  const tiempos = [...c.errores.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])).filter((x, i, l) => i === 0 || x - l[i - 1] > 0.35).map(r2);
  const callado = v.silencios.reduce((a, x) => a + x.dura, 0) / Math.max(0.1, d.duracion); const habla = d.audio && v.lufs !== null && v.lufs > -45 && callado < 0.9;
  return { ...vacio, fps: d.fps, audio: d.audio, hdr, matriz: hdr ? 'bt709' : matriz, ...v, cortes: tiempos, proxy, tira: t, oido: habla ? 'falta' : 'no' };
}

// ————— Oír: de tu voz a texto, palabra por palabra —————
/** Varios clips en una sola pasada: cargar el oído es lo que más tarda. */
export async function oir(clips: { id: number; archivo: string }[], alOir: (id: number, palabras: Palabra[], idioma: string) => void) {
  if (!clips.length) return false; if (!(await hayWhisper())) return false; const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'equipo-oido-'));
  try {
    const wavs = await Promise.all(clips.map(async (c) => { const w = path.join(dir, `${c.id}.wav`); await comando('ffmpeg', ['-v', 'error', '-y', '-i', c.archivo, '-vn', '-ac', '1', '-ar', '16000', w]); return w; }));
    // Whisper va dejando cada resultado apenas lo tiene: se muestra sin esperar a los demás.
    const vistos = new Set<number>(); const mirar = () => { for (const c of clips) { const f = path.join(dir, `${c.id}.json`); if (vistos.has(c.id) || !fs.existsSync(f)) continue; try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); vistos.add(c.id); alOir(c.id, palabrasDe(j), j.language || ''); } catch { /* todavía lo está escribiendo */ } } };
    const reloj = setInterval(mirar, 400);
    try { await comando('whisper', [...wavs, '--model', 'small', '--language', 'es', '--fp16', 'False', '--word_timestamps', 'True', '--condition_on_previous_text', 'False', '--initial_prompt', 'Claude, inteligencia artificial, IA, SEO, TikTok, Instagram, LinkedIn, automatización.', '--output_format', 'json', '--output_dir', dir, '--verbose', 'False'], { espera: 20 * 60e3 }); } finally { clearInterval(reloj); }
    mirar(); return true;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function palabrasDe(j: { segments?: { no_speech_prob?: number; avg_logprob?: number; words?: { word: string; start: number; end: number; probability?: number }[] }[] }): Palabra[] {
  // Donde no hay voz, el oído a veces inventa una frase: se descarta lo que él mismo marca como dudoso.
  return (j.segments || []).filter((s) => !((s.no_speech_prob || 0) > 0.6 && (s.avg_logprob ?? 0) < -0.8)).flatMap((s) => s.words || []).map((w) => ({ d: r2(w.start), h: r2(Math.max(w.end, w.start + 0.04)), t: w.word.trim() })).filter((w) => w.t);
}

// ————— Mirar: cuadros de un clip, con su segundo escrito —————
const LETRA = ['C:/Windows/Fonts/segoeuib.ttf', '/System/Library/Fonts/Helvetica.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'].find((f) => fs.existsSync(f)) || '';
/** El segundo escrito en la esquina de cada cuadro. */
export const conHora = (t: number, tam = 20) => (LETRA ? `,drawtext=fontfile='${LETRA.replace(':', '\\:')}':text='${t.toFixed(2).replace('.', ',')}':fontsize=${tam}:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=6:x=8:y=8` : '');
export async function hojaDe(archivo: string, tiempos: number[], destino: string, { alto = 340, col = 6 } = {}) {
  const n = tiempos.length; const c = Math.min(col, n); const entradas = tiempos.flatMap((t) => ['-ss', Math.max(0, t).toFixed(3), '-i', archivo]);
  const grafo = tiempos.map((t, i) => `[${i}:v]trim=end_frame=1,scale=-2:${alto},setsar=1${conHora(t)}[a${i}]`).join(';'); const orden = tiempos.map((_, i) => `[a${i}]`).join('');
  const sitio = tiempos.map((_, i) => `${i % c ? Array.from({ length: i % c }, (_, k) => `w${k}`).join('+') : '0'}_${Math.floor(i / c) ? Array.from({ length: Math.floor(i / c) }, (_, k) => `h${k * c}`).join('+') : '0'}`).join('|');
  await comando('ffmpeg', ['-v', 'error', '-y', ...entradas, '-filter_complex', n === 1 ? `${grafo.replace('[a0]', '[o]')}` : `${grafo};${orden}xstack=inputs=${n}:layout=${sitio}:fill=black[o]`, '-map', '[o]', '-frames:v', '1', '-q:v', '4', destino], { espera: 60e3 });
  return destino;
}
