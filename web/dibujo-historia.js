// Dibuja las historias (1080×1920) en el navegador. Lo que ves es exactamente el archivo que sale.
import { AGENTES_COLOR, dibujar as dibujarOficina, munecoSuelto, VISTA } from './oficina.js';

export const FONDOS = {
  pino: { nombre: 'Pino', fondo: '#10302B', letra: '#F3F8F5', suave: '#A9C4BB', acento: '#FF6A2B', linea: '#2B4C45' },
  papel: { nombre: 'Papel', fondo: '#E8EDEA', letra: '#10302B', suave: '#48615B', acento: '#FF6A2B', linea: '#C2CFC8' },
  naranja: { nombre: 'Naranja', fondo: '#FF6A2B', letra: '#1B0F08', suave: '#5A220A', acento: '#10302B', linea: '#E0531A' },
  noche: { nombre: 'Noche', fondo: '#0B1918', letra: '#E3EDE8', suave: '#9DB5AD', acento: '#FFC56E', linea: '#28433C' },
};
export const PLANTILLAS = { titular: 'Titular', pregunta: 'Pregunta', lista: 'Lista', foto: 'Foto', oficina: 'Oficina' };
const W = 1080; const H = 1920; const M = 92; const ARRIBA = 280; const ABAJO = 1530; // fuera de esto lo tapa la interfaz de Instagram

const fuente = (peso, tam) => `${peso} ${tam}px "Mona Sans", "Segoe UI", sans-serif`;
const estirar = (g, v) => { if ('fontStretch' in g) g.fontStretch = v; };
function partir(g, texto, ancho) {
  const lineas = [];
  for (const parrafo of String(texto).split('\n')) { let l = ''; for (const p of parrafo.split(/\s+/).filter(Boolean)) { const x = l ? `${l} ${p}` : p; if (g.measureText(x).width <= ancho || !l) l = x; else { lineas.push(l); l = p; } } if (l) lineas.push(l); }
  return lineas;
}
// La letra más grande con la que el texto cabe en el ancho y el alto disponibles
function cuadrar(g, texto, { ancho, alto, max, min, peso = 800, interlinea = 1.04 }) {
  let lineas = []; let tam = max;
  for (; tam >= min; tam -= 4) { g.font = fuente(peso, tam); g.letterSpacing = `${-tam * 0.022}px`; lineas = partir(g, texto, ancho); if (lineas.length * tam * interlinea <= alto && lineas.every((l) => g.measureText(l).width <= ancho)) break; }
  return { lineas, tam: Math.max(tam, min), paso: Math.max(tam, min) * interlinea };
}
function escribir(g, bloque, x, y, color, peso = 800) { g.font = fuente(peso, bloque.tam); g.letterSpacing = `${-bloque.tam * 0.022}px`; g.fillStyle = color; g.textBaseline = 'alphabetic'; bloque.lineas.forEach((l, i) => g.fillText(l, x, y + bloque.tam * 0.8 + i * bloque.paso)); return y + bloque.lineas.length * bloque.paso; }
const imagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No pude cargar la imagen.')); i.src = src; });
const deSvg = (dentro, vista, w, h_) => imagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista}" width="${w}" height="${h_}">${dentro}</svg>`)}`);

function piso(g, f, y) { // un borde de maqueta en la parte de abajo, para que el muñeco esté parado en algo
  g.fillStyle = f.linea; g.beginPath(); g.moveTo(0, y + 190); g.lineTo(W, y - 120); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1;
}
async function personaje(g, id, x, y, escala, noche) { const i = await deSvg(munecoSuelto(id, noche), '-20 -56 40 64', 40 * escala, 64 * escala); g.drawImage(i, x - 20 * escala, y - 56 * escala, 40 * escala, 64 * escala); }

export async function dibujarHistoria(lienzo, dis, { equipo, datos }) {
  lienzo.width = W; lienzo.height = H; const g = lienzo.getContext('2d'); const f = FONDOS[dis.fondo] || FONDOS.pino; const noche = dis.fondo === 'noche' || dis.fondo === 'pino';
  await Promise.all([document.fonts.load(fuente(800, 100)), document.fonts.load(fuente(500, 40))]).catch(() => {});
  estirar(g, 'expanded'); g.fillStyle = f.fondo; g.fillRect(0, 0, W, H);
  const quien = dis.quien || { pregunta: 'pipe', titular: 'luna', lista: 'tomas' }[dis.plantilla] || 'luna'; const T = dis.titulo || 'Escribe aquí'; const ancho = W - M * 2;
  const detalle = (y, color = f.suave) => { if (!dis.detalle) return y; estirar(g, 'normal'); const b = cuadrar(g, dis.detalle, { ancho, alto: 230, max: 56, min: 40, peso: 520, interlinea: 1.3 }); const fin = escribir(g, b, M, y, color, 520); estirar(g, 'expanded'); return fin; };

  if (dis.plantilla === 'oficina') {
    const b = cuadrar(g, T, { ancho, alto: 420, max: 132, min: 68 }); let y = escribir(g, b, M, ARRIBA, f.letra); y = detalle(y + 26);
    const [, , vw, vh] = VISTA.split(' ').map(Number); const w = 1072; const alto = (w * vh) / vw; const i = await deSvg(dibujarOficina({ equipo, datos, noche, letras: false, enlaces: false }), VISTA, w, alto);
    g.drawImage(i, (W - w) / 2, Math.max(y + 30, 1080 - alto / 2), w, alto);
  } else if (dis.plantilla === 'foto') {
    if (dis.foto) { const i = await imagen(`/medios/${encodeURIComponent(dis.foto)}`); const e = Math.max(W / i.width, H / i.height); g.drawImage(i, (W - i.width * e) / 2, (H - i.height * e) / 2, i.width * e, i.height * e); }
    else { g.strokeStyle = f.suave; g.lineWidth = 4; g.setLineDash([18, 16]); g.strokeRect(M, ARRIBA, ancho, 760); g.setLineDash([]); estirar(g, 'normal'); g.font = fuente(560, 46); g.fillStyle = f.suave; g.letterSpacing = '0px'; g.textAlign = 'center'; g.fillText('Aquí va tu foto', W / 2, ARRIBA + 400); g.textAlign = 'left'; estirar(g, 'expanded'); }
    const b = cuadrar(g, T, { ancho: ancho - 96, alto: 330, max: 104, min: 58 }); const altoCaja = b.lineas.length * b.paso + 92 + (dis.detalle ? 96 : 0); const y0 = ABAJO - altoCaja;
    g.fillStyle = f.fondo; g.beginPath(); g.roundRect(M, y0, ancho, altoCaja, 34); g.fill(); const y = escribir(g, b, M + 48, y0 + 46, f.letra);
    if (dis.detalle) { estirar(g, 'normal'); const c = cuadrar(g, dis.detalle, { ancho: ancho - 96, alto: 66, max: 46, min: 32, peso: 520, interlinea: 1.25 }); c.lineas = c.lineas.slice(0, 1); escribir(g, c, M + 48, y + 14, f.suave, 520); estirar(g, 'expanded'); }
  } else if (dis.plantilla === 'lista') {
    const b = cuadrar(g, T, { ancho, alto: 380, max: 116, min: 66 }); let y = escribir(g, b, M, ARRIBA, f.letra) + 46; const puntos = (dis.puntos || []).filter(Boolean).slice(0, 5); const libre = 1500 - y; const cada = Math.min(250, libre / Math.max(1, puntos.length));
    puntos.forEach((p, i) => { g.fillStyle = f.linea; g.fillRect(M, y, ancho, 4); g.font = fuente(800, 84); g.letterSpacing = '-3px'; g.fillStyle = f.acento; g.fillText(String(i + 1), M, y + 104); estirar(g, 'normal'); const c = cuadrar(g, p, { ancho: ancho - 130, alto: cada - 44, max: 62, min: 38, peso: 640, interlinea: 1.14 }); escribir(g, c, M + 130, y + 42, f.letra, 640); estirar(g, 'expanded'); y += cada; });
    if (y < 1330) { piso(g, f, 1540); await personaje(g, quien, 860, 1664, 6.6, noche); }
  } else {
    piso(g, f, 1500); const pregunta = dis.plantilla === 'pregunta'; const b = cuadrar(g, T, { ancho, alto: pregunta ? 470 : 640, max: 156, min: 72 }); const y = escribir(g, b, M, ARRIBA, f.letra); detalle(y + 30);
    await personaje(g, quien, pregunta ? 850 : 800, 1640, pregunta ? 9.4 : 12, noche);
    if (pregunta) { g.fillStyle = f.letra; g.beginPath(); g.roundRect(560, 1064, 170, 104, 30); g.fill(); g.beginPath(); g.moveTo(680, 1160); g.lineTo(732, 1204); g.lineTo(712, 1146); g.fill(); g.fillStyle = f.fondo; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(602 + i * 43, 1116, 11, 0, 7); g.fill(); } }
  }
  return lienzo;
}
export const aArchivo = (lienzo, nombre) => new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(new File([b], `${nombre}.jpg`, { type: 'image/jpeg' })) : mal(new Error('No pude guardar la imagen.'))), 'image/jpeg', 0.93));
export { AGENTES_COLOR };
