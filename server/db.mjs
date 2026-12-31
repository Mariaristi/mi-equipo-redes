// Una sola base de datos local (SQLite). La comparten el panel y el servidor MCP.
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATOS } from './config.mjs';

export const db = new DatabaseSync(path.join(DATOS, 'equipo.db'));
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 4000;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS cerebro (
  seccion TEXT PRIMARY KEY, titulo TEXT NOT NULL, contenido TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'por_confirmar', origen TEXT DEFAULT '', orden INTEGER DEFAULT 0, actualizado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cerebro_cambios (
  id INTEGER PRIMARY KEY, seccion TEXT NOT NULL, antes TEXT, despues TEXT, motivo TEXT, autor TEXT, creado TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS radar (
  id INTEGER PRIMARY KEY, clave TEXT UNIQUE NOT NULL, titulo TEXT NOT NULL, url TEXT NOT NULL, fuente TEXT, tema TEXT,
  resumen TEXT DEFAULT '', publicado TEXT, visto TEXT NOT NULL, puntaje INTEGER DEFAULT 0, motivo TEXT DEFAULT '',
  medios INTEGER DEFAULT 1, estado TEXT NOT NULL DEFAULT 'nuevo');
CREATE INDEX IF NOT EXISTS radar_orden ON radar (estado, puntaje DESC);

CREATE TABLE IF NOT EXISTS referencias (
  id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, autor TEXT DEFAULT '', red TEXT DEFAULT '', url TEXT DEFAULT '',
  archivo TEXT DEFAULT '', portada TEXT DEFAULT '', hoja TEXT DEFAULT '', duracion REAL, cortes TEXT DEFAULT '[]',
  desglose TEXT DEFAULT '[]', leccion TEXT DEFAULT '', transcripcion TEXT DEFAULT '', datos TEXT DEFAULT '{}',
  estado TEXT NOT NULL DEFAULT 'lista', publicado TEXT, creado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS cuentas (
  id INTEGER PRIMARY KEY, usuario TEXT NOT NULL, red TEXT NOT NULL, motivo TEXT DEFAULT '', datos TEXT DEFAULT '{}',
  revisado TEXT, creado TEXT NOT NULL, UNIQUE (usuario, red));

CREATE TABLE IF NOT EXISTS guiones (
  id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, formato TEXT DEFAULT '', porque TEXT DEFAULT '', duracion INTEGER,
  estado TEXT NOT NULL DEFAULT 'listo', gancho INTEGER DEFAULT 0, ganchos TEXT DEFAULT '[]', tomas TEXT DEFAULT '[]',
  descripcion TEXT DEFAULT '', redes TEXT DEFAULT '["tiktok","instagram"]', fecha TEXT, fuentes TEXT DEFAULT '[]',
  avisos TEXT DEFAULT '[]', video TEXT DEFAULT '', revision TEXT DEFAULT '{}', autor TEXT DEFAULT '',
  creado TEXT NOT NULL, actualizado TEXT NOT NULL);

CREATE TABLE IF NOT EXISTS piezas (
  id INTEGER PRIMARY KEY, tipo TEXT NOT NULL, red TEXT NOT NULL, titulo TEXT DEFAULT '', texto TEXT DEFAULT '',
  medio TEXT DEFAULT '', enlace TEXT DEFAULT '', diseno TEXT DEFAULT '{}', guion_id INTEGER REFERENCES guiones(id) ON DELETE SET NULL,
  estado TEXT NOT NULL DEFAULT 'por_aprobar', envio TEXT NOT NULL DEFAULT 'automatico', fecha TEXT, sale_solo TEXT, frenada INTEGER NOT NULL DEFAULT 0,
  via TEXT DEFAULT '', externo_id TEXT DEFAULT '', externo_url TEXT DEFAULT '', error TEXT DEFAULT '', autor TEXT DEFAULT '',
  creado TEXT NOT NULL, actualizado TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS piezas_estado ON piezas (estado, fecha);

CREATE TABLE IF NOT EXISTS carruseles (
  id INTEGER PRIMARY KEY, guion_id INTEGER REFERENCES guiones(id) ON DELETE SET NULL, titulo TEXT NOT NULL, laminas TEXT NOT NULL DEFAULT '[]',
  estilo TEXT NOT NULL DEFAULT 'petalo', texto TEXT DEFAULT '', medios TEXT NOT NULL DEFAULT '[]', estado TEXT NOT NULL DEFAULT 'borrador',
  autor TEXT DEFAULT '', creado TEXT NOT NULL, actualizado TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS clips (
  id INTEGER PRIMARY KEY, archivo TEXT UNIQUE NOT NULL, nombre TEXT NOT NULL, carpeta TEXT NOT NULL, sugerida TEXT NOT NULL DEFAULT '',
  duracion REAL, ancho INTEGER, alto INTEGER, portada TEXT DEFAULT '', guion_id INTEGER REFERENCES guiones(id) ON DELETE SET NULL,
  notas TEXT DEFAULT '', creado TEXT NOT NULL);

-- Una edición: tus clips, el corte que arma Claude y lo que cambia en cada red.
CREATE TABLE IF NOT EXISTS ediciones (
  id INTEGER PRIMARY KEY, titulo TEXT NOT NULL, guion_id INTEGER REFERENCES guiones(id) ON DELETE SET NULL, pedido TEXT DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'juntando', clips_ids TEXT NOT NULL DEFAULT '[]', plan TEXT NOT NULL, versiones TEXT NOT NULL, apuntes TEXT NOT NULL DEFAULT '[]',
  salidas TEXT NOT NULL DEFAULT '{}', vueltas TEXT NOT NULL DEFAULT '[]', avance TEXT DEFAULT '', error TEXT DEFAULT '', rev INTEGER NOT NULL DEFAULT 1, pulso INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL, actualizado TEXT NOT NULL);
-- Cada cosa que Claude hace en una edición, para verla en vivo y poder repasarla después.
CREATE TABLE IF NOT EXISTS edicion_pasos (
  id INTEGER PRIMARY KEY, edicion_id INTEGER NOT NULL REFERENCES ediciones(id) ON DELETE CASCADE, quien TEXT NOT NULL, herramienta TEXT DEFAULT '', texto TEXT NOT NULL,
  datos TEXT DEFAULT '{}', estado TEXT NOT NULL DEFAULT 'hecho', creado TEXT NOT NULL, cerrado TEXT);
CREATE INDEX IF NOT EXISTS pasos_edicion ON edicion_pasos (edicion_id, id);

CREATE TABLE IF NOT EXISTS comentarios (
  id INTEGER PRIMARY KEY, red TEXT NOT NULL, externo_id TEXT NOT NULL, via TEXT NOT NULL DEFAULT 'pegado', video TEXT DEFAULT '',
  autor TEXT DEFAULT '', texto TEXT NOT NULL, url TEXT DEFAULT '', publicado TEXT, respuesta TEXT DEFAULT '',
  mia INTEGER NOT NULL DEFAULT 0, estado TEXT NOT NULL DEFAULT 'nuevo', sale_solo TEXT, frenada INTEGER NOT NULL DEFAULT 0, error TEXT DEFAULT '', creado TEXT NOT NULL, actualizado TEXT NOT NULL,
  UNIQUE (red, externo_id));

CREATE TABLE IF NOT EXISTS metricas (
  id INTEGER PRIMARY KEY, red TEXT NOT NULL, externo_id TEXT NOT NULL, titulo TEXT DEFAULT '', url TEXT DEFAULT '', portada TEXT DEFAULT '',
  publicado TEXT, duracion REAL, vistas INTEGER, alcance INTEGER, me_gusta INTEGER, comentarios INTEGER, compartidos INTEGER,
  guardados INTEGER, seg_vistos REAL, origen TEXT NOT NULL, actualizado TEXT NOT NULL, UNIQUE (red, externo_id));
CREATE TABLE IF NOT EXISTS metricas_dia (
  red TEXT NOT NULL, externo_id TEXT NOT NULL, dia TEXT NOT NULL, vistas INTEGER, me_gusta INTEGER, comentarios INTEGER,
  PRIMARY KEY (red, externo_id, dia));
CREATE TABLE IF NOT EXISTS seguidores_dia (red TEXT NOT NULL, dia TEXT NOT NULL, seguidores INTEGER NOT NULL, PRIMARY KEY (red, dia));

CREATE TABLE IF NOT EXISTS encargos (
  id INTEGER PRIMARY KEY, tipo TEXT NOT NULL, agente TEXT NOT NULL, titulo TEXT NOT NULL, pedido TEXT NOT NULL DEFAULT '',
  datos TEXT DEFAULT '{}', estado TEXT NOT NULL DEFAULT 'pendiente', resultado TEXT DEFAULT '', enlace TEXT DEFAULT '',
  origen TEXT DEFAULT 'panel', creado TEXT NOT NULL, tomado TEXT, cerrado TEXT);

CREATE TABLE IF NOT EXISTS notificaciones (
  id INTEGER PRIMARY KEY, clave TEXT UNIQUE, tipo TEXT NOT NULL, agente TEXT DEFAULT '', titulo TEXT NOT NULL, detalle TEXT DEFAULT '',
  enlace TEXT DEFAULT '', leida INTEGER NOT NULL DEFAULT 0, creado TEXT NOT NULL);
`);

// Columnas que llegaron después. Se agregan una vez y no tocan lo que ya tenías guardado.
for (const [tabla, columna, tipo] of [['guiones', 'portada', "TEXT DEFAULT ''"], ['clips', 'analisis', "TEXT DEFAULT ''"], ['clips', 'etiqueta', "TEXT DEFAULT ''"]]) {
  const esta = () => db.prepare(`PRAGMA table_info(${tabla})`).all().some((c) => c.name === columna);
  if (!esta()) try { db.exec(`ALTER TABLE ${tabla} ADD COLUMN ${columna} ${tipo}`); } catch (e) { if (!esta()) throw e; } // el panel y un chat pueden abrir a la vez
}

const COLUMNAS_JSON = new Set(['cortes', 'desglose', 'datos', 'ganchos', 'tomas', 'redes', 'fuentes', 'avisos', 'revision', 'diseno', 'laminas', 'medios', 'analisis', 'clips_ids', 'plan', 'versiones', 'apuntes', 'salidas', 'vueltas']);
const abrir = (fila) => {
  if (!fila) return null;
  const o = { ...fila };
  for (const k of Object.keys(o)) if (COLUMNAS_JSON.has(k) && typeof o[k] === 'string') { try { o[k] = JSON.parse(o[k]); } catch { /* se deja como texto */ } }
  return o;
};
const cerrar = (v) => (v === undefined ? null : v !== null && typeof v === 'object' ? JSON.stringify(v) : typeof v === 'boolean' ? Number(v) : v);

export const todos = (sql, ...p) => db.prepare(sql).all(...p.map(cerrar)).map(abrir);
export const uno = (sql, ...p) => abrir(db.prepare(sql).get(...p.map(cerrar)));
export const correr = (sql, ...p) => db.prepare(sql).run(...p.map(cerrar));

export function insertar(tabla, datos) {
  const k = Object.keys(datos);
  const r = correr(`INSERT INTO ${tabla} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`, ...k.map((c) => datos[c]));
  return Number(r.lastInsertRowid);
}
export function actualizar(tabla, id, datos) {
  const k = Object.keys(datos).filter((c) => datos[c] !== undefined);
  if (!k.length) return;
  correr(`UPDATE ${tabla} SET ${k.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`, ...k.map((c) => datos[c]), id);
}
export const porId = (tabla, id) => uno(`SELECT * FROM ${tabla} WHERE id = ?`, Number(id));

export function transaccion(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

export const ahora = () => new Date().toISOString();
export function ajuste(clave, defecto) {
  const f = db.prepare('SELECT valor FROM ajustes WHERE clave = ?').get(clave);
  return f ? JSON.parse(f.valor) : defecto;
}
export const guardarAjuste = (clave, valor) =>
  db.prepare('INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor').run(clave, JSON.stringify(valor));
