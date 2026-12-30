// Radar: lee fuentes públicas gratuitas (RSS y APIs abiertas), agrupa la misma historia contada por varios medios y la puntúa.
import { ahora, ajuste, correr, guardarAjuste, todos, transaccion } from './db.mjs';
import { llave } from './config.mjs';
import * as perplexity from './conectores/perplexity.mjs';
import { avisarCambio, notificar } from './nucleo.mjs';

export const BUSQUEDAS = [
  { tema: 'Claude', busca: 'Claude Anthropic', palabras: ['claude', 'anthropic'] },
  { tema: 'Agentes y automatización', busca: 'agentes de IA', palabras: ['agente', 'agentes', 'automatiz', 'n8n', 'zapier', 'make.com', 'mcp', 'workflow', 'agent'] },
  { tema: 'Redes sociales', busca: 'Instagram nueva función creadores', palabras: ['instagram', 'reels', 'tiktok', 'creador', 'creadores', 'linkedin', 'youtube', 'capcut', 'edits'] },
  { tema: 'Redes sociales', busca: 'TikTok nueva función creadores', palabras: [] },
  { tema: 'Herramientas de IA', busca: 'ChatGPT Gemini nueva función', palabras: ['chatgpt', 'openai', 'gemini', 'copilot', 'notebooklm', 'perplexity', 'midjourney', 'sora', 'veo', 'heygen', 'elevenlabs', 'canva', 'figma'] },
];
export const busquedas = () => ajuste('radar_busquedas', BUSQUEDAS);

const FUENTES = [
  { nombre: 'OpenAI', url: 'https://openai.com/news/rss.xml', oficial: true },
  { nombre: 'Google AI', url: 'https://blog.google/technology/ai/rss/', oficial: true },
  { nombre: 'n8n', url: 'https://blog.n8n.io/rss/', oficial: true },
  { nombre: 'Zapier', url: 'https://zapier.com/blog/feeds/latest/', oficial: false },
  { nombre: 'Hugging Face', url: 'https://huggingface.co/blog/feed.xml', oficial: true },
  { nombre: 'Product Hunt', url: 'https://www.producthunt.com/feed', oficial: false },
  { nombre: 'TechCrunch', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', oficial: false },
  { nombre: 'Xataka', url: 'https://www.xataka.com/feedburner.xml', oficial: false },
  { nombre: 'wwwhatsnew', url: 'https://wwwhatsnew.com/feed/', oficial: false },
];

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ntilde: 'ñ', iacute: 'í', aacute: 'á', eacute: 'é', oacute: 'ó', uacute: 'ú' };
const limpiar = (s = '') => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function leerFeed(xml) {
  const bloques = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/g) || [];
  return bloques.map((b) => {
    const g = (t) => (b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')) || [])[1];
    const enlace = limpiar(g('link')) || (b.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i) || b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '';
    const fecha = new Date(limpiar(g('pubDate') || g('published') || g('updated') || g('dc:date') || ''));
    return { titulo: limpiar(g('title')), url: limpiar(enlace), resumen: limpiar(g('description') || g('summary') || '').slice(0, 280), fuente: limpiar(g('source')), publicado: Number.isNaN(fecha.getTime()) ? null : fecha.toISOString() };
  }).filter((x) => x.titulo && /^https?:\/\//.test(x.url));
}

async function traer(url, espera = 9000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(espera), headers: { 'user-agent': 'Mozilla/5.0 (compatible; panel-local/1.0)', accept: '*/*' } });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.text();
}

const VACIAS = new Set('de la el los las un una unos unas y o en a al del con por para que se su sus es lo como mas ya no sin sobre tu te este esta estos estas the of to and in on for with is are your you how new nueva nuevo nuevas nuevos ia ai inteligencia artificial asi hay tras era pero cual cuando hasta desde entre todo todos todas cada muy ser son fue han has'.split(' '));
const planas = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((w) => w.length > 2 && !VACIAS.has(w) && !/^\d+$/.test(w));
// Raíz sencilla: "oculto", "oculta" y "ocultos" cuentan como la misma palabra.
const raiz = (w) => w.replace(/(es|s)$/, '').replace(/[aeo]$/, '').slice(0, 7);
const raices = (t) => new Set(planas(t).map(raiz));

// Puntaje de 0 a 100, con la razón escrita para que se pueda discutir.
// Titulares que prometen algo que se puede enseñar con la pantalla
export const SE_MUESTRA = /(^|[^\p{L}])(cómo (activar|usar|crear|hacer|configurar|instalar|editar|automatizar|traducir|limpiar|conectar)|paso a paso|tutorial|gratis|ya permite|ya puedes?|nueva función|nuevas funciones|trucos?|ahora disponibles?|ya (está|están) disponibles?|now available|how to)([^\p{L}]|$)/iu;
export function puntuar(h, momento = Date.now()) {
  const horas = h.publicado ? Math.max(0, (momento - new Date(h.publicado)) / 36e5) : 72;
  const frescura = Math.round(45 * Math.max(0, 1 - horas / 96));
  const eco = Math.min(28, Math.round(12 * Math.log2(h.medios)));
  const t = `${h.titulo} ${h.resumen}`.toLowerCase();
  const tema = busquedas().find((b) => b.palabras.some((p) => t.includes(p)));
  const util = SE_MUESTRA.test(h.titulo) ? 12 : 0; const nuevo = !util && /(^|[^\p{L}])(lanza[n]?|presenta[n]?|estrena[n]?|launch(es)?|introducing)([^\p{L}]|$)/iu.test(h.titulo) ? 5 : 0;
  const puntaje = Math.min(100, frescura + eco + (tema ? 18 : 0) + util + nuevo + (h.oficial ? 8 : 0));
  const cuando = !h.publicado ? 'sin fecha' : horas < 1 ? 'recién salida' : horas < 24 ? `de hace ${Math.round(horas)} h` : `de hace ${Math.round(horas / 24)} d`;
  const motivo = [cuando[0].toUpperCase() + cuando.slice(1), h.medios > 1 && `la cuentan ${h.medios} medios`, h.oficial && 'fuente oficial', util && 'se puede mostrar en pantalla', nuevo && 'es un lanzamiento'].filter(Boolean).join(' · ');
  return { puntaje, motivo, tema: tema?.tema || h.tema || 'Otras' };
}

// Junta la misma historia contada con titulares distintos. Dos titulares se unen si comparten al menos dos palabras raras
// (las de la búsqueda, como "Claude" o "agentes", no cuentan). El titular elegido es el que más se parece a los demás.
export function agrupar(items) {
  const comunes = new Set(busquedas().flatMap((b) => [...raices(b.busca)]));
  const xs = items.map((x) => ({ x, r: raices(x.titulo) })).filter((k) => k.r.size > 1);
  const veces = new Map(); for (const { r } of xs) for (const w of r) veces.set(w, (veces.get(w) || 0) + 1);
  const peso = (w) => (comunes.has(w) ? 0 : Math.log((xs.length + 1) / (veces.get(w) + 0.5)));
  const lazo = (p, q) => { let n = 0; let s = 0; for (const w of p) if (q.has(w) && !comunes.has(w)) { n++; s += peso(w); } return n >= 2 ? s : 0; };
  const minimo = 1.15 * Math.log(xs.length + 1);
  const padre = xs.map((_, i) => i); const jefe = (i) => { while (padre[i] !== i) i = padre[i]; return i; };
  const fuerza = xs.map(() => 0);
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++) {
    const iguales = xs[i].x.titulo === xs[j].x.titulo; const s = lazo(xs[i].r, xs[j].r);
    if (!iguales && s < minimo) continue;
    if (!iguales && Math.abs(new Date(xs[i].x.publicado || 0) - new Date(xs[j].x.publicado || 0)) > 4 * 864e5) continue;
    padre[jefe(j)] = jefe(i); fuerza[i] += s; fuerza[j] += s;
  }
  const grupos = new Map(); xs.forEach((k, i) => { const g = jefe(i); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push({ ...k, f: fuerza[i] }); });
  return [...grupos.values()].map((g) => {
    const cara = g.sort((p, q) => Number(q.x.oficial || 0) - Number(p.x.oficial || 0) || q.f - p.f || String(q.x.publicado || '').localeCompare(String(p.x.publicado || '')))[0];
    const publicado = g.map((k) => k.x.publicado).filter(Boolean).sort().at(-1) || null;
    return { ...cara.x, publicado, medios: new Set(g.map((k) => k.x.fuente)).size, clave: [...cara.r].sort().join('-').slice(0, 160), claves: g.map((k) => [...k.r].sort().join('-').slice(0, 160)) };
  });
}

let enCurso = null;
export function actualizarRadar() { enCurso ??= correrRadar().finally(() => { enCurso = null; }); return enCurso; }

const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'web'; } };
async function correrRadar() {
  const pedidos = [
    ...busquedas().map((b) => ({ nombre: `Google Noticias: ${b.busca}`, tema: b.tema, url: `https://news.google.com/rss/search?q=${encodeURIComponent(`${b.busca} when:4d`)}&hl=es-419&gl=CO&ceid=CO:es-419`, noticias: true })),
    ...FUENTES,
  ];
  const salud = [];
  const listas = await Promise.all(pedidos.map(async (p) => {
    try {
      const filas = leerFeed(await traer(p.url)).slice(0, p.noticias ? 18 : 12);
      salud.push({ fuente: p.nombre, ok: true, cuantas: filas.length });
      return filas.map((x) => {
        // Google Noticias pone "Título - Medio" en el título
        const original = x.fuente || p.nombre; const cola = ` - ${original}`;
        const medio = /^https?:/.test(original) ? dominio(original) : original;
        return { ...x, titulo: p.noticias && x.titulo.endsWith(cola) ? x.titulo.slice(0, -cola.length) : x.titulo, resumen: p.noticias ? '' : x.resumen, fuente: p.noticias ? medio : p.nombre, tema: p.tema, oficial: Boolean(p.oficial) };
      });
    } catch (e) { salud.push({ fuente: p.nombre, ok: false, error: e.name === 'TimeoutError' ? 'no respondió' : e.message }); return []; }
  }));
  const limite = Date.now() - 6 * 864e5;
  const frescas = listas.flat().filter((x) => !x.publicado || new Date(x.publicado) > limite);
  const cuantas = guardarHallazgos(agrupar(frescas));
  guardarAjuste('radar_estado', { ultima: ahora(), salud, nuevas: cuantas });
  avisarCambio();
  return { nuevas: cuantas, salud };
}

export function guardarHallazgos(historias) {
  let nuevas = 0;
  transaccion(() => {
    for (const h of historias) {
      const previa = (h.claves || []).filter((c) => c !== h.clave).map((c) => todos('SELECT * FROM radar WHERE clave = ?', c)[0]).filter(Boolean);
      const conocida = previa.find((v) => v.estado !== 'nuevo') || previa[0];
      if (conocida) h.clave = conocida.clave;
      for (const v of previa) if (v.clave !== h.clave && v.estado === 'nuevo') correr('DELETE FROM radar WHERE id = ?', v.id);
      const p = puntuar(h);
      const r = correr(`INSERT INTO radar (clave, titulo, url, fuente, tema, resumen, publicado, visto, puntaje, motivo, medios) VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT (clave) DO UPDATE SET medios = MAX(medios, excluded.medios), puntaje = excluded.puntaje, motivo = excluded.motivo WHERE radar.estado = 'nuevo'`,
      h.clave, h.titulo.slice(0, 300), h.url, h.fuente, p.tema, h.resumen || '', h.publicado, ahora(), p.puntaje, p.motivo, h.medios);
      if (r.changes) nuevas++;
    }
    // Lo viejo pierde puntaje solo, y lo muy viejo se limpia si nadie lo guardó.
    for (const v of todos("SELECT * FROM radar WHERE estado = 'nuevo'")) { const p = puntuar(v); if (p.puntaje !== v.puntaje) correr('UPDATE radar SET puntaje = ?, motivo = ? WHERE id = ?', p.puntaje, p.motivo, v.id); }
    correr("DELETE FROM radar WHERE estado IN ('nuevo','descartado') AND visto < ?", new Date(Date.now() - 21 * 864e5).toISOString());
  });
  const mejor = todos("SELECT * FROM radar WHERE estado = 'nuevo' AND puntaje >= 85 ORDER BY puntaje DESC LIMIT 1")[0];
  if (mejor) notificar({ clave: `radar-${mejor.clave}`, tipo: 'radar', agente: 'simon', titulo: mejor.titulo, detalle: mejor.motivo, enlace: '#/radar' });
  return nuevas;
}

export async function investigar(pregunta) {
  const filas = await perplexity.buscar(pregunta);
  guardarHallazgos(agrupar(filas.map((f) => ({ ...f, fuente: dominio(f.url), tema: 'Perplexity', oficial: false }))));
  avisarCambio();
  return filas;
}
export const estadoRadar = () => ({ ...ajuste('radar_estado', { ultima: null, salud: [] }), busquedas: busquedas(), perplexity: Boolean(llave('PERPLEXITY_API_KEY')) });
