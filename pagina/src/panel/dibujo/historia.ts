// Dibuja las historias (1080×1920) en el navegador. Lo que ves es exactamente el archivo que sale.
import type { Diseno, Todo } from "../tipos";
import { aArchivo, cargarLetras, cuadrar, deSvg, escribir, imagen, letra, seda, sedaVino } from "./lienzo";
import { ALTO, ANCHO, datosOficina, foto, MASCARA, objeto, pantallas, VISTA } from "./oficina";

interface Fondo { nombre: string; fondo: string; letra: string; suave: string; acento: string; linea: string; oscuro?: boolean; seda?: "vino" | "rosa"; antes?: boolean }
export const FONDOS: Record<string, Fondo> = {
  vinotinto: { nombre: "Vinotinto", fondo: "#7a1c38", letra: "#FFFAF6", suave: "#F0D6D6", acento: "#EAD9BD", linea: "rgba(255,255,255,.18)", seda: "vino", oscuro: true },
  marfil: { nombre: "Marfil", fondo: "#F7EFE8", letra: "#24151A", suave: "#6F5558", acento: "#7A1C38", linea: "#E8D8CE" },
  rosado: { nombre: "Rosado suave", fondo: "#EBD0D2", letra: "#3D0D1B", suave: "#74434F", acento: "#7A1C38", linea: "#DDB7BB" },
  champana: { nombre: "Champaña", fondo: "#EAD9BD", letra: "#3D0D1B", suave: "#6B4B3A", acento: "#7A1C38", linea: "#D9C39F" },
  rosa: { nombre: "Rosado", fondo: "#FCE4EE", letra: "#2A1722", suave: "#7A3B57", acento: "#BD2D6B", linea: "#F6C6D9", antes: true },
  mantequilla: { nombre: "Mantequilla", fondo: "#F8DE63", letra: "#2A1722", suave: "#5F4500", acento: "#BD2D6B", linea: "#E8C93A", antes: true },
  seda: { nombre: "Seda", fondo: "#EC5594", letra: "#FFFFFF", suave: "#FFF1F6", acento: "#FFF0A8", linea: "rgba(255,255,255,.28)", seda: "rosa", antes: true },
  noche: { nombre: "Noche", fondo: "#0B1918", letra: "#E3EDE8", suave: "#9DB5AD", acento: "#FFC56E", linea: "#28433C", oscuro: true, antes: true },
  papel: { nombre: "Papel", fondo: "#E8EDEA", letra: "#10302B", suave: "#48615B", acento: "#FF6A2B", linea: "#C2CFC8", antes: true },
  pino: { nombre: "Pino", fondo: "#10302B", letra: "#F3F8F5", suave: "#A9C4BB", acento: "#FF6A2B", linea: "#2B4C45", oscuro: true, antes: true },
  naranja: { nombre: "Naranja", fondo: "#FF6A2B", letra: "#1B0F08", suave: "#5A220A", acento: "#10302B", linea: "#E0531A", antes: true },
};
export const PLANTILLAS: Record<string, string> = { titular: "Titular", pregunta: "Pregunta", lista: "Lista", foto: "Foto", oficina: "Oficina" };
const W = 1080; const H = 1920; const M = 92; const ARRIBA = 280; const ABAJO = 1530; // fuera de esto lo tapa la interfaz de Instagram
const f8 = (t: number) => letra(800, t); const f5 = (t: number) => letra(520, t); const f6 = (t: number) => letra(640, t);
const estirar = (g: CanvasRenderingContext2D, v: CanvasFontStretch) => { if ("fontStretch" in g) g.fontStretch = v; };
function piso(g: CanvasRenderingContext2D, f: Fondo, y: number) { g.fillStyle = f.linea; g.beginPath(); g.moveTo(0, y + 190); g.lineTo(W, y - 120); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.globalAlpha = 0.75; g.fill(); g.globalAlpha = 1; }
// El objeto de quien habla, en un círculo.
async function personaje(g: CanvasRenderingContext2D, id: string, x: number, y: number, escala: number) { const lado = 46 * escala; const i = await imagen(objeto(id)); g.save(); g.beginPath(); g.arc(x, y - lado / 2, lado / 2, 0, 7); g.fillStyle = "#f6eae9"; g.fill(); g.clip(); g.drawImage(i, x - lado / 2, y - lado, lado, lado); g.restore(); }
async function oficina(d: Todo, noche: boolean, w: number) {
  const h = (w * ALTO) / ANCHO; const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  const [f, m, p] = await Promise.all([imagen(foto(noche, true)), imagen(MASCARA), deSvg(pantallas(datosOficina(d)), VISTA, w, h)]);
  g.drawImage(m, 0, 0, w, h); g.globalCompositeOperation = "source-in"; g.drawImage(p, 0, 0, w, h); g.globalCompositeOperation = "destination-over"; g.drawImage(f, 0, 0, w, h); return c;
}

export async function dibujarHistoria(lienzo: HTMLCanvasElement, dis: Diseno, d: Todo, medio: (n: string) => string) {
  // Se dibuja aparte y se copia de un golpe: así, si escribes rápido, dos dibujos no se mezclan.
  const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; const f = FONDOS[dis.fondo || ""] || FONDOS.marfil; const noche = Boolean(f.oscuro);
  await cargarLetras(f8(100), f5(40), f6(40)); estirar(g, "expanded"); if (f.seda) (f.seda === "vino" ? sedaVino : seda)(g, W, H); else { g.fillStyle = f.fondo; g.fillRect(0, 0, W, H); }
  const quien = dis.quien || ({ pregunta: "pipe", titular: "luna", lista: "tomas" } as Record<string, string>)[dis.plantilla || ""] || "luna"; const T = dis.titulo || "Escribe aquí"; const ancho = W - M * 2;
  const detalle = (y: number, color = f.suave) => { if (!dis.detalle) return y; estirar(g, "normal"); const b = cuadrar(g, dis.detalle, { ancho, alto: 230, max: 56, min: 40, fuente: f5, interlinea: 1.3 }); const fin = escribir(g, b, M, y, color); estirar(g, "expanded"); return fin; };
  if (dis.plantilla === "oficina") {
    const b = cuadrar(g, T, { ancho, alto: 420, max: 132, min: 68, fuente: f8 }); let y = escribir(g, b, M, ARRIBA, f.letra); y = detalle(y + 26);
    const w = 1560; const i = await oficina(d, noche, w); g.drawImage(i, (W - w) / 2, Math.max(y + 30, 1120 - i.height / 2));
  } else if (dis.plantilla === "foto") {
    if (dis.foto) { const i = await imagen(medio(dis.foto)); const e = Math.max(W / i.width, H / i.height); g.drawImage(i, (W - i.width * e) / 2, (H - i.height * e) / 2, i.width * e, i.height * e); }
    else { g.strokeStyle = f.suave; g.lineWidth = 4; g.setLineDash([18, 16]); g.strokeRect(M, ARRIBA, ancho, 760); g.setLineDash([]); estirar(g, "normal"); g.font = letra(560, 46); g.fillStyle = f.suave; g.letterSpacing = "0px"; g.textAlign = "center"; g.fillText("Aquí va tu foto", W / 2, ARRIBA + 400); g.textAlign = "left"; estirar(g, "expanded"); }
    const b = cuadrar(g, T, { ancho: ancho - 96, alto: 330, max: 104, min: 58, fuente: f8 }); const altoCaja = b.lineas.length * b.paso + 92 + (dis.detalle ? 96 : 0); const y0 = ABAJO - altoCaja;
    g.fillStyle = f.fondo; g.beginPath(); g.roundRect(M, y0, ancho, altoCaja, 34); g.fill(); const y = escribir(g, b, M + 48, y0 + 46, f.letra);
    if (dis.detalle) { estirar(g, "normal"); const x = cuadrar(g, dis.detalle, { ancho: ancho - 96, alto: 66, max: 46, min: 32, fuente: f5, interlinea: 1.25 }); x.lineas = x.lineas.slice(0, 1); escribir(g, x, M + 48, y + 14, f.suave); estirar(g, "expanded"); }
  } else if (dis.plantilla === "lista") {
    const b = cuadrar(g, T, { ancho, alto: 380, max: 116, min: 66, fuente: f8 }); let y = escribir(g, b, M, ARRIBA, f.letra) + 46; const puntos = (dis.puntos || []).filter(Boolean).slice(0, 5); const libre = 1500 - y; const cada = Math.min(250, libre / Math.max(1, puntos.length));
    puntos.forEach((p, i) => { g.fillStyle = f.linea; g.fillRect(M, y, ancho, 4); g.font = f8(84); g.letterSpacing = "-3px"; g.fillStyle = f.acento; g.fillText(String(i + 1), M, y + 104); estirar(g, "normal"); const x = cuadrar(g, p, { ancho: ancho - 130, alto: cada - 44, max: 62, min: 38, fuente: f6, interlinea: 1.14 }); escribir(g, x, M + 130, y + 42, f.letra); estirar(g, "expanded"); y += cada; });
    if (y < 1330) { piso(g, f, 1540); await personaje(g, quien, 860, 1664, 6.6) }
  } else {
    piso(g, f, 1500); const pregunta = dis.plantilla === "pregunta"; const b = cuadrar(g, T, { ancho, alto: pregunta ? 470 : 640, max: 156, min: 72, fuente: f8 }); const y = escribir(g, b, M, ARRIBA, f.letra); detalle(y + 30);
    await personaje(g, quien, pregunta ? 850 : 800, 1640, pregunta ? 9.4 : 11);
    if (pregunta) { g.fillStyle = f.letra; g.beginPath(); g.roundRect(560, 1064, 170, 104, 30); g.fill(); g.beginPath(); g.moveTo(680, 1160); g.lineTo(732, 1204); g.lineTo(712, 1146); g.fill(); g.fillStyle = f.fondo; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(602 + i * 43, 1116, 11, 0, 7); g.fill(); } }
  }
  lienzo.width = W; lienzo.height = H; lienzo.getContext("2d")!.drawImage(c, 0, 0); return lienzo;
}
export const archivoHistoria = async (dis: Diseno, d: Todo, medio: (n: string) => string, nombre: string) => aArchivo(await dibujarHistoria(document.createElement("canvas"), dis, d, medio), nombre);
