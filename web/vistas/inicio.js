// La oficina: cómo va todo de un vistazo y qué espera una decisión tuya.
import { aLas, api, avisar, boton, copiar, fecha, h, hace, hora, icono, interruptor, mayuscula, plural, RED, TIPO, ventana } from '../ui.js';
import { cabeza, centroDeSala, datosOficina, dibujar as dibujarOficina, salas, VISTA } from '../oficina.js';
import { abrirPieza } from '../pieza.js';
import { esNoche } from '../app.js';

export const titulo = () => 'Mi equipo';
let firma = '';
function montarOficina(ctx) {
  const caja = document.getElementById('oficina'); if (!caja) return;
  const datos = datosOficina(ctx.d); const equipo = ctx.d.estado.equipo; const noche = esNoche();
  const f = JSON.stringify([noche, datos, equipo.map((e) => [e.frase, e.trabaja, e.encola, e.cantidad])]);
  if (f === firma && caja.firstChild) return; firma = f;
  const foco = document.activeElement?.dataset?.sala;
  let svg = caja.querySelector('svg'); if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', VISTA); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', 'Tu oficina: doce salas'); caja.append(svg); }
  svg.innerHTML = dibujarOficina({ equipo, datos, noche });
  if (foco) svg.querySelector(`[data-sala="${foco}"]`)?.focus();
}
function etiqueta(ctx, caja) {
  const e = h('div.etiqueta-sala', { hidden: true }); caja.append(e);
  const [vx, vy, vw, vh] = VISTA.split(' ').map(Number);
  const mostrar = (ev) => {
    const a = ev.target.closest?.('.sala'); if (!a) { e.hidden = true; return; }
    const s = salas.find((k) => k.id === a.dataset.sala); const quien = ctx.d.estado.equipo.find((x) => x.id === s.agente); const c = ctx.d.estado.cuenta;
    const [x, y] = centroDeSala(s.id, 0.95); e.style.left = `${((x - vx) / vw) * 100}%`; e.style.top = `${Math.max(9, ((y - vy) / vh) * 100)}%`;
    e.replaceChildren(h('strong', quien ? `${quien.nombre}, ${quien.oficio.toLowerCase()}` : s.nombre), quien ? quien.frase : s.id === 'set' ? (c.porGrabar ? `${plural(c.porGrabar, 'guion listo', 'guiones listos')}. Aquí entras tú.` : 'Aquí entras tú, cuando haya guion.') : c.aprobar ? `${plural(c.aprobar, 'cosa espera', 'cosas esperan')} tu decisión.` : 'No hay nada esperando.');
    e.hidden = false;
  };
  caja.addEventListener('pointerover', mostrar); caja.addEventListener('focusin', mostrar); caja.addEventListener('pointerleave', () => { e.hidden = true; }); caja.addEventListener('focusout', () => { e.hidden = true; });
}

const saludo = () => { const x = new Date().getHours(); return x < 5 ? 'Buenas noches' : x < 12 ? 'Buenos días' : x < 19 ? 'Buenas tardes' : 'Buenas noches'; };
function resumenDelDia(c) {
  const p = []; if (c.aprobar) p.push(`${plural(c.aprobar, 'cosa espera', 'cosas esperan')} tu OK`); if (c.porGrabar) p.push(`${plural(c.porGrabar, 'guion está listo', 'guiones están listos')} para grabar`); if (c.comentarios) p.push(`${plural(c.comentarios, 'comentario sigue', 'comentarios siguen')} sin respuesta`);
  return p.length ? `${mayuscula(p.length > 1 ? `${p.slice(0, -1).join(', ')} y ${p.at(-1)}` : p[0])}.` : 'Todo al día. Buen momento para grabar algo.';
}
export function pedirNombre(ctx) {
  const b = { nombre: ctx.d.ajustes.nombre, usuario: ctx.d.ajustes.usuario };
  ventana({ titulo: '¿Cómo te llamas?', ancho: 440, cuerpo: ({ cerrar }) => h('form.formulario', { onsubmit: async (e) => { e.preventDefault(); await api('/ajustes', b); await ctx.recargar(); cerrar(); } },
    h('label.campo', h('span', 'Tu nombre'), h('input', { value: b.nombre, autocomplete: 'off', maxlength: 60, oninput: (e) => { b.nombre = e.target.value; } }), h('small', 'Aparece en el saludo y en la vista previa de LinkedIn. Se queda en este computador.')),
    h('label.campo', h('span', 'Tu usuario en TikTok (si ya lo tienes)'), h('input', { value: b.usuario, autocomplete: 'off', placeholder: '@', maxlength: 60, oninput: (e) => { b.usuario = e.target.value; } })),
    h('div.acciones.al-final', h('button.boton.fuerte', { type: 'submit' }, 'Guardar'))) });
}

export function abrirPendiente(p, ctx) { if (p.tipo === 'historia' && p.clase === 'pieza') ctx.ir(`#/historias/${p.id}`); else abrirPieza(p.id, ctx); }
function filaOk(p, ctx) {
  const d = p.fecha && new Date(p.fecha); const pasada = d && d < new Date();
  return h('li', { clave: `${p.clase}-${p.id}` }, h('div.fila-ok',
    h('div.cuando', d ? [h('strong', fecha(d, { weekday: 'short', day: 'numeric' })), hora(d)] : 'Sin fecha'),
    h('div', h('h3', h('a', { href: '#', onclick: (e) => { e.preventDefault(); abrirPendiente(p, ctx); } }, p.titulo)), h('p.detalle', h('span', `${TIPO[p.tipo]} · ${RED[p.red]}`), p.sale_solo && h('span.falta', `Se aprueba sola ${aLas(p.sale_solo)}`), p.detalle ? h('span', { class: p.mal ? 'roto' : 'falta' }, p.detalle) : pasada && h('span.falta', 'La hora ya pasó'))),
    h('button.boton.chico', { type: 'button', class: p.listo && !pasada ? 'tinta' : '', onclick: () => abrirPendiente(p, ctx), 'aria-label': `Revisar ${p.titulo}` }, p.clase === 'a_mano' ? 'Publicar' : 'Revisar')));
}

export function encargos(ctx, { limite = 8 } = {}) {
  const { d } = ctx; const lista = d.estado.encargos; const m = d.conexiones.motor; const listo = m.instalado && m.conSesion; const nombre = (id) => d.estado.equipo.find((a) => a.id === id)?.nombre;
  return h('section.seccion', { id: 'encargos', clave: 'encargos' }, h('header', h('h2', 'Encargos'), lista.length > 0 && listo && boton(m.ocupado ? 'Trabajando…' : 'Trabajar ahora', () => api('/motor/trabajar', {}).then(() => avisar('El equipo se puso a trabajar.')), { tipo: 'tinta chico', clave: 'trabajar', apagado: m.ocupado })),
    lista.length ? h('ul.filas', lista.slice(0, limite).map((e) => h('li.encargo', { clave: `e-${e.id}` }, cabeza(e.agente, 28), h('div', h('p', e.titulo), h('small', { class: e.estado === 'error' ? 'roto' : '' }, e.estado === 'en_curso' ? `${nombre(e.agente)} lo está haciendo` : e.estado === 'error' ? e.resultado || 'No salió' : `En cola para ${nombre(e.agente)}, ${hace(e.creado)}`)),
      e.estado === 'error' ? boton('Repetir', async () => { await api(`/encargos/${e.id}/repetir`, {}); await ctx.recargar(); }, { tipo: 'quieto chico', clave: `rep-${e.id}` }) : h('button.solo-icono', { type: 'button', 'aria-label': `Cancelar: ${e.titulo}`, onclick: async () => { await api(`/encargos/${e.id}/cancelar`, {}); await ctx.recargar(); } }, icono('cerrar', 15))))) : h('p.tenue', { style: 'padding:12px 0' }, 'Nadie tiene encargos. Escribe arriba lo que necesites.'),
    lista.length > 0 && !listo && h('div.nota.fria', h('p', h('strong', 'Para que los hagan: '), 'abre un chat de Claude en la carpeta de este proyecto y escribe'), h('div.acciones', { style: 'margin-top:7px' }, h('code', '/atender'), h('button.boton.chico', { type: 'button', onclick: () => copiar('/atender') }, 'Copiar'), h('a', { href: '#/conexiones?ver=motor' }, 'O que trabajen solos'))),
    listo && interruptor('Que trabajen solos', m.encendido, async (v) => { await api('/ajustes', { motor: v }); await ctx.recargar(); }, 'Usa el cupo de tu plan de Claude, sin costo aparte. Solo dejan borradores.'));
}

function arranque(ctx) {
  const { d } = ctx; const pasos = [
    ['Dime cómo suenas', Boolean(d.voz), '#/estilo/voz', 'Diez pares de frases, dos minutos'],
    ['Trae tus referentes', d.cuentas.length > 0 || d.referencias.length > 5, '#/referentes', 'Pega enlaces de los videos que te gustan'],
    ['Conecta tus redes', d.conexiones.buffer.lista || d.conexiones.instagram.lista, '#/conexiones', 'Gratis, unos diez minutos'],
    ['Graba el Día 1', d.guiones.some((g) => ['grabado', 'editado', 'publicado'].includes(g.estado)), `#/guiones/${d.guiones[0]?.id || ''}`, 'Un solo plano, sin hablar'],
  ];
  if (pasos.every((p) => p[1])) return null; const sigue = pasos.findIndex((p) => !p[1]);
  return h('section.seccion.arranque', { clave: 'arranque' }, h('header', h('h2', 'Para arrancar'), h('small', `${pasos.filter((p) => p[1]).length} de ${pasos.length}`)),
    h('ol', pasos.map(([t, hecho, a, det], i) => h('li', { class: hecho ? 'hecho' : i === sigue ? 'sigue' : '' }, h('a', { href: a }, h('span.paso', { 'aria-hidden': 'true' }, hecho ? icono('visto', 16) : i + 1), h('span', h('strong', t), h('small', hecho ? 'Listo' : det)))))));
}

export function vista(ctx) {
  const { d } = ctx; const c = d.estado.cuenta; const p = d.estado.pendientes; const graba = d.guiones.filter((g) => g.estado === 'listo').slice(0, 3); const fuertes = d.radar.slice(0, 3);
  queueMicrotask(() => montarOficina(ctx));
  return h('div.inicio', { clave: 'inicio' },
    h('section.oficina-marco', { 'aria-label': 'Tu oficina' },
      h('div.saludo', h('div', h('h1', d.estado.nombre ? `${saludo()}, ${d.estado.nombre.split(' ')[0]}` : saludo()), h('p', resumenDelDia(c), !d.estado.nombre && [' ', h('button.enlace', { type: 'button', onclick: () => pedirNombre(ctx) }, 'Pon tu nombre')])),
        h('div.acciones', c.aprobar > 0 && h('a.boton.fuerte', { href: '#/inicio?ver=ok' }, 'Revisar'), h('button.boton', { type: 'button', onclick: async () => (await import('../camara.js')).abrirCamara(ctx) }, icono('camara', 17), 'Modo cámara'))),
      h('div.oficina', { id: 'oficina', fijo: true, alMontar: (el) => { firma = ''; etiqueta(ctx, el); montarOficina(ctx); } })),
    arranque(ctx),
    h('div.dos.parte-inicio',
      h('div',
        h('section.seccion', { id: 'ok' }, h('header', h('h2', 'Espera tu OK'), p.length > 6 && h('a', { href: '#/calendario' }, `Ver las ${p.length}`)),
          p.length ? h('ul.lista-ok', p.slice(0, 6).map((x) => filaOk(x, ctx))) : h('p.tenue', { style: 'padding:14px 0' }, 'Nada pendiente.')),
        h('section.seccion', h('header', h('h2', 'Para grabar'), h('a', { href: '#/guiones' }, 'Todos los guiones')),
          graba.length ? h('ul.filas', graba.map((g) => h('li', { clave: `g-${g.id}` }, h('div.fila-ok', h('div.cuando', g.fecha ? [h('strong', fecha(g.fecha, { weekday: 'short', day: 'numeric' })), hora(g.fecha)] : 'Sin fecha'), h('div', h('h3', h('a', { href: `#/guiones/${g.id}` }, g.titulo)), h('p.detalle', h('span', `${g.formato} · ${g.duracion} s`))), h('a.boton.chico', { href: `#/guiones/${g.id}`, 'aria-label': `Abrir ${g.titulo}` }, 'Abrir'))))) : h('p.tenue', { style: 'padding:14px 0' }, 'No hay guiones listos. Pide uno arriba.'))),
      h('div', encargos(ctx),
        h('section.seccion', h('header', h('h2', 'Del radar'), h('a', { href: '#/radar' }, 'Ver todo')),
          fuertes.length ? h('ul.filas', fuertes.map((r) => h('li.mini-radar', { clave: `r-${r.id}` }, h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.titulo), h('small', `${r.fuente} · ${hace(r.publicado)}`)))) : h('p.tenue', { style: 'padding:12px 0' }, 'Simón está leyendo las noticias. Tarda unos segundos.')))));
}
