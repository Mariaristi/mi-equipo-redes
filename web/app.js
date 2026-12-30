// Arranque del panel: trae los datos, decide qué pantalla se ve y la mantiene al día.
import { alRepintar, api, avisar, boton, cerrarVentanas, h, icono, intentar, opciones, pintar, refrescarVentanas } from './ui.js';
import { cabeza } from './oficina.js';
import * as inicio from './vistas/inicio.js';
import * as calendario from './vistas/calendario.js';
import * as radar from './vistas/radar.js';
import * as referentes from './vistas/referentes.js';
import * as guiones from './vistas/guiones.js';
import * as historias from './vistas/historias.js';
import * as comentarios from './vistas/comentarios.js';
import * as linkedin from './vistas/linkedin.js';
import * as estadisticas from './vistas/estadisticas.js';
import * as estilo from './vistas/estilo.js';
import * as notificaciones from './vistas/notificaciones.js';
import * as conexiones from './vistas/conexiones.js';

const VISTAS = { inicio, calendario, radar, referentes, guiones, historias, comentarios, linkedin, estadisticas, estilo, notificaciones, conexiones };
const PISOS = [
  ['inicio', 'La oficina', null], ['calendario', 'Calendario', 'abril', (c) => c.aprobar], ['radar', 'Radar', 'simon', (c) => c.radar], ['referentes', 'Referentes', 'greta', (c) => c.referencias],
  ['guiones', 'Guiones', 'tomas', (c) => c.porGrabar], ['historias', 'Historias', 'luna', (c) => c.historias], ['comentarios', 'Comentarios', 'pipe', (c) => c.comentarios],
  ['linkedin', 'LinkedIn', 'julia', (c) => c.linkedin], ['estadisticas', 'Estadísticas', 'iris', null], ['estilo', 'Mi estilo', 'olmo', (c) => c.estilo],
];

export const ctx = {
  d: null, ruta: { vista: 'inicio', id: '', sub: '' }, numeros: null,
  repintar: () => dibujar(), ir: (h_) => { location.hash = h_; },
  async recargar() { ctx.d = await api('/todo'); if (ctx.ruta.vista === 'estadisticas') await estadisticas.traer(ctx); dibujar(); historias.asegurarDisenos(ctx); },
};
alRepintar(() => dibujar());

// ————— Luz: de día, de noche o según la hora —————
const luz = { modo: (() => { try { return localStorage.getItem('luz') || 'hora'; } catch { return 'hora'; } })() };
function aplicarLuz() {
  const hr = new Date().getHours(); const v = luz.modo === 'hora' ? (hr >= 6 && hr < 18 ? 'dia' : 'noche') : luz.modo;
  if (document.documentElement.dataset.luz !== v) { document.documentElement.dataset.luz = v; if (ctx.d) dibujar(); }
}
export const esNoche = () => document.documentElement.dataset.luz === 'noche';
function cambiarLuz(m) { luz.modo = m; try { localStorage.setItem('luz', m); } catch { /* sin almacenamiento */ } aplicarLuz(); dibujar(); }
setInterval(aplicarLuz, 60e3);

// ————— Pedirle algo al equipo —————
const PISTAS = [[/linkedin/i, 'linkedin'], [/historia/i, 'historias'], [/comentario|respond/i, 'respuestas'], [/gui[oó]n|video|reel|tiktok/i, 'guion'], [/semana|calendario/i, 'semana'], [/n[uú]mero|estad[ií]stica|m[eé]trica|vistas/i, 'metricas'], [/investiga|busca|novedad|tendencia|averigua/i, 'radar'], [/estilo|mi voz/i, 'estilo']];
const QUIEN = { linkedin: 'Julia', historias: 'Luna', respuestas: 'Pipe', guion: 'Tomás', semana: 'Abril', metricas: 'Iris', radar: 'Simón', estilo: 'Olmo', libre: 'Abril' };
const pedido = { texto: '' };
export async function pedir(tipo, texto, extra = {}) {
  await api('/encargos', { tipo, pedido: texto, titulo: extra.titulo || texto, datos: extra.datos || {} });
  const m = ctx.d.conexiones.motor; const listo = m.instalado && m.conSesion;
  if (listo && !m.encendido) api('/motor/trabajar', {}).catch(() => {});
  avisar(listo ? `${QUIEN[tipo]} ya lo está haciendo.` : `Quedó anotado para ${QUIEN[tipo]}.`, { enlace: '#/inicio?ver=encargos', etiqueta: listo ? 'Ver' : 'Cómo se hace' });
  await ctx.recargar();
}
const enviarPedido = intentar(async (e) => {
  e.preventDefault(); const t = pedido.texto.trim(); if (!t) return;
  const tipo = PISTAS.find(([p]) => p.test(t))?.[1] || 'libre'; await pedir(tipo, t); pedido.texto = ''; dibujar();
});

// ————— Notificaciones rápidas —————
let cajon = false; let menu = false;
const cerrarCajon = () => { if (cajon) { cajon = false; dibujar(); } };
function campana(d) {
  const n = d.estado.cuenta.sinLeer; const lista = d.notificaciones.filter((x) => !x.leida).slice(0, 7);
  return h('div.campana', { clave: 'campana' },
    h('button.solo-icono', { type: 'button', 'aria-label': n ? `Notificaciones, ${n} sin leer` : 'Notificaciones', 'aria-expanded': String(cajon), onclick: (e) => { e.stopPropagation(); cajon = !cajon; dibujar(); } }, icono('campana', 20), n > 0 && h('span.globo', n > 99 ? '99+' : n)),
    cajon && h('div.cajon', { clave: 'cajon', role: 'dialog', 'aria-label': 'Notificaciones sin leer', onclick: (e) => e.stopPropagation() },
      h('header', h('h2', 'Sin leer'), n > 0 && boton('Marcar todo', async () => { await api('/notificaciones/leer', { ids: 'todas' }); await ctx.recargar(); }, { tipo: 'quieto chico', clave: 'leer-todo' })),
      lista.length ? h('ul.filas', lista.map((x) => notificaciones.fila(x, ctx, cerrarCajon))) : h('p.tenue', 'No tienes nada sin leer.'),
      h('a.boton.quieto', { href: '#/notificaciones', onclick: cerrarCajon }, 'Ver todas')));
}

// ————— El marco —————
function marco(contenido) {
  const { d, ruta } = ctx; const c = d.estado.cuenta;
  return h('div.panel', { clave: 'panel', class: menu ? 'con-menu' : '' },
    h('nav.directorio', { 'aria-label': 'Secciones' },
      h('a.nombre', { href: '#/inicio' }, 'Mi equipo'),
      PISOS.map(([v, nombre, quien, cuantos]) => { const n = cuantos?.(c); return h('a.piso', { clave: v, href: `#/${v}`, 'aria-current': ruta.vista === v ? 'page' : undefined, onclick: () => { menu = false; } }, quien ? cabeza(quien) : h('span.sin-cara', casita()), h('span', nombre), n > 0 && h('span.cuantos', { 'aria-label': `${n} pendientes` }, n)); }),
      h('hr'),
      h('a.piso', { clave: 'conexiones', href: '#/conexiones', 'aria-current': ruta.vista === 'conexiones' ? 'page' : undefined, onclick: () => { menu = false; } }, h('span.sin-cara', icono('enlace')), h('span', 'Conexiones'), !d.conexiones.buffer.lista && !d.conexiones.instagram.lista && !d.conexiones.linkedin.lista && h('span.sin-red', { role: 'img', 'aria-label': 'Sin conectar', title: 'Sin conectar' })),
      h('div.abajo', opciones('Luz de la oficina', luz.modo, [['dia', 'Día'], ['noche', 'Noche'], ['hora', 'Auto']], cambiarLuz))),
    h('div.lienzo',
      d.prueba && h('p.prueba', { clave: 'prueba' }, 'Entorno de pruebas: estos datos son inventados y nada sale a tus redes.'),
      h('header.barra', { clave: 'barra' },
        h('button.solo-icono.abrir-menu', { type: 'button', 'aria-label': 'Secciones', 'aria-expanded': String(menu), onclick: () => { menu = !menu; dibujar(); } }, icono('menu', 20)),
        h('form.pedir', { onsubmit: enviarPedido, role: 'search' }, h('input', { value: pedido.texto, 'aria-label': 'Pídele algo a tu equipo', placeholder: 'Pídele algo a tu equipo: "un guion sobre lo nuevo de Claude"', oninput: (e) => { pedido.texto = e.target.value; }, maxlength: 600 }), h('button.boton.chico', { type: 'submit' }, 'Pedir')),
        h('div.derecha', campana(d))),
      h('main', { id: 'contenido', tabindex: '-1', clave: 'main' }, contenido)));
}
function casita() { const s = icono('menu', 18); s.innerHTML = '<path d="M3.500 9.500 10 4l6.500 5.500V16a.500.500 0 0 1-.500.500H4a.500.500 0 0 1-.500-.500zM8 16.500V12h4v4.500" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round" stroke-linecap="round"/>'; return s; }

const raiz = document.getElementById('app'); let ultima = '';
export function dibujar() {
  if (!ctx.d) return;
  const v = VISTAS[ctx.ruta.vista]; let contenido;
  try { contenido = v.vista(ctx); } catch (e) { console.error(e); contenido = h('div.vacio', { clave: 'roto' }, h('h3', 'Esta pantalla falló'), h('p', e.message)); }
  if (contenido._k === undefined) contenido._k = `v-${ctx.ruta.vista}`;
  pintar(raiz, marco(contenido)); refrescarVentanas();
  const n = ctx.d.estado.cuenta.sinLeer; document.title = `${n ? `(${n}) ` : ''}${v.titulo?.(ctx) || 'Mi equipo'}`;
}

function leerRuta() {
  const [camino, q = ''] = location.hash.replace(/^#\/?/, '').split('?'); const [vista = '', id = '', sub = ''] = camino.split('/').map(decodeURIComponent);
  return { vista: VISTAS[vista] ? vista : 'inicio', id, sub, q: new URLSearchParams(q) };
}
async function navegar() {
  cerrarVentanas(); ctx.ruta = leerRuta(); cajon = false; menu = false; const clave = `${ctx.ruta.vista}/${ctx.ruta.id}/${ctx.ruta.sub}`;
  const v = VISTAS[ctx.ruta.vista]; if (ctx.d && v.traer) await v.traer(ctx).catch((e) => avisar(e.message, { tipo: 'mal' }));
  dibujar();
  if (clave !== ultima) { if (ultima) { scrollTo(0, 0); document.getElementById('contenido')?.focus({ preventScroll: true }); } ultima = clave; }
  const ver = ctx.ruta.q.get('ver'); if (ver) requestAnimationFrame(() => document.getElementById(ver)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}
addEventListener('hashchange', navegar);
document.querySelector('.saltar').addEventListener('click', (e) => { e.preventDefault(); const m = document.getElementById('contenido'); m?.focus(); m?.scrollIntoView(); });
document.addEventListener('click', cerrarCajon);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (cajon) cerrarCajon(); else if (menu) { menu = false; dibujar(); } } if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); document.querySelector('.pedir input')?.focus(); } });

// ————— En vivo: el servidor avisa y la pantalla se pone al día —————
let espera; let cortado = false;
function escuchar() {
  const s = new EventSource('/api/eventos');
  s.addEventListener('cambio', () => { clearTimeout(espera); espera = setTimeout(() => ctx.recargar().catch(() => {}), 160); });
  s.addEventListener('notificacion', (e) => { const x = JSON.parse(e.data); if (globalThis.Notification?.permission === 'granted' && document.hidden) { const n = new Notification(x.titulo, { body: x.detalle, tag: x.titulo }); n.onclick = () => { focus(); if (x.enlace?.startsWith('#')) location.hash = x.enlace; n.close(); }; } });
  s.onopen = () => { if (cortado) { cortado = false; avisar('El panel volvió.'); ctx.recargar().catch(() => {}); } };
  s.onerror = () => { if (!cortado) setTimeout(() => { if (s.readyState !== 1 && !cortado) { cortado = true; avisar('El panel se cerró. Ábrelo otra vez con "ABRIR MI EQUIPO".', { tipo: 'mal' }); } }, 5000); };
}

try { ctx.d = await api('/todo'); await navegar(); escuchar(); historias.asegurarDisenos(ctx); } catch (e) { raiz.replaceChildren(h('p.cargando', e.message)); }
