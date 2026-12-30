// Centro de notificaciones
import { api, boton, h, hace, icono, opciones, vacio } from '../ui.js';
import { cabeza } from '../oficina.js';

const GRUPOS = [['todas', 'Todas'], ['sin', 'Sin leer'], ['aprobar', 'Por aprobar'], ['trabajo', 'Del equipo'], ['redes', 'De tus redes'], ['problema', 'Problemas']];
const DE = { aprobar: ['aprobar'], trabajo: ['encargo', 'guion', 'estilo', 'grabar', 'conexion'], redes: ['salida', 'comentario', 'hito'], problema: ['problema'] };
let filtro = 'todas';
export const titulo = () => 'Notificaciones';

export function fila(x, ctx, alIr = () => {}) {
  const fuera = /^https?:/.test(x.enlace);
  return h('li', { clave: `n-${x.id}` }, h('a.notificacion', { href: x.enlace || '#/notificaciones', class: x.leida ? '' : 'nueva', target: fuera ? '_blank' : undefined, rel: fuera ? 'noopener' : undefined, onclick: () => { alIr(); if (!x.leida) api('/notificaciones/leer', { ids: [x.id] }).then(() => ctx.recargar()).catch(() => {}); } },
    x.agente ? cabeza(x.agente, 30) : h('span.sin-cara', icono('campana')), h('span', h('strong', x.titulo), x.detalle && h('span.detalle', x.detalle)), h('small', hace(x.creado))));
}
export function vista(ctx) {
  const todas = ctx.d.notificaciones; const lista = todas.filter((x) => filtro === 'todas' || (filtro === 'sin' ? !x.leida : DE[filtro].includes(x.tipo)));
  const permiso = globalThis.Notification?.permission;
  return h('div', { clave: 'notificaciones' }, h('header.encabezado', h('div', h('h1', 'Notificaciones'), h('p', 'Aquí llega todo lo que pasa: lo que espera tu OK, lo que terminó tu equipo, lo que salió a tus redes y lo que falló.')), todas.some((x) => !x.leida) && boton('Marcar todo como leído', async () => { await api('/notificaciones/leer', { ids: 'todas' }); await ctx.recargar(); }, { clave: 'leer-todas' })),
    h('div.fila-filtros', opciones('Filtrar', filtro, GRUPOS, (v) => { filtro = v; ctx.repintar(); }),
      permiso === 'default' ? h('button.boton.chico', { type: 'button', onclick: async () => { await Notification.requestPermission(); ctx.repintar(); } }, icono('campana', 16), 'Avisarme en el escritorio') : permiso === 'granted' ? h('small', 'También te avisa en el escritorio.') : permiso === 'denied' && h('small', 'El navegador tiene bloqueados los avisos de este panel.')),
    lista.length ? h('ul.filas.notificaciones', lista.map((x) => fila(x, ctx))) : vacio('Nada por aquí', filtro === 'todas' ? 'Cuando algo pase, lo vas a ver aquí y en la campana.' : 'No hay notificaciones de este tipo.'));
}
