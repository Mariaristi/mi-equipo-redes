// Rutas, puerto y llaves. Las llaves viven solo en .env y nunca se devuelven al navegador.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : undefined; };

export const DATOS = path.resolve(arg('datos') || process.env.EQUIPO_DATOS || path.join(RAIZ, 'datos'));
export const MEDIOS = path.join(DATOS, 'medios');
export const PUERTO = Number(arg('puerto') || process.env.EQUIPO_PUERTO || 4545);
export const ES_PRUEBA = process.env.EQUIPO_PRUEBA === '1';
// Dos paneles abiertos no se confunden: cada uno solo atiende a quien trabaja con su misma carpeta de datos.
export const CASA = crypto.createHash('sha1').update(DATOS.toLowerCase()).digest('hex').slice(0, 12);
fs.mkdirSync(MEDIOS, { recursive: true });

const ARCHIVO_ENV = process.env.EQUIPO_ENV || path.join(RAIZ, '.env');

export const LLAVES = [
  'BUFFER_API_KEY', 'INSTAGRAM_TOKEN', 'INSTAGRAM_VENCE',
  'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET', 'LINKEDIN_TOKEN', 'LINKEDIN_PERSONA', 'LINKEDIN_VENCE',
  'PERPLEXITY_API_KEY', 'CLAUDE_BIN',
];
// Las que la persona puede pegar en el panel; el resto las escribe el propio panel.
export const LLAVES_EDITABLES = ['BUFFER_API_KEY', 'INSTAGRAM_TOKEN', 'LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET', 'PERPLEXITY_API_KEY'];

let cache = { sello: -1, valores: {} };
function leer() {
  let sello = '';
  try { const x = fs.statSync(ARCHIVO_ENV); sello = `${x.mtimeMs}-${x.size}`; } catch { return {}; }
  if (sello !== cache.sello) {
    const valores = {};
    for (const linea of fs.readFileSync(ARCHIVO_ENV, 'utf8').split(/\r?\n/)) {
      const m = linea.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
      if (m && LLAVES.includes(m[1])) valores[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
    }
    cache = { sello, valores };
  }
  return cache.valores;
}

export const llave = (nombre) => leer()[nombre] || '';

export function guardarLlaves(cambios) {
  let texto = '';
  try { texto = fs.readFileSync(ARCHIVO_ENV, 'utf8'); } catch { /* primera vez */ }
  for (const [nombre, valor] of Object.entries(cambios)) {
    if (!LLAVES.includes(nombre)) throw new Error(`Llave desconocida: ${nombre}`);
    const limpio = String(valor ?? '').trim();
    if (/[\r\n]/.test(limpio)) throw new Error('La llave no puede tener saltos de línea.');
    const linea = `${nombre}=${limpio}`;
    const patron = new RegExp(`^\\s*${nombre}\\s*=.*$`, 'm');
    texto = patron.test(texto) ? texto.replace(patron, () => linea) : texto + (texto && !texto.endsWith('\n') ? '\n' : '') + linea + '\n';
  }
  fs.writeFileSync(ARCHIVO_ENV, texto, { mode: 0o600 });
  cache.sello = -1;
}

// Direcciones de los servicios. Solo cambian en el entorno de pruebas.
export const SERVICIOS = {
  buffer: process.env.BUFFER_API || 'https://api.buffer.com',
  bufferSubidas: process.env.BUFFER_SUBIDAS || 'https://uploads.buffer.com',
  instagram: process.env.INSTAGRAM_API || 'https://graph.instagram.com',
  facebook: process.env.FACEBOOK_API || 'https://graph.facebook.com',
  linkedin: process.env.LINKEDIN_API || 'https://api.linkedin.com',
  linkedinOauth: process.env.LINKEDIN_OAUTH || 'https://www.linkedin.com',
  perplexity: process.env.PERPLEXITY_API || 'https://api.perplexity.ai',
};
