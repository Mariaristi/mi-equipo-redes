// Historias: Luna las propone, el panel las dibuja y tú decides cuáles salen.
import { aLas, api, avisar, boton, cuando, deCampo, duracion, estadoPieza, fechaLarga, h, hora, icono, intentar, opciones, paraCampo, plural, punto, subirArchivo, vacio } from '../ui.js';
import { datosOficina } from '../oficina.js';
import { aArchivo, AGENTES_COLOR, dibujarHistoria, FONDOS, PLANTILLAS } from '../dibujo-historia.js';
import { cambioAfuera, conectada, frenar, urlMedio } from '../pieza.js';
import { pedir } from '../app.js';

export const titulo = () => 'Historias';
const enOficina = (ctx) => ({ equipo: ctx.d.estado.equipo, datos: datosOficina(ctx.d) });
const EJEMPLO = { titular: { titulo: 'Hoy terminé algo', detalle: 'Te lo muestro mañana.' }, pregunta: { titulo: '¿Qué quieres que pruebe?', detalle: 'Elijo una y la grabo.' }, lista: { titulo: 'Tres cosas que uso a diario', puntos: ['', '', ''] }, foto: { titulo: 'Así quedó', detalle: '' }, oficina: { titulo: 'Así va mi equipo hoy', detalle: '' } };

// Guarda la imagen de una historia. Se llama sola cuando Luna deja un diseño nuevo.
async function guardarImagen(ctx, p, dis = p.diseno) {
  const lienzo = await dibujarHistoria(document.createElement('canvas'), dis, enOficina(ctx)); const f = await subirArchivo(await aArchivo(lienzo, `historia-${p.id}`));
  return api(`/piezas/${p.id}/diseno`, { medio: f.nombre });
}
const intentadas = new Set();
export async function asegurarDisenos(ctx) {
  for (const p of ctx.d.piezas) {
    const k = `${p.id}-${p.actualizado}`; if (p.tipo !== 'historia' || p.medio || p.estado !== 'por_aprobar' || !p.diseno?.plantilla || (p.diseno.plantilla === 'foto' && !p.diseno.foto) || intentadas.has(k)) continue;
    intentadas.add(k); await guardarImagen(ctx, p).catch((e) => console.warn('historia', p.id, e.message));
  }
}

const lienzoDe = (ctx, dis, clave) => h('canvas', { clave, fijo: true, alMontar: (c) => { dibujarHistoria(c, dis, enOficina(ctx)).catch((e) => avisar(e.message, { tipo: 'mal' })); } });
function mini(p, ctx) {
  return h('li', { clave: `h-${p.id}` }, h('a.mini-historia', { href: `#/historias/${p.id}` }, h('span.marco-historia', p.medio && !/\.mp4$/i.test(p.medio) ? h('img', { src: urlMedio(p.medio), alt: p.titulo, loading: 'lazy' }) : lienzoDe(ctx, p.diseno, JSON.stringify(p.diseno))), h('strong', p.titulo), h('small', p.fecha ? hora(p.fecha) : 'Sin hora'), punto(estadoPieza(p))));
}

// ————— Editor —————
let ed = null; let enEspera;
const abrirEditor = (p) => { ed = { id: p.id, base: JSON.stringify(p.diseno), dis: { ...EJEMPLO[p.diseno?.plantilla || 'titular'], ...p.diseno, puntos: [...(p.diseno?.puntos?.length ? p.diseno.puntos : EJEMPLO[p.diseno?.plantilla]?.puntos || [])] }, fecha: paraCampo(p.fecha), envio: p.envio || 'recordatorio' }; ed.limpia = suya(); };
const suya = () => JSON.stringify([ed.dis, ed.fecha, ed.envio]);
function repintarLienzo(ctx) { clearTimeout(enEspera); enEspera = setTimeout(() => { const c = document.getElementById('lienzo-historia'); if (c) dibujarHistoria(c, ed.dis, enOficina(ctx)).catch((e) => avisar(e.message, { tipo: 'mal' })); }, 60); }
function editor(ctx, p) {
  if (!ed || ed.id !== p.id) abrirEditor(p); else if (p.id && suya() !== ed.limpia) frenar('piezas', p, ctx);
  const { dis } = ed; const otra = p.id && !ed.guardando && JSON.stringify(p.diseno) !== ed.base; const cambiar = (k, v) => { dis[k] = v; repintarLienzo(ctx); ctx.repintar(); }; const campo = (k) => ({ value: dis[k] || '', oninput: (e) => cambiar(k, e.target.value) });
  const editable = !p.id || ['por_aprobar', 'aprobada', 'error'].includes(p.estado); const vencida = ed.fecha && new Date(ed.fecha) < new Date(); const conRed = conectada(ctx, 'instagram'); const faltaFoto = dis.plantilla === 'foto' && !dis.foto;
  const guardar = async () => {
    const limpio = { ...dis, puntos: (dis.puntos || []).filter((x) => x.trim()) }; ed.guardando = true;
    try { const r = await api('/piezas', { ...(p.id ? { id: p.id } : { tipo: 'historia', red: 'instagram' }), titulo: dis.titulo, diseno: limpio, fecha: deCampo(ed.fecha), envio: ed.envio });
    intentadas.add(`${r.id}-${r.actualizado}`); const f = await guardarImagen(ctx, r, limpio); ed.id = r.id; ed.base = JSON.stringify(f.diseno); ed.limpia = suya(); return f; } finally { ed.guardando = false; }
  };
  const alTerminar = async (id) => { if (!p.id) ctx.ir(`#/historias/${id}`); await ctx.recargar(); };
  return h('div', { clave: 'editor-historia' }, h('p.migas', h('a', { href: '#/historias' }, 'Historias')),
    h('div.editor-historia',
      h('div.escenario', h('div.marco-historia.grande', h('canvas', { id: 'lienzo-historia', clave: `c-${p.id || 'nueva'}`, fijo: true, alMontar: () => repintarLienzo(ctx) }), dis.sticker && h('span.hueco-sticker', { class: `en-${dis.plantilla}` }, dis.sticker))),
      h('div.formulario',
        h('div', h('h1', p.id ? p.titulo : 'Historia nueva'), p.id && h('p', { style: 'margin-top:8px' }, punto(estadoPieza(p)), p.sale_solo && h('span.marca.espera', { style: 'margin-left:12px' }, `Se aprueba sola ${aLas(p.sale_solo)}`))),
        p.error && h('p.nota.mal', p.error), otra && cambioAfuera(() => { abrirEditor(p); repintarLienzo(ctx); ctx.repintar(); }),
        editable && [
          h('div.campo', h('span', 'Plantilla'), opciones('Plantilla', dis.plantilla, Object.entries(PLANTILLAS), (v) => { ed.dis = { ...EJEMPLO[v], ...dis, plantilla: v, puntos: dis.puntos?.length ? dis.puntos : EJEMPLO[v].puntos || [] }; repintarLienzo(ctx); ctx.repintar(); })),
          h('label.campo', h('span', 'Texto grande'), h('textarea', { rows: 2, maxlength: 160, ...campo('titulo') })),
          dis.plantilla === 'lista' ? h('div.campo', h('span', 'Puntos'), h('div.puntos-editar', (dis.puntos.length ? dis.puntos : ['']).map((x, i) => h('input', { clave: `p${i}`, value: x, maxlength: 90, 'aria-label': `Punto ${i + 1}`, oninput: (e) => { dis.puntos[i] = e.target.value; repintarLienzo(ctx); ctx.repintar(); } })), dis.puntos.length < 5 && h('button.boton.quieto.chico', { type: 'button', onclick: () => { dis.puntos.push(''); ctx.repintar(); } }, icono('mas', 15), 'Otro punto')))
            : h('label.campo', h('span', 'Texto pequeño'), h('input', { maxlength: 120, ...campo('detalle') })),
          dis.plantilla === 'foto' && h('label.campo', h('span', 'Tu foto'), h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', onchange: intentar(async (e) => { const f = await subirArchivo(e.target.files[0]); cambiar('foto', f.nombre); }) }), h('small', 'Una captura de tu pantalla o una foto vertical.')),
          h('div.campo', h('span', 'Color'), h('div.muestras', { role: 'radiogroup', 'aria-label': 'Color' }, Object.entries(FONDOS).map(([k, f]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(dis.fondo === k), 'aria-label': f.nombre, title: f.nombre, style: `background:${f.fondo}`, onclick: () => cambiar('fondo', k) })))),
          ['titular', 'pregunta'].includes(dis.plantilla) && h('label.campo', h('span', 'Quién aparece'), h('select', { value: dis.quien || (dis.plantilla === 'pregunta' ? 'pipe' : 'luna'), onchange: (e) => cambiar('quien', e.target.value) }, ctx.d.estado.equipo.map((a) => h('option', { value: a.id }, a.nombre)))),
          h('label.campo', h('span', 'Sticker que vas a poner'), h('input', { placeholder: 'Encuesta, caja de preguntas, enlace…', maxlength: 90, value: dis.sticker || '', oninput: (e) => { dis.sticker = e.target.value; if (e.target.value) ed.envio = 'recordatorio'; ctx.repintar(); } }), h('small', 'Instagram no deja poner stickers desde afuera. El recuadro te muestra dónde va; no sale en la imagen.')),
          h('div.fila', h('label.campo', h('span', 'Cuándo sale'), h('input', { type: 'datetime-local', value: ed.fecha, oninput: (e) => { ed.fecha = e.target.value; ctx.repintar(); } }), vencida && h('small.falta', 'Esa hora ya pasó.'))),
          h('div.campo', h('span', 'Cómo sale'), opciones('Cómo sale', ed.envio, [['recordatorio', 'Me avisa y la subo yo'], ['automatico', 'Sola']], (v) => { ed.envio = v; ctx.repintar(); }), dis.sticker && ed.envio === 'automatico' && h('small.falta', 'Si sale sola, va sin el sticker.')),
          faltaFoto && h('p.nota', 'Falta tu foto.'), !conRed && h('p.nota.fria', 'Instagram no está conectado. Al aprobarla te dejo la imagen lista para descargar y subir. ', h('a', { href: '#/conexiones' }, 'Conectarlo'))],
        h('div.acciones.pie-revisar',
          editable && p.estado !== 'aprobada' && boton(ed.fecha && !vencida ? `Aprobar para ${cuando(deCampo(ed.fecha)).toLowerCase()}` : 'Elige una hora', async () => { const { id, actualizado: visto } = await guardar(); const r = await api(`/piezas/${id}/aprobar`, { cuando: deCampo(ed.fecha), visto }); avisar(r.aviso || 'Programada.'); await alTerminar(id); }, { tipo: 'fuerte', clave: 'ap-historia', apagado: !ed.fecha || vencida || faltaFoto || !dis.titulo?.trim(), espera: 'Preparando…' }),
          editable && boton('Guardar', async () => { const { id } = await guardar(); avisar('Guardada.'); await alTerminar(id); }, { clave: 'g-historia', apagado: !dis.titulo?.trim() }),
          boton('Descargar', async () => { const c = await dibujarHistoria(document.createElement('canvas'), dis, enOficina(ctx)); const u = URL.createObjectURL(await aArchivo(c, 'historia')); h('a', { href: u, download: `historia-${p.id || 'nueva'}.jpg` }).click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); }, { clave: 'd-historia', icono: 'bajar' }),
          p.estado === 'aprobada' && boton('Ya la subí', async () => { await api(`/piezas/${p.id}/publicada`, {}); await ctx.recargar(); avisar('Marcada como publicada.'); }, { tipo: 'fuerte', clave: 'ya-historia' }),
          p.sale_solo && boton('Que espere mi OK', async () => { await api(`/piezas/${p.id}/detener`, {}); await ctx.recargar(); }, { clave: 'parar-historia' }),
          p.estado === 'programada' && boton('Detener', async () => { await api(`/piezas/${p.id}/detener`, {}); await ctx.recargar(); }, { clave: 'det-historia' }),
          p.id && editable && boton('Descartar', async () => { await api(`/piezas/${p.id}/rechazar`, {}); ctx.ir('#/historias'); await ctx.recargar(); }, { tipo: 'quieto', clave: 'x-historia', confirmar: { titulo: '¿Descartar esta historia?', detalle: 'Sale de tus listas.', si: 'Descartar', peligro: true } })))));
}

export function vista(ctx) {
  const { d, ruta } = ctx;
  if (ruta.id === 'nueva') { const pl = PLANTILLAS[ruta.q.get('plantilla')] ? ruta.q.get('plantilla') : 'titular'; const f = new Date(); f.setHours(f.getHours() + 1, 0, 0, 0); return editor(ctx, { id: null, fecha: f.toISOString(), envio: 'recordatorio', diseno: ed && ed.id === null && ed.dis.plantilla ? JSON.parse(ed.base) : { plantilla: pl, fondo: 'pino' } }); }
  if (ruta.id) { const p = d.piezas.find((x) => x.id === Number(ruta.id) && x.tipo === 'historia'); return p ? editor(ctx, p) : h('div', { clave: 'h-no' }, vacio('Esa historia ya no está', '', h('a.boton', { href: '#/historias' }, 'Ver las demás'))); }
  ed = null;
  const l = d.piezas.filter((p) => p.tipo === 'historia'); const vivas = l.filter((p) => p.estado !== 'publicada'); const dias = [...new Set(vivas.map((p) => (p.fecha ? new Date(p.fecha).toDateString() : '')))]; const diaria = d.ajustes.rutinas.find((r) => r.id === 'historias');
  const guardarAjuste = intentar(async (c) => { await api('/ajustes', c); await ctx.recargar(); });
  return h('div', { clave: 'historias' },
    h('header.encabezado', h('div', h('h1', 'Historias'), h('p', 'Luna mantiene viva la cuenta los días en que no hay video: anuncia, pregunta y muestra lo que haces.')), h('div.acciones', boton('Que Luna prepare dos', () => pedir('historias', 'Prepara dos historias para mañana que continúen lo último que se publicó o lo que está por salir.', { titulo: 'Dos historias para mañana' }), { clave: 'dos' }), h('a.boton.fuerte', { href: '#/historias/nueva' }, icono('mas', 17), 'Historia nueva'))),
    vivas.length ? h('div.dias-historias', dias.map((x) => h('section.dia-historias', { clave: `d-${x}` }, h('h2', x ? fechaLarga(x) : 'Sin fecha'), h('ul.fila-historias', vivas.filter((p) => (p.fecha ? new Date(p.fecha).toDateString() : '') === x).map((p) => mini(p, ctx)))))) : vacio('Sin historias preparadas', 'Elige una plantilla o pídele a Luna que las prepare.', Object.entries(PLANTILLAS).map(([k, v]) => h('a.boton.chico', { href: `#/historias/nueva?plantilla=${k}` }, v))),
    h('section.seccion', h('header', h('h2', 'Automático')),
      h('label.interruptor', h('input', { type: 'checkbox', role: 'switch', checked: diaria.encendida, onchange: (e) => guardarAjuste({ rutina: { id: 'historias', encendida: e.target.checked } }) }), h('span.riel', { 'aria-hidden': 'true' }), h('span', h('strong', 'Preparar las de mañana cada tarde'), h('small', 'Todos los días a las 5:00 p. m. Luna deja dos borradores.'))),
      h('div.regla-salida', h('span', h('strong', 'Cuando estén listas'), h('small', d.ajustes.salida.historias === 'solo' ? `Te aviso, espero ${duracion(d.ajustes.salida.espera)} y las apruebo por ti si no las detienes.` : 'Esperan a que las apruebes.')), opciones('Cómo salen las historias', d.ajustes.salida.historias, [['ok', 'Con mi OK'], ['solo', 'Solas, con freno']], (v) => guardarAjuste({ salida: { historias: v } })))),
    l.some((p) => p.estado === 'publicada') && h('section.seccion', h('header', h('h2', 'Ya salieron'), h('small', plural(l.length - vivas.length, 'historia', 'historias'))), h('ul.fila-historias', l.filter((p) => p.estado === 'publicada').slice(-12).reverse().map((p) => mini(p, ctx)))));
}
export { AGENTES_COLOR };
