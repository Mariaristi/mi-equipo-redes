// Comentarios: Pipe propone, tú decides. Las palabras clave se responden al instante.
import { aLas, api, arroba, avisar, boton, copiar, duracion, h, hace, icono, intentar, numero, opciones, plural, RED, vacio, ventana } from '../ui.js';
import { frenar } from '../pieza.js';
import { pedir } from '../app.js';

let red = 'todas'; const borrador = new Map();
export const titulo = () => 'Comentarios';

function pegar(ctx) {
  const b = { texto: '', red: 'tiktok', video: '' };
  ventana({ titulo: 'Pegar comentarios', ancho: 560, cuerpo: ({ cerrar }) => h('form.formulario', { onsubmit: intentar(async (e) => { e.preventDefault(); if (!b.texto.trim()) throw new Error('Pega al menos un comentario.'); const r = await api('/comentarios/pegar', b); cerrar(); avisar(r.nuevos ? `${plural(r.nuevos, 'comentario', 'comentarios')} en la bandeja.` : 'Esos ya estaban.'); await ctx.recargar(); }) },
    h('p.tenue', 'Sirve mientras conectas tus redes. Copia los comentarios desde la app y pégalos, uno por línea.'),
    opciones('Red', b.red, [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn']], (v) => { b.red = v; ctx.repintar(); }),
    h('label.campo', h('span', 'Comentarios'), h('textarea', { rows: 6, placeholder: 'ana.lopez: ¿con qué herramienta lo hiciste?\ncarlos: EQUIPO', oninput: (e) => { b.texto = e.target.value; } }), h('small', 'Si pones el usuario y dos puntos al principio, Pipe sabe a quién le habla.')),
    h('label.campo', h('span', 'En qué video (opcional)'), h('input', { oninput: (e) => { b.video = e.target.value; } })),
    h('div.acciones.al-final', h('button.boton.fuerte', { type: 'submit' }, 'Traerlos'))) });
}
function editarPalabras(ctx) {
  const l = ctx.d.palabras.map((x) => ({ ...x, texto: x.respuestas.join('\n') })); if (!l.length) l.push({ palabra: 'EQUIPO', texto: '' });
  ventana({ titulo: 'Palabras clave', ancho: 640, cuerpo: ({ cerrar, refrescar }) => h('form.formulario', { onsubmit: intentar(async (e) => { e.preventDefault(); await api('/palabras', { lista: l.filter((x) => x.palabra.trim() || x.texto.trim()).map((x) => ({ palabra: x.palabra, respuestas: x.texto.split('\n'), usos: x.usos })) }); cerrar(); avisar('Guardadas.'); await ctx.recargar(); }) },
    h('p.tenue', 'Cuando alguien comente la palabra que pediste en el video, su respuesta queda lista al instante. Escribe dos o tres maneras de decirlo, una por línea: se van rotando para que no suene a robot.'),
    l.map((x, i) => h('div.fila-palabra', { clave: `w${i}` }, h('input.entrada', { 'aria-label': 'Palabra', placeholder: 'EQUIPO', value: x.palabra, oninput: (e) => { x.palabra = e.target.value; } }), h('textarea.entrada', { 'aria-label': `Respuestas para ${x.palabra || 'esta palabra'}`, rows: 3, placeholder: '¡Va! Está en el enlace de mi perfil.\nListo, míralo en el enlace de mi perfil.', value: x.texto, oninput: (e) => { x.texto = e.target.value; } }), h('button.solo-icono', { type: 'button', 'aria-label': `Quitar ${x.palabra}`, onclick: () => { l.splice(i, 1); refrescar(); } }, icono('cerrar', 16)))),
    h('p.chica', 'En TikTok caben 150 caracteres por respuesta. Los enlaces en comentarios no se pueden tocar: manda a la gente a tu perfil.'),
    h('div.acciones', { style: 'justify-content:space-between' }, h('button.boton.chico', { type: 'button', onclick: () => { l.push({ palabra: '', texto: '' }); refrescar(); } }, icono('mas', 16), 'Otra palabra'), h('button.boton.fuerte', { type: 'submit' }, 'Guardar'))) });
}

function hilo(c, ctx) {
  const max = ctx.d.limites[c.red]; const texto = borrador.get(c.id) ?? c.respuesta; const cambio = texto !== c.respuesta; const pasa = texto.length > max; const cerrado = ['enviado', 'copiado'].includes(c.estado);
  const enviar = async () => {
    if (cambio) await api(`/comentarios/${c.id}/respuesta`, { respuesta: texto });
    if (c.via === 'pegado') await copiar(texto, 'Respuesta copiada. Pégala en la app.');
    await api(`/comentarios/${c.id}/enviar`, { visto: texto }); borrador.delete(c.id); if (c.via !== 'pegado') avisar('Respuesta enviada.'); await ctx.recargar();
  };
  return h('li.hilo', { clave: `c-${c.id}`, class: cerrado ? 'cerrado' : '' },
    h('div.comentario', h('p.detalle', h('strong', arroba(c.autor, c.red)), h('span', RED[c.red]), c.publicado && h('span', hace(c.publicado)), c.video && h('span.en-video', c.video)), h('p', c.texto), c.url && h('a.chica', { href: c.url, target: '_blank', rel: 'noopener' }, 'Ver en la red')),
    cerrado ? h('p.respondido', icono('visto', 15), h('span', c.respuesta), h('small', c.estado === 'copiado' ? 'Copiada' : 'Enviada'))
      : h('div.respuesta', h('textarea.entrada', { rows: 2, 'aria-label': `Respuesta para ${c.autor || 'este comentario'}`, placeholder: 'Escribe la respuesta o espera la propuesta de Pipe', value: texto, oninput: (e) => { borrador.set(c.id, e.target.value); ctx.repintar(); frenar('comentarios', c, ctx); } }),
        c.error && h('p.roto', c.error), c.sale_solo && h('p.falta', `Se envía sola ${aLas(c.sale_solo)} `, h('button.enlace', { type: 'button', onclick: () => frenar('comentarios', c, ctx) }, 'Que espere mi OK')),
        h('div.acciones', boton(c.via === 'pegado' ? 'Copiar respuesta' : 'Enviar', enviar, { tipo: texto.trim() ? 'tinta chico' : 'chico', clave: `env-${c.id}`, apagado: !texto.trim() || pasa, espera: 'Enviando…' }), cambio && boton('Guardar', async () => { await api(`/comentarios/${c.id}/respuesta`, { respuesta: texto }); borrador.delete(c.id); await ctx.recargar(); }, { tipo: 'chico', clave: `gc-${c.id}` }),
          boton('No responder', async () => { await api(`/comentarios/${c.id}/omitir`, {}); await ctx.recargar(); }, { tipo: 'quieto chico', clave: `om-${c.id}` }), texto && h('small.num', { class: pasa ? 'roto' : '', style: 'margin-left:auto' }, `${numero(texto.length)} de ${numero(max)}`))));
}
export function vista(ctx) {
  const { d } = ctx; const l = d.comentarios.filter((c) => red === 'todas' || c.red === red); const vivos = l.filter((c) => !['enviado', 'copiado'].includes(c.estado)); const hechos = l.filter((c) => ['enviado', 'copiado'].includes(c.estado)).slice(0, 15); const nuevos = vivos.filter((c) => c.estado === 'nuevo').length;
  const conRed = d.conexiones.buffer.lista || d.conexiones.instagram.lista; const s = d.ajustes.salida;
  return h('div', { clave: 'comentarios' },
    h('header.encabezado', h('div', h('h1', 'Comentarios'), h('p', conRed ? 'Llegan solos mientras el panel esté abierto, más seguido cuando acabas de publicar. Pipe propone con tu voz y tú decides.' : 'Conecta Buffer o Instagram para que lleguen solos. Mientras tanto, pégalos aquí.')),
      h('div.acciones', conRed && boton('Traer ahora', async () => { const r = await api('/sincronizar', { que: 'comentarios' }); avisar(r.comentarios ? `${plural(r.comentarios, 'comentario nuevo', 'comentarios nuevos')}.` : 'No hay comentarios nuevos.'); await ctx.recargar(); }, { clave: 'traer', espera: 'Trayendo…' }), h('button.boton', { type: 'button', class: conRed ? '' : 'fuerte', onclick: () => pegar(ctx) }, 'Pegar comentarios'), !conRed && h('a.boton', { href: '#/conexiones' }, 'Conectar'))),
    h('div.fila-filtros', opciones('Red', red, [['todas', 'Todas'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn']], (v) => { red = v; ctx.repintar(); }), nuevos > 0 && boton(`Que Pipe proponga ${nuevos === 1 ? 'la que falta' : `las ${nuevos} que faltan`}`, () => pedir('respuestas', 'Propón una respuesta para cada comentario nuevo, con mi voz.', { titulo: `Proponer ${plural(nuevos, 'respuesta', 'respuestas')}` }), { tipo: 'chico', clave: 'proponer' })),
    h('div.dos', h('div', vivos.length ? h('ul.filas.hilos', vivos.map((c) => hilo(c, ctx))) : vacio(hechos.length ? 'Respondiste todo' : 'Todavía no hay comentarios', hechos.length ? 'Cuando llegue otro, te aviso.' : 'Cuando publiques tu primer video, aquí se llena.'), hechos.length > 0 && h('section.seccion', h('header', h('h2', 'Respondidos')), h('ul.filas.hilos', hechos.map((c) => hilo(c, ctx))))),
      h('aside', h('section', h('div.cabecera', h('h2', 'Palabras clave'), h('button.boton.quieto.chico', { type: 'button', onclick: () => editarPalabras(ctx) }, d.palabras.length ? 'Cambiar' : 'Agregar')), d.palabras.length ? h('ul.filas', d.palabras.map((x) => h('li.palabra', { clave: x.palabra }, h('strong', x.palabra), h('small', x.respuestas[0], x.respuestas.length > 1 ? ` (y ${plural(x.respuestas.length - 1, 'variante', 'variantes')})` : '', x.usos ? ` · usada ${plural(x.usos, 'vez', 'veces')}` : '')))) : h('p.tenue', { style: 'padding:12px 0' }, 'Tus guiones terminan pidiendo una palabra: EQUIPO, IDIOMAS, MEMORIA. Déjales aquí la respuesta.')),
        h('section.seccion', h('header', h('h2', 'Cómo salen')), h('div.regla-salida.columna', opciones('Cómo salen las respuestas', s.comentarios, [['ok', 'Con mi OK'], ['solo', 'Solas, con freno']], intentar(async (v) => { await api('/ajustes', { salida: { comentarios: v } }); await ctx.recargar(); })), h('small', s.comentarios === 'solo' ? `La respuesta espera ${duracion(s.espera)} y se envía sola si no la tocas. Las pegadas a mano nunca salen solas.` : 'Ninguna respuesta sale sin que la envíes tú.'))))));
}
