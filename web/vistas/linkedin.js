// LinkedIn: lo que haces se vuelve publicación. Julia escribe, tú apruebas.
import { api, avisar, boton, cuando, duracion, estadoPieza, h, icono, intentar, interruptor, opciones, plural, proximaManana, punto, vacio } from '../ui.js';
import { abrirPieza } from '../pieza.js';
import { pedir } from '../app.js';

const b = { que: '', enlace: '' };
export const titulo = () => 'LinkedIn';
export function vista(ctx) {
  const { d } = ctx; const l = d.piezas.filter((p) => p.red === 'linkedin'); const vivas = l.filter((p) => p.estado !== 'publicada'); const hechas = l.filter((p) => p.estado === 'publicada').reverse(); const s = d.ajustes.salida; const rg = d.ajustes.reglas; const viernes = d.ajustes.rutinas.find((r) => r.id === 'viernes');
  const ajustar = intentar(async (c) => { await api('/ajustes', c); await ctx.recargar(); });
  return h('div', { clave: 'linkedin' },
    h('header.encabezado', h('div', h('h1', 'LinkedIn'), h('p', 'Cuenta aquí lo que hiciste, en una frase y sin adornos. Julia lo escribe con tu voz y queda esperando tu OK.'))),
    h('form.contar', { onsubmit: (e) => e.preventDefault() },
      h('label.campo', h('span', '¿Qué hiciste?'), h('textarea', { rows: 3, value: b.que, placeholder: 'Ej: conecté un formulario con WhatsApp para que un negocio responda pedidos en un minuto', oninput: (e) => { b.que = e.target.value; ctx.repintar(); } })),
      h('label.campo', h('span', 'Enlace (opcional)'), h('input', { type: 'url', placeholder: 'https://', value: b.enlace, oninput: (e) => { b.enlace = e.target.value; } })),
      h('div.acciones', boton('Que Julia lo escriba', async () => { await pedir('linkedin', `${b.que.trim()}. Escribe la publicación: qué hice, qué aprendí y a quién le sirve.`, { titulo: `Contar: ${b.que.trim()}`, datos: { enlace: b.enlace } }); b.que = ''; b.enlace = ''; ctx.repintar(); }, { tipo: 'fuerte', clave: 'julia', apagado: !b.que.trim() }),
        boton('Escribirlo yo', async () => { const p = await api('/piezas', { tipo: 'post', red: 'linkedin', titulo: b.que.trim().split('\n')[0].slice(0, 70), texto: b.que.trim(), enlace: b.enlace, fecha: proximaManana() }); b.que = ''; b.enlace = ''; await ctx.recargar(); abrirPieza(p.id, ctx); }, { clave: 'yo', apagado: !b.que.trim() }))),
    h('div.dos', h('div', h('section.seccion', h('header', h('h2', 'Por salir')), vivas.length ? h('ul.filas', vivas.map((p) => h('li', { clave: `p-${p.id}` }, h('article.publicacion', h('div', h('h3', p.titulo), h('p.extracto', p.texto), h('p.detalle', punto(estadoPieza(p)), h('span', cuando(p.fecha)), p.estado === 'por_aprobar' && p.problemas[0] && h('span.falta', p.problemas[0]), p.error && h('span.roto', p.error))), h('button.boton.chico', { type: 'button', class: p.estado === 'por_aprobar' && !p.problemas.length ? 'tinta' : '', onclick: () => abrirPieza(p.id, ctx) }, p.estado === 'por_aprobar' ? 'Revisar' : 'Ver'))))) : vacio('Nada por salir', 'Escribe arriba qué hiciste esta semana.')),
      hechas.length > 0 && h('section.seccion', h('header', h('h2', 'Publicadas'), h('small', plural(hechas.length, 'publicación', 'publicaciones'))), h('ul.filas', hechas.slice(0, 10).map((p) => h('li', { clave: `h-${p.id}` }, h('article.publicacion', h('div', h('h3', p.titulo), h('p.detalle', h('span', cuando(p.fecha)))), p.externo_url && h('a.boton.chico', { href: p.externo_url, target: '_blank', rel: 'noopener' }, 'Ver', icono('fuera', 15)))))))),
    h('aside', h('section.seccion', h('header', h('h2', 'Automático')),
      interruptor('Cuando publique un video', rg.video, (v) => ajustar({ reglas: { video: v } }), 'Julia escribe qué hiciste y pone el enlace.'), interruptor('Cuando llegue a una meta', rg.hito, (v) => ajustar({ reglas: { hito: v } }), '100, 500, 1.000 seguidores…'), interruptor('Resumen de los viernes', viernes.encendida, (v) => ajustar({ rutina: { id: 'viernes', encendida: v } }), 'A las 9:00 a. m., con lo que de verdad hiciste.'),
      h('div.regla-salida.columna', h('strong', 'Cuando esté escrito'), opciones('Cómo salen en LinkedIn', s.linkedin, [['ok', 'Con mi OK'], ['solo', 'Sola, con freno']], (v) => ajustar({ salida: { linkedin: v } })), h('small', s.linkedin === 'solo' ? `Te avisa, espera ${duracion(s.espera)} y la aprueba por ti si no la detienes.` : 'Espera a que la apruebes.')),
      h('p.chica', { style: 'margin-top:14px' }, 'También desde otro chat: di "registra este logro en mi equipo" y aparece aquí.')))));
}
