// Las imágenes de los clips, listas para dibujar en un segundo exacto.
import { segundoDe, type CapaPuesta, type ClipEd, type Tramo } from "./linea";
import type { Imagen } from "./componer";

export const esFoto = (c: ClipEd) => c.duracion === null;
/** Lo que se carga en pantalla: la copia liviana, o el original mientras se mide. */
export const verDe = (c: ClipEd) => c.analisis?.proxy || c.archivo;
const llega = (v: HTMLVideoElement, que: string, espera = 9000) => new Promise<void>((ok, mal) => { const r = setTimeout(() => fin(() => mal(new Error("Un clip no terminó de cargar."))), espera); const bien = () => fin(ok); const no = () => fin(() => mal(new Error("Un clip no se pudo leer."))); const fin = (f: () => void) => { clearTimeout(r); v.removeEventListener(que, bien); v.removeEventListener("error", no); f(); }; v.addEventListener(que, bien); v.addEventListener("error", no); });

/** Trae cuadros quietos: para la hoja que mira Claude, la portada y las miniaturas grandes. */
export class Mazo {
  private cosas = new Map<string, HTMLVideoElement | HTMLImageElement>();
  private clips: Map<number, ClipEd>;
  private medio: (n: string) => string;
  constructor(clips: ClipEd[], medio: (n: string) => string) { this.clips = new Map(clips.map((c) => [c.id, c])); this.medio = medio; }
  async en(x: Tramo | CapaPuesta, papel: "base" | "capa", t: number): Promise<Imagen | null> {
    const c = this.clips.get(x.clip); if (!c) return null; const llave = `${c.id}-${papel}`; let e = this.cosas.get(llave);
    if (esFoto(c)) { if (!e) { const i = new Image(); i.src = this.medio(verDe(c)); await i.decode(); e = i; this.cosas.set(llave, i); } const i = e as HTMLImageElement; return { img: i, w: i.naturalWidth, h: i.naturalHeight }; }
    if (!e) { const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = this.medio(verDe(c)); this.cosas.set(llave, v); e = v; await llega(v, "loadeddata"); }
    const v = e as HTMLVideoElement; const s = Math.max(0, Math.min(segundoDe(x, t) + 0.001, (v.duration || 1e9) - 0.04)); if (Math.abs(v.currentTime - s) > 0.004) { const listo = llega(v, "seeked"); v.currentTime = s; await listo; }
    return { img: v, w: v.videoWidth, h: v.videoHeight };
  }
  soltar() { for (const e of this.cosas.values()) if (e instanceof HTMLVideoElement) { e.removeAttribute("src"); e.load(); } this.cosas.clear(); }
}
