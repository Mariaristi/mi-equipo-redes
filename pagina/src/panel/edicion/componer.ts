// Un cuadro completo del video: tu imagen, lo que va encima y los textos. Con esto se ve en vivo y con esto se mira Claude lo que va haciendo.
import { acercamiento, ALTO, ANCHO, capaEn, CENTRO, CUADROS, encajar, escenaEn, RADIO_TARJETA, regiones, tramoEn, type CapaPuesta, type Encuadre, type Linea, type Region, type Tramo } from "./linea";
import { pintar } from "./pintar";

export interface Imagen { img: CanvasImageSource; w: number; h: number }
type G = CanvasRenderingContext2D;
let chico: HTMLCanvasElement | null = null;
/** El fondo de una imagen acostada: ella misma, muy borrosa y un poco oscura. */
function fondo(g: G, i: Imagen, r: Region) {
  chico ??= Object.assign(document.createElement("canvas"), { width: 27, height: 48 }); const c = chico.getContext("2d")!; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; const m = encajar(i.w, i.h, { x: 0, y: 0, w: 27, h: 48 }, { x: 0.5, y: 0.5, escala: 1 }, "lleno"); c.drawImage(i.img, m.x, m.y, m.w, m.h);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(chico, r.x, r.y, r.w, r.h); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(r.x, r.y, r.w, r.h);
}
function poner(g: G, i: Imagen, r: Region, e: Encuadre, modo: "lleno" | "completo", z: number) {
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); const cx = r.x + r.w * CENTRO.x; const cy = r.y + r.h * CENTRO.y; g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); if (modo === "completo") fondo(g, i, r); const m = encajar(i.w, i.h, r, e, modo); g.drawImage(i.img, r.x + m.x, r.y + m.y, m.w, m.h); g.restore();
}
/** Dibuja el segundo `t`. `dar` entrega la imagen del clip en ese momento, o nada si todavía no carga. */
export function componer(g: G, l: Linea, t: number, dar: (x: Tramo | CapaPuesta) => Imagen | null, { textos = true } = {}) {
  const tramo = tramoEn(l, t); const capa = capaEn(l, t); const ic = capa ? dar(capa) : null; const { base, encima } = regiones(ic ? capa : null, ic?.w, ic?.h);
  if (tramo && base) { const i = dar(tramo); if (i) poner(g, i, base, tramo.encuadre, tramo.modo, acercamiento(l, tramo, t)); else { g.fillStyle = "#1e1219"; g.fillRect(base.x, base.y, base.w, base.h); } }
  if (capa && ic && encima) {
    if (capa.modo !== "tarjeta") poner(g, ic, encima, capa.encuadre, capa.modo === "completo" ? "completo" : "lleno", acercamiento(l, capa, t, false));
    else { const p = Math.min(1, (t - capa.de) / 0.3); const y = 60 * (1 - p) ** 3; const r = { ...encima, y: encima.y + y }; g.save(); g.globalAlpha = Math.min(1, p * 1.5); g.save(); g.shadowColor = "rgba(24,8,16,.5)"; g.shadowBlur = 90; g.shadowOffsetY = 34; g.fillStyle = "#1e1219"; g.beginPath(); g.roundRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, RADIO_TARJETA); g.fill(); g.restore(); g.beginPath(); g.roundRect(r.x, r.y, r.w, r.h, RADIO_TARJETA); g.clip(); poner(g, ic, r, capa.encuadre, "lleno", acercamiento(l, capa, t, false)); g.restore(); }
  }
  if (!textos) return; const n = Math.max(0, Math.min(Math.round(l.dura * CUADROS) - 1, Math.floor(t * CUADROS + 1e-3))); hoja ??= Object.assign(document.createElement("canvas"), { width: ANCHO, height: ALTO });
  // Los textos se vuelven a dibujar solo cuando cambian: casi siempre son iguales a los del cuadro anterior.
  const escena = JSON.stringify(escenaEn(l, n)); if (dibujada.l !== l || dibujada.escena !== escena) { pintar(hoja.getContext("2d")!, l, n); dibujada = { l, escena }; } g.drawImage(hoja, 0, 0);
}
let hoja: HTMLCanvasElement | null = null;
let dibujada: { l: Linea | null; escena: string } = { l: null, escena: "" };
