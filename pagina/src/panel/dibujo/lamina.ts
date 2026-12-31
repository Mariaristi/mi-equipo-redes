// Dibuja las láminas de un carrusel (1080×1350). Una cinta de seda corre de la primera a la última: al deslizar, sigue.
import type { Guion, Lamina } from "../tipos";
import { partirGancho } from "../util";
import { aArchivo, cargarLetras, cuadrar, escribir, letra, seda, sedaVino } from "./lienzo";

interface Estilo { nombre: string; fondo: string; letra: string; suave: string; fuerte: string; cinta: [string, string, string]; seda?: "vino" | "rosa"; antes?: boolean }
export const ESTILOS: Record<string, Estilo> = {
  marfil: { nombre: "Marfil", fondo: "#F8F1EA", letra: "#24151A", suave: "#6F5558", fuerte: "#7A1C38", cinta: ["#D9A9AF", "#EAD9BD", "#C98F98"] },
  rosado: { nombre: "Rosado suave", fondo: "#EFDADB", letra: "#3D0D1B", suave: "#74434F", fuerte: "#7A1C38", cinta: ["#C98F98", "#F7EFE8", "#EAD9BD"] },
  vinotinto: { nombre: "Vinotinto", fondo: "#7a1c38", letra: "#FFFAF6", suave: "#F0D6D6", fuerte: "#EAD9BD", cinta: ["#EBD0D2", "#C98F98", "#EAD9BD"], seda: "vino" },
  champana: { nombre: "Champaña", fondo: "#EFE2CB", letra: "#3D0D1B", suave: "#6B4B3A", fuerte: "#7A1C38", cinta: ["#C98F98", "#F7EFE8", "#DDB7BB"] },
  petalo: { nombre: "Pétalo", fondo: "#FCE4EE", letra: "#2A1722", suave: "#7A3B57", fuerte: "#BD2D6B", cinta: ["#F8D968", "#FFB08A", "#F2659F"], antes: true },
  crema: { nombre: "Crema", fondo: "#FFF5CF", letra: "#2A1722", suave: "#6D5A1E", fuerte: "#BD2D6B", cinta: ["#F2659F", "#FF9F86", "#F8D968"], antes: true },
  blanco: { nombre: "Blanco", fondo: "#FFFFFF", letra: "#2A1722", suave: "#75606D", fuerte: "#D43C7D", cinta: ["#FFB3CF", "#FFC7A8", "#FBE48A"], antes: true },
  seda: { nombre: "Seda", fondo: "#EC5594", letra: "#FFFFFF", suave: "#FFF1F6", fuerte: "#FFF3B8", cinta: ["#FFFFFF", "#FFE3EC", "#FFF3C4"], seda: "rosa", antes: true },
  noche: { nombre: "Noche", fondo: "#1E1219", letra: "#FFFFFF", suave: "#D9C3CE", fuerte: "#FFC2D8", cinta: ["#EC5594", "#FF9F86", "#F4DB49"], antes: true },
};
export const ANCHO = 1080; export const ALTO = 1350; const M = 92;
const panel = (peso: number) => (t: number) => letra(peso, t, "--fuente-panel"); const gancho = (t: number) => letra("italic 400", t, "--fuente-gancho");

function cinta(g: CanvasRenderingContext2D, i: number, n: number, e: Estilo) {
  const largo = ANCHO * n; const y = (x: number) => ALTO * 0.815 + Math.sin((x / ANCHO) * Math.PI * 1.06 + 0.5) * ALTO * 0.092 + Math.sin((x / ANCHO) * 2.1 + 1.3) * ALTO * 0.035;
  g.save(); g.translate(-i * ANCHO, 0); g.lineCap = "round"; g.lineJoin = "round";
  const trazo = (dy: number, ancho: number, estilo: string | CanvasGradient, alfa = 1) => { g.beginPath(); for (let x = -220; x <= largo + 220; x += 14) { const yy = y(x) + dy; if (x === -220) g.moveTo(x, yy); else g.lineTo(x, yy); } g.globalAlpha = alfa; g.lineWidth = ancho; g.strokeStyle = estilo; g.stroke(); g.globalAlpha = 1; };
  const c = g.createLinearGradient(i * ANCHO, 0, (i + 1) * ANCHO, 0); c.addColorStop(0, e.cinta[i % 3]); c.addColorStop(1, e.cinta[(i + 1) % 3]);
  g.shadowColor = "rgba(80,14,44,.20)"; g.shadowBlur = 60; g.shadowOffsetY = 34; trazo(0, 156, c, e.seda ? 0.42 : 1); g.shadowColor = "transparent";
  trazo(-46, 26, "#ffffff", e.seda ? 0.4 : 0.32); trazo(-10, 12, "#ffffff", 0.16); trazo(52, 34, "rgba(90,16,50,1)", 0.05);
  g.restore();
}
export async function dibujarLamina(lienzo: HTMLCanvasElement, laminas: Lamina[], i: number, estilo: string, usuario: string, escala = 1) {
  const l = laminas[i]; const n = laminas.length; const e = ESTILOS[estilo] || ESTILOS.marfil; const c = document.createElement("canvas"); c.width = ANCHO * escala; c.height = ALTO * escala; const g = c.getContext("2d")!; g.scale(escala, escala);
  await cargarLetras(panel(600)(80), panel(500)(40), panel(300)(200), gancho(200)); if (e.seda) (e.seda === "vino" ? sedaVino : seda)(g, ANCHO, ALTO); else { g.fillStyle = e.fondo; g.fillRect(0, 0, ANCHO, ALTO); }
  cinta(g, i, n, e); const ancho = ANCHO - M * 2;
  if (l.tipo === "portada") {
    const [a, b] = partirGancho(l.titulo || "Escribe el título"); let y = 128;
    if (a) { const x = cuadrar(g, a, { ancho, alto: 330, max: 82, min: 46, fuente: panel(500), interlinea: 1.14, junta: -0.024 }); y = escribir(g, x, M, y, e.letra) + 22; }
    const x = cuadrar(g, b, { ancho, alto: 860 - y, max: 236, min: 92, fuente: gancho, interlinea: 0.96, junta: -0.014 }); y = escribir(g, x, M - 6, y, e.fuerte);
    if (l.texto && y < 800) { const t = cuadrar(g, l.texto, { ancho: ancho * 0.86, alto: 920 - y, max: 44, min: 32, fuente: panel(500), interlinea: 1.34, junta: -0.008 }); escribir(g, t, M, y + 34, e.suave); }
  } else if (l.tipo === "cierre") {
    const x = cuadrar(g, l.titulo || "¿Me cuentas?", { ancho, alto: 520, max: 190, min: 84, fuente: gancho, interlinea: 0.98, junta: -0.014 }); const y = escribir(g, x, M - 4, 150, e.fuerte);
    if (l.texto) { const t = cuadrar(g, l.texto, { ancho: ancho * 0.92, alto: 890 - y, max: 56, min: 36, fuente: panel(500), interlinea: 1.3, junta: -0.012 }); escribir(g, t, M, y + 40, e.letra); }
  } else {
    g.font = panel(300)(210); g.letterSpacing = "-12px"; g.fillStyle = e.fuerte; g.textBaseline = "alphabetic"; g.fillText(String(laminas.slice(0, i + 1).filter((k) => k.tipo === "idea").length), M - 10, 272);
    const x = cuadrar(g, l.titulo || "", { ancho, alto: 330, max: 92, min: 50, fuente: panel(600), interlinea: 1.08, junta: -0.028 }); const y = escribir(g, x, M, 344, e.letra);
    if (l.texto) { const t = cuadrar(g, l.texto, { ancho, alto: Math.max(120, 930 - y), max: 50, min: 34, fuente: panel(500), interlinea: 1.36, junta: -0.008 }); escribir(g, t, M, y + 34, e.suave); }
  }
  g.font = panel(600)(31); g.letterSpacing = "0px"; g.fillStyle = e.seda ? "#7a1642" : e.letra; g.textBaseline = "alphabetic"; if (usuario) g.fillText(`@${usuario}`, M, ALTO - 62); g.textAlign = "right"; g.fillText(i === n - 1 ? "Guárdalo" : i === 0 ? "Desliza" : `${i + 1}/${n}`, ANCHO - M, ALTO - 62);
  lienzo.width = c.width; lienzo.height = c.height; lienzo.getContext("2d")!.drawImage(c, 0, 0); return lienzo;
}
export const archivosLaminas = async (laminas: Lamina[], estilo: string, usuario: string, nombre: string) => { const x: File[] = []; for (let i = 0; i < laminas.length; i++) x.push(await aArchivo(await dibujarLamina(document.createElement("canvas"), laminas, i, estilo, usuario), `${nombre}-${i + 1}`)); return x; };

// Un guion ya trae lo que necesita un carrusel: el gancho, una idea por toma y el cierre.
const oraciones = (t: string) => t.match(/[^.!?…]+[.!?…]*/g)?.map((s) => s.trim()).filter(Boolean) || [];
export function deGuion(g: Guion): Lamina[] {
  const lineas = g.tomas.map((t) => ({ di: (t.dices || t.texto || "").trim(), pone: t.dices ? t.texto.trim() : "" })).filter((x) => x.di); const portada = g.ganchos[g.gancho]?.texto || lineas[0]?.di || g.titulo; const resto = lineas.filter((x) => x.di !== portada); const fin = resto.length > 1 ? resto.at(-1)! : null;
  const ideas = (fin ? resto.slice(0, -1) : resto).slice(0, 7).map(({ di, pone }): Lamina => { const o = oraciones(di); if (pone && pone.length <= 60 && pone !== di) return { tipo: "idea", titulo: pone, texto: di }; return o.length > 1 && o[0].length <= 80 ? { tipo: "idea", titulo: o[0], texto: o.slice(1).join(" ") } : { tipo: "idea", titulo: di, texto: "" }; });
  const f = oraciones(fin?.di || ""); return [{ tipo: "portada", titulo: portada, texto: "" }, ...ideas, { tipo: "cierre", titulo: f[0] && f[0].length <= 60 ? f[0] : "¿Lo pruebas?", texto: f[0] && f[0].length <= 60 ? f.slice(1).join(" ") : fin?.di || "Cuéntame en los comentarios cómo te fue." }];
}
