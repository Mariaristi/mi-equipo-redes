"use client";
// Esta página no la abre nadie: la usa el panel, en un navegador sin ventana, para dibujar los textos del video final
// y las imágenes que Claude mira mientras edita. Dibuja con el mismo código que la pantalla.
import { useEffect } from "react";
import { real } from "../fuente";
import { componer, type Imagen } from "./componer";
import { ALTO, ANCHO, capaEn, cuadrosClave, escenaEn, tramoEn, type Linea, type RedVideo } from "./linea";
import { Mazo } from "./mazo";
import { lineaDe, segundos } from "./operaciones";
import { pintar, portadaComoTexto, prepararLetras } from "./pintar";
import type { DetalleEdicion } from "./tipos";

interface Trabajo { id: string; tipo: "hoja" | "capas" | "portada"; edicion: number; red: RedVideo | null; tiempos?: number[]; alto?: number; textos?: boolean; nada?: boolean }
const lienzo = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const aBlob = (c: HTMLCanvasElement, tipo: string, q?: number) => new Promise<Blob>((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("No pude guardar el dibujo."))), tipo, q));
async function entregar(id: string, nombre: string, b: Blob) { const r = await fetch(`/api/pintor/${id}/${nombre}`, { method: "POST", headers: { "x-equipo": "1" }, body: b }); if (!r.ok) throw new Error("El panel no recibió el dibujo."); }
async function cuadro(g: CanvasRenderingContext2D, m: Mazo, l: Linea, t: number, textos = true) { const a = tramoEn(l, t); const b = capaEn(l, t); const imagenes = new Map<unknown, Imagen | null>(); if (a) imagenes.set(a, await m.en(a, "base", t)); if (b) imagenes.set(b, await m.en(b, "capa", t)); componer(g, l, t, (x) => imagenes.get(x) || null, { textos }); }

async function hacer(t: Trabajo): Promise<unknown> {
  const e = await real.api<DetalleEdicion>(`/ediciones/${t.edicion}`); const l = lineaDe(e, t.red); await prepararLetras();
  if (t.tipo === "capas") {
    const c = lienzo(ANCHO, ALTO); const g = c.getContext("2d")!; const claves: { f: string; dura: number }[] = []; const envios = new Set<Promise<void>>(); let vacio = false; let falla: Error | null = null;
    for (const { n, dura } of cuadrosClave(l)) {
      const s = escenaEn(l, n); const nada = !s.mitad && !s.textos.length && !s.bloque; const f = nada ? "vacio.png" : `c${String(n).padStart(5, "0")}.png`; claves.push({ f, dura }); if (nada && vacio) continue; if (nada) vacio = true; pintar(g, l, n); const b = await aBlob(c, "image/png");
      const p: Promise<void> = entregar(t.id, f, b).catch((x) => { falla = x; }).finally(() => envios.delete(p)); envios.add(p); if (envios.size > 5) await Promise.race(envios); if (falla) throw falla;
    }
    await Promise.all(envios); if (falla) throw falla; return { claves };
  }
  const m = new Mazo(e.clips, real.medio);
  try {
    const c = lienzo(ANCHO, ALTO); const g = c.getContext("2d")!;
    if (t.tipo === "portada") { const p = (t.red && e.versiones[t.red].portada) || { en: 0.4, texto: "", clave: "" }; await cuadro(g, m, l, Math.min(p.en, Math.max(0, l.dura - 0.05)), false); if (p.texto && t.red) { const o = lienzo(ANCHO, ALTO); pintar(o.getContext("2d")!, portadaComoTexto(t.red, p), 90); g.drawImage(o, 0, 0); } await entregar(t.id, "portada.jpg", await aBlob(c, "image/jpeg", 0.93)); return {}; }
    const tiempos = t.tiempos || [0]; const alto = Math.min(1200, t.alto || 620); const ancho = Math.round((alto * 9) / 16); const col = Math.min(tiempos.length, tiempos.length > 10 ? 6 : 5); const hoja = lienzo(col * (ancho + 8) - 8, Math.ceil(tiempos.length / col) * (alto + 8) - 8); const h = hoja.getContext("2d")!; h.fillStyle = "#1e1219"; h.fillRect(0, 0, hoja.width, hoja.height); h.imageSmoothingQuality = "high";
    for (let i = 0; i < tiempos.length; i++) { await cuadro(g, m, l, tiempos[i], t.textos !== false); const x = (i % col) * (ancho + 8); const y = Math.floor(i / col) * (alto + 8); h.drawImage(c, x, y, ancho, alto); h.font = `700 ${Math.round(alto / 26)}px "Segoe UI", sans-serif`; const s = `${segundos(tiempos[i], 2)} s`; const w = h.measureText(s).width + 16; h.fillStyle = "rgba(0,0,0,.7)"; h.fillRect(x, y, w, alto / 18); h.fillStyle = "#fff"; h.textBaseline = "middle"; h.fillText(s, x + 8, y + alto / 36); }
    await entregar(t.id, "hoja.jpg", await aBlob(hoja, "image/jpeg", 0.86)); return {};
  } finally { m.soltar(); }
}
async function atender(llave: string) {
  for (let fallas = 0; fallas < 40;) {
    let t: Trabajo; try { const r = await fetch(`/api/pintor/turno?llave=${llave}`); if (!r.ok) return; t = await r.json(); fallas = 0; } catch { fallas++; await new Promise((ok) => setTimeout(ok, 500)); continue; }
    if (t.nada) continue; let fin: { error?: string; dice?: unknown }; try { fin = { dice: await hacer(t) }; } catch (x) { fin = { error: (x as Error).message || "No pude dibujar." }; } await real.api(`/pintor/${t.id}/fin`, fin).catch(() => {});
  }
}
let andando = false;
export default function Pintor() { useEffect(() => { if (andando) return; andando = true; void atender(new URLSearchParams(location.hash.split("?")[1]).get("llave") || ""); }, []); return <p className="menor p-6">Dibujando los textos de tus videos…</p>; }
