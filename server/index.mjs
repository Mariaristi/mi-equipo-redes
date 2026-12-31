// Panel "Mi equipo". Se abre en http://localhost:4545 y solo atiende a este computador.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pipeline } from 'node:stream';
import { CERROJO } from './cerrojo.mjs';
import { CASA, MEDIOS, PUERTO, RAIZ } from './config.mjs';
import { db } from './db.mjs';
import { completarPortadas, RUTAS, recibirArchivo } from './api.mjs';
import * as linkedin from './conectores/linkedin.mjs';
import { detalle, pulso, retomar } from './edicion/mesa.ts';
import { recibirDibujo } from './edicion/pintor.ts';
import { bus, ErrorPedido } from './nucleo.mjs';
import { arrancar } from './rutinas.mjs';
import { sembrar } from './semilla.mjs';

// panel/ es el panel nuevo, ya armado (ver scripts/armar.mjs). web/ es el anterior: queda de respaldo con EQUIPO_WEB=viejo.
const NUEVO = process.env.EQUIPO_PANEL || path.join(RAIZ, 'panel');
const WEB = process.env.EQUIPO_WEB !== 'viejo' && fs.existsSync(path.join(NUEVO, 'index.html')) ? NUEVO : path.join(RAIZ, 'web');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.ico': 'image/x-icon', '.avif': 'image/avif', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const PERMITIDOS = new Set([`localhost:${PUERTO}`, `127.0.0.1:${PUERTO}`]);

const json = (res, estado, cuerpo) => { const b = JSON.stringify(cuerpo); res.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(b); };


// Si el navegador se va a la mitad de un video, el archivo se cierra: en Windows, uno abierto no deja cambiar su carpeta,
// y "npm run armar" fallaría con el panel andando.
const mandar = (archivo, res, tramo) => pipeline(fs.createReadStream(archivo, tramo), res, () => {});
function servirArchivo(req, res, base, nombre, { cache = 'no-cache' } = {}) {
  const archivo = path.normalize(path.join(base, nombre));
  if (!archivo.startsWith(base + path.sep) || path.basename(archivo).startsWith('.')) return json(res, 404, { error: 'No existe.' });
  let info; try { info = fs.statSync(archivo); } catch { return json(res, 404, { error: 'No existe.' }); }
  if (!info.isFile()) return json(res, 404, { error: 'No existe.' });
  const cab = { 'content-type': TIPOS[path.extname(archivo).toLowerCase()] || 'application/octet-stream', 'cache-control': cache, 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff', 'content-security-policy': CERROJO };
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (m && (m[1] || m[2])) {
    const ini = m[1] ? Number(m[1]) : Math.max(0, info.size - Number(m[2])); const fin = m[1] && m[2] ? Math.min(Number(m[2]), info.size - 1) : info.size - 1;
    if (ini >= info.size || ini > fin) { res.writeHead(416, { 'content-range': `bytes */${info.size}` }); return res.end(); }
    res.writeHead(206, { ...cab, 'content-range': `bytes ${ini}-${fin}/${info.size}`, 'content-length': fin - ini + 1 });
    return mandar(archivo, res, { start: ini, end: fin });
  }
  res.writeHead(200, { ...cab, 'content-length': info.size });
  return req.method === 'HEAD' ? res.end() : mandar(archivo, res);
}

async function leerCuerpo(req) {
  const partes = []; let peso = 0; for await (const c of req) { peso += c.length; if (peso <= 3e6) partes.push(c); } // se lee hasta el final aunque sobre: así la respuesta sí llega
  if (peso > 3e6) throw new ErrorPedido('El pedido es demasiado grande.', { codigo: 413 });
  const t = Buffer.concat(partes).toString('utf8'); if (!t) return {};
  try { return JSON.parse(t); } catch { throw new ErrorPedido('El pedido llegó mal formado.', { codigo: 400 }); }
}

const oyentes = new Set();
const emitir = (tipo, datos = {}) => { for (const r of oyentes) r.write(`event: ${tipo}\ndata: ${JSON.stringify(datos)}\n\n`); };
bus.on('cambio', () => emitir('cambio'));
bus.on('notificacion', (x) => emitir('notificacion', x));
// Otro chat de Claude puede escribir en la misma base: si cambia, el panel se entera solo.
let version = db.prepare('PRAGMA data_version').get().data_version;
setInterval(() => { const v = db.prepare('PRAGMA data_version').get().data_version; if (v !== version) { version = v; emitir('cambio'); } for (const r of oyentes) r.write(': sigo aquí\n\n'); }, 2000).unref();

const paginaCorta = (titulo, detalle) => `<!doctype html><meta charset="utf-8"><title>${titulo}</title><style>body{font:18px system-ui;max-width:32rem;margin:18vh auto;padding:0 1rem;color:#10302b;background:#e8edea}a{color:inherit}</style><h1>${titulo}</h1><p>${detalle}</p><p><a href="/#/conexiones">Volver al panel</a></p>`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const deAqui = (origen) => { try { return PERMITIDOS.has(new URL(origen).host); } catch { return false; } };
const servidor = http.createServer(async (req, res) => {
  try {
    if (!PERMITIDOS.has(req.headers.host || '')) return json(res, 403, { error: 'Este panel solo responde en este computador.' });
    const url = new URL(req.url, `http://localhost:${PUERTO}`); let ruta; try { ruta = decodeURIComponent(url.pathname); } catch { return json(res, 400, { error: 'Esa dirección está mal escrita.' }); }
    // Ninguna otra página abierta en el navegador puede usar el panel, ni siquiera para leer.
    if (ruta.startsWith('/api/') && !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'])) return json(res, 403, { error: 'Pedido rechazado: no salió del panel.' });
    if (req.headers['x-equipo-casa'] && req.headers['x-equipo-casa'] !== CASA) return json(res, 409, { error: 'El panel que está abierto trabaja con otra carpeta de datos.' });
    const lectura = req.method === 'GET' || req.method === 'HEAD';
    if (!lectura) {
      const origen = req.headers.origin;
      if ((origen && !deAqui(origen)) || req.headers['x-equipo'] !== '1') return json(res, 403, { error: 'Pedido rechazado: no salió del panel.' });
    }
    if (ruta === '/api/eventos') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' }); res.write('retry: 2000\n\n');
      oyentes.add(res); req.on('close', () => oyentes.delete(res)); return;
    }
    // Una edición en vivo: apenas Claude toca algo, llega a la pantalla. Los clips solo viajan cuando cambian, porque pesan.
    const vivo = ruta.match(/^\/api\/ediciones\/(\d+)\/vivo$/);
    if (vivo) {
      const id = Number(vivo[1]); detalle(id); res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' }); res.write('retry: 1500\n\n'); let iba = -1; let clips = '';
      const mandarla = () => { const p = pulso(id); if (p < 0) { res.write('event: borrada\ndata: {}\n\n'); return res.end(); } if (p === iba) return; iba = p; const { clips: c, ...e } = detalle(id); const x = JSON.stringify(c); res.write(`event: edicion\ndata: ${JSON.stringify(x === clips ? e : { ...e, clips: c })}\n\n`); clips = x; };
      const reloj = setInterval(() => { try { mandarla(); } catch { res.end(); } }, 180); const fin = () => clearInterval(reloj); res.on('close', fin); mandarla(); return;
    }
    const dibujo = req.method === 'POST' && ruta.match(/^\/api\/pintor\/(\w+)\/([\w-]+\.(?:png|jpg))$/);
    if (dibujo) return json(res, 200, await recibirDibujo(req, dibujo[1], dibujo[2]));
    if (ruta === '/oauth/linkedin/inicio') { res.writeHead(302, { location: linkedin.direccionDePermiso() }); return res.end(); }
    if (ruta === '/oauth/linkedin') {
      res.setHeader('content-type', 'text/html; charset=utf-8');
      try { const nombre = await linkedin.terminarPermiso(Object.fromEntries(url.searchParams)); emitir('cambio'); return res.end(paginaCorta('LinkedIn quedó conectado', `El panel ya puede publicar en el perfil${nombre ? ` de ${esc(nombre)}` : ''}, siempre con tu aprobación.`)); } catch (e) { res.statusCode = 400; return res.end(paginaCorta('LinkedIn no quedó conectado', esc(e.message))); }
    }
    if (ruta === '/api/medios' && req.method === 'POST') return json(res, 200, await recibirArchivo(req, url.searchParams.get('nombre')));
    if (ruta.startsWith('/api/')) {
      for (const [metodo, patron, hacer] of RUTAS) {
        const m = metodo === req.method && ruta.match(patron);
        if (m) return json(res, 200, (await hacer({ p: m.slice(1), q: url.searchParams, c: lectura ? {} : await leerCuerpo(req) })) ?? { ok: true });
      }
      return json(res, 404, { error: 'Esa función no existe.' });
    }
    if (!lectura) return json(res, 405, { error: 'Método no permitido.' });
    if (ruta.startsWith('/medios/')) return servirArchivo(req, res, MEDIOS, ruta.slice(8), { cache: 'private, max-age=3600' });
    return servirArchivo(req, res, WEB, ruta === '/' ? 'index.html' : ruta.slice(1), ruta.startsWith('/_next/static/') ? { cache: 'public, max-age=31536000, immutable' } : {});
  } catch (e) {
    const codigo = e.codigo && e.codigo >= 400 && e.codigo < 600 ? e.codigo : 500;
    if (codigo === 500) console.error(e);
    if (!req.complete) req.resume(); // termina de recibir lo que venía: si no, el navegador muestra "error de red" en vez del motivo
    if (res.headersSent) return res.end();
    json(res, codigo, { error: codigo === 500 && !e.codigo ? 'Algo falló dentro del panel. El detalle quedó en la ventana negra.' : e.message, problemas: e.problemas });
  }
});

const abrirNavegador = () => { if (process.argv.includes('--abrir')) spawn(process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open', [`http://localhost:${PUERTO}`], { detached: true, stdio: 'ignore' }).unref(); };
servidor.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { console.log(`El panel ya estaba abierto en http://localhost:${PUERTO}`); abrirNavegador(); setTimeout(() => process.exit(0), 600); return; }
  throw e;
});
servidor.listen(PUERTO, '127.0.0.1', () => {
  sembrar(); if (!process.env.EQUIPO_QUIETO) { arrancar(); completarPortadas().catch(() => {}); retomar(); }
  console.log(`\n  Mi equipo está abierto en http://localhost:${PUERTO}\n  Deja esta ventana abierta mientras lo uses. Para cerrarlo: Ctrl + C.\n`);
  abrirNavegador();
});
