// El reproductor de la sala: muestra el corte tal como va, sin esperar a que se arme el video.
// Cada pedazo tiene su propio video escondido, listo desde antes en el segundo exacto. Por eso el cambio de plano no se siente.
import { componer, type Imagen } from "../edicion/componer";
import { ANCHO, capaEn, segundoDe, tramoEn, type CapaPuesta, type ClipEd, type Linea, type TipoEfecto, type Tramo } from "../edicion/linea";
import { esFoto, verDe } from "../edicion/mazo";
import { muestras } from "../edicion/sonidos";

type Pieza = Tramo | CapaPuesta;
interface Ranura { el: HTMLVideoElement | HTMLImageElement; clip: number; archivo: string; de: string; meta: number; usado: number }
const MAX = 8;
const entre = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export class Proyector {
  t = 0;
  andando = false;
  sonido = true;
  /** Se llama en cada cuadro: con esto se mueve la aguja de la línea de tiempo. */
  alAvanzar: (t: number) => void = () => {};
  alParar: () => void = () => {};
  /** La primera vez que hay un cuadro de verdad para mostrar. */
  alMostrar: () => void = () => {};
  private lienzo: HTMLCanvasElement;
  private medio: (n: string) => string;
  private l: Linea | null = null;
  private clips = new Map<number, ClipEd>();
  private ranuras: Ranura[] = [];
  private raf = 0;
  private antes = 0;
  private espera = 0;
  private hay = false;
  private musica: HTMLAudioElement | null = null;
  private mesa: AudioContext | null = null;
  private golpes = new Map<TipoEfecto, AudioBuffer>();
  constructor(lienzo: HTMLCanvasElement, medio: (n: string) => string) { this.lienzo = lienzo; this.medio = medio; }

  /** Pone el corte como va ahora. Si algo cambió a mitad de la reproducción, sigue desde donde iba. */
  poner(l: Linea, clips: ClipEd[]) {
    this.l = l; this.clips = new Map(clips.map((c) => [c.id, c])); if (this.t > l.dura) this.t = Math.max(0, l.dura - 0.05);
    const vivos = new Set([...l.tramos.map((x) => `base:${x.id}`), ...l.capas.map((x) => `capa:${x.id}`)]); for (const r of this.ranuras) if (!vivos.has(r.de)) { r.de = ""; this.callar(r); }
    if (!l.tramos.length) { this.parar(); this.hay = false; } this.preparar(); this.alAvanzar(this.t); this.pedirCuadro();
  }
  medir(ancho: number) { const w = Math.round(entre(ancho, 120, 720)); if (this.lienzo.width === w) return; this.lienzo.width = w; this.lienzo.height = Math.round((w * 16) / 9); this.hay = false; this.pedirCuadro(); }
  ir(t: number) { if (!this.l) return; this.t = entre(t, 0, Math.max(0, this.l.dura - 0.001)); this.espera = 0; for (const r of this.ranuras) if (r.el instanceof HTMLVideoElement && this.andando) r.el.pause(); this.preparar(); this.musicaEn(); this.alAvanzar(this.t); this.pedirCuadro(); }
  tocar() {
    if (!this.l?.tramos.length || this.andando) return; if (this.t >= this.l.dura - 0.06) this.t = 0; this.andando = true; this.espera = 0;
    if (this.sonido) { this.mesa ??= new AudioContext(); void this.mesa.resume(); } this.preparar(); this.musicaEn(true); this.antes = performance.now(); this.pedirCuadro();
  }
  parar() { if (!this.andando) return; this.andando = false; for (const r of this.ranuras) this.callar(r); this.musica?.pause(); this.preparar(); this.alParar(); this.pedirCuadro(); }
  ponerSonido(si: boolean) { this.sonido = si; for (const r of this.ranuras) if (r.el instanceof HTMLVideoElement) r.el.muted = !si || !r.de.startsWith("base:"); if (!si) this.musica?.pause(); else if (this.andando) { this.mesa ??= new AudioContext(); void this.mesa.resume(); this.musicaEn(true); } }
  soltar() { cancelAnimationFrame(this.raf); this.raf = -1; this.andando = false; for (const r of this.ranuras) if (r.el instanceof HTMLVideoElement) { r.el.pause(); r.el.removeAttribute("src"); r.el.load(); } this.ranuras = []; this.musica?.pause(); this.musica = null; void this.mesa?.close(); this.mesa = null; }

  // ————— Los videos escondidos —————
  private callar(r: Ranura) { if (r.el instanceof HTMLVideoElement && !r.el.paused) r.el.pause(); }
  /** Lo que se ve ahora y lo que viene: todo lo demás se puede reutilizar. */
  private cerca(): { x: Pieza; papel: "base" | "capa"; ahora: boolean }[] {
    const l = this.l; if (!l) return []; const x = tramoEn(l, this.t); const c = capaEn(l, this.t); const sx = x && l.tramos[l.tramos.indexOf(x) + 1]; const sc = l.capas.find((y) => y.de > this.t && y !== c);
    return [x && { x, papel: "base" as const, ahora: true }, c && { x: c, papel: "capa" as const, ahora: true }, sx && { x: sx, papel: "base" as const, ahora: false }, sc && { x: sc, papel: "capa" as const, ahora: false }].filter((y) => Boolean(y)) as { x: Pieza; papel: "base" | "capa"; ahora: boolean }[];
  }
  private ranura(x: Pieza, papel: "base" | "capa", ocupadas: Set<string>): Ranura | null {
    const c = this.clips.get(x.clip); if (!c) return null; const de = `${papel}:${x.id}`; const archivo = verDe(c); let r = this.ranuras.find((y) => y.de === de && y.clip === x.clip && y.archivo === archivo);
    if (!r) {
      const libres = this.ranuras.filter((y) => !ocupadas.has(y.de)).sort((a, b) => a.usado - b.usado); r = libres.find((y) => y.clip === x.clip && y.archivo === archivo);
      if (!r) { if (this.ranuras.length >= MAX && libres[0]) { const v = libres[0]; if (v.el instanceof HTMLVideoElement) { v.el.removeAttribute("src"); v.el.load(); } this.ranuras.splice(this.ranuras.indexOf(v), 1); } r = this.nueva(c, archivo); this.ranuras.push(r); }
      this.callar(r); r.de = de;
    }
    r.usado = performance.now(); return r;
  }
  private nueva(c: ClipEd, archivo: string): Ranura {
    if (esFoto(c)) { const i = new Image(); const r: Ranura = { el: i, clip: c.id, archivo, de: "", meta: 0, usado: 0 }; i.onload = () => this.pedirCuadro(); i.src = this.medio(archivo); return r; }
    const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = this.medio(archivo); const r: Ranura = { el: v, clip: c.id, archivo, de: "", meta: 0, usado: 0 };
    // Si mientras buscaba un segundo le pidieron otro, va al último que le pidieron.
    v.addEventListener("seeked", () => { if (v.paused && Math.abs(v.currentTime - r.meta) > 0.05) v.currentTime = r.meta; else this.pedirCuadro(); }); v.addEventListener("loadeddata", () => { if (v.paused && Math.abs(v.currentTime - r.meta) > 0.03) v.currentTime = r.meta; this.pedirCuadro(); }); return r;
  }
  private llevar(r: Ranura, x: Pieza, t: number) { if (!(r.el instanceof HTMLVideoElement)) return; const v = r.el; r.meta = entre(segundoDe(x, t), 0, (v.duration || 1e9) - 0.04); if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - r.meta) > 0.02) v.currentTime = r.meta; }
  /** Deja cada video escondido en su sitio: los de ahora, en este segundo; los que vienen, en su primer cuadro. */
  private preparar() {
    const cerca = this.cerca(); const ocupadas = new Set(cerca.map((y) => `${y.papel}:${y.x.id}`)); for (const r of this.ranuras) if (!ocupadas.has(r.de)) this.callar(r);
    for (const y of cerca) { const r = this.ranura(y.x, y.papel, ocupadas); if (!r || !(r.el instanceof HTMLVideoElement)) continue; const corre = y.ahora && this.andando && !r.el.paused; if (!corre) this.llevar(r, y.x, y.ahora ? this.t : y.x.de); if (y.ahora && this.andando) this.arrancar(r, y.x, y.papel); }
  }
  private arrancar(r: Ranura, x: Pieza, papel: "base" | "capa") { if (!(r.el instanceof HTMLVideoElement)) return; const v = r.el; v.playbackRate = entre(x.vel, 0.25, 6); v.muted = papel === "capa" || !this.sonido || ("mudo" in x && x.mudo); if (v.paused && !v.ended) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); }

  // ————— Sonido —————
  private musicaEn(arranca = false) {
    const m = this.l?.musica; const c = m && this.clips.get(m.clip); if (!m || !c) { this.musica?.pause(); this.musica = null; return; } const src = this.medio(c.archivo); if (!this.musica || this.musica.dataset.src !== src) { this.musica?.pause(); this.musica = new Audio(src); this.musica.dataset.src = src; this.musica.loop = true; }
    const a = this.musica; const dura = c.duracion || 1e9; const s = (m.desde + this.t) % dura; if (Math.abs(a.currentTime - s) > 0.4) a.currentTime = s; if (this.sonido && this.andando && (arranca || a.paused)) a.play().catch(() => {});
  }
  private efecto(tipo: TipoEfecto) { const m = this.mesa; if (!m || !this.sonido) return; let b = this.golpes.get(tipo); if (!b) { const s = muestras(tipo, m.sampleRate); b = m.createBuffer(1, s.length, m.sampleRate); b.copyToChannel(s as Float32Array<ArrayBuffer>, 0); this.golpes.set(tipo, b); } const f = m.createBufferSource(); const g = m.createGain(); g.gain.value = 0.5; f.buffer = b; f.connect(g).connect(m.destination); f.start(); }

  // ————— El reloj y el dibujo —————
  private pedirCuadro() { if (this.raf === 0) this.raf = requestAnimationFrame(this.cuadro); }
  private cuadro = (ahora: number) => {
    this.raf = 0; if (this.andando) { const dt = Math.min(0.1, Math.max(0, (ahora - this.antes) / 1000)); this.antes = ahora; this.avanzar(dt); this.alAvanzar(this.t); } this.dibujar(); if (this.andando) this.pedirCuadro();
  };
  private avanzar(dt: number) {
    const l = this.l; const x = l && tramoEn(l, this.t); if (!l || !x) return; const r = this.ranuras.find((y) => y.de === `base:${x.id}`); let t = this.t + dt;
    if (r?.el instanceof HTMLVideoElement) {
      const v = r.el; if (v.readyState < 2 || v.seeking) { this.espera += dt; if (this.espera < 1.6) return; } else if (!v.ended) { this.espera = 0; const suyo = x.de + (v.currentTime - x.desde) / x.vel; if (v.paused) this.arrancar(r, x, "base"); if (Math.abs(suyo - this.t) > 0.4) this.llevar(r, x, this.t); else t = Math.max(this.t, suyo); }
    }
    for (const e of l.efectos) if (e.en > this.t && e.en <= t) this.efecto(e.tipo); if (this.musica && l.musica) { const habla = l.bloques.some((b) => t >= b.de - 0.15 && t < b.a + 0.1); const meta = (l.musica.volumen / 100) * (habla ? 0.62 : 1); this.musica.volume = entre(this.musica.volume + (meta - this.musica.volume) * 0.12, 0, 1); }
    const capa = capaEn(l, t); if (t < x.a - 1 / 240) { const otra = capa !== capaEn(l, this.t); this.t = t; if (otra) this.preparar(); else if (capa) { const c = this.ranuras.find((y) => y.de === `capa:${capa.id}`); if (c?.el instanceof HTMLVideoElement && c.el.readyState >= 2 && !c.el.seeking && Math.abs(c.el.currentTime - segundoDe(capa, t)) > 0.25) this.llevar(c, capa, t); } return; }
    if (!l.tramos[l.tramos.indexOf(x) + 1]) { this.t = Math.max(0, l.dura - 0.001); this.parar(); return; } this.t = x.a; this.preparar();
  }
  private imagen(x: Pieza): Imagen | null {
    const papel = "modo" in x && this.l?.capas.includes(x as CapaPuesta) ? "capa" : "base"; const r = this.ranuras.find((y) => y.de === `${papel}:${x.id}`); if (!r) return null; if (r.el instanceof HTMLImageElement) return r.el.complete && r.el.naturalWidth ? { img: r.el, w: r.el.naturalWidth, h: r.el.naturalHeight } : null;
    return r.el.readyState >= 2 && r.el.videoWidth ? { img: r.el, w: r.el.videoWidth, h: r.el.videoHeight } : null;
  }
  private dibujar() {
    const g = this.lienzo.getContext("2d", { alpha: false }); const l = this.l; if (!g) return; const k = this.lienzo.width / ANCHO; g.setTransform(k, 0, 0, k, 0, 0); if (!l?.tramos.length) { g.fillStyle = "#2a1722"; g.fillRect(0, 0, ANCHO, 1920); return; }
    const x = tramoEn(l, this.t); const c = capaEn(l, this.t); const manda = c && (c.modo === "lleno" || c.modo === "completo") ? c : x; if (this.hay && manda && !this.imagen(manda)) return; // la imagen que toca viene en camino: se queda la anterior
    componer(g, l, this.t, (y) => this.imagen(y)); if (manda && this.imagen(manda)) { this.hay = true; this.alMostrar(); }
  }
}
