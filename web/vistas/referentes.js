// Referentes: los videos que te gustan, desarmados toma por toma, y las cuentas que sigues de cerca.
import { api, avisar, boton, corto, fecha, h, hace, icono, intentar, numero, opciones, plural, preguntar, RED, segundos, subirArchivo, vacio, veces, ventana } from '../ui.js';
import { pedir } from '../app.js';
import { portada, reproductor, ritmo } from '../reproductor.js';
import { urlMedio } from '../pieza.js';

export const titulo = (ctx) => (ctx.ruta.id ? ctx.d.referencias.find((r) => r.id === Number(ctx.ruta.id))?.titulo || 'Referente' : 'Referentes');
const activa = new Map();
const SITUACION = { analizando: 'Midiendo cortes…', transcribiendo: 'Escuchando lo que dice…', error: 'No se pudo leer' };

export function agregar(ctx, { modo = 'enlace' } = {}) {
  const b = { modo, url: '', titulo: '', autor: '', notas: '', archivo: null, avance: 0 };
  ventana({ titulo: 'Agregar un video que te gusta', ancho: 560, cuerpo: ({ cerrar, refrescar }) => h('form.formulario', { onsubmit: intentar(async (e) => {
    e.preventDefault(); let r;
    if (b.modo === 'enlace') { if (!b.url.trim()) throw new Error('Pega el enlace del video.'); r = await api('/referencias/enlace', { url: b.url, titulo: b.titulo, notas: b.notas }); }
    else { if (!b.archivo) throw new Error('Elige el video.'); b.avance = 0.01; refrescar(); const f = await subirArchivo(b.archivo, (x) => { b.avance = x; refrescar(); }).catch((x) => { b.avance = 0; refrescar(); throw x; }); r = await api('/referencias/archivo', { nombre: f.nombre, titulo: b.titulo || b.archivo.name.replace(/\.\w+$/, ''), autor: b.autor }); }
    cerrar(); await ctx.recargar(); avisar(b.modo === 'enlace' ? 'Guardado en tus referentes.' : 'Guardado. Lo estoy midiendo.'); ctx.ir(`#/referentes/${r.id}`);
  }) },
  opciones('Cómo lo agregas', b.modo, [['enlace', 'Con el enlace'], ['archivo', 'Con el video']], (v) => { b.modo = v; refrescar(); }),
  b.modo === 'enlace' ? h('label.campo', { clave: 'c-url' }, h('span', 'Enlace de TikTok, Instagram o YouTube'), h('input', { type: 'url', placeholder: 'https://', value: b.url, oninput: (e) => { b.url = e.target.value; } }), h('small', 'Se guarda y se ve aquí. Para medir sus cortes hace falta el video: graba tu pantalla mientras lo ves y súbelo.'))
    : h('label.campo', { clave: 'c-archivo' }, h('span', 'El video (una grabación de tu pantalla sirve)'), h('input', { type: 'file', accept: 'video/mp4,video/quicktime,video/webm', onchange: (e) => { b.archivo = e.target.files[0]; refrescar(); } }), h('small', 'Mido los cortes, saco los cuadros y transcribo lo que dice. Se queda en tu computador.')),
  h('label.campo', { clave: 'c-titulo' }, h('span', 'Ponle un nombre'), h('input', { value: b.titulo, placeholder: 'Ej: el del escritorio con el café', oninput: (e) => { b.titulo = e.target.value; } })),
  b.modo === 'archivo' ? h('label.campo', { clave: 'c-autor' }, h('span', 'De quién es'), h('input', { value: b.autor, placeholder: '@usuario', oninput: (e) => { b.autor = e.target.value; } })) : h('label.campo', { clave: 'c-notas' }, h('span', '¿Qué te gustó? (opcional)'), h('textarea', { rows: 2, value: b.notas, oninput: (e) => { b.notas = e.target.value; } })),
  b.avance > 0 && h('progress', { value: b.avance, max: 1, 'aria-label': 'Subiendo' }),
  h('div.acciones.al-final', h('button.boton.fuerte', { type: 'submit', disabled: b.avance > 0 }, b.avance > 0 ? 'Subiendo…' : 'Agregar'))) });
}

function ficha(r) {
  const medio = portada(r);
  return h('li', { clave: `ref-${r.id}` }, h('a.ficha-ref', { href: `#/referentes/${r.id}` }, h('span.portada', medio ? h('img', { src: medio, alt: '', loading: 'lazy' }) : h('span.sin-portada', icono('play', 18), RED[r.red] || 'Video'), h('span.sobre', r.duracion ? h('span.marca', `${Math.round(r.duracion)} s`) : null)), h('strong', r.titulo), h('small', r.autor || RED[r.red], r.estado !== 'lista' ? ` · ${SITUACION[r.estado] || r.estado}` : r.desglose.length ? ` · ${plural(r.desglose.length, 'toma', 'tomas')}` : r.archivo ? ' · Por desarmar' : ' · Solo para ver')));
}
function cuentas(ctx) {
  const { d } = ctx; const b = ctx._cuenta || (ctx._cuenta = { usuario: '', red: 'instagram' });
  return h('section.seccion', { id: 'cuentas' }, h('header', h('h2', 'Cuentas que sigues de cerca')),
    h('form.fila-cuenta', { onsubmit: intentar(async (e) => { e.preventDefault(); await api('/cuentas', b); b.usuario = ''; await ctx.recargar(); }) }, opciones('Red', b.red, [['instagram', 'Instagram'], ['tiktok', 'TikTok']], (v) => { b.red = v; ctx.repintar(); }), h('input.entrada', { 'aria-label': 'Usuario', placeholder: '@usuario de tu competencia o referente', value: b.usuario, oninput: (e) => { b.usuario = e.target.value; } }), h('button.boton', { type: 'submit' }, 'Agregar')),
    d.cuentas.length ? h('ul.filas', d.cuentas.map((k) => h('li.cuenta', { clave: `k-${k.id}` }, h('div', h('h3', h('a', { href: k.red === 'tiktok' ? `https://www.tiktok.com/@${k.usuario}` : `https://www.instagram.com/${k.usuario}/`, target: '_blank', rel: 'noopener' }, `@${k.usuario}`)), h('small', RED[k.red], k.datos.seguidores ? ` · ${corto(k.datos.seguidores)} seguidores` : '', k.revisado ? ` · revisada ${hace(k.revisado)}` : '')),
      h('div.acciones', k.red === 'instagram' && d.conexiones.instagram.otrasCuentas && boton('Ver qué le funciona', async () => { await api(`/cuentas/${k.id}/revisar`, {}); await ctx.recargar(); }, { tipo: 'chico', clave: `rev-${k.id}`, espera: 'Revisando…' }), h('button.solo-icono', { type: 'button', 'aria-label': `Quitar @${k.usuario}`, onclick: intentar(async () => { await api(`/cuentas/${k.id}`, {}, 'DELETE'); await ctx.recargar(); }) }, icono('cerrar', 16))),
      k.datos.destacados?.length > 0 && h('ul.destacados', k.datos.destacados.map((m) => h('li', { clave: m.id }, h('strong.num', `${veces(m.veces)}×`), h('a', { href: m.url, target: '_blank', rel: 'noopener' }, m.texto || 'Sin texto'), h('small', `${numero(m[k.datos.medida])} ${k.datos.medida === 'vistas' ? 'vistas' : 'me gusta'} · ${fecha(m.fecha, { day: 'numeric', month: 'short' })}`)))), k.revisado && !k.datos.destacados?.length && h('small', 'Ningún video reciente se salió de lo normal.')))) : h('p.tenue', { style: 'padding:12px 0' }, 'Agrega aquí a tu competencia.'),
    !d.conexiones.instagram.otrasCuentas && h('p.chica', { style: 'margin-top:10px' }, 'Con Instagram conectado por Facebook puedo ver qué publicaciones de estas cuentas se salieron de lo normal. TikTok no permite leer cuentas ajenas: de ahí trae los enlaces. ', h('a', { href: '#/conexiones?ver=instagram' }, 'Ver cómo')));
}

function detalle(ctx, r) {
  const i = Math.min(activa.get(r.id) ?? 0, Math.max(0, r.desglose.length - 1)); const t = r.desglose[i]; const elegir = (k) => { activa.set(r.id, k); ctx.repintar(); };
  const limites = [0, ...r.cortes, r.duracion || 0]; const tramos = r.desglose.length ? r.desglose.map((b) => ({ ...b, nombre: b.funcion })) : limites.slice(1).map((f, k) => ({ desde: limites[k], hasta: f }));
  return h('div', { clave: `ref-${r.id}` },
    h('p.migas', h('a', { href: '#/referentes' }, 'Referentes')),
    h('header.encabezado', h('div', h('h1', r.titulo), h('p', r.autor || RED[r.red], r.url && [' · ', h('a', { href: r.url, target: '_blank', rel: 'noopener' }, `Ver en ${RED[r.red]}`)], r.publicado && ` · ${fecha(r.publicado, { day: 'numeric', month: 'short', year: 'numeric' })}`)),
      h('div.acciones', boton('Pedir un guion así', () => pedir('guion', `Escribe un guion con la estructura de la referencia ${r.id} ("${r.titulo}"). Toma el ritmo y la función de cada toma, no sus frases.`, { titulo: `Guion con la estructura de "${r.titulo}"`, datos: { referencia_id: r.id } }), { tipo: 'fuerte', clave: `asi-${r.id}` }),
        h('button.solo-icono', { type: 'button', 'aria-label': 'Quitar esta referencia', onclick: intentar(async () => { if (!(await preguntar({ titulo: '¿Quitar esta referencia?', detalle: r.archivo ? 'Se borra de este panel junto con la copia del video que está en su carpeta. El original no se toca.' : 'Se borra de este panel.', si: 'Quitar', peligro: true }))) return; await api(`/referencias/${r.id}`, {}, 'DELETE'); ctx.ir('#/referentes'); await ctx.recargar(); }) }, icono('basura')))),
    h('div.con-monitor',
      h('div',
        r.leccion && h('p.leccion', r.leccion),
        r.estado === 'error' && h('p.nota.mal', r.datos.error || 'No pude leer el video.'), SITUACION[r.estado] && r.estado !== 'error' && h('p.nota.fria', SITUACION[r.estado]),
        r.duracion && h('div', h('p.dato-ritmo', h('strong', r.cortes.length ? `Un plano cada ${(r.duracion / (r.cortes.length + 1)).toFixed(1).replace('.', ',')} s` : 'Un solo plano'), h('small', `${r.cortes.length ? plural(r.cortes.length, 'corte', 'cortes') : 'Sin cortes'} en ${Math.round(r.duracion)} segundos`)), ritmo(tramos, r.duracion, { activo: r.desglose.length ? i : -1, alElegir: r.desglose.length ? elegir : undefined })),
        r.desglose.length ? h('ol.desglose', r.desglose.map((b, k) => h('li', { clave: `b${k}`, class: k === i ? 'activo' : '' }, h('button', { type: 'button', 'aria-pressed': String(k === i), onclick: () => elegir(k) }, h('span.num.tiempo', `${segundos(b.desde)}`), h('span', h('strong', b.funcion), b.dice && h('q', b.dice), h('span.se-ve', b.pantalla), h('span.truco', b.truco))))))
          : r.archivo ? vacio('Todavía sin desarmar', 'Greta lo mira cuadro por cuadro y te dice qué hace cada toma y cómo repetir la técnica.', boton('Que Greta lo desarme', () => pedir('referencia', `Desarma la referencia ${r.id} toma por toma: qué función cumple cada una y qué truco usa.`, { titulo: `Desarmar: ${r.titulo}`, datos: { referencia_id: r.id } }), { clave: `des-${r.id}` })) : vacio('De este solo tengo el enlace', 'Las redes no dejan bajar videos ajenos. Si quieres desarmarlo toma por toma, graba tu pantalla mientras lo ves y sube esa grabación.', h('button.boton', { type: 'button', onclick: () => agregar(ctx, { modo: 'archivo' }) }, icono('subir', 17), 'Subir la grabación')),
        r.transcripcion && h('details.transcripcion', h('summary', 'Lo que dice'), h('pre', r.transcripcion)),
        (r.datos.nota || r.datos.notas) && h('p.chica', { style: 'margin-top:18px' }, r.datos.notas || r.datos.nota)),
      h('aside.lado-monitor', reproductor(r, t ? { desde: t.desde, hasta: t.hasta } : {}), t && h('p.pie-monitor', h('strong', t.funcion), h('span.num', `${segundos(t.desde)} – ${segundos(t.hasta)}`)), r.hoja && h('a.chica', { href: urlMedio(r.hoja), target: '_blank' }, 'Ver todos los cuadros en una imagen'))));
}
export function vista(ctx) {
  const { d, ruta } = ctx;
  if (ruta.id) { const r = d.referencias.find((x) => x.id === Number(ruta.id)); return r ? detalle(ctx, r) : h('div', { clave: 'ref-no' }, vacio('Esa referencia ya no está', '', h('a.boton', { href: '#/referentes' }, 'Ver todas'))); }
  const orden = [...d.referencias].sort((a, b) => Number(Boolean(b.archivo)) - Number(Boolean(a.archivo)) || a.id - b.id);
  return h('div', { clave: 'referentes' },
    h('header.encabezado', h('div', h('h1', 'Referentes'), h('p', 'Los videos que te gustan. Greta los desarma y Tomás usa sus fragmentos para mostrarte cómo editar cada toma. Se estudia la estructura; no se copian frases ni personajes.')), h('button.boton.fuerte', { type: 'button', onclick: () => agregar(ctx) }, icono('mas', 17), 'Agregar video')),
    orden.length ? h('ul.galeria', orden.map((r) => ficha(r))) : vacio('Sin referentes todavía', 'Trae los videos que te gustan: con ellos se arma el estilo de tus guiones.'),
    cuentas(ctx));
}
