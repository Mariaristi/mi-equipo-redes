// Entorno de pruebas: el mismo panel con datos de mentira y redes simuladas. No toca tu base ni tus cuentas.
//   node tests/entorno.mjs            → todo conectado (simulado) y con datos inventados
//   node tests/entorno.mjs --vacio    → como se ve la primera vez que lo abres
//   node tests/entorno.mjs --peor     → textos larguísimos, números enormes y listas llenas
import fs from 'node:fs';
import path from 'node:path';
const vacio = process.argv.includes('--vacio'); const peor = process.argv.includes('--peor'); const escena = vacio ? 'vacio' : peor ? 'peor' : 'lleno';
const DATOS = path.join(import.meta.dirname, '.datos-prueba', escena); fs.rmSync(DATOS, { recursive: true, force: true }); fs.mkdirSync(path.join(DATOS, 'medios'), { recursive: true });
const reales = path.join(import.meta.dirname, '..', 'datos', 'medios'); if (fs.existsSync(reales)) for (const f of fs.readdirSync(reales)) if (f.startsWith('ref-')) fs.copyFileSync(path.join(reales, f), path.join(DATOS, 'medios', f));
const propio = path.join(import.meta.dirname, '..', 'datos', 'contenido-inicial.mjs'); if (fs.existsSync(propio)) fs.copyFileSync(propio, path.join(DATOS, 'contenido-inicial.mjs')); // sin él, sale el ejemplo
Object.assign(process.env, { EQUIPO_DATOS: DATOS, EQUIPO_PUERTO: process.env.EQUIPO_PUERTO || (vacio ? '4547' : peor ? '4548' : '4546'), EQUIPO_PRUEBA: '1', EQUIPO_ENV: path.join(DATOS, '.env') });
const deprueba = path.join(import.meta.dirname, '.panel-prueba'); if (fs.existsSync(path.join(deprueba, 'index.html'))) process.env.EQUIPO_PANEL = deprueba; // lo último de "npm run armar:prueba"
const { abrirSimulados, simulado } = await import('./simulados.mjs'); await abrirSimulados(); simulado.tarda = 15e3; // "Publicar ya" se demora un poco, como en la vida real
if (!vacio) fs.writeFileSync(process.env.EQUIPO_ENV, `BUFFER_API_KEY=llave-de-prueba\nINSTAGRAM_TOKEN=EAAprueba\nINSTAGRAM_VENCE=${new Date(Date.now() + 40 * 864e5).toISOString()}\n`);
await import('../server/index.mjs');
if (!vacio) { const { ajuste } = await import('../server/db.mjs'); while (!ajuste('sembrado', false)) await new Promise((ok) => setTimeout(ok, 20)); (await import('./demo.mjs')).llenar({ peor }); }
