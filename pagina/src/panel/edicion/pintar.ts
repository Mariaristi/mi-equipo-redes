// Lo que va dibujado sobre el video: títulos, subtítulos y el degradado de la pantalla dividida.
// El teléfono de la pantalla y el video final usan este mismo dibujo: lo que ves es lo que sale.
import { cargarLetras, letra } from "../dibujo/lienzo";
import { ALTO, ANCHO, escenaEn, PASOS, ZONA, type Bloque, type ColorTexto, type Linea, type RedVideo, type TextoPuesto } from "./linea";

type G = CanvasRenderingContext2D;
const TINTA = "#24151a"; const NOCHE = "#2a0b15"; const AMARILLO = "#f0dcae"; const CREMA = "#f7efe2"; const ROSA = "#8e2644";
const COLOR: Record<ColorTexto, string> = { blanco: "#ffffff", rosa: "#f4bcc6", amarillo: AMARILLO };
const sans = (peso: number, tam: number) => letra(peso, tam, "--fuente-panel");
const serif = (tam: number) => letra("italic 400", tam, "--fuente-gancho");
export const prepararLetras = () => cargarLetras(sans(600, 80), sans(700, 80), sans(800, 80), sans(900, 80), serif(120));

const llega = (x: number) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
const junta = (g: G, tam: number, k: number) => { g.letterSpacing = `${tam * k}px`; };
const mide = (g: G, t: string, f: string, tam: number, k = -0.02) => { g.font = f; junta(g, tam, k); return g.measureText(t).width; };
function sombra(g: G, si: boolean, fuerza = 1) { g.shadowColor = si ? `rgba(24,8,16,${0.6 * fuerza})` : "transparent"; g.shadowBlur = si ? 26 : 0; g.shadowOffsetY = si ? 5 : 0; }
function caja(g: G, x: number, y: number, w: number, h: number, r: number, color: string) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }
/** Reparte palabras en renglones sin pasarse del ancho. */
function repartir(g: G, palabras: string[], f: string, tam: number, ancho: number) {
  const l: { t: string; x: number }[][] = [[]]; let x = 0; const hueco = mide(g, " ", f, tam) + tam * 0.03; const anchos: number[] = [];
  for (const p of palabras) { const w = mide(g, p, f, tam); if (x && x + w > ancho) { anchos.push(x - hueco); l.push([]); x = 0; } l.at(-1)!.push({ t: p, x }); x += w + hueco; }
  anchos.push(x - hueco); return l.map((piezas, i) => ({ piezas, ancho: anchos[i] }));
}
const partes = (t: string) => t.split(/\s+/).filter(Boolean);

/** Un título en dos voces: lo que prepara, en letra gruesa; la palabra clave, grande y en cursiva. */
function trazarGancho(g: G, x: TextoPuesto, z: { x0: number; x1: number; y0: number; y1: number }) {
  const i = x.clave ? x.texto.toLowerCase().indexOf(x.clave.toLowerCase()) : -1; const antes = partes(i < 0 ? x.texto : x.texto.slice(0, i)); const clave = x.clave.trim(); const despues = partes(i < 0 ? "" : x.texto.slice(i + x.clave.length)); const ancho = z.x1 - z.x0 - 20;
  for (let tam = 96; ; tam -= 4) {
    const f = sans(800, tam); let tc = Math.min(210, tam * 2); while (clave && tc > 84 && mide(g, clave, serif(tc), tc, -0.03) > ancho) tc -= 4;
    const a = antes.length ? repartir(g, antes, f, tam, ancho) : []; const c = clave && mide(g, clave, serif(tc), tc, -0.03) > ancho ? repartir(g, partes(clave), serif(tc), tc, ancho) : null; const d = despues.length ? repartir(g, despues, f, tam, ancho) : [];
    const alto = (a.length + d.length) * tam * 1.04 + (clave ? (c ? c.length : 1) * tc * 0.98 : 0); if (alto <= 620 || tam <= 52) return { f, tam, tc, a, c, d, clave, alto };
  }
}
function gancho(g: G, x: TextoPuesto, z: { x0: number; x1: number; y0: number; y1: number }, n: number, sale: number) {
  const m = trazarGancho(g, x, z); const cx = (z.x0 + z.x1) / 2; let y = x.lugar === "arriba" ? z.y0 + 26 : x.lugar === "centro" ? 800 - m.alto / 2 : z.y1 - m.alto - 40; let orden = 0; const color = COLOR[x.color];
  const v = g.createLinearGradient(0, y - 220, 0, y + m.alto + 200); const fuerza = 0.36 * llega(n / PASOS.ENTRA) * sale; v.addColorStop(0, "rgba(24,8,16,0)"); v.addColorStop(0.32, `rgba(24,8,16,${fuerza})`); v.addColorStop(0.68, `rgba(24,8,16,${fuerza})`); v.addColorStop(1, "rgba(24,8,16,0)"); g.fillStyle = v; g.fillRect(0, y - 220, ANCHO, m.alto + 420);
  const palabra = (t: string, px: number, py: number, f: string, tam: number, k: number, c: string) => { const e = llega((n - orden * 2) / PASOS.ENTRA); orden++; if (e <= 0) return; g.globalAlpha = e * sale; g.font = f; junta(g, tam, k); g.fillStyle = c; sombra(g, true); g.fillText(t, px, py + (1 - e) * 36); sombra(g, false); g.globalAlpha = 1; };
  const lineas = (l: ReturnType<typeof repartir>, f: string, tam: number, paso: number, k: number, c: string) => { for (const r of l) { for (const p of r.piezas) palabra(p.t, cx - r.ancho / 2 + p.x, y + tam * 0.8, f, tam, k, c); y += paso; } };
  lineas(m.a, m.f, m.tam, m.tam * 1.04, -0.02, "#fff");
  if (m.clave) { if (m.c) lineas(m.c, serif(m.tc), m.tc, m.tc * 0.98, -0.03, color); else { palabra(m.clave, cx - mide(g, m.clave, serif(m.tc), m.tc, -0.03) / 2, y + m.tc * 0.78, serif(m.tc), m.tc, -0.03, color); y += m.tc * 0.98; } }
  lineas(m.d, m.f, m.tam, m.tam * 1.04, -0.02, "#fff");
}
/** El texto sin la palabra clave, para los estilos que la muestran aparte. */
const sinClave = (x: TextoPuesto) => { const k = x.clave.trim(); const i = k ? x.texto.toLowerCase().lastIndexOf(k.toLowerCase()) : -1; return i < 0 ? x.texto : `${x.texto.slice(0, i)} ${x.texto.slice(i + k.length)}`.replace(/\s+/g, " ").trim(); };
/** Un golpe a pantalla completa: una idea, sin nada más que mirar. */
function impacto(g: G, x: TextoPuesto, n: number, sale: number) {
  g.globalAlpha = Math.min(1, sale + 0.4); g.fillStyle = NOCHE; g.fillRect(0, 0, ANCHO, ALTO); g.globalAlpha = 1; const e = llega(n / 6); const clave = x.clave.trim(); const antes = sinClave(x);
  let ta = 300; let l = repartir(g, partes(antes), sans(900, ta), ta, 900); while (antes && ta > 88 && (l.length > 3 || l.some((r) => r.ancho > 900))) { ta -= 8; l = repartir(g, partes(antes), sans(900, ta), ta, 900); } let tc = 330; while (clave && tc > 110 && mide(g, clave, serif(tc), tc, -0.03) > 930) tc -= 8;
  const alto = (antes ? l.length * ta * 0.96 : 0) + (clave ? tc : 0); g.save(); g.globalAlpha = Math.min(1, e * 1.4) * sale; g.translate(ANCHO / 2, 860); const k = 1.1 - 0.1 * e; g.scale(k, k); let y = -alto / 2;
  if (antes) for (const r of l) { g.font = sans(900, ta); junta(g, ta, -0.035); g.fillStyle = COLOR[x.color]; for (const p of r.piezas) g.fillText(p.t, -r.ancho / 2 + p.x, y + ta * 0.8); y += ta * 0.96; }
  if (clave) { g.font = serif(tc); junta(g, tc, -0.03); g.fillStyle = COLOR.rosa; g.fillText(clave, -g.measureText(clave).width / 2, y + tc * 0.78); } g.restore();
}
function etiqueta(g: G, x: TextoPuesto, z: { x0: number; x1: number; y0: number; y1: number }, n: number, sale: number) {
  const e = llega(n / 7); const tam = 46; const t = x.texto; const w = Math.min(z.x1 - z.x0, mide(g, t, sans(700, tam), tam) + 68); const h = 92; const cx = (z.x0 + z.x1) / 2; const cy = x.lugar === "arriba" ? z.y0 + 66 : x.lugar === "centro" ? 860 : z.y1 - 90;
  g.save(); g.globalAlpha = e * sale; g.translate(cx, cy - (1 - e) * 26); sombra(g, true, 0.6); caja(g, -w / 2, -h / 2, w, h, h / 2, "#fff"); sombra(g, false); g.font = sans(700, tam); junta(g, tam, -0.02); g.fillStyle = TINTA; g.fillText(t, -(w - 68) / 2, tam * 0.34); g.restore();
}
/** Letra gruesa de color y, debajo, una tira de cinta con la palabra clave. */
function cinta(g: G, x: TextoPuesto, z: { x0: number; x1: number; y0: number; y1: number }, n: number, sale: number) {
  const ancho = z.x1 - z.x0 - 10; const cx = (z.x0 + z.x1) / 2; let tam = 128; const dice = sinClave(x); let l = repartir(g, partes(dice), sans(900, tam), tam, ancho); while (tam > 60 && (l.length > 3 || l.some((r) => r.ancho > ancho))) { tam -= 6; l = repartir(g, partes(dice), sans(900, tam), tam, ancho); }
  let tc = 104; while (x.clave && tc > 54 && mide(g, x.clave, serif(tc), tc, -0.02) > ancho - 110) tc -= 4; const hc = x.clave ? tc * 1.36 : 0; const alto = l.length * tam * 0.94 + hc; let y = x.lugar === "arriba" ? z.y0 + 20 : x.lugar === "centro" ? 780 - alto / 2 : z.y1 - alto - 50; let orden = 0;
  for (const r of l) { for (const p of r.piezas) { const e = llega((n - orden++ * 2) / 7); if (e <= 0) continue; g.globalAlpha = e * sale; g.font = sans(900, tam); junta(g, tam, -0.035); sombra(g, true); g.fillStyle = COLOR[x.color]; g.fillText(p.t, cx - r.ancho / 2 + p.x, y + tam * 0.8 + (1 - e) * 24); sombra(g, false); } y += tam * 0.94; }
  g.globalAlpha = 1; if (!x.clave) return; const e = llega((n - orden * 2) / PASOS.ENTRA); if (e <= 0) return; const tw = mide(g, x.clave, serif(tc), tc, -0.02); const w = tw + 104;
  g.save(); g.globalAlpha = sale; g.translate(cx - w / 2, y + hc / 2 + 6); g.rotate(-0.042); g.beginPath(); const corre = w * e; g.moveTo(0, -hc / 2); g.lineTo(corre, -hc / 2); for (let i = 1; i <= 8; i++) g.lineTo(corre + (i % 2 ? 9 : 0), -hc / 2 + (hc * i) / 8); for (let i = 0; i <= 8; i++) g.lineTo(i % 2 ? -9 : 0, hc / 2 - (hc * i) / 8); g.closePath(); sombra(g, true, 0.6); g.fillStyle = x.color === "amarillo" ? "#ffe3ee" : CREMA; g.fill(); sombra(g, false); g.clip(); g.font = serif(tc); junta(g, tc, -0.02); g.fillStyle = TINTA; g.fillText(x.clave, 52, tc * 0.3); g.restore();
}
function aviso(g: G, x: TextoPuesto, z: { x0: number; x1: number; y0: number; y1: number }, n: number, sale: number) {
  const e = llega(n / PASOS.ENTRA); const w = z.x1 - z.x0; const l = repartir(g, partes(x.texto), sans(600, 40), 40, w - 236).slice(0, 3); const h = 96 + l.length * 50; const y = z.y0 + 10 - (1 - e) * 120;
  g.save(); g.globalAlpha = Math.min(1, e * 1.3) * sale; sombra(g, true, 0.7); caja(g, z.x0, y, w, h, 48, "rgba(255,255,255,.96)"); sombra(g, false); caja(g, z.x0 + 34, y + h / 2 - 54, 108, 108, 30, ROSA); g.fillStyle = "#fff"; g.font = serif(84); junta(g, 84, 0); const m = (x.clave || "m")[0].toLowerCase(); g.fillText(m, z.x0 + 88 - g.measureText(m).width / 2, y + h / 2 + 24);
  g.fillStyle = TINTA; g.font = sans(800, 42); junta(g, 42, -0.02); g.fillText(x.clave, z.x0 + 176, y + 66); g.fillStyle = "#5f4b57"; l.forEach((r, i) => { g.font = sans(600, 40); junta(g, 40, -0.02); g.fillText(r.piezas.map((p) => p.t).join(" "), z.x0 + 176, y + 118 + i * 50); }); g.restore();
}
function numero(g: G, x: TextoPuesto, z: { x0: number; x1: number; y0: number; y1: number }, n: number, sale: number) {
  const e = llega(n / 8); const f = llega((n - 4) / PASOS.ENTRA); const tn = 330; const wn = mide(g, x.clave, serif(tn), tn, -0.04); const ancho = z.x1 - z.x0 - wn - 44; let tam = 92; let l = repartir(g, partes(x.texto), sans(800, tam), tam, ancho); while (tam > 50 && (l.length > 3 || l.some((r) => r.ancho > ancho))) { tam -= 4; l = repartir(g, partes(x.texto), sans(800, tam), tam, ancho); }
  const y = x.lugar === "arriba" ? z.y0 + 170 : x.lugar === "centro" ? 800 : z.y1 - 200; sombra(g, true); g.globalAlpha = e * sale; g.font = serif(tn); junta(g, tn, -0.04); g.fillStyle = COLOR[x.color === "blanco" ? "amarillo" : x.color]; g.fillText(x.clave, z.x0, y + tn * 0.36 + (1 - e) * 40); g.globalAlpha = f * sale; g.fillStyle = "#fff";
  l.forEach((r, i) => { g.font = sans(800, tam); junta(g, tam, -0.02); g.fillText(r.piezas.map((p) => p.t).join(" "), z.x0 + wn + 44 + (1 - f) * 30, y + (i - (l.length - 1) / 2) * tam * 1.04 + tam * 0.34); }); sombra(g, false); g.globalAlpha = 1;
}

/** Subtítulos: máximo dos renglones, con la palabra clave sobre un recuadro. */
/** Un filo oscuro alrededor de la letra: es lo que la salva sobre una pared blanca. */
function borde(g: G, t: string, x: number, y: number, tam: number) { g.save(); g.lineJoin = "round"; g.lineWidth = tam * 0.085; g.strokeStyle = "rgba(42,23,34,.62)"; g.strokeText(t, x, y); g.restore(); }
function subtitulo(g: G, l: Linea, b: Bloque, v: number[], z: { x0: number; x1: number; y0: number; y1: number }, mitad: boolean) {
  const modo = l.subtitulos.modo; const cx = (z.x0 + z.x1) / 2; const cy = mitad ? 960 : l.subtitulos.lugar === "arriba" ? 440 : l.subtitulos.lugar === "centro" ? 880 : z.y1 - 128; const ancho = z.x1 - z.x0 - 30; const max = modo === "palabra" ? 132 : modo === "tres" ? 104 : 74;
  const texto = b.palabras.map((p) => p.t.replace(/[,;:.…]+$/, "")); const k = b.palabras.findIndex((p) => p.clave); const renglones: number[][] = [];
  let tam = max; const arma = () => { renglones.length = 0; const f = sans(800, tam); const hueco = tam * 0.24; const w = texto.map((t) => mide(g, t, f, tam)); let r: number[] = []; let x = 0; texto.forEach((_, i) => { const sola = modo === "tres" && i === k && i > 1; if (r.length && (sola || x + w[i] > ancho)) { renglones.push(r); r = []; x = 0; } r.push(i); x += w[i] + hueco; }); if (r.length) renglones.push(r); return renglones.length <= 2 && w.every((y) => y <= ancho - 40); };
  while (!arma() && tam > 44) tam -= 4;
  const f = sans(800, tam); const hueco = tam * 0.24; const paso = tam * 1.2; let y = cy - ((renglones.length - 1) * paso) / 2;
  for (const r of renglones) {
    const w = r.map((i) => mide(g, texto[i], f, tam)); let x = cx - (w.reduce((a, q) => a + q, 0) + hueco * (r.length - 1)) / 2;
    r.forEach((i, j) => {
      const e = llega(v[i] / PASOS.BROTA); const espera = modo === "tres" ? 0.5 : 0; const alfa = espera + (1 - espera) * Math.min(1, e * 1.5); if (alfa > 0) {
        const p = b.palabras[i]; const s = modo === "tres" ? 1 + 0.05 * (e > 0 && e < 1 ? 1 - e : 0) : 0.84 + 0.16 * e; g.save(); g.globalAlpha = alfa; g.translate(x + w[j] / 2, y); g.scale(s, s); g.font = f; junta(g, tam, -0.02);
        if (p.clave && (e > 0 || modo !== "tres")) { g.rotate(-0.018); sombra(g, true, 0.5); caja(g, -w[j] / 2 - tam * 0.2, -tam * 0.59, w[j] + tam * 0.4, tam * 1.26, tam * 0.2, AMARILLO); sombra(g, false); g.fillStyle = TINTA; g.fillText(texto[i], -w[j] / 2, tam * 0.34); } else { borde(g, texto[i], -w[j] / 2, tam * 0.34, tam); sombra(g, true); g.fillStyle = "#fff"; g.fillText(texto[i], -w[j] / 2, tam * 0.34); g.shadowBlur = 8; g.fillText(texto[i], -w[j] / 2, tam * 0.34); sombra(g, false); }
        g.restore();
      } x += w[j] + hueco;
    }); y += paso;
  }
}

/** Dibuja el cuadro `n` en un lienzo de 1080×1920. */
export function pintar(g: G, l: Linea, n: number) {
  const s = escenaEn(l, n); const z = ZONA[l.red]; g.clearRect(0, 0, ANCHO, ALTO); g.textBaseline = "alphabetic"; g.textAlign = "left";
  if (s.mitad) { const v = g.createLinearGradient(0, 740, 0, 1180); v.addColorStop(0, "rgba(18,7,12,0)"); v.addColorStop(0.5, "rgba(18,7,12,.86)"); v.addColorStop(1, "rgba(18,7,12,0)"); g.fillStyle = v; g.fillRect(0, 740, ANCHO, 440); }
  for (const q of s.textos) { const x = l.textos[q.i]; const sale = Math.min(1, (q.s + 1) / PASOS.SALE); ({ gancho: () => gancho(g, x, z, q.n, sale), impacto: () => impacto(g, x, q.n, sale), etiqueta: () => etiqueta(g, x, z, q.n, sale), cinta: () => cinta(g, x, z, q.n, sale), aviso: () => aviso(g, x, z, q.n, sale), numero: () => numero(g, x, z, q.n, sale) })[x.estilo](); }
  if (s.bloque) subtitulo(g, l, l.bloques[s.bloque.i], s.bloque.v, z, s.mitad);
  g.globalAlpha = 1; sombra(g, false);
}
/** La portada de una red: el cuadro elegido con su título. */
export const portadaComoTexto = (red: RedVideo, p: { texto: string; clave: string }): Linea => ({ red, dura: 1, tramos: [], capas: [], bloques: [], enfasis: [], efectos: [], subtitulos: { modo: "no", lugar: "abajo" }, musica: null, textos: [{ id: "portada", de: 0, a: 9, texto: p.texto, clave: p.clave, estilo: "gancho", lugar: "centro", color: "amarillo" }] });
