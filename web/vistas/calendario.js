// La semana: qué sale, cuándo y qué conviene grabar.
import { api, boton, estadoPieza, fecha, h, hora, icono, plural, punto, RED, TIPO } from '../ui.js';
import { cabeza } from '../oficina.js';
import { pedir } from '../app.js';
import { portada } from '../reproductor.js';
import { abrirPendiente } from './inicio.js';

let salto = 0;
export const titulo = () => 'Calendario';
const lunes = (n) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + n * 7); return d; };

export function vista(ctx) {
  const { d } = ctx; const ini = lunes(salto); const dias = Array.from({ length: 7 }, (_, i) => { const x = new Date(ini); x.setDate(x.getDate() + i); return x; });
  const cosas = [
    ...d.piezas.map((p) => ({ clave: `p${p.id}`, fecha: p.fecha, titulo: p.titulo || p.texto.slice(0, 60), que: `${TIPO[p.tipo]} · ${RED[p.red]}`, estado: estadoPieza(p), alerta: p.problemas.length > 0 && p.estado === 'por_aprobar', abrir: () => abrirPendiente({ ...p, clase: ['por_aprobar', 'error'].includes(p.estado) ? 'pieza' : 'otra' }, ctx) })),
    ...d.guiones.filter((g) => ['listo', 'grabado', 'editado'].includes(g.estado) && !d.piezas.some((p) => p.guion_id === g.id)).map((g) => ({ clave: `g${g.id}`, fecha: g.fecha, titulo: g.titulo, que: `Video de ${g.duracion} s`, estado: g.estado, guion: true, abrir: () => ctx.ir(`#/guiones/${g.id}`) })),
  ].filter((x) => x.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const deDia = (x) => cosas.filter((c) => new Date(c.fecha).toDateString() === x.toDateString()); const hoy = new Date().toDateString(); const n = dias.reduce((a, x) => a + deDia(x).length, 0);
  const rango = `${fecha(dias[0], { day: 'numeric', month: 'short' })} – ${fecha(dias[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
  return h('div', { clave: 'calendario' },
    h('header.encabezado', h('div', h('h1', 'Calendario'), h('p', n ? `${plural(n, 'cosa', 'cosas')} en esta semana. Las horas son de prueba: con diez videos medidos, Iris te dice cuáles te sirven.` : 'Semana vacía. Pídele a Abril que la arme o elige una idea de abajo.')),
      h('div.acciones', h('button.solo-icono', { type: 'button', 'aria-label': 'Semana anterior', onclick: () => { salto--; ctx.repintar(); } }, icono('atras')), h('button.boton.chico', { type: 'button', onclick: () => { salto = 0; ctx.repintar(); }, disabled: salto === 0 }, 'Hoy'), h('button.solo-icono', { type: 'button', 'aria-label': 'Semana siguiente', onclick: () => { salto++; ctx.repintar(); } }, icono('flecha')), h('strong.num.rango', rango))),
    h('ol.semana', dias.map((x) => { const l = deDia(x); return h('li', { clave: x.toDateString(), class: `${x.toDateString() === hoy ? 'hoy' : ''} ${l.length ? '' : 'libre'}` }, h('h2', h('span', fecha(x, { weekday: 'short' })), h('strong.num', x.getDate())), l.map((c) => h('button.cita', { type: 'button', clave: c.clave, class: `${c.guion ? 'de-guion' : ''} ${c.alerta ? 'alerta' : ''}`, onclick: c.abrir }, h('span.num.hora', hora(c.fecha)), h('strong', c.titulo), h('small', c.que), c.guion ? h('span.estado.e-guion', { listo: 'Por grabar', grabado: 'Por editar', editado: 'Por preparar' }[c.estado]) : punto(c.estado)))); })),
    h('section.seccion', h('header', h('h2', 'Qué grabar esta semana'), boton('Que Abril arme la semana', () => pedir('semana', 'Arma la semana: qué videos hacer, en qué orden y por qué. Usa el radar, las referencias y los números.', { titulo: 'Armar la semana' }), { tipo: 'chico', clave: 'armar' })),
      h('ul.filas.propuestas', d.propuestas.map((x) => { const r = d.referencias.find((k) => k.id === x.referencia); return h('li', { clave: x.tipo }, h('div.propuesta',
        r?.portada ? h('a.miniatura', { href: `#/referentes/${r.id}`, title: `Se hace como: ${r.titulo}` }, h('img', { src: portada(r), alt: `Referencia: ${r.titulo}`, loading: 'lazy' })) : h('span.miniatura.sin'),
        h('div', h('span.tipo-video', x.tipo), h('h3', x.url ? h('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.titulo) : x.titulo), h('p.tenue', x.porque)),
        boton('Pedir guion', async () => { if (x.radar_id) await api(`/radar/${x.radar_id}`, { estado: 'usado' }); await pedir('guion', x.pedido, { titulo: `Guion: ${x.titulo}` }); }, { tipo: 'chico', clave: `prop-${x.tipo}` }))); })),
      h('p.quien', cabeza('abril', 24), h('small', 'Estas propuestas salen de tu radar, tus referencias y las búsquedas de Colombia. Se renuevan solas.'))));
}
