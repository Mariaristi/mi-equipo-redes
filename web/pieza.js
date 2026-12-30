// Revisar una pieza: verla como va a salir, corregirla y decidir. Es la única puerta hacia tus redes.
import { disco, elegirAudio } from './audios.js';
import { aLas, api, avisar, boton, copiar, cuando, deCampo, estadoPieza, h, icono, numero, opciones, paraCampo, preguntar, punto, RED, TIPO, ventana } from './ui.js';

const TOPE = { linkedin: 3000, instagram: 2200, tiktok: 2200 };
export const urlMedio = (n) => (n ? `/medios/${encodeURIComponent(n)}` : '');
const esVideo = (n) => /\.(mp4|mov|webm)$/i.test(n || '');

export function vistaPrevia(p, texto = p.texto, nombre = '') {
  if (p.red === 'linkedin') return tarjetaLinkedin(p, texto, { nombre });
  return h('div.previa-vertical', { clave: `previa-${p.medio}` }, p.medio ? (esVideo(p.medio) ? h('video', { src: urlMedio(p.medio), controls: true, playsinline: true, preload: 'metadata' }) : h('img', { src: urlMedio(p.medio), alt: p.titulo })) : h('p.tenue', p.tipo === 'historia' ? 'Sin diseño todavía' : 'Sin video todavía'));
}
export function tarjetaLinkedin(p, texto, { nombre = '' } = {}) {
  const largo = texto.length > 210 || texto.split('\n').length > 4;
  return h('div.tarjeta-red', h('header', h('span.foto', { 'aria-hidden': 'true' }, (nombre || 'T')[0].toUpperCase()), h('div', h('strong', nombre || 'Tú'), h('small', p.fecha ? cuando(p.fecha) : 'Ahora'))),
    h('div.texto-red', texto || 'Aquí se ve tu texto.'), largo && h('small.corte-red', 'En el inicio de LinkedIn se ven más o menos las tres primeras líneas. Ahí tiene que estar lo bueno.'),
    p.enlace && h('div.enlace-red', p.enlace.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]));
}
// Si empiezas a cambiar algo que iba a salir solo, deja de salir solo.
const frenando = new Set();
export function frenar(que, x, ctx) {
  const k = `${que}-${x?.id}`; if (!x?.sale_solo || frenando.has(k)) return; frenando.add(k);
  api(`/${que}/${x.id}/detener`, {}).then(() => { avisar('Ya no sale sola: espera tu clic.'); return ctx.recargar(); }).catch((e) => avisar(e.message, { tipo: 'mal' })).finally(() => frenando.delete(k));
}
export const cambioAfuera = (alVer) => h('p.nota', { clave: 'cambio-afuera' }, 'Tu equipo la cambió mientras la tenías abierta. ', h('button.enlace', { type: 'button', onclick: alVer }, 'Ver la versión nueva'));
const foto = (p) => JSON.stringify([p.texto, p.enlace || '', paraCampo(p.fecha), p.envio, p.diseno?.audio || null]);
const huecos = (t) => (t.match(/\{[^{}\n]{2,80}\}/g) || []);

export function abrirPieza(id, ctx) {
  const buscar = () => ctx.d.piezas.find((p) => p.id === Number(id));
  const p0 = buscar(); if (!p0) return avisar('Esa pieza ya no está.', { tipo: 'mal' });
  const b = { url: '' }; const tomar = (p) => Object.assign(b, { texto: p.texto, enlace: p.enlace || '', fecha: paraCampo(p.fecha), envio: p.envio, audio: p.diseno?.audio || null, foto: foto(p) }); tomar(p0);
  const mia = () => JSON.stringify([b.texto, b.enlace, b.fecha, b.envio, b.audio]);
  const v = ventana({ titulo: p0.titulo || `${TIPO[p0.tipo]} para ${RED[p0.red]}`, ancho: 930, alCerrar: () => ctx.repintar(), cuerpo: ({ cerrar, refrescar }) => {
    const tocar = () => { refrescar(); frenar('piezas', buscar(), ctx); };
    const p = buscar(); if (!p) return h('p', 'Esa pieza se descartó.');
    const editable = ['por_aprobar', 'aprobada', 'error'].includes(p.estado); const conRed = conectada(ctx, p.red);
    const estado = estadoPieza(p); const llevaAudio = p.red === 'instagram' && p.tipo === 'reel' && ctx.d.conexiones.buffer.lista; const canal = ctx.d.conexiones.buffer.canales?.find((c) => c.red === p.red);
    const cambio = mia() !== foto(p); const otra = editable && cambio && !b.guardando && foto(p) !== b.foto;
    const guardar = async () => {
      if (!cambio) return p; const antes = mia(); b.guardando = true;
      try { const r = await api('/piezas', { id: p.id, texto: b.texto, enlace: b.enlace, fecha: deCampo(b.fecha), envio: b.envio, ...(llevaAudio ? { audio: b.audio } : {}) }); if (mia() === antes) tomar(r); else b.foto = foto(r); return r; } finally { b.guardando = false; }
    };
    const hacer = (fn, cierra = true) => async () => { await fn(); await ctx.recargar(); if (cierra) cerrar(); else refrescar(); };
    const aprobar = (ahora) => hacer(async () => { const { actualizado: visto } = await guardar(); const r = await api(`/piezas/${p.id}/aprobar`, { cuando: ahora ? 'ahora' : deCampo(b.fecha) || 'ahora', visto }); avisar(r.aviso || (r.estado === 'publicada' ? 'Publicada.' : ahora ? 'Va saliendo. Te aviso cuando esté arriba.' : `Programada para ${cuando(r.fecha).toLowerCase()}`)); });
    const falta = [...huecos(b.texto).map((x) => `Falta completar ${x}.`), ...p.problemas.filter((x) => !/^Falta completar|caracteres/.test(x)), ...(b.texto.length > TOPE[p.red] ? [`Te pasaste por ${numero(b.texto.length - TOPE[p.red])} caracteres.`] : [])];
    const vencida = b.fecha && new Date(b.fecha) < new Date();
    return h('div.revisar', { clave: `r-${p.id}` },
      h('div.revisar-previa', vistaPrevia({ ...p, enlace: b.enlace, fecha: deCampo(b.fecha) }, b.texto, ctx.d.estado.nombre)),
      h('div.formulario',
        h('div.acciones.sobre-revisar', h('span', `${TIPO[p.tipo]} · ${RED[p.red]}`), punto(estado), p.sale_solo && h('span.marca.espera', `Se aprueba sola ${aLas(p.sale_solo)}`), h('div.acciones', p.guion_id && h('a.boton.chico.quieto', { href: `#/guiones/${p.guion_id}`, onclick: cerrar }, 'Ver el guion'),
          editable && boton('Descartar', hacer(async () => { await api(`/piezas/${p.id}/rechazar`, {}); avisar('Descartada.'); }), { tipo: 'quieto chico', clave: `descartar-${p.id}`, confirmar: { titulo: '¿Descartarla?', detalle: 'Sale de tus listas. Tu equipo aprende que este tipo de texto no va contigo.', si: 'Descartar', peligro: true } }))),
        p.error && h('p.nota.mal', p.error), otra && cambioAfuera(() => { tomar(p); refrescar(); }),
        falta.map((x) => h('p.nota', { clave: x }, x)),
        editable && p.tipo !== 'historia' && h('label.campo', h('span', p.red === 'linkedin' ? 'Texto' : 'Descripción'), h('textarea', { rows: 9, value: b.texto, oninput: (e) => { b.texto = e.target.value; tocar(); } }), h('small.num', `${numero(b.texto.length)} de ${numero(TOPE[p.red])}`)),
        editable && p.red === 'linkedin' && h('label.campo', h('span', 'Enlace (opcional)'), h('input', { type: 'url', inputmode: 'url', placeholder: 'https://', value: b.enlace, oninput: (e) => { b.enlace = e.target.value; tocar(); } })),
        editable && h('label.campo', h('span', 'Cuándo sale'), h('input', { type: 'datetime-local', value: b.fecha, oninput: (e) => { b.fecha = e.target.value; tocar(); } }), vencida && h('small.falta', 'Esa hora ya pasó.')),
        editable && p.red !== 'linkedin' && h('div.campo', h('span', 'Cómo sale'), opciones('Cómo sale', b.envio, [['automatico', 'Sola'], ['recordatorio', 'Me avisa y la subo yo']], (x) => { b.envio = x; tocar(); }), h('small', comoSale(p, b, canal)), canal && sinComentarios(p, b, ctx.d.conexiones.instagram.lista)),
        editable && llevaAudio && musica(b, tocar),
        editable && !conRed && h('p.nota.fria', `${RED[p.red]} no está conectado. Al aprobarla te dejo todo listo para publicarla a mano. `, h('a', { href: '#/conexiones', onclick: cerrar }, 'Conectarlo')),
        estado === 'saliendo' && h('p', `${RED[p.red]} la está recibiendo. Te aviso cuando esté arriba.`),
        estado === 'programada' && h('p', `Sale ${cuando(p.fecha).toLowerCase()} ${p.via === 'buffer' ? (p.envio === 'recordatorio' ? 'Buffer te avisa en el celular a esa hora.' : 'La publica Buffer, aunque apagues el computador.') : 'El panel debe estar abierto a esa hora.'}`),
        ['aprobada', 'en_celular'].includes(estado) && manual(p, b, hacer, estado === 'en_celular'),
        p.estado === 'publicada' && p.externo_url && h('p', h('a', { href: p.externo_url, target: '_blank', rel: 'noopener' }, 'Verla publicada')),
        h('div.acciones.pie-revisar',
          editable && p.estado !== 'aprobada' && boton(b.fecha && !vencida ? `Aprobar para ${cuando(deCampo(b.fecha)).toLowerCase()}` : 'Elige una hora', aprobar(false), { tipo: 'fuerte', clave: `aprobar-${p.id}`, espera: 'Enviando…', apagado: falta.length > 0 || !b.fecha || vencida }),
          editable && p.estado !== 'aprobada' && conRed && boton('Publicar ya', aprobar(true), { clave: `ya-${p.id}`, apagado: falta.length > 0, espera: 'Publicando…', confirmar: { titulo: `¿La publico ya en ${RED[p.red]}?`, detalle: 'Sale en cuanto confirmes. Si te arrepientes, tendrás que borrarla desde la red.', si: 'Publicar ya' } }),
          editable && cambio && boton('Guardar', hacer(async () => { await guardar(); avisar('Guardada.'); }, false), { clave: `guardar-${p.id}` }),
          p.sale_solo && boton('Que espere mi OK', hacer(() => api(`/piezas/${p.id}/detener`, {}), false), { clave: `parar-${p.id}` }),
          estado === 'programada' && boton('Detener', hacer(async () => { await api(`/piezas/${p.id}/detener`, {}); avisar('Detenida. Volvió a esperar tu OK.'); }, false), { clave: `detener-${p.id}`, confirmar: { titulo: '¿Detenerla?', detalle: 'Se quita de la programación y vuelve a esperar tu OK.', si: 'Detener' } }),
          p.tipo === 'historia' && h('a.boton', { href: `#/historias/${p.id}`, onclick: cerrar }, 'Cambiar el diseño'))));
  } });
  return v;
}
function comoSale(p, b, canal) {
  if (b.envio === 'recordatorio') return canal && !canal.avisaAlCelular ? 'Instala la app de Buffer en tu celular y entra con tu cuenta: por ahí llega el aviso con todo listo para pegar.' : 'Llega a tu celular con todo listo para pegar. Así puedes ponerle stickers o audio en tendencia desde la app.';
  return p.red === 'tiktok' ? 'Sale a la hora programada. TikTok no deja ponerle audio en tendencia desde afuera.' : 'Sale a la hora programada. Los stickers solo se ponen en la app.';
}
// Buffer no trae los comentarios de lo que la persona termina de subir desde la app.
function sinComentarios(p, b, conInstagram) {
  if (b.envio !== 'recordatorio' || p.tipo === 'historia' || (p.red === 'instagram' && conInstagram)) return null;
  return h('small.falta', p.red === 'tiktok' ? 'Los comentarios de lo que subes tú no llegan solos: respóndelos en TikTok o pégalos en Comentarios.' : 'Los comentarios de lo que subes tú no llegan por Buffer. Para traerlos, conecta también Instagram directo.');
}
function musica(b, refrescar) {
  const elegir = () => elegirAudio((a) => { b.audio = a; refrescar(); });
  return h('div.campo', { clave: 'musica' }, h('span', 'Música de fondo'),
    b.audio ? h('div.musica', { clave: b.audio.id }, disco(b.audio), h('div', h('strong', b.audio.titulo), h('small', b.audio.artista)), h('div.acciones', h('button.boton.chico', { type: 'button', onclick: elegir }, 'Cambiar'), h('button.solo-icono', { type: 'button', 'aria-label': 'Quitar la música', onclick: () => { b.audio = null; refrescar(); } }, icono('cerrar'))))
      : h('button.boton.chico', { type: 'button', clave: 'elegir', onclick: elegir }, icono('nota', 17), 'Elegir un audio en tendencia'),
    b.audio && b.envio === 'automatico' && h('div.volumen', { style: 'margin-top:10px' }, h('span', 'Volumen'), h('input', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': 'Volumen de la música', value: b.audio.volumen, oninput: (e) => { b.audio = { ...b.audio, volumen: Number(e.target.value) }; refrescar(); } }), h('span.num', `${b.audio.volumen} %`)),
    h('small', !b.audio ? 'Opcional. Sin música sale el sonido de tu video.' : b.envio === 'automatico' ? 'Tu voz queda al 100 %. Entre 10 y 20 % acompaña sin taparte.' : 'El nombre te llega con el aviso, para que la pongas en la app.'));
}
function manual(p, b, hacer, enCelular) {
  if (enCelular) return h('div.a-mano', h('h3', 'Te espera en el celular'), h('ol', h('li', 'Abre el aviso de Buffer.'), h('li', `Publícala en ${RED[p.red]}.`), h('li', 'Vuelve y márcala aquí:')), cerrarAMano(p, b, hacer));
  return h('div.a-mano', h('h3', 'Publícala en tres pasos'), h('ol',
    h('li', p.medio ? h('a', { href: urlMedio(p.medio), download: p.medio }, `Descarga ${esVideo(p.medio) ? 'el video' : 'la imagen'}`) : `Abre ${RED[p.red]}`),
    p.texto && h('li', h('button.enlace', { type: 'button', onclick: () => copiar(p.enlace ? `${p.texto}\n\n${p.enlace}` : p.texto, 'Texto copiado.') }, 'Copia el texto')),
    h('li', 'Publícala y pega aquí el enlace:')), cerrarAMano(p, b, hacer));
}
const cerrarAMano = (p, b, hacer) => h('div.acciones', h('input.entrada', { type: 'url', 'aria-label': 'Enlace de la publicación', placeholder: 'https:// (opcional)', value: b.url, oninput: (e) => { b.url = e.target.value; } }), boton('Ya la publiqué', hacer(async () => { await api(`/piezas/${p.id}/publicada`, { url: b.url }); avisar('Marcada como publicada.'); }), { tipo: 'fuerte', clave: `lista-${p.id}` }));
export const conectada = (ctx, red) => ctx.d.conexiones.buffer.lista || (red === 'linkedin' && ctx.d.conexiones.linkedin.lista);
export { preguntar, icono };
