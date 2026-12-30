// Modo cámara: la oficina a pantalla completa, sin datos privados, para grabarla con el celular o con la pantalla.
import { h, icono } from './ui.js';
import { AGENTES_COLOR, centroDeSala, dibujar, salas, VISTA } from './oficina.js';

// Un día de trabajo contado en cinco pasos. Es una demostración: no usa tus datos ni publica nada.
const RECORRIDO = [['radar', 'Simón encuentra una novedad'], ['referentes', 'Greta busca cómo mostrarla'], ['guiones', 'Tomás escribe el guion'], ['edicion', 'Vera marca cómo editarla'], ['set', 'Tú la grabas'], ['salida', 'Y nada sale sin tu OK']];
const DATOS = { radar: 9, referencias: 5, vistas: [420, 610, 380, 940, 720, 1500, 2300], estilo: 7, guiones: 3, semana: [1, 0, 2, 1, 1, 0, 1], linkedin: 3, grabar: 1, historias: 3, comentarios: 4, aprobar: 5 };

export function abrirCamara(ctx) {
  let noche = document.documentElement.dataset.luz === 'noche'; let letras = true; let andando = false; let turno = 0;
  const equipo = (activa) => ctx.d.estado.equipo.map((a) => ({ ...a, color: AGENTES_COLOR[a.id], frase: '', cantidad: 1, encola: false, trabaja: salas.find((s) => s.agente === a.id && s.id === activa) !== undefined }));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', VISTA);
  const dicho = h('p.dicho', { hidden: true }); const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pintar = (activa) => { svg.innerHTML = dibujar({ equipo: equipo(activa), datos: DATOS, noche, letras, enlaces: false }); caja.classList.toggle('de-noche', noche); };
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function volar(de, a) { // el papel que pasa de sala en sala
    const ruta = svg.querySelector('#ruta'); const [x1, y1] = centroDeSala(de, 0.9); const [x2, y2] = centroDeSala(a, 0.9); const mx = (x1 + x2) / 2; const my = Math.min(y1, y2) - 90; const camino = `M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`;
    ruta.innerHTML = `<path d="${camino}" fill="none" stroke="#FF6A2B" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" opacity=".85"/><g class="papel"><path d="M-15-9H15V11H-15Z" fill="#fff" stroke="#10302B" stroke-width="1.500"/><path d="M-15-9 0 3 15-9" fill="none" stroke="#FF6A2B" stroke-width="2.200"/></g>`;
    const p = ruta.querySelector('path'); const g = ruta.querySelector('.papel'); const largo = p.getTotalLength(); const t0 = performance.now(); const dura = quieto ? 1 : 1150;
    await new Promise((ok) => { const paso = (t) => { const k = Math.min(1, (t - t0) / dura); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; const q = p.getPointAtLength(largo * e); g.setAttribute('transform', `translate(${q.x} ${q.y}) rotate(${Math.sin(k * Math.PI) * 9})`); if (k < 1 && caja.isConnected) requestAnimationFrame(paso); else ok(); }; requestAnimationFrame(paso); });
    ruta.innerHTML = '';
  }
  async function recorrer() {
    const yo = ++turno; andando = true; botones();
    for (let i = 0; i < RECORRIDO.length && yo === turno && caja.isConnected; i++) {
      const [sala, texto] = RECORRIDO[i]; if (i) { await volar(RECORRIDO[i - 1][0], sala); if (yo !== turno) return; }
      pintar(sala); const [x, y] = centroDeSala(sala, 0); const [vx, vy, vw, vh] = VISTA.split(' ').map(Number); const e = quieto ? 1 : 1.7;
      svg.style.transformOrigin = `${((x - vx) / vw) * 100}% ${((y - vy) / vh) * 100}%`; svg.style.transform = `translate(${(0.5 - (x - vx) / vw) * 62}%, ${(0.5 - (y - vy) / vh) * 62}%) scale(${e})`;
      dicho.textContent = texto; dicho.hidden = false; dicho.classList.remove('entra'); void dicho.offsetWidth; dicho.classList.add('entra'); await espera(2300);
    }
    if (yo === turno) { andando = false; dicho.hidden = true; svg.style.transform = ''; pintar(); botones(); }
  }
  const parar = () => { turno++; andando = false; dicho.hidden = true; svg.style.transform = ''; pintar(); botones(); };
  const barra = h('div.barra-camara'); const cerrar = () => { turno++; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); caja.close(); caja.remove(); };
  const botones = () => barra.replaceChildren(h('button.boton.fuerte', { type: 'button', onclick: () => (andando ? parar() : recorrer()) }, icono(andando ? 'pausa' : 'play'), andando ? 'Parar' : 'Recorrido'), h('button.boton', { type: 'button', onclick: () => { noche = !noche; pintar(); botones(); } }, icono(noche ? 'sol' : 'luna'), noche ? 'De día' : 'De noche'), h('button.boton', { type: 'button', onclick: () => { letras = !letras; pintar(); botones(); } }, letras ? 'Quitar letreros' : 'Poner letreros'), h('button.boton', { type: 'button', onclick: () => caja.requestFullscreen?.() }, 'Pantalla completa'), h('button.boton.quieto', { type: 'button', onclick: cerrar }, 'Salir'), h('small', 'Los números son de muestra. La barra se esconde sola.'));
  let reloj; const despierta = () => { caja.classList.remove('escondida'); clearTimeout(reloj); reloj = setTimeout(() => caja.classList.add('escondida'), 2600); };
  const caja = h('dialog.camara', { 'aria-label': 'Modo cámara', oncancel: (e) => { e.preventDefault(); cerrar(); }, onpointermove: despierta, onkeydown: despierta }, h('div.toma-camara', svg), dicho, barra);
  document.body.append(caja); pintar(); botones(); caja.showModal(); despierta();
}
