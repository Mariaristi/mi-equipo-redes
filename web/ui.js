// Piezas de interfaz sin librerías: crear elementos, actualizarlos sin perder el foco y hablar con el servidor.
// Todo texto entra como texto (nunca como HTML), así un comentario o un titular ajeno no puede inyectar nada.

// ————— Crear —————
export function h(tag, props, ...hijos) {
  if (props instanceof Node || Array.isArray(props) || typeof props !== 'object' || props === null) { hijos.unshift(props); props = {}; }
  const [nombre, ...clases] = tag.split('.');
  const el = document.createElement(nombre || 'div');
  if (clases.length) el.className = clases.join(' ');
  poner(el, props); meter(el, hijos);
  return el;
}
function poner(el, props) {
  el._on = {};
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'clave') el._k = String(v);
    else if (k === 'fijo') el._fijo = true;
    else if (k === 'alMontar') el._montar = v;
    else if (k === 'alQuitar') el._quitar = v;
    else if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k.startsWith('on')) { el[k] = v; el._on[k] = v; }
    else if (k === 'value') { el._valor = v; if (el.tagName !== 'SELECT') el.value = v; }
    else if (k === 'checked' || k === 'muted' || k === 'loop' || k === 'indeterminate') { el[k] = Boolean(v); if (k === 'checked') el._marcado = true; if (k === 'loop' || k === 'muted') el.setAttribute(k, ''); }
    else el.setAttribute(k, v === true ? '' : v);
  }
}
function meter(el, hijos) {
  for (const x of hijos.flat(Infinity)) if (x !== null && x !== undefined && x !== false && x !== '') el.append(x instanceof Node ? x : document.createTextNode(String(x)));
  if (el.tagName === 'SELECT' && el._valor !== undefined) el.value = el._valor;
}

const recorrer = (n, fn) => { fn(n); for (const c of n.childNodes) recorrer(c, fn); };
const montar = (n) => recorrer(n, (x) => { if (x._montar) { const f = x._montar; x._montar = null; const fin = f(x); if (typeof fin === 'function') x._quitar = fin; } });
const soltar = (n) => { recorrer(n, (x) => { if (x._quitar) { x._quitar(x); x._quitar = null; } }); n.remove(); };

// ————— Actualizar lo que cambió, conservando foco, desplazamiento y videos —————
const mismo = (a, b) => a.nodeType === b.nodeType && a._k === b._k && (a.nodeType !== 1 || (a.tagName === b.tagName && a.getAttribute('type') === b.getAttribute('type') && (!/^(VIDEO|IFRAME|IMG|SOURCE)$/.test(a.tagName) || a.getAttribute('src') === b.getAttribute('src'))));
function injertar(v, n) {
  if (v.nodeType !== 1) { if (v.data !== n.data) v.data = n.data; return; }
  const svg = v.namespaceURI !== 'http://www.w3.org/1999/xhtml';
  // Lo "fijo" se cuida solo: a un lienzo, quitarle el ancho le borra el dibujo.
  if (!v._fijo) for (const a of [...v.attributes]) if (!n.hasAttribute(a.name) && a.name !== 'open') v.removeAttribute(a.name);
  for (const a of n.attributes) if (v.getAttribute(a.name) !== a.value) v.setAttribute(a.name, a.value);
  if (svg) { if (v.innerHTML !== n.innerHTML) v.innerHTML = n.innerHTML; return; }
  for (const k of Object.keys(v._on || {})) if (!n._on?.[k]) v[k] = null;
  for (const [k, f] of Object.entries(n._on || {})) v[k] = f;
  v._on = n._on || {};
  if (v._fijo) return;
  if (v.tagName !== 'SELECT' && n._valor !== undefined && v.value !== n.value) v.value = n.value;
  if (v.type === 'checkbox' || v.type === 'radio') v.checked = n.checked;
  hijosDe(v, n);
  if (v.tagName === 'SELECT' && n._valor !== undefined && v.value !== n._valor) v.value = n._valor;
}
function hijosDe(v, n) {
  const claves = new Map(); for (const c of v.childNodes) if (c._k !== undefined) claves.set(c._k, c);
  let actual = v.firstChild;
  for (const c of [...n.childNodes]) {
    let par = null;
    if (c._k !== undefined) { const x = claves.get(c._k); if (x && mismo(x, c)) { par = x; claves.delete(c._k); } }
    else {
      let x = actual; while (x && (x._k !== undefined || !mismo(x, c))) x = x.nextSibling;
      if (x) { while (actual !== x) { const s = actual.nextSibling; if (actual._k === undefined) soltar(actual); else if (!claves.has(actual._k)) soltar(actual); else v.insertBefore(actual, null); actual = s; if (!actual) break; } par = x; actual = x; }
    }
    if (par) { if (par === actual) actual = actual.nextSibling; else v.insertBefore(par, actual); injertar(par, c); }
    else { v.insertBefore(c, actual); montar(c); }
  }
  while (actual) { const s = actual.nextSibling; soltar(actual); actual = s; }
}
// Pinta "nuevo" dentro de "raiz". Con la misma clave se actualiza; con otra, se reemplaza.
export function pintar(raiz, nuevo) {
  const viejo = raiz.firstElementChild;
  if (viejo && mismo(viejo, nuevo)) return injertar(viejo, nuevo);
  if (viejo) soltar(viejo);
  raiz.replaceChildren(nuevo); montar(nuevo);
}

// ————— Hablar con el servidor —————
export async function api(ruta, cuerpo, metodo) {
  let r;
  try {
    r = await fetch(`/api${ruta}`, cuerpo === undefined && !metodo ? {} : { method: metodo || 'POST', headers: { 'content-type': 'application/json', 'x-equipo': '1' }, body: JSON.stringify(cuerpo || {}) });
  } catch { throw new Error('El panel está cerrado. Vuelve a abrirlo con "ABRIR MI EQUIPO".'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'No salió. Inténtalo otra vez.'), { problemas: j.problemas });
  return j;
}
export function subirArchivo(archivo, avance = () => {}) {
  return new Promise((ok, mal) => {
    const x = new XMLHttpRequest(); x.open('POST', `/api/medios?nombre=${encodeURIComponent(archivo.name)}`); x.setRequestHeader('x-equipo', '1');
    x.upload.onprogress = (e) => e.lengthComputable && avance(e.loaded / e.total);
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { /* sin cuerpo */ } if (x.status === 200) ok(j); else mal(new Error(j.error || 'No se pudo subir el archivo.')); };
    x.onerror = () => mal(new Error('Se cortó la subida. Inténtalo otra vez.')); x.send(archivo);
  });
}

// ————— Fechas y números —————
const DIA = 864e5;
export const fecha = (d, op = { weekday: 'short', day: 'numeric', month: 'short' }) => (d ? new Date(d).toLocaleDateString('es-CO', op).replace(/\./g, '').replace(/ de /g, ' ') : '');
export const veces = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('es-CO');
export const fechaLarga = (d) => mayuscula(new Date(d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', ''));
export const arroba = (autor, red = '') => (!autor ? 'Alguien' : red === 'linkedin' || /\s/.test(autor) ? autor : `@${autor.replace(/^@/, '')}`);
export const hora = (d) => (d ? new Date(d).toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' }).replace(/\s?([ap])\.?\s?m\.?/i, (_, x) => ` ${x.toLowerCase()}. m.`) : '');
export const aLas = (d) => `${new Date(d).getHours() % 12 === 1 ? 'a la' : 'a las'} ${hora(d)}`;
export const duracion = (min) => (min < 60 ? `${min} minutos` : min === 60 ? 'una hora' : `${min / 60} horas`);
export const cuando = (d) => {
  if (!d) return 'Sin fecha';
  const x = new Date(d); const hoy = new Date(); const dias = Math.round((new Date(x).setHours(0, 0, 0, 0) - new Date(hoy).setHours(0, 0, 0, 0)) / DIA);
  return `${{ '-1': 'Ayer', 0: 'Hoy', 1: 'Mañana' }[dias] || mayuscula(fecha(d))}, ${hora(d)}`;
};
export const hace = (d) => {
  if (!d) return ''; const m = Math.round((Date.now() - new Date(d)) / 60e3);
  if (m < 1) return 'ahora'; if (m < 60) return `hace ${m} min`; if (m < 1440) return `hace ${Math.round(m / 60)} h`; if (m < 1440 * 14) { const n = Math.round(m / 1440); return n === 1 ? 'ayer' : `hace ${n} días`; }
  return fecha(d, { day: 'numeric', month: 'short', year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
};
export const paraCampo = (d) => { if (!d) return ''; const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
export const deCampo = (v) => (v ? new Date(v).toISOString() : null);
export const enLista = (cosas) => new Intl.ListFormat('es', { type: 'conjunction' }).format(cosas); // "TikTok e Instagram"
export const numero = (n) => (n === null || n === undefined ? '—' : Math.round(n).toLocaleString('es-CO'));
export const corto = (n) => { if (n === null || n === undefined) return '—'; const f = (x) => x.toLocaleString('es-CO', { maximumFractionDigits: x < 10 ? 1 : 0 }); return n >= 1e6 ? `${f(n / 1e6)} M` : n >= 1e4 ? `${f(n / 1e3)} mil` : numero(n); };
export const segundos = (s) => { s = Number(s) || 0; const m = Math.floor(s / 60); const r = Math.round((s - m * 60) * 10) / 10; return `${m}:${String(Math.floor(r)).padStart(2, '0')}${r % 1 ? `,${Math.round((r % 1) * 10)}` : ''}`; };
export const plural = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`;
export const mayuscula = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const RED = { tiktok: 'TikTok', instagram: 'Instagram', linkedin: 'LinkedIn', youtube: 'YouTube', archivo: 'Archivo' };
export const TIPO = { reel: 'Reel', video: 'Video', post: 'Publicación', historia: 'Historia' };
export const ESTADO = { por_aprobar: 'Espera tu OK', enviando: 'Enviando', saliendo: 'Saliendo', en_celular: 'En tu celular', aprobada: 'Publícala tú', programada: 'Programada', publicada: 'Publicada', rechazada: 'Descartada', error: 'No salió' };

// ————— Íconos (trazo propio, 20×20) —————
const TRAZOS = {
  campana: 'M5 13.5V9a5 5 0 0 1 10 0v4.500l1.500 1.500h-13zM8.300 17.300a2 2 0 0 0 3.400 0', sol: 'M10 6.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM10 1.500v2M10 16.500v2M1.500 10h2M16.500 10h2M4 4l1.400 1.400M14.600 14.600 16 16M16 4l-1.400 1.400M5.400 14.600 4 16',
  luna: 'M16.500 12.200A7 7 0 0 1 7.800 3.500a7 7 0 1 0 8.700 8.700z', reloj: 'M10 2.500a7.500 7.500 0 1 0 0 15 7.500 7.500 0 0 0 0-15zM10 6v4.300l2.800 1.700', mas: 'M10 4v12M4 10h12', buscar: 'M9 3.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM13.200 13.200 17 17',
  nota: 'M7.500 15V5l8-1.500v10M7.500 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM15.500 13.500a2 2 0 1 1-4 0 2 2 0 0 1 4 0z', play: 'M6.500 4v12l9.500-6z', pausa: 'M7 4.500v11M13 4.500v11', visto: 'm4 10.500 4 4 8-9', cerrar: 'm5 5 10 10M15 5 5 15', flecha: 'M4 10h12M11 5l5 5-5 5', atras: 'M16 10H4M9 5l-5 5 5 5', enlace: 'M8 12a3 3 0 0 0 4.500.300l2.500-2.500a3 3 0 0 0-4.300-4.300L9.500 6.700M12 8a3 3 0 0 0-4.500-.300L5 10.200a3 3 0 0 0 4.300 4.300l1.200-1.200',
  copiar: 'M7 7V4.500A1 1 0 0 1 8 3.500h7.500a1 1 0 0 1 1 1V12a1 1 0 0 1-1 1H13M4.500 7H12a1 1 0 0 1 1 1v7.500a1 1 0 0 1-1 1H4.500a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z', bajar: 'M10 3.500V13M6 9l4 4 4-4M3.500 13v2.500a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V13', subir: 'M10 13V3.500M6 7l4-4 4 4M3.500 13v2.500a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V13', camara: 'M3 6.500h2.500L7 4.500h6l1.500 2H17a.500.500 0 0 1 .500.500v8a.500.500 0 0 1-.500.500H3a.500.500 0 0 1-.500-.500V7a.500.500 0 0 1 .500-.500zM10 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  menu: 'M3 6h14M3 10h14M3 14h14', lapiz: 'm4 16 .800-3.500L13.500 3.800a1 1 0 0 1 1.400 0l1.300 1.300a1 1 0 0 1 0 1.400L7.500 15.200z', basura: 'M4 6h12M8 6V4h4v2M5.500 6l.700 10h7.600l.700-10', fuera: 'M8 4.500H4.500v11h11V12M11 3.500h5.500V9M16.500 3.500 9 11', texto: 'M4 5h12M10 5v11M7.500 16h5', alerta: 'M10 3 18 16.500H2zM10 8v4M10 14.200v.100', guardar: 'M5.500 3.500h9v13L10 13l-4.500 3.500z',
};
export function icono(nombre, tam = 18, lleno = false) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'icono');
  s.innerHTML = `<path d="${TRAZOS[nombre]}" fill="${nombre === 'play' || lleno ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
  return s;
}

// ————— Avisos —————
export function avisar(texto, { tipo = 'bien', enlace, etiqueta } = {}) {
  const caja = document.getElementById('avisos');
  const a = h('div.aviso', { class: tipo, role: tipo === 'mal' ? 'alert' : 'status' }, h('span', texto), enlace && h('a', { href: enlace }, etiqueta || 'Ver'), h('button.solo-icono', { type: 'button', 'aria-label': 'Cerrar aviso', onclick: () => a.remove() }, icono('cerrar', 15)));
  while (caja.children.length > 2) caja.firstChild.remove();
  caja.append(a); setTimeout(() => a.remove(), tipo === 'mal' ? 11000 : 6000);
}

// ————— Botón que trabaja: se bloquea mientras corre y explica si algo falla —————
const corriendo = new Set(); let repintar = () => {};
export const alRepintar = (f) => { repintar = f; };
export function boton(texto, hacer, { clave = texto, tipo = '', icono: ic, espera = 'Un momento…', confirmar, titulo, apagado, ...resto } = {}) {
  const ocupado = corriendo.has(clave);
  return h('button.boton', { type: 'button', class: tipo, clave: `b-${clave}`, disabled: ocupado || apagado, 'aria-busy': ocupado || undefined, title: titulo, ...resto, onclick: async (e) => {
    e.stopPropagation(); if (corriendo.has(clave)) return;
    if (confirmar && !(await preguntar(confirmar))) return;
    corriendo.add(clave); repintar();
    try { await hacer(); } catch (x) { avisar(x.message, { tipo: 'mal' }); } finally { corriendo.delete(clave); repintar(); }
  } }, ic && icono(ic, 17), ocupado ? espera : texto);
}
export const intentar = (f) => async (...a) => { try { return await f(...a); } catch (e) { avisar(e.message, { tipo: 'mal' }); } };
export async function copiar(texto, dicho = 'Copiado.') { await navigator.clipboard.writeText(texto); avisar(dicho); }

// ————— Ventanas —————
const abiertas = new Set();
export const cerrarVentanas = () => { for (const d of document.querySelectorAll('dialog[open]')) if (d.classList.contains('ventana')) d.close(); else d.dispatchEvent(new Event('cancel', { cancelable: true })); };
export const refrescarVentanas = () => { for (const f of abiertas) f(); };
export function ventana({ titulo, cuerpo, ancho = 560, alCerrar = () => {} }) {
  const dentro = h('div.ventana-cuerpo');
  const refrescar = () => pintar(dentro, h('div', { clave: 'cuerpo' }, cuerpo({ cerrar: () => v.close(), refrescar })));
  const v = h('dialog.ventana', { style: `--ancho:${ancho}px`, 'aria-label': titulo, onclose: () => { abiertas.delete(refrescar); soltar(v); alCerrar(); }, onclick: (e) => { if (e.target === v) v.close(); } },
    h('header', h('h2', titulo), h('button.solo-icono', { type: 'button', 'aria-label': 'Cerrar', onclick: () => v.close() }, icono('cerrar'))), dentro);
  document.body.append(v);
  abiertas.add(refrescar); refrescar(); v.showModal();
  return { cerrar: () => v.close(), refrescar };
}
export function preguntar({ titulo, detalle, si = 'Sí', no = 'Cancelar', peligro = false }) {
  return new Promise((ok) => {
    let r = false;
    const v = ventana({ titulo, ancho: 440, alCerrar: () => ok(r), cuerpo: ({ cerrar }) => [h('p', detalle), h('div.acciones.al-final', h('button.boton', { type: 'button', onclick: cerrar }, no), h('button.boton', { type: 'button', class: peligro ? 'peligro' : 'fuerte', onclick: () => { r = true; cerrar(); } }, si))] });
    return v;
  });
}

// ————— Piezas repetidas —————
export const vacio = (titulo, detalle, ...acciones) => h('div.vacio', h('h3', titulo), detalle && h('p', detalle), acciones.length > 0 && h('div.acciones', acciones));
export const marca = (texto, tono = '') => h('span.marca', { class: tono }, texto);
// Una programada cuya hora ya llegó está saliendo, o te espera en el celular si pediste subirla tú.
export const estadoPieza = (p) => (p.estado !== 'programada' || !p.fecha || new Date(p.fecha) > new Date() ? p.estado : p.envio === 'recordatorio' ? 'en_celular' : 'saliendo');
// Mañana a las 8, saltando el fin de semana: una hora sensata para arrancar en LinkedIn
export const proximaManana = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); return d.toISOString(); };
export const punto = (estado) => h('span.estado', { class: `e-${estado}` }, ESTADO[estado] || estado);
export const interruptor = (texto, valor, cambiar, detalle) => h('label.interruptor', h('input', { type: 'checkbox', role: 'switch', checked: valor, onchange: (e) => cambiar(e.target.checked) }), h('span.riel', { 'aria-hidden': 'true' }), h('span', h('strong', texto), detalle && h('small', detalle)));
export const opciones = (nombre, valor, lista, cambiar) => h('div.opciones', { role: 'radiogroup', 'aria-label': nombre }, lista.map(([v, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === valor), clave: `o-${v}`, onclick: () => cambiar(v) }, t)));

// Repite un fragmento [desde, hasta] de un video
export function bucle(video, desde, hasta) {
  const ini = Number(desde) || 0; const fin = hasta > ini ? Number(hasta) : Infinity;
  const vigilar = () => { if (video.currentTime >= fin - 0.03 || video.currentTime < ini - 0.4) video.currentTime = ini; };
  const listo = () => { video.currentTime = ini; };
  if (video.readyState > 0) listo(); else video.addEventListener('loadedmetadata', listo, { once: true });
  let vivo = true; let id; const paso = () => { if (!vivo) return; vigilar(); id = video.requestVideoFrameCallback ? video.requestVideoFrameCallback(paso) : requestAnimationFrame(paso); };
  paso(); const alFin = () => { video.currentTime = ini; video.play().catch(() => {}); }; video.addEventListener('ended', alFin);
  return () => { vivo = false; video.removeEventListener('ended', alFin); if (video.cancelVideoFrameCallback && id) video.cancelVideoFrameCallback(id); };
}
