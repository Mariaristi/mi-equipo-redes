// Guiones: qué decir, qué se ve y, al lado, el pedazo de video que muestra cómo editar cada toma.
import { api, avisar, boton, copiar, cuando, deCampo, duracion, enLista, estadoPieza, fecha, h, hace, hora, icono, intentar, opciones, paraCampo, plural, punto, RED, segundos, subirArchivo, vacio, ventana } from '../ui.js';
import { cabeza } from '../oficina.js';
import { pedir } from '../app.js';
import { abrirPieza, urlMedio } from '../pieza.js';
import { portada, reproductor, ritmo } from '../reproductor.js';

const ETAPAS = [['listo', 'Por grabar'], ['grabado', 'Grabado'], ['editado', 'Editado'], ['publicado', 'Publicado']];
const NOMBRE = Object.fromEntries(ETAPAS);
export const titulo = (ctx) => (ctx.ruta.id ? ctx.d.guiones.find((g) => g.id === Number(ctx.ruta.id))?.titulo || 'Guion' : 'Guiones');
const angosto = matchMedia('(max-width: 1080px)'); let alCambiarAncho = () => {}; angosto.addEventListener('change', () => alCambiarAncho());
const vistaDe = new Map(); // toma y referencia que se están mirando, por guion
const mirar = (id) => { if (!vistaDe.has(id)) vistaDe.set(id, { toma: 0, ref: 0, corrige: -1, borrador: null, sonido: false }); return vistaDe.get(id); };

// ————— Lista —————
function tarjeta(g, ctx) {
  const refs = [...new Set(g.tomas.flatMap((t) => t.refs.map((r) => r.id)))].map((id) => ctx.d.referencias.find((r) => r.id === id)).filter(Boolean);
  return h('li', { clave: `g-${g.id}` }, h('a.guion', { href: `#/guiones/${g.id}` },
    h('div.guion-fecha', g.fecha ? [h('strong.num', new Date(g.fecha).getDate()), h('span', fecha(g.fecha, { month: 'short' })), h('small', hora(g.fecha))] : h('small', 'Sin fecha')),
    h('div', h('h2', g.titulo), h('p.gancho-lista', `"${g.ganchos[g.gancho]?.texto || g.tomas[0]?.dices || ''}"`), h('p.detalle', h('span', g.formato), h('span', `${g.duracion} s`), h('span', enLista(g.redes.map((r) => RED[r]))), h('span', NOMBRE[g.estado] || g.estado))),
    h('div.guion-refs', { 'aria-hidden': 'true' }, refs.slice(0, 3).map((r) => (portada(r) ? h('img', { src: portada(r), alt: '', loading: 'lazy' }) : h('span.sin-portada', icono('play', 12)))))));
}

// ————— Teleprompter —————
function teleprompter(g) {
  const conVoz = g.tomas.some((t) => t.dices); const lineas = g.tomas.map((t, i) => ({ i, texto: conVoz ? t.dices : t.texto, pantalla: t.pantalla })).filter((l) => l.texto);
  const e = { anda: false, vel: 1, espejo: false, y: 0 }; let id; let antes = 0; const total = Math.max(6, g.duracion);
  const rollo = h('div.rollo', h('div.aire'), lineas.map((l) => h('p', l.texto, h('small', l.pantalla))), h('div.aire'));
  const avance = h('div.avance', h('i')); let botonAnda;
  const paso = (t) => { if (!e.anda) return; const dt = Math.min(60, t - antes); antes = t; const largo = rollo.scrollHeight - caja.clientHeight; e.y = Math.min(largo, e.y + (largo / (total * 1000)) * dt * e.vel); pinta(largo); if (e.y >= largo) { alternar(false); return; } id = requestAnimationFrame(paso); };
  const pinta = (largo = rollo.scrollHeight - caja.clientHeight) => { rollo.style.transform = `translateY(${-e.y}px)`; avance.firstChild.style.transform = `scaleX(${largo ? e.y / largo : 0})`; };
  const alternar = (v = !e.anda) => { e.anda = v; if (v) { if (e.y >= rollo.scrollHeight - caja.clientHeight - 2) e.y = 0; antes = performance.now(); id = requestAnimationFrame(paso); } else cancelAnimationFrame(id); botonAnda.replaceChildren(icono(v ? 'pausa' : 'play'), v ? 'Pausa' : 'Andar'); };
  const cerrar = () => { cancelAnimationFrame(id); removeEventListener('keydown', teclas, true); if (document.fullscreenElement) document.exitFullscreen(); caja.close(); caja.remove(); };
  const teclas = (ev) => { if (ev.key === ' ') { ev.preventDefault(); alternar(); } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') { ev.preventDefault(); e.y = Math.max(0, e.y + (ev.key === 'ArrowUp' ? -90 : 90)); pinta(); } else if (ev.key === 'Home') { e.y = 0; pinta(); } };
  const velocidad = h('input', { type: 'range', min: 0.5, max: 1.8, step: 0.05, value: 1, 'aria-label': 'Velocidad', oninput: (ev) => { e.vel = Number(ev.target.value); } });
  botonAnda = h('button.boton.fuerte', { type: 'button', onclick: () => alternar() });
  const caja = h('dialog.teleprompter', { 'aria-label': `Teleprompter: ${g.titulo}`, oncancel: (ev) => { ev.preventDefault(); cerrar(); } }, avance, h('div.mira', { 'aria-hidden': 'true' }), rollo, h('footer', botonAnda, h('button.boton', { type: 'button', onclick: () => { e.y = 0; pinta(); } }, 'Al principio'), h('label', 'Lento', velocidad, 'Rápido'), h('button.boton', { type: 'button', onclick: () => { e.espejo = !e.espejo; caja.classList.toggle('espejo', e.espejo); } }, 'Espejo'), h('button.boton', { type: 'button', onclick: () => caja.requestFullscreen?.() }, 'Pantalla completa'), h('button.boton.quieto', { type: 'button', onclick: cerrar }, 'Salir')));
  document.body.append(caja); addEventListener('keydown', teclas, true); caja.showModal(); alternar(false); pinta();
}

// ————— Una toma —————
function toma(g, t, i, m, ctx) {
  const { d } = ctx; const activa = m.toma === i; const poner = (ref = 0) => { m.toma = i; m.ref = ref; ctx.repintar(); };
  if (m.corrige === i) {
    const b = m.borrador; const campo = (k, nombre, filas = 2) => h('label.campo', { clave: k }, h('span', nombre), h('textarea', { rows: filas, value: b[k], oninput: (e) => { b[k] = e.target.value; } }));
    return h('li.toma.corrige', { clave: `t${i}` }, h('form.formulario', { onsubmit: intentar(async (e) => { e.preventDefault(); const tomas = g.tomas.map((x, k) => (k === i ? { ...x, ...b, desde: Number(b.desde), hasta: Number(b.hasta) } : x)); await api('/guiones', { id: g.id, tomas }); m.corrige = -1; avisar('Guardado. Tomás toma nota de cómo lo dices tú.'); await ctx.recargar(); }) },
      campo('dices', 'Lo que dices', 3), campo('pantalla', 'Lo que se ve'), campo('texto', 'Texto en pantalla', 1), campo('editar', 'Cómo editarla', 3),
      h('div.fila', h('label.campo', h('span', 'Empieza (s)'), h('input', { type: 'number', min: 0, step: 0.1, value: b.desde, oninput: (e) => { b.desde = e.target.value; } })), h('label.campo', h('span', 'Termina (s)'), h('input', { type: 'number', min: 0, step: 0.1, value: b.hasta, oninput: (e) => { b.hasta = e.target.value; } }))),
      h('div.acciones.al-final', h('button.boton', { type: 'button', onclick: () => { m.corrige = -1; ctx.repintar(); } }, 'Cancelar'), h('button.boton.fuerte', { type: 'submit' }, 'Guardar'))));
  }
  return h('li.toma', { clave: `t${i}`, class: activa ? 'activa' : '', id: `toma-${i}` },
    h('button.toma-tiempo', { type: 'button', 'aria-pressed': String(activa), 'aria-label': `Toma ${i + 1}, del segundo ${t.desde} al ${t.hasta}. Ver cómo editarla`, onclick: () => poner() }, h('strong.num', i + 1), h('span.num', segundos(t.desde))),
    h('div.toma-cuerpo',
      t.dices ? h('p.dices', t.dices) : h('p.dices.callado', t.texto ? `"${t.texto}"` : 'Sin voz', h('small', t.texto ? 'Texto en pantalla, sin voz' : '')),
      h('dl', h('dt', 'Se ve'), h('dd', t.pantalla), t.dices && t.texto && [h('dt', 'Texto'), h('dd', t.texto)], h('dt', 'Edición'), h('dd', t.editar)),
      h('div.toma-pie', t.refs.map((x, k) => { const r = d.referencias.find((y) => y.id === x.id); return r && h('button.ref-chica', { type: 'button', clave: `r${k}`, 'aria-pressed': String(activa && m.ref === k), onclick: () => poner(k) }, portada(r) ? h('img', { src: portada(r), alt: '' }) : icono('play', 14), h('span', x.que)); }),
        h('button.boton.quieto.chico', { type: 'button', onclick: () => { m.corrige = i; m.toma = i; m.borrador = { dices: t.dices, pantalla: t.pantalla, texto: t.texto, editar: t.editar, desde: t.desde, hasta: t.hasta }; ctx.repintar(); } }, icono('lapiz', 15), 'Corregir')),
      activa && angosto.matches && h('div.monitor-dentro', monitorDe(g, m, ctx))));
}
function monitorDe(g, m, ctx) {
  const t = g.tomas[m.toma] || g.tomas[0]; const x = t?.refs[m.ref] || t?.refs[0]; const r = x && ctx.d.referencias.find((y) => y.id === x.id);
  return h('div.monitor-caja', { clave: 'monitor' },
    t?.refs.length > 1 && opciones('Referencias de esta toma', m.ref, t.refs.map((_, k) => [k, `Referencia ${k + 1}`]), (k) => { m.ref = k; ctx.repintar(); }),
    reproductor(r, x || {}),
    x && h('div.pie-monitor', h('p', h('strong', 'Mira esto: '), x.que), r && h('small', h('a', { href: `#/referentes/${r.id}` }, r.autor || r.titulo), x.hasta > x.desde && r.archivo ? ` · del ${segundos(x.desde)} al ${segundos(x.hasta)}` : r.archivo ? '' : ' · video completo')));
}

// ————— Video terminado: revisión y salida —————
const subida = new Map();
function parteVideo(g, ctx) {
  const s = subida.get(g.id); const rv = g.revision?.puntos; const piezas = ctx.d.piezas.filter((p) => p.guion_id === g.id);
  const recibir = intentar(async (archivo) => {
    if (!archivo) return; subida.set(g.id, { avance: 0.01 }); ctx.repintar();
    try { const f = await subirArchivo(archivo, (x) => { subida.set(g.id, { avance: x }); ctx.repintar(); }); subida.set(g.id, { avance: 1, midiendo: true }); ctx.repintar(); await api(`/guiones/${g.id}/video`, { nombre: f.nombre }); avisar('Vera ya lo revisó.'); } finally { subida.delete(g.id); await ctx.recargar(); }
  });
  return h('section.seccion', { id: 'video' }, h('header', h('h2', 'Tu video'), g.video && h('small', `Revisado ${hace(g.revision.cuando)}`)),
    s ? h('div.vacio', h('h3', s.midiendo ? 'Vera lo está revisando…' : 'Subiendo…'), h('progress', { max: 1, value: s.midiendo ? undefined : s.avance, 'aria-label': 'Avance' }))
      : h('div.con-video', { class: g.video ? 'tiene' : '' },
        g.video && h('video.mi-video', { src: urlMedio(g.video), controls: true, playsinline: true, preload: 'metadata' }),
        h('div', rv && h('ul.revision', rv.map((p, i) => h('li', { clave: `v${i}`, class: `n-${p.nivel}` }, h('span.senal', { 'aria-label': { bien: 'Bien', aviso: 'Ojo', mal: 'Arreglar', dato: 'Dato' }[p.nivel] }, icono({ bien: 'visto', aviso: 'alerta', mal: 'cerrar', dato: 'reloj' }[p.nivel], 15)), h('div', h('strong', p.que), h('small', p.detalle))))),
          h('label.soltar', { ondragover: (e) => { e.preventDefault(); e.currentTarget.classList.add('encima'); }, ondragleave: (e) => e.currentTarget.classList.remove('encima'), ondrop: (e) => { e.preventDefault(); e.currentTarget.classList.remove('encima'); recibir(e.dataTransfer.files[0]); } }, h('input', { type: 'file', accept: 'video/mp4,video/quicktime,video/webm', onchange: (e) => recibir(e.target.files[0]) }), icono('subir', 20), h('span', h('strong', g.video ? 'Cambiar por otra versión' : 'Suelta aquí el video editado'), h('small', g.video ? '' : 'Vera mide formato, volumen, silencios y ritmo contra la referencia.'))))),
    g.video && h('div.salidas', piezas.length ? h('ul.filas', piezas.map((p) => h('li.salida', { clave: `p${p.id}` }, h('div', h('strong', RED[p.red]), h('small', p.fecha ? cuando(p.fecha) : 'Sin fecha')), punto(estadoPieza(p)), h('button.boton.chico', { type: 'button', class: p.estado === 'por_aprobar' ? 'tinta' : '', onclick: () => abrirPieza(p.id, ctx) }, p.estado === 'por_aprobar' ? 'Revisar y aprobar' : 'Ver')))) : null,
      piezas.length < g.redes.length && boton(piezas.length ? 'Preparar la que falta' : `Preparar para ${enLista(g.redes.map((r) => RED[r]))}`, async () => { const r = await api(`/guiones/${g.id}/salidas`, { envio: g.avisos.some((a) => /audio|recordatorio/i.test(a)) ? 'recordatorio' : 'automatico' }); await ctx.recargar(); const solas = r.filter((p) => p.sale_solo).map((p) => RED[p.red]); avisar(solas.length ? `Lo de ${enLista(solas)} se aprueba solo en ${duracion(ctx.d.ajustes.salida.espera)} si no lo detienes.` : 'Listas para tu OK.'); }, { tipo: 'fuerte', clave: `sal-${g.id}` })));
}

function detalle(ctx, g) {
  const m = mirar(g.id); if (m.toma >= g.tomas.length) m.toma = 0; const desc = m.desc ?? g.descripcion;
  const cambios = intentar(async (e) => { e.preventDefault(); if (!m.pedido?.trim()) return; await pedir('guion', `Cambia el guion ${g.id} ("${g.titulo}"): ${m.pedido.trim()}. Actualízalo con guardar_guion usando el mismo id y conserva lo que no mencioné.`, { titulo: `Cambiar "${g.titulo}": ${m.pedido.trim()}`, datos: { guion_id: g.id } }); m.pedido = ''; ctx.repintar(); });
  return h('div', { clave: `guion-${g.id}` },
    h('p.migas', h('a', { href: '#/guiones' }, 'Guiones')),
    h('header.encabezado', h('div', h('h1', g.titulo), h('p.detalle', h('span', g.formato), h('span', `${g.duracion} segundos`), h('span', enLista(g.redes.map((r) => RED[r]))))),
      h('div.acciones', g.tomas.some((t) => t.dices || t.texto) && h('button.boton.fuerte', { type: 'button', onclick: () => teleprompter(g) }, icono('texto', 17), 'Teleprompter'), h('a.boton', { href: `#/guiones/${g.id}?ver=video` }, g.video ? 'Ver el corte' : 'Subir el video'))),
    h('div.franja', opciones('En qué va', g.estado, ETAPAS, intentar(async (v) => { await api('/guiones', { id: g.id, estado: v }); await ctx.recargar(); })), h('label.fecha-corta', h('span', 'Sale'), h('input', { type: 'datetime-local', value: paraCampo(g.fecha), onchange: intentar(async (e) => { await api('/guiones', { id: g.id, fecha: deCampo(e.target.value) }); await ctx.recargar(); }) }))),
    h('p.porque', cabeza('tomas', 30), h('span', g.porque)),
    g.avisos.length > 0 && h('div.nota', h('strong', 'Antes de grabar'), h('ul.puntos', g.avisos.map((a) => h('li', a)))),
    h('div.con-monitor',
      h('div',
        h('fieldset.ganchos', h('legend', 'Elige cómo empieza'), g.ganchos.map((x, i) => h('label', { clave: `h${i}`, class: i === g.gancho ? 'elegido' : '' }, h('input', { type: 'radio', name: `gancho-${g.id}`, checked: i === g.gancho, onchange: intentar(async () => { await api('/guiones', { id: g.id, gancho: i }); await ctx.recargar(); }) }), h('span', h('strong', x.texto), h('small', x.porque))))),
        h('div.tira', ritmo(g.tomas.map((t) => ({ ...t, nombre: t.dices || t.texto || t.pantalla })), g.duracion, { activo: m.toma, alElegir: (i) => { m.toma = i; m.ref = 0; ctx.repintar(); document.getElementById(`toma-${i}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } })),
        h('ol.tomas', g.tomas.map((t, i) => toma(g, t, i, m, ctx))),
        h('form.pedir', { onsubmit: cambios, style: 'margin-top:18px;max-width:none' }, h('input', { value: m.pedido || '', 'aria-label': 'Pedir un cambio', placeholder: 'Pídele un cambio a Tomás: "más corto y con un ejemplo de WhatsApp"', oninput: (e) => { m.pedido = e.target.value; } }), h('button.boton.chico', { type: 'submit' }, 'Pedir'))),
      !angosto.matches && h('aside.lado-monitor', h('h2', `Cómo se edita la toma ${m.toma + 1}`), monitorDe(g, m, ctx))),
    parteVideo(g, ctx),
    h('section.seccion', h('header', h('h2', 'Descripción'), h('button.boton.quieto.chico', { type: 'button', onclick: () => copiar(desc, 'Descripción copiada.') }, icono('copiar', 15), 'Copiar')),
      h('textarea.entrada.descripcion', { rows: 5, 'aria-label': 'Descripción del video', value: desc, oninput: (e) => { m.desc = e.target.value; ctx.repintar(); } }), m.desc !== undefined && m.desc !== g.descripcion && h('div.acciones', { style: 'margin-top:8px' }, boton('Guardar', async () => { await api('/guiones', { id: g.id, descripcion: m.desc }); m.desc = undefined; await ctx.recargar(); avisar('Guardada.'); }, { tipo: 'fuerte chico', clave: `desc-${g.id}` }))),
    g.fuentes.length > 0 && h('section.seccion', h('header', h('h2', 'De dónde salen los datos')), h('ul.filas', g.fuentes.map((f) => h('li.fuente', f.url ? h('a', { href: f.url, target: '_blank', rel: 'noopener' }, f.titulo) : f.titulo, h('small', f.fecha))))),
    h('p', { style: 'margin-top:34px' }, boton('Archivar este guion', async () => { await api('/guiones', { id: g.id, estado: 'archivado' }); ctx.ir('#/guiones'); await ctx.recargar(); avisar('Archivado.'); }, { tipo: 'quieto chico', clave: `arch-${g.id}`, confirmar: { titulo: '¿Archivar este guion?', detalle: 'Sale de tus listas. No se borra nada de lo que ya publicaste.', si: 'Archivar' } })));
}

function nuevo(ctx) {
  const b = { tema: '', formato: 'Que lo elija Tomás', ref: '' };
  ventana({ titulo: 'Pedir un guion', ancho: 520, cuerpo: ({ cerrar }) => h('form.formulario', { onsubmit: intentar(async (e) => { e.preventDefault(); if (!b.tema.trim()) throw new Error('Cuéntame de qué es.'); await pedir('guion', `Escribe un guion sobre: ${b.tema.trim()}.${b.formato.startsWith('Que') ? '' : ` Formato: ${b.formato}.`}${b.ref ? ` Usa la estructura de la referencia ${b.ref}.` : ''}`, { titulo: `Guion: ${b.tema.trim()}` }); cerrar(); }) },
    h('label.campo', h('span', '¿De qué es?'), h('textarea', { rows: 3, placeholder: 'Ej: conecté Claude con mi calendario y me arma el día', value: b.tema, oninput: (e) => { b.tema = e.target.value; } })),
    h('label.campo', h('span', 'Formato'), h('select', { value: b.formato, onchange: (e) => { b.formato = e.target.value; } }, ['Que lo elija Tomás', 'A cámara con pantalla partida', 'Tutorial en pantalla', 'Un plano quieto con texto', 'Antes y después'].map((x) => h('option', x)))),
    h('label.campo', h('span', 'Que se parezca a'), h('select', { value: b.ref, onchange: (e) => { b.ref = e.target.value; } }, h('option', { value: '' }, 'La que mejor encaje'), ctx.d.referencias.filter((r) => r.desglose.length).map((r) => h('option', { value: r.id }, r.titulo)))),
    h('div.acciones.al-final', h('button.boton.fuerte', { type: 'submit' }, 'Pedir'))) });
}
export function vista(ctx) {
  const { d, ruta } = ctx; alCambiarAncho = () => { if (ctx.ruta.vista === 'guiones') ctx.repintar(); };
  if (ruta.id) { const g = d.guiones.find((x) => x.id === Number(ruta.id)); return g ? detalle(ctx, g) : h('div', { clave: 'g-no' }, vacio('Ese guion ya no está', '', h('a.boton', { href: '#/guiones' }, 'Ver los demás'))); }
  const vivos = d.guiones.filter((g) => g.estado !== 'publicado'); const hechos = d.guiones.filter((g) => g.estado === 'publicado');
  return h('div', { clave: 'guiones' },
    h('header.encabezado', h('div', h('h1', 'Guiones'), h('p', 'Cada toma trae al lado el fragmento de video que muestra cómo editarla. Lo que corrijas le enseña a Tomás cómo hablas.')), h('button.boton.fuerte', { type: 'button', onclick: () => nuevo(ctx) }, icono('mas', 17), 'Pedir un guion')),
    vivos.length ? h('ul.guiones', vivos.map((g) => tarjeta(g, ctx))) : vacio('No hay guiones por grabar', 'Pide uno o mira las propuestas de la semana.', h('a.boton', { href: '#/calendario' }, 'Ver propuestas')),
    hechos.length > 0 && h('section.seccion', h('header', h('h2', 'Publicados'), h('small', plural(hechos.length, 'video', 'videos'))), h('ul.guiones', hechos.map((g) => tarjeta(g, ctx)))));
}
