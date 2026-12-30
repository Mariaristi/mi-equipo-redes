// Gráficas pequeñas y honestas: un solo color, un solo eje, el dato escrito al lado y detalle al pasar el mouse.
import { corto, fecha, h, numero } from './ui.js';

let globo;
function mostrarGlobo(e, lineas) {
  globo ??= document.body.appendChild(h('div.globo-dato', { role: 'status' }));
  globo.replaceChildren(...lineas.map((l, i) => h(i ? 'span' : 'strong', l))); globo.hidden = false;
  const r = e.currentTarget.getBoundingClientRect(); const x = e.clientX || r.left + r.width / 2; const y = e.clientY || r.top; const g = globo.getBoundingClientRect();
  globo.style.left = `${Math.max(8, Math.min(innerWidth - g.width - 8, x + 14))}px`; globo.style.top = `${Math.max(8, y - g.height - 12)}px`;
}
const quitarGlobo = () => { if (globo) globo.hidden = true; };
const conGlobo = (lineas) => ({ onpointermove: (e) => mostrarGlobo(e, lineas), onpointerleave: quitarGlobo, onfocus: (e) => mostrarGlobo(e, lineas), onblur: quitarGlobo });

// Barras acostadas. "marca" dibuja una línea de referencia (lo típico).
export function barras(filas, { marca, nombreMarca, unidad = 'vistas' } = {}) {
  const max = Math.max(1, ...filas.map((f) => f.valor), marca || 0);
  return h('div.barras', { style: marca ? `--marca:${(marca / max) * 100}%` : '' }, marca > 0 && h('p.marca-ref', { 'aria-hidden': 'true' }, h('span', h('i'), `${nombreMarca}: ${corto(marca)}`)),
    h('ol', filas.map((f, i) => h('li', { clave: f.clave ?? i, tabindex: 0, 'aria-label': `${f.nombre}${f.nota ? ` (${f.nota})` : ''}: ${numero(f.valor)} ${unidad}`, ...conGlobo([f.nombre, `${numero(f.valor)} ${unidad}`, ...(f.detalle || [])]) }, h('span.b-nombre', h('span', f.nombre), f.nota && h('small', f.nota)), h('span.b-pista', { class: marca ? 'con-marca' : '' }, h('i', { style: `width:${Math.max(0.6, (f.valor / max) * 100)}%` })), h('span.b-valor.num', corto(f.valor))))));
}

const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']; const LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']; const FRANJAS = ['12 a 4 a. m.', '4 a 8 a. m.', '8 a. m. a 12', '12 a 4 p. m.', '4 a 8 p. m.', '8 p. m. a 12'];
export function mapaHoras(mapa) {
  const max = Math.max(1, ...mapa.map((m) => m.vistas)); const de = (d, f) => mapa.find((m) => m.dia === d && m.franja === f);
  return h('div.desliza', h('table.mapa-horas', h('caption.oculto', 'Vistas típicas según el día y la hora de publicación'), h('thead', h('tr', h('td'), DIAS.map((d, i) => h('th', { scope: 'col', 'aria-label': LARGOS[i] }, d)))),
    h('tbody', FRANJAS.map((f, i) => h('tr', h('th', { scope: 'row' }, f), DIAS.map((_, d) => { const m = de(d, i); if (!m) return h('td', h('span.celda.nada', { 'aria-label': 'Sin videos' })); const nivel = Math.max(1, Math.ceil((m.vistas / max) * 5)); return h('td', h('span.celda', { class: `n${nivel}`, tabindex: 0, ...conGlobo([`${LARGOS[d]}, ${f}`, `${numero(m.vistas)} vistas típicas`, `${m.n} ${m.n === 1 ? 'video' : 'videos'}`]) }, corto(m.vistas))); }))))));
}

// Números redondos para el eje: el paso más pequeño que lo cubre en cuatro tramos o menos
function escala(min, max) {
  for (let base = 1; ; base *= 10) for (const k of [1, 2, 5]) { const paso = k * base; const lo = Math.floor(min / paso) * paso; const n = Math.max(1, Math.ceil((max - lo) / paso)); if (n <= 4) return { lo, hi: lo + n * paso, marcas: Array.from({ length: n + 1 }, (_, i) => lo + (n - i) * paso) }; }
}

// Línea de seguidores, con guía al pasar el mouse
export function linea(puntos, { nombre = 'Seguidores' } = {}) {
  const v = puntos.map((p) => p.seguidores); const { lo, hi, marcas } = escala(Math.min(...v), Math.max(...v)); const dia = puntos.map((p) => new Date(`${p.dia}T12:00`).getTime());
  const x = (i) => (puntos.length < 2 ? 50 : ((dia[i] - dia[0]) / (dia.at(-1) - dia[0])) * 100); const y = (n) => 100 - ((n - lo) / (hi - lo)) * 100; const camino = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)} ${y(p.seguidores).toFixed(2)}`).join('');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<path d="${camino}L${x(puntos.length - 1)} 100L${x(0)} 100Z" class="area"/><path d="${camino}" class="trazo" vector-effect="non-scaling-stroke"/>`;
  const guia = h('i.guia', { hidden: true }); const pt = h('i.punto-dato'); const ultimo = puntos.length - 1; const poner = (i) => { pt.style.left = `${x(i)}%`; pt.style.top = `${y(v[i])}%`; guia.style.left = `${x(i)}%`; }; poner(ultimo);
  return h('div.linea-graf', h('div.eje-y.num', { 'aria-hidden': 'true' }, marcas.map((m) => h('span', corto(m)))),
    h('div.lienzo-graf', { tabindex: 0, role: 'img', 'aria-label': `${nombre}: de ${numero(v[0])} el ${fecha(`${puntos[0].dia}T12:00`)} a ${numero(v[ultimo])} el ${fecha(`${puntos[ultimo].dia}T12:00`)}`, onpointermove: (e) => { const r = e.currentTarget.getBoundingClientRect(); const en = ((e.clientX - r.left) / r.width) * 100; let i = 0; for (let k = 1; k <= ultimo; k++) if (Math.abs(x(k) - en) < Math.abs(x(i) - en)) i = k; poner(i); guia.hidden = false; mostrarGlobo(e, [fecha(`${puntos[i].dia}T12:00`, { day: 'numeric', month: 'long' }), `${numero(v[i])} seguidores`]); }, onpointerleave: () => { poner(ultimo); guia.hidden = true; quitarGlobo(); } }, marcas.map((_, i) => h('i.reja', { style: `top:${(i / (marcas.length - 1)) * 100}%` })), svg, guia, pt),
    h('div.eje-x', { 'aria-hidden': 'true' }, h('span', fecha(`${puntos[0].dia}T12:00`, { day: 'numeric', month: 'short' })), puntos.length > 1 && h('span', fecha(`${puntos[ultimo].dia}T12:00`, { day: 'numeric', month: 'short' }))));
}
