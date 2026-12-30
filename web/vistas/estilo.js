// Mi estilo: la memoria que leen todos los agentes. Lo que es suposición se ve como suposición.
import { api, avisar, boton, copiar, h, hace, icono, plural } from '../ui.js';
import { cabeza } from '../oficina.js';

export const titulo = (ctx) => (ctx.ruta.id === 'voz' ? 'Cómo sueno' : 'Mi estilo');
const ESTADO = { confirmado: ['Confirmado', 'bien'], por_confirmar: ['Por confirmar', 'espera'], vacio: ['Vacío', ''] };
const GUIA = {
  historias: 'Responde aunque sea una:\n- ¿Qué te pasó para que empezaras con la IA?\n- ¿Qué te salió mal y hoy te da risa?\n- ¿Qué te preguntan siempre cuando cuentas a qué te dedicas?\n- ¿Qué trabajo te habría gustado no hacer nunca más?',
  funciona: 'Se llena con tus números. También puedes escribir lo que ya sabes que le gusta a tu gente.',
  quien: '¿Qué haces, desde cuándo y para quién?', limites: '¿De qué no hablas? ¿Qué palabras no usarías nunca?',
};
let abre = ''; const borrador = new Map();

function seccion(s, ctx) {
  const abierta = abre === s.seccion; const t = borrador.get(s.seccion) ?? s.contenido; const [nombre, tono] = ESTADO[s.estado]; const guardar = async (c) => { await api(`/cerebro/${s.seccion}`, c); borrador.delete(s.seccion); abre = ''; await ctx.recargar(); };
  return h('li.seccion-estilo', { clave: s.seccion, class: `s-${s.estado}` }, h('header', h('h2', s.titulo), h('span.marca', { class: tono }, nombre)),
    abierta ? [h('textarea.entrada', { rows: 7, value: t, 'aria-label': s.titulo, placeholder: GUIA[s.seccion] || '', oninput: (e) => { borrador.set(s.seccion, e.target.value); }, alMontar: (el) => { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }), h('div.acciones', { style: 'margin-top:9px' }, boton('Guardar', async () => { await guardar({ contenido: borrador.get(s.seccion) ?? s.contenido, estado: 'confirmado' }); avisar('Guardado. Desde ahora lo usan todos.'); }, { tipo: 'fuerte chico', clave: `g-${s.seccion}` }), h('button.boton.quieto.chico', { type: 'button', onclick: () => { abre = ''; borrador.delete(s.seccion); ctx.repintar(); } }, 'Cancelar'))]
      : [s.contenido ? h('p.contenido', s.contenido) : h('p.contenido.tenue', GUIA[s.seccion] || 'Vacío por ahora.'), h('footer', s.origen && h('small', s.origen), h('div.acciones', s.estado === 'por_confirmar' && boton('Así es', async () => { await guardar({ estado: 'confirmado' }); }, { tipo: 'tinta chico', clave: `ok-${s.seccion}` }), h('button.boton.chico', { type: 'button', class: s.estado === 'vacio' ? '' : 'quieto', onclick: () => { abre = s.seccion; ctx.repintar(); } }, s.estado === 'vacio' ? 'Escribirlo' : 'Cambiar'), s.seccion === 'voz' && h('a.boton.quieto.chico', { href: '#/estilo/voz' }, 'Hacer el comparador')))]);
}

// ————— Comparador de voz: diez parejas, cinco rasgos —————
const PARES = [
  ['cercania', 'Te lo muestro, que así se entiende más fácil.', 'A continuación, el proceso explicado paso a paso.'],
  ['ritmo', 'Abrí Claude. Le pedí un equipo. Me lo armó.', 'Abrí Claude una noche, sin mucho plan, y terminé con un equipo entero trabajando para mí.'],
  ['entrada', '¿Cuánto tiempo pierdes contestando lo mismo?', 'Contesto los mismos diez mensajes todos los días.'],
  ['prueba', 'Mira la pantalla: llega el correo y la fila se llena sola.', 'La semana pasada perdí dos horas copiando datos. Por eso hice esto.'],
  ['humor', 'Les puse nombre a mis agentes. Sí, ya les tengo cariño.', 'Cada agente tiene un nombre y una sola función.'],
  ['ritmo', 'Funciona. A medias. Te digo qué le falta.', 'Funciona, aunque todavía le falta una parte que te explico en un momento.'],
  ['cercania', 'Me equivoqué, y te cuento en qué.', 'Estos fueron los errores del proyecto.'],
  ['humor', 'Mi agente trabaja los domingos. Yo no.', 'El agente también funciona los fines de semana.'],
  ['entrada', '¿Y si Instagram hablara otro idioma por ti?', 'Instagram ya puede doblar tus videos.'],
  ['prueba', 'Esto es lo que hace en ocho segundos.', 'Te cuento cómo se me ocurrió.'],
];
const RASGOS = {
  cercania: ['Cercanía', 'Habla de tú a tú, como en un audio para alguien de confianza.', 'Explica con orden y distancia, sin confianzas.', 'De tú a tú al abrir; con orden al explicar.'],
  ritmo: ['Ritmo', 'Frases muy cortas. Una idea y punto.', 'Frases largas, con hilo, como quien cuenta una historia.', 'Alterna: una frase larga y después una corta que remata.'],
  entrada: ['Entrada', 'Abre con una pregunta que la persona ya se ha hecho.', 'Abre afirmando algo concreto, sin preguntar.', 'A veces pregunta y a veces afirma: que decida el tema.'],
  prueba: ['Prueba', 'Primero muestra la pantalla; la explicación va después.', 'Primero cuenta qué pasó; la demostración va después.', 'Una línea de historia y enseguida la pantalla.'],
  humor: ['Humor', 'Se permite un chiste seco, sobre todo de sí.', 'Va directo, sin chistes.', 'Un guiño de humor por video, no más.'],
};
const nuevoTest = () => ({ i: 0, r: [], propia: '', propias: [], orden: PARES.map(() => Math.random() < 0.5) }); let test = nuevoTest();
function resultado() {
  const p = {}; test.r.forEach((v, i) => { p[PARES[i][0]] = (p[PARES[i][0]] || 0) + v; });
  const lineas = Object.entries(RASGOS).map(([k, [nombre, a, b, medio]]) => [nombre, p[k] > 0 ? a : p[k] < 0 ? b : medio]);
  const elegidas = test.r.map((v, i) => (v ? PARES[i][v > 0 ? 1 : 2] : null)).filter(Boolean);
  return { ejes: p, lineas, contenido: `${lineas.map(([n, t]) => `- ${n}: ${t}`).join('\n')}\n\nFrases que suenan a ti:\n${[...test.propias.map((x) => `- ${x} (la escribiste tú)`), ...elegidas.slice(0, 6).map((x) => `- ${x}`)].join('\n')}` };
}
function comparador(ctx) {
  const fin = test.i >= PARES.length; const marco = (...x) => h('div.comparador', { clave: 'comparador' }, h('p.migas', h('a', { href: '#/estilo' }, 'Mi estilo')), ...x);
  if (fin) { const r = resultado(); return marco(h('h1', 'Así suenas'), h('p.tenue', 'Léelo en voz alta. Si algo no va contigo, cámbialo después en Mi estilo.'), h('dl.retrato', r.lineas.map(([n, t]) => [h('dt', n), h('dd', t)])), h('div.acciones', { style: 'margin-top:24px' }, boton('Guardar en mi estilo', async () => { await api('/voz', { ejes: r.ejes, contenido: r.contenido }); test = nuevoTest(); await ctx.recargar(); avisar('Guardado. Tomás ya escribe así.'); ctx.ir('#/estilo'); }, { tipo: 'fuerte', clave: 'guardar-voz' }), h('button.boton.quieto', { type: 'button', onclick: () => { test = nuevoTest(); ctx.repintar(); } }, 'Hacerlo otra vez'))); }
  const [, a, b] = PARES[test.i]; const caras = test.orden[test.i] ? [[a, 1], [b, -1]] : [[b, -1], [a, 1]]; const elegir = (v) => { if (test.propia.trim()) { test.propias.push(test.propia.trim()); test.propia = ''; } test.r[test.i] = v; test.i++; ctx.repintar(); document.querySelector('.pareja button')?.focus(); };
  return marco(h('h1', '¿Cuál dirías tú?'), h('p.tenue', 'Elige sin pensarlo mucho. No hay buenas ni malas.'), h('progress', { max: PARES.length, value: test.i, 'aria-label': `Pareja ${test.i + 1} de ${PARES.length}` }),
    h('div.pareja', { clave: `par-${test.i}` }, caras.map(([t, v], k) => h('button', { type: 'button', clave: `c${k}`, onclick: () => elegir(v) }, t))),
    h('form.propia', { onsubmit: (e) => { e.preventDefault(); if (test.propia.trim()) elegir(0); } }, h('label.campo', h('span', '¿Ninguna? Escríbela como la dirías'), h('input', { value: test.propia, maxlength: 200, oninput: (e) => { test.propia = e.target.value; ctx.repintar(); } })), test.propia.trim() && h('button.boton', { type: 'submit' }, 'Seguir con la mía')),
    h('div.acciones', test.i > 0 && h('button.boton.quieto.chico', { type: 'button', onclick: () => { test.i--; test.r.pop(); ctx.repintar(); } }, icono('atras', 15), 'Anterior'), h('button.boton.quieto.chico', { type: 'button', onclick: () => elegir(0) }, 'Las dos me sirven'), h('small.num', { style: 'margin-left:auto' }, `${test.i + 1} de ${PARES.length}`)));
}

export function vista(ctx) {
  const { d, ruta } = ctx; if (ruta.id === 'voz') return comparador(ctx);
  const ok = d.cerebro.filter((s) => s.estado === 'confirmado').length; const orden = `Lee mi chat "NOMBRE DEL CHAT" y propón en mi equipo lo que aprendas de mi estilo`;
  return h('div', { clave: 'estilo' }, h('header.encabezado', h('div', h('h1', 'Mi estilo'), h('p', 'Esto lo leen todos antes de escribir. Lo que dice "por confirmar" es una suposición: hasta que lo confirmes, nadie lo trata como un hecho.')), !d.voz && h('a.boton.fuerte', { href: '#/estilo/voz' }, 'Descubrir cómo sueno')),
    h('div.dos', h('ul.secciones-estilo', d.cerebro.map((s) => seccion(s, ctx))),
      h('aside', h('section', h('div.cabecera', h('h2', 'Cuánto te conoce'), h('small.num', `${ok} de ${d.cerebro.length}`)), h('progress', { max: d.cerebro.length, value: ok, 'aria-label': 'Partes confirmadas' }), h('p.quien', cabeza('olmo', 28), h('small', d.correcciones ? `Has corregido ${plural(d.correcciones, 'texto', 'textos')}. Olmo compara lo que te propusieron con lo que dejaste.` : 'Cada vez que corriges un texto, Olmo guarda el antes y el después. Así aprende.'))),
        h('section.seccion', h('header', h('h2', 'Traer algo de otro chat')), h('p.chica', { style: 'margin:10px 0' }, 'Si ya le explicaste algo a Claude en otra conversación, no lo repitas. Abre un chat en esta carpeta y pídele:'), h('p.cita-orden', orden), h('button.boton.chico', { type: 'button', onclick: () => copiar(orden) }, icono('copiar', 15), 'Copiar')),
        d.cambios.length > 0 && h('section.seccion', h('header', h('h2', 'Últimos cambios')), h('ul.filas', d.cambios.slice(0, 6).map((c) => h('li.cambio', { clave: `k${c.id}` }, h('strong', d.cerebro.find((s) => s.seccion === c.seccion)?.titulo || c.seccion), h('small', `${c.autor === 'tú' ? 'Lo cambiaste tú' : `Lo propuso ${c.autor}`}, ${hace(c.creado)}`), c.motivo && h('p.chica', c.motivo), c.antes && c.antes !== c.despues && boton('Volver al anterior', async () => { await api(`/cerebro/${c.seccion}`, { contenido: c.antes }); await ctx.recargar(); avisar('Volvió a como estaba.'); }, { tipo: 'quieto chico', clave: `v-${c.id}` }))))))));
}
