// De dónde salen los datos: tu panel de verdad (en este computador) o los datos de ejemplo.
import type { ClipEd } from "./edicion/linea";
import type { DetalleEdicion } from "./edicion/tipos";
export interface Noticia { titulo: string; detalle: string; enlace?: string }
export interface Fuente {
  modo: "panel" | "muestra" | "cero";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  api<T = any>(ruta: string, cuerpo?: unknown, metodo?: string): Promise<T>;
  subir(archivo: File, avance?: (p: number) => void): Promise<{ nombre: string; peso: number }>;
  medio(nombre: string): string;
  escuchar(oye: { cambio(): void; aviso(x: Noticia): void; vivo(si: boolean): void }): () => void;
  /** Un video en edición: llega completo cada vez que algo cambia, varias veces por segundo si hace falta. */
  seguir(id: number, oye: { edicion(e: DetalleEdicion): void; perdida(): void }): () => void;
}
export class ErrorPanel extends Error { problemas?: string[]; constructor(m: string, problemas?: string[]) { super(m); this.problemas = problemas; } }

export const real: Fuente = {
  modo: "panel",
  async api(ruta, cuerpo, metodo) {
    let r: Response;
    try {
      r = await fetch(`/api${ruta}`, cuerpo === undefined && !metodo ? {} : { method: metodo || "POST", headers: { "content-type": "application/json", "x-equipo": "1" }, body: JSON.stringify(cuerpo || {}) });
    } catch { throw new ErrorPanel('El panel está cerrado. Vuelve a abrirlo con "ABRIR MI EQUIPO".'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new ErrorPanel(j.error || "No salió. Inténtalo otra vez.", j.problemas);
    return j;
  },
  subir(archivo, avance = () => {}) {
    return new Promise((ok, mal) => {
      const x = new XMLHttpRequest(); x.open("POST", `/api/medios?nombre=${encodeURIComponent(archivo.name)}`); x.setRequestHeader("x-equipo", "1");
      x.upload.onprogress = (e) => { if (e.lengthComputable) avance(e.loaded / e.total); };
      x.onload = () => { let j: { nombre?: string; peso?: number; error?: string } = {}; try { j = JSON.parse(x.responseText); } catch { /* sin cuerpo */ } if (x.status === 200) ok(j as { nombre: string; peso: number }); else mal(new ErrorPanel(j.error || "No se pudo subir el archivo.")); };
      x.onerror = () => mal(new ErrorPanel("Se cortó la subida. Inténtalo otra vez.")); x.send(archivo);
    });
  },
  medio: (n) => (!n ? "" : /^https?:/.test(n) ? n : `/medios/${encodeURIComponent(n)}`),
  escuchar({ cambio, aviso, vivo }) {
    const s = new EventSource("/api/eventos"); let reloj: ReturnType<typeof setTimeout>; let cortado = false;
    s.addEventListener("cambio", () => { clearTimeout(reloj); reloj = setTimeout(cambio, 160); });
    s.addEventListener("notificacion", (e) => aviso(JSON.parse((e as MessageEvent).data)));
    s.onopen = () => { if (cortado) { cortado = false; vivo(true); } };
    s.onerror = () => { if (!cortado) setTimeout(() => { if (s.readyState !== 1 && !cortado) { cortado = true; vivo(false); } }, 5000); };
    return () => { clearTimeout(reloj); s.close(); };
  },
  seguir(id, { edicion, perdida }) {
    const s = new EventSource(`/api/ediciones/${id}/vivo`); let clips: ClipEd[] = [];
    s.addEventListener("edicion", (m) => { const e = JSON.parse((m as MessageEvent).data); if (e.clips) clips = e.clips; edicion({ ...e, clips }); });
    s.addEventListener("borrada", () => { s.close(); perdida(); }); s.onerror = () => { if (s.readyState === 2) perdida(); }; return () => s.close();
  },
};
