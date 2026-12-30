// Audios en tendencia de Instagram: escucharlos y elegir uno para un reel. Vienen del catálogo que Instagram le presta a tu cuenta.
import { api, h, icono, intentar, segundos, vacio, ventana } from './ui.js';

const suena = new Audio(); let sonando = '';
const callar = () => { suena.pause(); sonando = ''; };
export const disco = (a) => (a.portada ? h('img', { src: a.portada, alt: '', loading: 'lazy' }) : h('span.disco', { 'aria-hidden': 'true' }, icono('nota', 18)));

export function elegirAudio(alElegir) {
  const b = { busca: '', lista: null, error: '' };
  const v = ventana({ titulo: 'Audios en tendencia en Instagram', ancho: 560, alCerrar: callar, cuerpo: ({ cerrar, refrescar }) => {
    const tocar = intentar(async (a) => { if (sonando === a.id) { callar(); return refrescar(); } suena.src = a.muestra; sonando = a.id; suena.onended = () => { sonando = ''; refrescar(); }; refrescar(); try { await suena.play(); } catch (e) { sonando = ''; refrescar(); if (e.name !== 'AbortError') throw new Error('Esa muestra ya venció. Búscalo otra vez.'); } });
    return h('div',
      h('form.pedir', { role: 'search', onsubmit: (e) => { e.preventDefault(); traer(); } }, h('input', { type: 'search', 'aria-label': 'Buscar un audio', placeholder: 'Buscar por canción, artista o cuenta', value: b.busca, maxlength: 80, oninput: (e) => { b.busca = e.target.value; } }), h('button.boton.chico', { type: 'submit' }, 'Buscar')),
      b.error ? h('p.nota.mal', { style: 'margin-top:14px' }, b.error) : !b.lista ? h('p.tenue', { style: 'padding:18px 4px' }, 'Trayendo la lista…')
        : b.lista.length ? h('ul.filas.lista-audios', b.lista.map((a) => h('li.musica', { clave: a.id }, disco(a), h('div', h('strong', a.titulo), h('small', [a.artista, segundos(Math.round(a.duracion / 1000)), a.tipo === 'originalSound' && 'audio original'].filter(Boolean).join(' · '))),
          h('div.acciones', a.muestra && h('button.solo-icono', { type: 'button', 'aria-label': sonando === a.id ? `Pausar ${a.titulo}` : `Escuchar ${a.titulo}`, onclick: () => tocar(a) }, icono(sonando === a.id ? 'pausa' : 'play')), alElegir && h('button.boton.chico', { type: 'button', onclick: () => { alElegir({ id: a.id, titulo: a.titulo, artista: a.artista, tipo: a.tipo, duracion: a.duracion, volumen: 15 }); cerrar(); } }, 'Usar')))))
          : vacio('No encontré ese audio', 'Prueba con el nombre del artista o de la cuenta que lo creó.'));
  } });
  async function traer() { const q = b.busca.trim(); callar(); b.lista = null; b.error = ''; v.refrescar(); try { const l = await api(`/audios?q=${encodeURIComponent(q)}`); if (q === b.busca.trim()) b.lista = l; } catch (e) { b.error = e.message; } v.refrescar(); }
  traer(); return v;
}
