// Convierte pagina/ (React) en archivos sueltos que el panel puede servir.
//   npm run armar            -> panel/     tu panel, con tus datos
//   npm run armar:prueba     -> tests/.panel-prueba/   para probar un cambio sin tocar tu panel
//   npm run armar:vitrina    -> vitrina/   el mismo panel sin servidor, en cero o con datos de ejemplo, para mostrar en internet
// El panel no acepta código escrito dentro del HTML (así nadie puede inyectar nada): cada trozo se saca a su propio archivo.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(import.meta.dirname, '..'); const PAGINA = path.join(RAIZ, 'pagina'); const vitrina = process.argv.includes('--vitrina'); const prueba = process.argv.includes('--prueba');
const SALIDA = path.join(PAGINA, 'out'); const DESTINO = path.join(RAIZ, vitrina ? 'vitrina' : prueba ? path.join('tests', '.panel-prueba') : 'panel');

if (!fs.existsSync(path.join(PAGINA, 'node_modules'))) { console.error('Falta instalar las piezas: corre "npm install" dentro de pagina/.'); process.exit(1); }
fs.rmSync(SALIDA, { recursive: true, force: true });
const r = spawnSync(process.execPath, [path.join(PAGINA, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], { cwd: PAGINA, stdio: 'inherit', env: { ...process.env, NEXT_PUBLIC_MUESTRA: vitrina ? '1' : '', NEXT_TELEMETRY_DISABLED: '1' } });
if (r.status !== 0) process.exit(r.status || 1);

const sueltos = path.join(SALIDA, '_next', 'static', 'sueltos'); fs.mkdirSync(sueltos, { recursive: true });
const html = fs.readdirSync(SALIDA, { recursive: true }).map(String).filter((f) => f.endsWith('.html'));
for (const f of html) {
  const archivo = path.join(SALIDA, f); let t = fs.readFileSync(archivo, 'utf8');
  t = t.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g, (todo, atributos, codigo) => {
    if (/type="application\/(ld\+)?json"/.test(atributos) || !codigo.trim()) return todo;
    const nombre = `${crypto.createHash('sha256').update(codigo).digest('hex').slice(0, 16)}.js`; fs.writeFileSync(path.join(sueltos, nombre), codigo);
    return `<script${atributos} src="/_next/static/sueltos/${nombre}"></script>`;
  });
  fs.writeFileSync(archivo, t);
}
// Solo lo que hace falta para abrirlo: fuera los .txt de navegación y las páginas de error que no se usan.
for (const f of fs.readdirSync(SALIDA)) if (/\.txt$/.test(f) && f !== 'robots.txt') fs.rmSync(path.join(SALIDA, f));

// Se arma aparte y se cambia de un solo golpe, para no dejar el panel a medias.
const nueva = `${DESTINO}.nueva`; const vieja = `${DESTINO}.vieja`; for (const x of [nueva, vieja]) fs.rmSync(x, { recursive: true, force: true });
// Windows a veces tiene un archivo abierto un instante (el antivirus, el panel sirviéndolo): se espera y se vuelve a intentar.
const mover = (de, a) => { for (let i = 1; ; i++) try { return fs.renameSync(de, a); } catch (e) { if (i >= 25 || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); } };
fs.cpSync(SALIDA, nueva, { recursive: true }); if (fs.existsSync(DESTINO)) mover(DESTINO, vieja);
try { mover(nueva, DESTINO); } catch (e) { if (!fs.existsSync(DESTINO) && fs.existsSync(vieja)) mover(vieja, DESTINO); throw e; }
fs.rmSync(vieja, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
const peso = fs.readdirSync(DESTINO, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).reduce((a, x) => a + fs.statSync(path.join(x.parentPath, x.name)).size, 0);
if (!vitrina && !prueba) fs.rmSync(path.join(RAIZ, 'tests', '.panel-prueba'), { recursive: true, force: true }); // lo probado ya quedó en tu panel
console.log(`\n  Listo: ${path.relative(RAIZ, DESTINO)}/ (${(peso / 1e6).toFixed(1)} MB)\n`);
