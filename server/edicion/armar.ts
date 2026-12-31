// Armar el video final de cada red: corta, encuadra, acerca, encima, escribe y mezcla el sonido.
// Lo que ya se hizo para un pedazo se guarda, así que un cambio pequeño no repite todo el trabajo.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CENTRO, CUADROS, EMPUJE, encajar, ENFASIS, RADIO_TARJETA, REDES_VIDEO, regiones, segundoDe, trozos, type CapaPuesta, type ClipEd, type Encuadre, type Linea, type RedVideo, type Region, type TipoEfecto, type Tramo, type Trozo } from '../../pagina/src/panel/edicion/linea.ts';
import { lineaDe } from '../../pagina/src/panel/edicion/operaciones.ts';
import { muestras } from '../../pagina/src/panel/edicion/sonidos.ts';
import { MEDIOS } from '../config.mjs';
import { ErrorPedido } from '../nucleo.mjs';
import { comando, sondear } from '../video.mjs';
import { COLOR, esImagen, hojaDe, TALLER } from './analisis.ts';
import { anotar, avisarLista, avanzar, carpetaDe, cerrarPaso, clipsDe, cruda, estadoDe, guardarSalida, mesaDe } from './mesa.ts';
import { pintar } from './pintor.ts';

const NOMBRE: Record<RedVideo, string> = { instagram: 'Instagram', tiktok: 'TikTok' };
const f3 = (x: number) => x.toFixed(4); const par = (x: number) => Math.max(2, Math.round(x / 2) * 2); const parAbajo = (x: number) => Math.floor(x / 2) * 2;
const original = (c: ClipEd) => path.join(MEDIOS, path.basename(c.archivo));
const COLOR_SALIDA = ['-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'];

// ————— Un pedazo del video, sin textos —————
/** Las cuentas de `acercamiento`, escritas para ffmpeg. `on` es el número del cuadro. */
function expresionZoom(l: Linea, x: Tramo | CapaPuesta, z: Trozo, conEnfasis: boolean): string {
  const t = `(${f3(z.de)}+on/${CUADROS})`; const p = `((${t}-${f3(x.de)})/${f3(Math.max(0.001, x.a - x.de))})`; const partes: string[] = [];
  if (x.movimiento) partes.push(`(1+${EMPUJE}*${x.movimiento === 'acercar' ? p : `(1-${p})`})`); const s = (q: string) => `(pow(clip(${q},0,1),2)*(3-2*clip(${q},0,1)))`;
  if (conEnfasis) for (const e of l.enfasis) if (e.de < z.a && e.a + 0.3 > z.de) partes.push(`(1+${ENFASIS}*${s(`(${t}-${f3(e.de)})/0.4`)}*(1-${s(`(${t}-${f3(e.a)})/0.3`)}))`);
  return partes.join('*');
}
const acercar = (z: string) => { if (!z) return ''; const { x, y } = CENTRO; const q = `(1-1/(${z}))`; const x0 = `W*${x}*${q}`; const x1 = `W-W*${f3(1 - x)}*${q}`; const y0 = `H*${y}*${q}`; const y1 = `H-H*${f3(1 - y)}*${q}`; return `,perspective=x0='${x0}':y0='${y0}':x1='${x1}':y1='${y0}':x2='${x0}':y2='${y1}':x3='${x1}':y3='${y1}':interpolation=cubic:sense=source:eval=frame`; };
/** Un clip puesto en su región, cuadro por cuadro. */
function puesto(i: number, c: ClipEd, x: Tramo | CapaPuesta, r: Region, e: Encuadre, modo: 'lleno' | 'completo', n: number, zoom: string, sale: string): string {
  const m = encajar(c.ancho || 1080, c.alto || 1920, r, e, modo); const w = par(m.w); const h = par(m.h); const tam = `${c.analisis?.matriz ? `in_color_matrix=${c.analisis.matriz}:` : ''}out_color_matrix=bt709:out_range=tv:flags=lanczos`; const antes = `[${i}:v]${c.analisis?.hdr ? `${COLOR},` : ''}setpts=(PTS-STARTPTS)/${x.vel},fps=${CUADROS},tpad=stop_mode=clone:stop_duration=2,trim=end_frame=${n}`; const cola = `format=yuv420p,setsar=1${acercar(zoom)}[${sale}]`;
  if (modo === 'lleno') return `${antes},scale=${Math.max(w, r.w)}:${Math.max(h, r.h)}:${tam},crop=${r.w}:${r.h}:${Math.max(0, parAbajo(-m.x))}:${Math.max(0, parAbajo(-m.y))},${cola}`;
  const cw = Math.min(w, r.w); const ch = Math.min(h, r.h);
  return `${antes},split[f${i}][g${i}];[f${i}]scale=27:48:force_original_aspect_ratio=increase,crop=27:48,scale=${r.w}:${r.h}:${c.analisis?.matriz ? `in_color_matrix=${c.analisis.matriz}:` : ''}out_color_matrix=bt709:out_range=tv:flags=bicubic,format=yuv420p,drawbox=c=black@0.28:t=fill[b${i}];[g${i}]scale=${w}:${h}:${tam},crop=${cw}:${ch}:${Math.max(0, parAbajo(-m.x))}:${Math.max(0, parAbajo(-m.y))}[h${i}];[b${i}][h${i}]overlay=${parAbajo(Math.max(0, m.x))}:${parAbajo(Math.max(0, m.y))}:format=yuv420,${cola}`;
}
/** La silueta redondeada de una tarjeta y su sombra. */
function molde(w: number, h: number): { mascara: string; sombra: string } {
  const dir = path.join(TALLER, 'moldes'); fs.mkdirSync(dir, { recursive: true }); const base = path.join(dir, `${w}x${h}`); const mascara = `${base}.pgm`; const sombra = `${base}.pam`; const m = 130; const W = w + m * 2; const H = h + m * 2;
  const lejos = (x: number, y: number, r: number) => { const qx = Math.abs(x - w / 2) - w / 2 + r; const qy = Math.abs(y - h / 2) - h / 2 + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
  if (!fs.existsSync(mascara)) { const b = Buffer.alloc(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b[y * w + x] = Math.round(255 * Math.min(1, Math.max(0, 0.5 - lejos(x + 0.5, y + 0.5, RADIO_TARJETA)))); fs.writeFileSync(mascara, Buffer.concat([Buffer.from(`P5\n${w} ${h}\n255\n`), b])); }
  if (!fs.existsSync(sombra)) { const b = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = lejos(x - m, y - m, RADIO_TARJETA + 20); const k = Math.min(1, Math.max(0, 0.5 - d / 150)); const i = (y * W + x) * 4; b[i] = 24; b[i + 1] = 8; b[i + 2] = 16; b[i + 3] = Math.round(255 * 0.5 * k * k * (3 - 2 * k)); } fs.writeFileSync(sombra, Buffer.concat([Buffer.from(`P7\nWIDTH ${W}\nHEIGHT ${H}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`), b])); }
  return { mascara, sombra };
}
function entrada(c: ClipEd, x: Tramo | CapaPuesta, z: Trozo, n: number): string[] { const dura = (n / CUADROS) * x.vel + 0.25; return esImagen(c.archivo) ? ['-loop', '1', '-framerate', String(CUADROS), '-t', f3(n / CUADROS + 0.2), '-i', original(c)] : ['-ss', f3(Math.max(0, segundoDe(x, z.de))), '-t', f3(dura), '-i', original(c)]; }
async function armarTrozo(l: Linea, z: Trozo, clips: Map<number, ClipEd>, destino: string) {
  const n = Math.round((z.a - z.de) * CUADROS); const cc = z.capa ? clips.get(z.capa.clip)! : null; const cb = clips.get(z.tramo.clip)!; const { base, encima } = regiones(z.capa, cc?.ancho || 1080, cc?.alto || 1920); const args: string[] = []; const grafo: string[] = []; let i = 0; let fin = '';
  if (base) { args.push(...entrada(cb, z.tramo, z, n)); grafo.push(puesto(i++, cb, z.tramo, base, z.tramo.encuadre, z.tramo.modo, n, expresionZoom(l, z.tramo, z, true), 'base')); fin = 'base'; }
  if (z.capa && cc && encima) {
    args.push(...entrada(cc, z.capa, z, n)); grafo.push(puesto(i++, cc, z.capa, encima, z.capa.encuadre, z.capa.modo === 'completo' ? 'completo' : 'lleno', n, expresionZoom(l, z.capa, z, false), 'capa'));
    if (!base) fin = 'capa'; else if (z.capa.modo === 'arriba') { grafo.push('[capa][base]vstack[fin]'); fin = 'fin'; }
    else {
      const { mascara, sombra } = molde(encima.w, encima.h); args.push('-loop', '1', '-framerate', String(CUADROS), '-i', mascara, '-loop', '1', '-framerate', String(CUADROS), '-i', sombra); const lleva = z.de - z.capa.de; const y = `60*pow(1-min((t+${f3(lleva)})/0.3,1),3)`; const aparece = (q: string) => (lleva < 0.2 ? `,fade=t=in:st=${f3(-lleva)}:d=0.2:alpha=1` : '') + q;
      grafo.push(`[${i}:v]format=gray[m];[capa][m]alphamerge${aparece('[c]')};[${i + 1}:v]scale=out_color_matrix=bt709:out_range=tv,format=yuva420p${aparece('[s]')};[base][s]overlay=x=${encima.x - 130}:y='${encima.y - 96}+${y}':shortest=1:format=yuv420[bs];[bs][c]overlay=x=${encima.x}:y='${encima.y}+${y}':shortest=1:format=yuv420[fin]`); fin = 'fin';
    }
  }
  const temporal = destino.replace(/\.mp4$/, '.parte.mp4'); await comando('ffmpeg', ['-v', 'error', '-y', ...args, '-filter_complex', grafo.join(';'), '-map', `[${fin}]`, '-an', '-frames:v', String(n), '-r', String(CUADROS), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-g', String(CUADROS), ...COLOR_SALIDA, temporal], { espera: 8 * 60e3 }); fs.renameSync(temporal, destino);
}
const huella = (l: Linea, z: Trozo, clips: Map<number, ClipEd>) => crypto.createHash('sha1').update(JSON.stringify([3, z.a - z.de, [z.tramo, z.capa].map((x) => x && [clips.get(x.clip)?.archivo, segundoDe(x, z.de), x.vel, x.modo, x.encuadre, x.movimiento, x.movimiento ? [z.de - x.de, x.a - x.de] : 0]), z.capa?.modo === 'tarjeta' ? Math.min(0.31, z.de - z.capa.de) : 0, l.enfasis.filter((e) => e.de < z.a && e.a + 0.3 > z.de).map((e) => [e.de - z.de, e.a - z.de])])).digest('hex').slice(0, 16);

// ————— El sonido —————
function efecto(tipo: TipoEfecto): string {
  const dir = path.join(TALLER, 'efectos'); const f = path.join(dir, `${tipo}-1.wav`); if (fs.existsSync(f)) return f; fs.mkdirSync(dir, { recursive: true }); const s = muestras(tipo, 48000); const b = Buffer.alloc(44 + s.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + s.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(s.length * 2, 40); s.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2)); fs.writeFileSync(f, b); return f;
}
/** Tu voz pareja entre clips, la música agachada cuando hablas y todo cerca de −14 LUFS, como pide el manual. */
async function mezclar(l: Linea, clips: Map<number, ClipEd>, destino: string): Promise<boolean> {
  const args: string[] = []; const g: string[] = []; const partes: string[] = []; let i = 0; let algo = false;
  l.tramos.forEach((x, k) => {
    const c = clips.get(x.clip)!; const d = x.a - x.de; if (x.mudo || !c.analisis?.audio) { g.push(`anullsrc=r=48000:cl=stereo,atrim=0:${f3(d)}[v${k}]`); partes.push(`[v${k}]`); return; } algo = true;
    const sube = c.analisis.lufs === null ? 0 : Math.max(-12, Math.min(18, -17 - c.analisis.lufs)); args.push('-ss', f3(x.desde), '-t', f3(d * x.vel + 0.1), '-i', original(c)); g.push(`[${i++}:a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS${x.vel === 1 ? '' : `,atempo=${x.vel}`},volume=${sube.toFixed(1)}dB,apad,atrim=0:${f3(d)},afade=t=in:d=0.012,afade=t=out:st=${f3(Math.max(0, d - 0.018))}:d=0.018[v${k}]`); partes.push(`[v${k}]`);
  });
  g.push(`${partes.join('')}concat=n=${partes.length}:v=0:a=1,highpass=f=70,acompressor=threshold=0.12:ratio=2.4:attack=8:release=170:makeup=1.15[voz]`); let suma = '[voz]'; let n = 1;
  if (l.musica) { const c = clips.get(l.musica.clip); if (c?.analisis?.audio) { const baja = -14 + 20 * Math.log10(Math.max(0.01, l.musica.volumen / 100)) - (c.analisis.lufs ?? -14); args.push('-stream_loop', '-1', '-ss', f3(l.musica.desde), '-t', f3(l.dura + 0.5), '-i', original(c)); g.push(`[voz]asplit[voz1][guia];[${i++}:a:0]aresample=48000,aformat=channel_layouts=stereo,volume=${baja.toFixed(1)}dB,apad,atrim=0:${f3(l.dura)},afade=t=in:d=0.25,afade=t=out:st=${f3(Math.max(0, l.dura - 0.9))}:d=0.9[mu];[mu][guia]sidechaincompress=threshold=0.04:ratio=5:attack=25:release=420[mus]`); suma = '[voz1][mus]'; n = 2; algo = true; } }
  l.efectos.forEach((e, k) => { args.push('-i', efecto(e.tipo)); const ms = Math.max(0, Math.round((e.en - (e.tipo === 'barrido' ? 0.16 : 0)) * 1000)); g.push(`[${i++}:a:0]aresample=48000,aformat=channel_layouts=stereo,volume=-11dB,adelay=${ms}|${ms}[e${k}]`); suma += `[e${k}]`; n++; algo = true; });
  g.push(n > 1 ? `${suma}amix=inputs=${n}:normalize=0:duration=first,atrim=0:${f3(l.dura)}[mezcla]` : `[voz]atrim=0:${f3(l.dura)}[mezcla]`); const cruda = destino.replace(/\.wav$/, '.cruda.wav');
  await comando('ffmpeg', ['-v', 'error', '-y', ...args, '-filter_complex', g.join(';'), '-map', '[mezcla]', '-c:a', 'pcm_f32le', '-ar', '48000', cruda], { espera: 4 * 60e3 });
  const { errores } = await comando('ffmpeg', ['-hide_banner', '-nostats', '-i', cruda, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']); const m = errores.match(/\{[^{}]*"input_i"[^{}]*\}/); const j = m ? (JSON.parse(m[0]) as Record<string, string>) : null; const suena = Boolean(algo && j && Number(j.input_i) > -60);
  await comando('ffmpeg', ['-v', 'error', '-y', '-i', cruda, '-af', suena && j ? `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000` : 'anull', '-c:a', 'pcm_s16le', destino]); fs.rmSync(cruda, { force: true }); return suena;
}

// ————— Todo junto —————
async function enFila<T>(l: T[], cuantos: number, hacer: (x: T) => Promise<void>) { const cola = [...l]; await Promise.all(Array.from({ length: Math.min(cuantos, l.length) }, async () => { for (let x = cola.shift(); x !== undefined; x = cola.shift()) await hacer(x); })); }
const limpio = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).toLowerCase() || 'video';
export async function armarRed(id: number, red: RedVideo, decir: (t: string) => void) {
  const e = cruda(id); const l = lineaDe(mesaDe(e), red); if (!l.tramos.length) throw new ErrorPedido('Todavía no hay ningún corte.'); const clips = new Map(clipsDe(e.clips_ids).map((c) => [c.id, c])); const dir = carpetaDe(id); const trozo = path.join(dir, 'trozos'); const capas = path.join(dir, `textos-${red}`); fs.mkdirSync(trozo, { recursive: true }); fs.rmSync(capas, { recursive: true, force: true });
  const lista = trozos(l).map((z) => ({ z, f: path.join(trozo, `${huella(l, z, clips)}.mp4`) })); const faltan = [...new Map(lista.filter((x) => !fs.existsSync(x.f)).map((x) => [x.f, x])).values()]; let van = lista.length - faltan.length; const cuenta = () => decir(`Cortando los pedazos, ${Math.min(van, lista.length)} de ${lista.length}`); cuenta();
  const wav = path.join(dir, `${red}.wav`);
  const [, dibujo] = await Promise.all([
    enFila(faltan, 3, async (x) => { await armarTrozo(l, x.z, clips, x.f); van++; cuenta(); }),
    pintar({ tipo: 'capas', edicion: id, red }, capas, { espera: 8 * 60e3, alAvanzar: (n) => { if (van >= lista.length && n % 12 === 0) decir(`Escribiendo títulos y subtítulos, ${n} dibujos`); } }),
    mezclar(l, clips, wav),
  ]);
  const claves = (dibujo.dice as { claves: { f: string; dura: number }[] }).claves; const escrito = (f: string) => f.replace(/\\/g, '/').replace(/'/g, "'\\''"); const ft = path.join(dir, `${red}-trozos.txt`); const fc = path.join(dir, `${red}-textos.txt`);
  fs.writeFileSync(ft, `ffconcat version 1.0\n${lista.map((x) => `file '${escrito(x.f)}'\nduration ${((x.z.a - x.z.de)).toFixed(6)}`).join('\n')}\n`); fs.writeFileSync(fc, `ffconcat version 1.0\n${claves.map((c) => `file '${escrito(path.join(capas, c.f))}'\noption framerate ${CUADROS}\nduration ${(c.dura / CUADROS).toFixed(6)}`).join('\n')}\n`);
  decir('Uniendo imagen, textos y sonido'); const cuadros = Math.round(l.dura * CUADROS); const nombre = `${limpio(e.titulo)}-${red}-${crypto.randomBytes(3).toString('hex')}`; const video = `${nombre}.mp4`; const temporal = path.join(MEDIOS, `.${nombre}.parte.mp4`);
  try {
    await comando('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', ft, '-f', 'concat', '-safe', '0', '-i', fc, '-i', wav, '-filter_complex', `[0:v]fps=${CUADROS},setpts=N/${CUADROS}/TB[b];[1:v]fps=${CUADROS},scale=out_color_matrix=bt709:out_range=tv,format=yuva420p,setpts=N/${CUADROS}/TB[t];[b][t]overlay=0:0:format=yuv420:eof_action=repeat[o]`, '-map', '[o]', '-map', '2:a', '-frames:v', String(cuadros), '-t', f3(l.dura), '-r', String(CUADROS), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '14M', '-bufsize', '28M', '-profile:v', 'high', '-g', String(CUADROS * 2), ...COLOR_SALIDA, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', temporal], { espera: 12 * 60e3 });
    fs.renameSync(temporal, path.join(MEDIOS, video));
  } finally { fs.rmSync(temporal, { force: true }); }
  await pintar({ tipo: 'portada', edicion: id, red }, dir, { espera: 60e3 }); const portada = `${nombre}-portada.jpg`; fs.renameSync(path.join(dir, 'portada.jpg'), path.join(MEDIOS, portada)); fs.rmSync(capas, { recursive: true, force: true }); fs.rmSync(wav, { force: true });
  const { errores } = await comando('ffmpeg', ['-hide_banner', '-nostats', '-i', path.join(MEDIOS, video), '-vn', '-af', 'ebur128', '-f', 'null', '-']); const lufs = [...errores.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1); const d = await sondear(path.join(MEDIOS, video));
  return { salida: { video, portada, dura: Math.round(d.duracion * 100) / 100, rev: e.rev, lufs: lufs && Number(lufs[1]) > -69 ? Number(lufs[1]) : null }, usados: lista.map((x) => path.basename(x.f)) };
}

const enCurso = new Set<number>();
/** Arma las dos versiones en segundo plano. La pantalla va contando en qué va. */
export function armar(id: number, { redes = REDES_VIDEO }: { redes?: RedVideo[] } = {}): { ok: true } {
  const e = cruda(id); if (enCurso.has(id)) return { ok: true }; if (!e.plan.cortes.length) throw new ErrorPedido('Todavía no hay ningún corte que armar.'); enCurso.add(id); estadoDe(id, 'armando', { avance: 'Preparando el video' });
  void (async () => {
    const usados = new Set<string>(); let paso = 0;
    try { for (const red of redes) { paso = anotar(id, { quien: 'panel', herramienta: 'armar', texto: `Armando la versión de ${NOMBRE[red]}`, datos: { red }, estado: 'en_curso' }); const r = await armarRed(id, red, (t) => avanzar(id, `${NOMBRE[red]}: ${t[0].toLowerCase()}${t.slice(1)}`)); r.usados.forEach((u) => usados.add(u)); guardarSalida(id, red, r.salida); cerrarPaso(paso, { texto: `La versión de ${NOMBRE[red]} quedó armada: ${r.salida.dura.toFixed(1).replace('.', ',').replace(',0', '')} segundos` }); }
      if (redes.length === REDES_VIDEO.length) { const dir = path.join(carpetaDe(id), 'trozos'); for (const f of fs.readdirSync(dir)) if (!usados.has(f)) fs.rmSync(path.join(dir, f), { force: true }); } estadoDe(id, 'por_aprobar'); avisarLista(id); }
    catch (x) { console.error('[edición] no pude armar el video:', (x as Error).message); if (paso) cerrarPaso(paso, { estado: 'error', datos: { nota: (x as Error).message } }); estadoDe(id, 'error', { error: `No pude armar el video. ${(x as Error).message}`.slice(0, 300) }); }
    finally { enCurso.delete(id); }
  })();
  return { ok: true };
}

// ————— Mirar cómo va quedando —————
/** Cuadros del video como se ve en una red, con textos y todo, en una sola imagen con el segundo escrito. */
export async function mirarEdicion(id: number, red: RedVideo | null, en: number[], { alto = 620 } = {}): Promise<{ archivo: string; tiempos: number[] }> {
  const e = cruda(id); const l = lineaDe(mesaDe(e), red); if (!l.tramos.length) throw new ErrorPedido('Todavía no hay ningún corte que mirar.'); const dir = path.join(carpetaDe(id), 'miradas'); const pedidos = en.filter((x) => Number.isFinite(x)).map((x) => Math.max(0, Math.min(l.dura - 0.04, x))); const tiempos = (pedidos.length ? pedidos : Array.from({ length: Math.min(12, Math.max(4, Math.ceil(l.dura / 2.5))) }, (_, i, a = Math.min(12, Math.max(4, Math.ceil(l.dura / 2.5)))) => (l.dura * (i + 0.5)) / a)).slice(0, 15).map((x) => Math.round(x * 100) / 100);
  const nombre = `m-${Date.now().toString(36)}`; const sub = path.join(dir, nombre); try { await pintar({ tipo: 'hoja', edicion: id, red, tiempos, alto }, sub, { espera: 60e3 }); const f = path.join(dir, `${nombre}.jpg`); fs.renameSync(path.join(sub, 'hoja.jpg'), f); podar(dir); return { archivo: path.relative(MEDIOS, f).replace(/\\/g, '/'), tiempos }; } finally { fs.rmSync(sub, { recursive: true, force: true }); }
}
/** Cuadros de un clip tal como lo grabaste. */
export async function mirarClip(id: number, clip: ClipEd, desde: number, hasta: number, cuantos: number): Promise<{ archivo: string; tiempos: number[] }> {
  const dir = path.join(carpetaDe(id), 'miradas'); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, `c-${clip.id}-${Date.now().toString(36)}.jpg`); if (clip.duracion === null) { await comando('ffmpeg', ['-v', 'error', '-y', '-i', original(clip), '-vf', 'scale=-2:700', '-frames:v', '1', '-q:v', '4', f]); return { archivo: path.relative(MEDIOS, f).replace(/\\/g, '/'), tiempos: [0] }; }
  const n = Math.max(1, Math.min(18, cuantos)); const b = Math.min(hasta, clip.duracion); const tiempos = Array.from({ length: n }, (_, i) => Math.round((desde + ((b - desde) * (i + 0.5)) / n) * 100) / 100); await hojaDe(path.join(MEDIOS, clip.analisis?.proxy || clip.archivo), tiempos, f, { alto: (clip.ancho || 9) > (clip.alto || 16) ? 230 : 380, col: (clip.ancho || 9) > (clip.alto || 16) ? 4 : 6 }); podar(dir); return { archivo: path.relative(MEDIOS, f).replace(/\\/g, '/'), tiempos };
}
function podar(dir: string) { const l = fs.readdirSync(dir).filter((f) => f.endsWith('.jpg')).map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs })).sort((a, b) => b.t - a.t); for (const x of l.slice(60)) fs.rmSync(path.join(dir, x.f), { force: true }); }
