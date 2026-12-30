// Muestra una referencia: si hay archivo, repite justo el fragmento; si es un enlace, usa el reproductor oficial de cada red.
import { bucle, h, icono } from './ui.js';
import { urlMedio } from './pieza.js';

export const portada = (r) => (r.portada ? (/^https?:/.test(r.portada) ? r.portada : urlMedio(r.portada)) : '');
const ORIGEN = {
  tiktok: (c) => `https://www.tiktok.com/player/v1/${c}?description=0&music_info=0&rel=0&native_context_menu=0`,
  youtube: (c, d, f) => `https://www.youtube-nocookie.com/embed/${c}?rel=0&start=${Math.floor(d || 0)}${f ? `&end=${Math.ceil(f)}` : ''}`,
  instagram: (c) => `https://www.instagram.com/reel/${c}/embed`,
};
export function reproductor(r, { desde = 0, hasta = 0, auto = true, sonido = false } = {}) {
  if (!r) return h('div.monitor.vacio-monitor', { clave: 'sin' }, h('p', 'Esta toma no tiene referencia.'));
  if (r.archivo) {
    return h('div.monitor', { clave: `m-${r.id}-${desde}-${hasta}` },
      h('video', { src: urlMedio(r.archivo), poster: portada(r) || undefined, muted: !sonido, playsinline: true, preload: 'auto', 'aria-label': `${r.titulo}, del segundo ${desde} al ${hasta || r.duracion}`, alMontar: (v) => { const fin = bucle(v, desde, hasta || r.duracion); if (auto && !matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {}); return fin; }, onclick: (e) => (e.target.paused ? e.target.play() : e.target.pause()) }),
      h('button.solo-icono.pausa', { type: 'button', 'aria-label': 'Pausar o seguir', onclick: (e) => { const v = e.currentTarget.parentElement.querySelector('video'); if (v.paused) v.play(); else v.pause(); } }, icono('pausa', 16)));
  }
  const origen = r.datos?.codigo && ORIGEN[r.red]?.(r.datos.codigo, desde, hasta);
  if (!origen) return h('div.monitor.vacio-monitor', { clave: `m-${r.id}-x` }, h('p', 'No hay video para mostrar.'));
  return h('div.monitor.incrustado', { clave: `m-${r.id}-e` }, h('iframe', { src: origen, title: r.titulo, allow: 'encrypted-media; fullscreen; autoplay', referrerpolicy: 'strict-origin-when-cross-origin', loading: 'lazy' }));
}
// Tira de ritmo: cada tramo mide lo que dura
export function ritmo(tramos, total, { activo = -1, alElegir, nombre = 'Tomas' } = {}) {
  return h('div.ritmo', { role: alElegir ? 'group' : 'img', 'aria-label': `${nombre}: ${tramos.length} en ${Math.round(total)} segundos` }, tramos.map((t, i) => h(alElegir ? 'button' : 'span', { type: alElegir ? 'button' : undefined, clave: `t-${i}`, style: `flex-grow:${Math.max(0.4, t.hasta - t.desde)}`, class: i === activo ? 'activo' : '', 'aria-pressed': alElegir ? String(i === activo) : undefined, title: `${t.nombre || `Toma ${i + 1}`} · ${Math.round((t.hasta - t.desde) * 10) / 10} s`.replace('.', ','), onclick: alElegir ? () => alElegir(i) : undefined }, alElegir ? h('span', t.corto ?? i + 1) : null)));
}
