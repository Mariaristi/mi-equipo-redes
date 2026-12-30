// Radar: qué está pasando y cuál noticia sirve para un video.
import { elegirAudio } from '../audios.js';
import { api, avisar, boton, h, hace, icono, intentar, opciones, plural, vacio, ventana } from '../ui.js';
import { pedir } from '../app.js';

let tema = 'todos'; let pregunta = ''; let todas = false;
export const titulo = () => 'Radar';

export function ajustarBusquedas(ctx) {
  const b = ctx.d.radarEstado.busquedas.map((x) => ({ ...x, palabras: (x.palabras || []).join(', ') }));
  ventana({ titulo: 'Qué vigila Simón', ancho: 640, cuerpo: ({ cerrar, refrescar }) => h('form.formulario', { onsubmit: intentar(async (e) => { e.preventDefault(); await api('/radar/busquedas', { busquedas: b.map((x) => ({ ...x, palabras: x.palabras.split(',') })) }); cerrar(); avisar('Guardado. Simón vuelve a leer con esto.'); api('/radar/actualizar', {}).catch(() => {}); }) },
    h('p.tenue', 'Cada tema es una búsqueda en Google Noticias. Escríbela como la escribirías tú.'),
    b.map((x, i) => h('div.fila-busqueda', { clave: `b${i}` }, h('input.entrada', { 'aria-label': 'Tema', placeholder: 'Tema', value: x.tema, oninput: (e) => { x.tema = e.target.value; } }), h('input.entrada', { 'aria-label': 'Búsqueda', placeholder: 'Búsqueda', value: x.busca, oninput: (e) => { x.busca = e.target.value; } }), h('button.solo-icono', { type: 'button', 'aria-label': `Quitar ${x.tema}`, onclick: () => { b.splice(i, 1); refrescar(); } }, icono('cerrar', 16)))),
    h('div.acciones', { style: 'justify-content:space-between' }, h('button.boton.chico', { type: 'button', onclick: () => { b.push({ tema: '', busca: '', palabras: '' }); refrescar(); } }, icono('mas', 16), 'Agregar tema'), h('button.boton.fuerte', { type: 'submit' }, 'Guardar'))) });
}
function novedad(r, ctx, guardada) {
  return h('li', { clave: `r-${r.id}` }, h('article.novedad', h('span.puntaje.num', { title: 'Puntaje de 0 a 100: qué tan reciente es, cuántos medios la cuentan y si encaja con tus temas' }, r.puntaje),
    h('div', h('h3', h('a', { href: r.url, target: '_blank', rel: 'noopener' }, r.titulo)), h('p.detalle', h('span', r.fuente), h('span', r.motivo), h('span', r.tema)), r.resumen && h('p.resumen', r.resumen)),
    h('div.acciones', boton('Pedir guion', async () => { await api(`/radar/${r.id}`, { estado: 'usado' }); await pedir('guion', `Escribe un guion sobre esta novedad: "${r.titulo}" (${r.fuente}, ${r.url}). Verifica el dato en la fuente antes de afirmarlo y dime qué tengo que probar yo.`, { titulo: `Guion: ${r.titulo}`, datos: { radar_id: r.id } }); }, { tipo: 'chico', clave: `gr-${r.id}` }),
      h('button.solo-icono', { type: 'button', 'aria-label': guardada ? 'Quitar de guardadas' : 'Guardar para después', title: guardada ? 'Quitar de guardadas' : 'Guardar para después', 'aria-pressed': String(Boolean(guardada)), onclick: intentar(async () => { await api(`/radar/${r.id}`, { estado: guardada ? 'nuevo' : 'guardado' }); await ctx.recargar(); }) }, icono('guardar', 18, guardada)),
      !guardada && h('button.solo-icono', { type: 'button', 'aria-label': `Descartar: ${r.titulo}`, title: 'No me interesa', onclick: intentar(async () => { await api(`/radar/${r.id}`, { estado: 'descartado' }); await ctx.recargar(); }) }, icono('cerrar')))));
}
export function vista(ctx) {
  const { d } = ctx; const temas = [...new Set(d.radar.map((r) => r.tema))]; if (tema !== 'todos' && !temas.includes(tema)) tema = 'todos';
  const lista = d.radar.filter((r) => tema === 'todos' || r.tema === tema); const caidas = d.radarEstado.salud.filter((s) => !s.ok); const conPlex = d.conexiones.perplexity.lista;
  const investigar = intentar(async (e) => { e.preventDefault(); const q = pregunta.trim(); if (!q) return; if (conPlex) { const r = await api('/radar/investigar', { pregunta: q }); avisar(`${plural(r.nuevas ?? r.length ?? 0, 'resultado nuevo', 'resultados nuevos')} en el radar.`); tema = 'todos'; await ctx.recargar(); } else await pedir('radar', q, { titulo: `Investigar: ${q}` }); pregunta = ''; ctx.repintar(); });
  return h('div', { clave: 'radar' },
    h('header.encabezado', h('div', h('h1', 'Radar'), h('p', `Simón lee ${plural(d.radarEstado.salud.length, 'fuente', 'fuentes')} cada tres horas y junta la misma noticia cuando la cuentan varios medios. ${d.radarEstado.ultima ? `Última lectura: ${hace(d.radarEstado.ultima)}.` : 'Leyendo por primera vez…'}`)),
      h('div.acciones', boton('Leer ahora', async () => { const r = await api('/radar/actualizar', {}); avisar(r?.nuevas ? `${plural(r.nuevas, 'novedad', 'novedades')} en el radar.` : 'Todo leído.'); await ctx.recargar(); }, { clave: 'leer', espera: 'Leyendo…' }), d.conexiones.buffer.lista && h('button.boton', { type: 'button', clave: 'audios', onclick: () => elegirAudio() }, icono('nota', 17), 'Audios en tendencia'), h('button.boton.quieto', { type: 'button', onclick: () => ajustarBusquedas(ctx) }, 'Cambiar temas'))),
    h('form.pedir.investigar', { onsubmit: investigar }, icono('buscar'), h('input', { value: pregunta, 'aria-label': 'Investigar un tema', placeholder: conPlex ? 'Pregúntale a Perplexity: "novedades de esta semana en CapCut"' : 'Investigar un tema: "qué cambió en CapCut esta semana"', oninput: (e) => { pregunta = e.target.value; } }), h('button.boton.chico', { type: 'submit' }, conPlex ? 'Buscar en Perplexity' : 'Pedírselo a Simón')),
    !conPlex && h('p.chica', { style: 'margin:8px 2px 0' }, 'Si conectas Perplexity, la respuesta llega aquí mismo con sus fuentes. ', h('a', { href: '#/conexiones?ver=perplexity' }, 'Conectarlo')),
    d.guardados.length > 0 && h('section.seccion', h('header', h('h2', 'Guardadas')), h('ul.filas', d.guardados.map((r) => novedad(r, ctx, true)))),
    h('section.seccion', h('header', h('h2', 'Novedades'), temas.length > 1 && opciones('Tema', tema, [['todos', 'Todo'], ...temas.map((t) => [t, t])], (v) => { tema = v; ctx.repintar(); })),
      lista.length ? h('ul.filas', lista.slice(0, todas ? 200 : 20).map((r) => novedad(r, ctx))) : vacio('Nada nuevo por aquí', d.radarEstado.ultima ? 'Descartaste todo o no hay noticias de tus temas. Simón vuelve a leer en un rato.' : 'La primera lectura tarda unos segundos.'),
      lista.length > 20 && !todas && h('button.boton.mas', { type: 'button', onclick: () => { todas = true; ctx.repintar(); } }, `Ver las ${lista.length}`)),
    caidas.length > 0 && h('p.chica', { style: 'margin-top:16px' }, `Hoy no respondieron: ${caidas.map((s) => s.fuente).join(', ')}.`));
}
