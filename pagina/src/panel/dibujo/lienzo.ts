// Lo básico para dibujar en un lienzo con la letra del panel: partir líneas, cuadrar el tamaño y guardar el archivo.
const familia = (v: string) => (typeof document === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue(v).trim() || getComputedStyle(document.body).getPropertyValue(v).trim());
export const letra = (peso: number | string, tam: number, cual: "--fuente-historia" | "--fuente-panel" | "--fuente-gancho" = "--fuente-historia") => `${peso} ${tam}px ${familia(cual) || '"Segoe UI"'}, "Segoe UI", sans-serif`;
export const cargarLetras = (...f: string[]) => Promise.all(f.map((x) => document.fonts.load(x, "Aáñ¿1"))).catch(() => []);
export function partir(g: CanvasRenderingContext2D, texto: string, ancho: number) {
  const lineas: string[] = [];
  for (const parrafo of String(texto).split("\n")) { let l = ""; for (const p of parrafo.split(/\s+/).filter(Boolean)) { const x = l ? `${l} ${p}` : p; if (g.measureText(x).width <= ancho || !l) l = x; else { lineas.push(l); l = p; } } if (l) lineas.push(l); }
  return lineas;
}
export interface Bloque { lineas: string[]; tam: number; paso: number; fuente: (tam: number) => string; junta: number }
// La letra más grande con la que el texto cabe en el ancho y el alto disponibles
export function cuadrar(g: CanvasRenderingContext2D, texto: string, { ancho, alto, max, min, fuente, interlinea = 1.04, junta = -0.022 }: { ancho: number; alto: number; max: number; min: number; fuente: (tam: number) => string; interlinea?: number; junta?: number }): Bloque {
  let lineas: string[] = []; let tam = max;
  for (; tam >= min; tam -= 4) { g.font = fuente(tam); g.letterSpacing = `${tam * junta}px`; lineas = partir(g, texto, ancho); if (lineas.length * tam * interlinea <= alto && lineas.every((l) => g.measureText(l).width <= ancho)) break; }
  const t = Math.max(tam, min); return { lineas, tam: t, paso: t * interlinea, fuente, junta };
}
export function escribir(g: CanvasRenderingContext2D, b: Bloque, x: number, y: number, color: string) {
  g.font = b.fuente(b.tam); g.letterSpacing = `${b.tam * b.junta}px`; g.fillStyle = color; g.textBaseline = "alphabetic"; b.lineas.forEach((l, i) => g.fillText(l, x, y + b.tam * 0.8 + i * b.paso)); return y + b.lineas.length * b.paso;
}
export const imagen = (src: string) => new Promise<HTMLImageElement>((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error("No pude cargar la imagen.")); i.src = src; });
export const deSvg = (dentro: string, vista: string, w: number, h: number) => imagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista}" width="${w}" height="${h}">${dentro}</svg>`)}`);
export const aArchivo = (lienzo: HTMLCanvasElement, nombre: string) => new Promise<File>((ok, mal) => lienzo.toBlob((b) => (b ? ok(new File([b], `${nombre}.jpg`, { type: "image/jpeg" })) : mal(new Error("No pude guardar la imagen."))), "image/jpeg", 0.93));
export function descargar(archivo: Blob, nombre: string) { const u = URL.createObjectURL(archivo); const a = document.createElement("a"); a.href = u; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60e3); }
// Seda pintada a mano: el mismo degradado de las tarjetas del panel.
export function sedaVino(g: CanvasRenderingContext2D, w: number, h: number) {
  const base = g.createLinearGradient(0, 0, w * 0.6, h); base.addColorStop(0, "#4a0e20"); base.addColorStop(0.5, "#7a1c38"); base.addColorStop(1, "#4f1023"); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0.95, 0.06, 0.6, "#9c3a55"], [0.05, 0.62, 0.5, "#8e2644"], [0.8, 1.02, 0.55, "#b8707f"]] as [number, number, number, string][]) { const m = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, Math.max(w, h) * r); m.addColorStop(0, `${c}aa`); m.addColorStop(1, `${c}00`); g.fillStyle = m; g.fillRect(0, 0, w, h); }
}
// La seda rosada de antes: la usan los diseños que ya estaban hechos con ella.
export function seda(g: CanvasRenderingContext2D, w: number, h: number) {
  const base = g.createLinearGradient(0, 0, w * 0.5, h); base.addColorStop(0, "#e84a8b"); base.addColorStop(0.5, "#f27aa6"); base.addColorStop(1, "#fbbf97"); g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (const [x, y, r, c] of [[0.05, 0.03, 0.75, "#f2659f"], [1, 0.12, 0.7, "#ff9f86"], [0.72, 1.04, 0.72, "#f8d968"]] as [number, number, number, string][]) { const m = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, Math.max(w, h) * r); m.addColorStop(0, c); m.addColorStop(1, `${c}00`); g.fillStyle = m; g.fillRect(0, 0, w, h); }
}
