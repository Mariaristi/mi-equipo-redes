// Cada archivo de pruebas trabaja en su propia carpeta desechable. Se importa antes que cualquier cosa de server/.
import fs from 'node:fs';
import path from 'node:path';

export const DATOS = fs.mkdtempSync(path.join(import.meta.dirname, '.tmp-'));
fs.mkdirSync(path.join(DATOS, 'medios'), { recursive: true });
Object.assign(process.env, { EQUIPO_DATOS: DATOS, EQUIPO_ENV: path.join(DATOS, '.env'), EQUIPO_PRUEBA: '1', EQUIPO_QUIETO: '1' });

export const llaves = (o) => fs.writeFileSync(process.env.EQUIPO_ENV, Object.entries(o).map(([k, v]) => `${k}=${v}\n`).join(''));
export async function limpiar() {
  const { db } = await import('../server/db.mjs'); db.close();
  fs.rmSync(DATOS, { recursive: true, force: true, maxRetries: 8, retryDelay: 120 });
}
