// Estadísticas: se guardan en tu computador y se leen sin inventar. Con pocos videos, el panel lo dice.
import { ahora, correr, todos } from './db.mjs';
import { ErrorPedido } from './nucleo.mjs';

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Math.max(0, Math.round(Number(v) * 10) / 10));
const dia = (d = new Date()) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

export function guardarMetrica(m) {
  if (!['instagram', 'tiktok', 'linkedin'].includes(m.red)) throw new ErrorPedido('La red debe ser instagram, tiktok o linkedin.');
  const externo = String(m.externo_id || `manual-${m.url || m.titulo}`).slice(0, 300);
  if (!m.titulo && !m.url) throw new ErrorPedido('Escribe al menos el título del video.');
  if (m.url && !/^https:\/\//.test(m.url)) throw new ErrorPedido('Pega el enlace completo, con https://');
  const c = ['vistas', 'alcance', 'me_gusta', 'comentarios', 'compartidos', 'guardados', 'seg_vistos', 'duracion'];
  const v = Object.fromEntries(c.map((k) => [k, num(m[k])]));
  const publicado = m.publicado ? new Date(m.publicado) : new Date();
  if (Number.isNaN(publicado.getTime())) throw new ErrorPedido('Esa fecha no se entiende.');
  correr(`INSERT INTO metricas (red, externo_id, titulo, url, portada, publicado, duracion, vistas, alcance, me_gusta, comentarios, compartidos, guardados, seg_vistos, origen, actualizado)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (red, externo_id) DO UPDATE SET titulo = COALESCE(NULLIF(excluded.titulo,''), titulo), url = COALESCE(NULLIF(excluded.url,''), url),
    portada = COALESCE(NULLIF(excluded.portada,''), portada), duracion = COALESCE(excluded.duracion, duracion), ${c.filter((k) => k !== 'duracion').map((k) => `${k} = COALESCE(excluded.${k}, ${k})`).join(', ')}, origen = excluded.origen, actualizado = excluded.actualizado`,
  m.red, externo, String(m.titulo || '').slice(0, 200), m.url || '', m.portada || '', publicado.toISOString(), v.duracion, v.vistas, v.alcance, v.me_gusta, v.comentarios, v.compartidos, v.guardados, v.seg_vistos, m.origen || 'a mano', ahora());
  correr('INSERT INTO metricas_dia (red, externo_id, dia, vistas, me_gusta, comentarios) VALUES (?,?,?,?,?,?) ON CONFLICT (red, externo_id, dia) DO UPDATE SET vistas = excluded.vistas, me_gusta = excluded.me_gusta, comentarios = excluded.comentarios', m.red, externo, dia(), v.vistas, v.me_gusta, v.comentarios);
}
export const guardarSeguidores = (red, total) => correr('INSERT INTO seguidores_dia (red, dia, seguidores) VALUES (?,?,?) ON CONFLICT (red, dia) DO UPDATE SET seguidores = excluded.seguidores', red, dia(), total);

export const veces = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('es-CO');
export const mediana = (xs) => { const s = xs.filter((x) => x != null).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const TRAMOS = [[0, 15, 'Hasta 15 s'], [15, 30, '16 a 30 s'], [30, 60, '31 a 60 s'], [60, 1e9, 'Más de 1 min']];

const suma = (v, k) => (v.some((x) => x[k] != null) ? v.reduce((a, x) => a + (x[k] || 0), 0) : null);
const sumar = (v) => Object.fromEntries(['vistas', 'me_gusta', 'comentarios', 'compartidos', 'guardados'].map((k) => [k, suma(v, k)]));
// El mismo tiempo justo antes, para saber si vas subiendo. Con muy pocos videos en ese tiempo la comparación no dice nada.
function periodoAnterior(red, dias, ahora) {
  if (!dias) return null; const [a, b] = [2 * dias, dias].map((n) => new Date(Date.now() - n * 864e5).toISOString());
  const v = todos(`SELECT * FROM metricas WHERE publicado >= ? AND publicado < ? ${red ? 'AND red = ?' : ''}`, ...(red ? [a, b, red] : [a, b])); const con = v.filter((x) => x.vistas != null);
  return con.length >= 3 && con.length * 4 >= ahora ? { n: con.length, tipica: mediana(con.map((x) => x.vistas)), totales: sumar(v) } : null;
}
// Qué tipo de video es cada uno: sale del guion con el que se hizo, por la publicación o por el título.
function formatosDe(videos) {
  const guiones = todos("SELECT id, titulo, formato FROM guiones WHERE formato <> ''"); const piezas = todos("SELECT externo_id, guion_id FROM piezas WHERE externo_id <> '' AND guion_id IS NOT NULL");
  const de = (v) => { const p = piezas.find((x) => x.externo_id === v.externo_id); return guiones.find((g) => (p ? g.id === p.guion_id : g.titulo.trim().toLowerCase() === (v.titulo || '').trim().toLowerCase()))?.formato; };
  const g = {}; for (const v of videos) { const f = de(v); if (f) (g[f] ??= []).push(v); }
  return Object.entries(g).map(([nombre, xs]) => ({ nombre, n: xs.length, vistas: mediana(xs.map((x) => x.vistas)), mejor: xs.reduce((a, b) => (b.vistas > a.vistas ? b : a)).id })).sort((a, b) => b.vistas - a.vistas).slice(0, 6);
}

export function resumen({ red = '', dias = 90 } = {}) {
  const desde = dias ? new Date(Date.now() - dias * 864e5).toISOString() : '0';
  const v = todos(`SELECT * FROM metricas WHERE publicado >= ? ${red ? 'AND red = ?' : ''} ORDER BY publicado`, ...(red ? [desde, red] : [desde]));
  const conVistas = v.filter((x) => x.vistas != null);
  const tipica = mediana(conVistas.map((x) => x.vistas));
  const interaccion = (x) => (x.vistas ? ((x.me_gusta || 0) + (x.comentarios || 0) + (x.compartidos || 0) + (x.guardados || 0)) / x.vistas : null);
  const ranking = conVistas.map((x) => ({ ...x, veces: tipica ? x.vistas / tipica : null, interaccion: interaccion(x), retencion: x.duracion && x.seg_vistos ? Math.min(1.5, x.seg_vistos / x.duracion) : null })).sort((a, b) => b.vistas - a.vistas);
  const duraciones = TRAMOS.map(([a, b, nombre]) => { const g = conVistas.filter((x) => x.duracion > a && x.duracion <= b); return { nombre, n: g.length, vistas: mediana(g.map((x) => x.vistas)) }; }).filter((g) => g.n);
  const horas = {};
  for (const x of conVistas) { const d = new Date(x.publicado); const k = `${(d.getDay() + 6) % 7}-${Math.floor(d.getHours() / 4)}`; (horas[k] ??= []).push(x.vistas); }
  const mapa = Object.entries(horas).map(([k, xs]) => { const [d, h] = k.split('-').map(Number); return { dia: d, franja: h, n: xs.length, vistas: mediana(xs) }; });
  const seguidores = todos(`SELECT * FROM seguidores_dia ${red ? 'WHERE red = ?' : ''} ORDER BY dia`, ...(red ? [red] : []));
  return { n: conVistas.length, tipica, totales: sumar(v), antes: periodoAnterior(red, dias, conVistas.length), videos: v, ranking, duraciones, formatos: formatosDe(conVistas), mapa, seguidores, lecturas: lecturas({ n: conVistas.length, tipica, ranking, duraciones, mapa }) };
}

// Conclusiones en palabras, cada una con el tamaño de su muestra. Con menos de 5 videos no hay conclusiones.
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const FRANJAS = ['de madrugada', 'temprano (4 a 8)', 'en la mañana (8 a 12)', 'al mediodía (12 a 16)', 'en la tarde (16 a 20)', 'en la noche (20 a 24)'];
function lecturas({ n, tipica, ranking, duraciones, mapa }) {
  if (n < 5) return [{ firme: false, texto: n ? `Llevas ${n} ${n === 1 ? 'video medido' : 'videos medidos'}. Con 5 empiezo a comparar; antes sería adivinar.` : 'Todavía no hay videos medidos.' }];
  const x = []; const f = (k) => Math.round(k).toLocaleString('es-CO');
  const top = ranking[0];
  if (top.veces >= 1.5) x.push({ firme: true, texto: `"${top.titulo}" hizo ${veces(top.veces)} veces lo normal (${f(top.vistas)} vistas frente a ${f(tipica)}). Vale la pena una segunda parte.`, video: top.id });
  const d = duraciones.filter((k) => k.n >= 2).sort((a, b) => b.vistas - a.vistas);
  if (d.length > 1 && d[0].vistas > d.at(-1).vistas * 1.3) x.push({ firme: d[0].n >= 4 && d.at(-1).n >= 4, texto: `Por duración te va mejor con ${d[0].nombre.toLowerCase()}: ${f(d[0].vistas)} vistas típicas, frente a ${f(d.at(-1).vistas)} con ${d.at(-1).nombre.toLowerCase()} (${d[0].n} y ${d.at(-1).n} videos).` });
  const h = mapa.filter((k) => k.n >= 2).sort((a, b) => b.vistas - a.vistas)[0];
  if (h && h.vistas > tipica * 1.2) x.push({ firme: h.n >= 4, texto: `Mejor momento hasta ahora: ${DIAS[h.dia]} ${FRANJAS[h.franja]}, con ${f(h.vistas)} vistas típicas en ${h.n} videos.` });
  const conRet = ranking.filter((k) => k.retencion != null);
  if (conRet.length >= 4) { const m = mediana(conRet.map((k) => k.retencion)); x.push({ firme: conRet.length >= 8, texto: `En un video normal tuyo, la gente ve el ${Math.round(m * 100)} %.${m < 0.5 ? ' Más de la mitad se va antes del final: recorta la entrada.' : ''}` }); }
  const g = ranking.filter((k) => k.guardados != null && k.vistas > 50).sort((a, b) => b.guardados / b.vistas - a.guardados / a.vistas)[0];
  if (g && g.guardados > 2) x.push({ firme: false, texto: `Lo que más guardan: "${g.titulo}" (${(100 * g.guardados / g.vistas).toFixed(1).replace('.', ',')} de cada 100 vistas).`, video: g.id });
  return x;
}
