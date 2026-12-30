// Estadísticas: cómo vas y qué repetir. Con pocos videos, lo dice en vez de adivinar.
import { api, avisar, boton, corto, deCampo, fecha, h, icono, intentar, numero, opciones, paraCampo, plural, RED, vacio, veces, ventana } from '../ui.js';
import { barras, linea, mapaHoras } from '../graficas.js';

const f = { red: '', dias: 90, tabla: false }; let datos = null;
export const titulo = () => 'Estadísticas';
export async function traer() { datos = await api(`/metricas?red=${f.red}&dias=${f.dias}`); }

function anotar(ctx, previo) {
  const b = { red: 'tiktok', titulo: '', url: '', publicado: paraCampo(new Date()), ...(previo ? { ...previo, publicado: paraCampo(previo.publicado) } : {}) }; const n = (k, t, ayuda) => h('label.campo', h('span', t), h('input', { type: 'number', min: 0, step: 'any', inputmode: 'numeric', value: b[k] ?? '', oninput: (e) => { b[k] = e.target.value; } }), ayuda && h('small', ayuda));
  ventana({ titulo: previo ? 'Actualizar números' : 'Anotar un video', ancho: 620, cuerpo: ({ cerrar, refrescar }) => h('form.formulario', { onsubmit: intentar(async (e) => { e.preventDefault(); await api('/metricas', { ...b, publicado: deCampo(b.publicado) }); cerrar(); await ctx.recargar(); avisar('Anotado.'); }) },
    opciones('Red', b.red, [['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn']], (v) => { b.red = v; refrescar(); }),
    h('label.campo', h('span', 'Título'), h('input', { value: b.titulo, required: true, list: 'mis-guiones', oninput: (e) => { b.titulo = e.target.value; } }), h('datalist', { id: 'mis-guiones' }, ctx.d.guiones.map((g) => h('option', { value: g.titulo })))),
    h('div.fila', h('label.campo', h('span', 'Publicado'), h('input', { type: 'datetime-local', value: b.publicado, required: true, oninput: (e) => { b.publicado = e.target.value; } })), n('duracion', 'Dura (segundos)')),
    h('div.fila', n('vistas', 'Vistas'), n('me_gusta', 'Me gusta'), n('comentarios', 'Comentarios')), h('div.fila', n('compartidos', 'Compartidos'), n('guardados', 'Guardados'), n('seg_vistos', 'Tiempo medio visto (s)')),
    h('p.chica', 'En TikTok están en el video, en "Más datos". Llena solo los que tengas: lo que falta queda vacío, no en cero.'), h('div.acciones.al-final', h('button.boton.fuerte', { type: 'submit' }, 'Guardar'))) });
}

export function vista(ctx) {
  const { d } = ctx; const r = datos; const conRed = d.conexiones.buffer.lista || d.conexiones.instagram.lista; const cambiar = (k) => intentar(async (v) => { f[k] = v; await traer(); ctx.repintar(); });
  if (!r) { traer().then(() => ctx.repintar()).catch(() => {}); return h('div', { clave: 'est-0' }, h('p.cargando', 'Sumando…')); }
  const anotarBoton = h('button.boton', { type: 'button', onclick: () => anotar(ctx) }, icono('mas', 17), 'Anotar un video');
  const cabeza = h('header.encabezado', h('div', h('h1', 'Estadísticas'), h('p', conRed ? 'Se actualizan solas varias veces al día mientras el panel esté abierto. Iris solo saca conclusiones cuando hay videos suficientes.' : 'Conecta Buffer o Instagram y los números llegan solos. También puedes anotarlos a mano.')), h('div.acciones', conRed && boton('Actualizar', async () => { const x = await api('/sincronizar', { que: 'numeros' }); avisar(`${plural(x.numeros, 'video actualizado', 'videos actualizados')}.`); await ctx.recargar(); }, { clave: 'act', espera: 'Trayendo…' }), anotarBoton));
  if (!r.n && !r.videos.length && !f.red) return h('div', { clave: 'estadisticas' }, cabeza, vacio('Todavía no hay números', 'Tu cuenta apenas empieza. Con el primer video ves tus vistas; con cinco, Iris empieza a comparar; con unos veinte se ve qué hora y qué duración te sirven.', !conRed && h('a.boton.fuerte', { href: '#/conexiones' }, 'Conectar mis redes')), r.seguidores.length > 1 && h('section.seccion', h('header', h('h2', 'Seguidores')), linea(r.seguidores)));
  const t = r.totales; const dato = (n, x) => n !== null && h('div', h('dt', x), h('dd.num', { title: numero(n) }, corto(n)));
  const red1 = f.red || (new Set(r.seguidores.map((s) => s.red)).size === 1 ? r.seguidores[0]?.red : ''); const seg = red1 ? r.seguidores.filter((s) => s.red === red1) : [];
  const variasRedes = new Set(r.ranking.map((v) => v.red)).size > 1;
  return h('div', { clave: 'estadisticas' }, cabeza,
    h('div.fila-filtros', opciones('Red', f.red, [['', 'Todas'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn']], cambiar('red')), opciones('Periodo', f.dias, [[30, '30 días'], [90, '90 días'], [365, 'Un año']], cambiar('dias'))),
    r.n ? [h('div.cifras', h('div.cifra-mayor', h('strong.num', corto(r.tipica)), h('span', 'vistas en un video normal tuyo', h('small', `La mitad de tus ${r.n} videos hizo más; la otra mitad, menos.`))), h('dl', dato(t.vistas, 'Vistas'), dato(t.me_gusta, 'Me gusta'), dato(t.comentarios, 'Comentarios'), dato(t.compartidos, 'Compartidos'), dato(t.guardados, 'Guardados'))),
      h('section.seccion', h('header', h('h2', 'Lo que dicen los números')), h('ul.lecturas', r.lecturas.map((l, i) => h('li', { clave: `l${i}` }, h('p', l.texto), r.n >= 5 && h('small', l.firme ? 'Con datos suficientes' : 'Todavía son pocos videos'))))),
      h('section.seccion', h('header', h('h2', 'Tus videos, del más visto al menos'), h('button.boton.quieto.chico', { type: 'button', 'aria-pressed': String(f.tabla), onclick: () => { f.tabla = !f.tabla; ctx.repintar(); } }, f.tabla ? 'Ver gráfica' : 'Ver tabla')),
        f.tabla ? h('div.desliza', h('table.tabla', h('thead', h('tr', ['Video', 'Red', 'Publicado', 'Vistas', 'Me gusta', 'Coment.', 'Comp.', 'Guard.', 'Visto', ''].map((x) => h('th', x)))), h('tbody', r.ranking.map((v) => h('tr', { clave: v.id }, h('td', v.url ? h('a', { href: v.url, target: '_blank', rel: 'noopener' }, v.titulo) : v.titulo), h('td', RED[v.red]), h('td', fecha(v.publicado, { day: 'numeric', month: 'short' })), [v.vistas, v.me_gusta, v.comentarios, v.compartidos, v.guardados].map((x) => h('td.num', numero(x))), h('td.num', v.retencion ? `${Math.round(v.retencion * 100)} %` : '—'), h('td', v.origen === 'a mano' && h('span.acciones', h('button.solo-icono', { type: 'button', 'aria-label': `Actualizar ${v.titulo}`, onclick: () => anotar(ctx, v) }, icono('lapiz', 15)), h('button.solo-icono', { type: 'button', 'aria-label': `Borrar ${v.titulo}`, onclick: intentar(async () => { await api(`/metricas/${v.id}`, {}, 'DELETE'); await ctx.recargar(); }) }, icono('cerrar', 15)))))))))
          : barras(r.ranking.slice(0, 12).map((v) => ({ clave: v.id, nombre: v.titulo, nota: variasRedes && RED[v.red], valor: v.vistas, detalle: [`${veces(v.veces)} veces lo normal`, `${RED[v.red]} · ${fecha(v.publicado, { day: 'numeric', month: 'short' })}`, v.retencion && `Lo ven hasta el ${Math.round(v.retencion * 100)} %`].filter(Boolean) })), { marca: r.tipica, nombreMarca: 'Lo normal' })),
      h('div.dos-iguales', h('section.seccion', h('header', h('h2', 'Cuándo publicaste y cómo te fue')), mapaHoras(r.mapa), h('small', 'Vistas típicas en cada momento. Los espacios vacíos son horas que no has probado.')),
        h('section.seccion', h('header', h('h2', 'Cuánto duran')), r.duraciones.length ? barras(r.duraciones.map((x) => ({ clave: x.nombre, nombre: x.nombre, valor: x.vistas, detalle: [plural(x.n, 'video', 'videos')] })), { unidad: 'vistas típicas' }) : h('p.tenue', { style: 'padding:12px 0' }, 'Anota la duración de tus videos para comparar.')))]
      : vacio('Nada en este periodo', 'Cambia la red o amplía los días.'),
    seg.length > 1 && h('section.seccion', h('header', h('h2', `Seguidores en ${RED[red1]}`), h('small', `${numero(seg.at(-1).seguidores)} hoy`)), linea(seg)));
}
