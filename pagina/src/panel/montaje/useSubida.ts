// Sube varios archivos a la vez y los deja en tu material, cada uno con su avance.
import { useCallback, useEffect, useRef, useState } from "react";
import { usePanel } from "../estado";
import type { Clip } from "../tipos";
import { esSonido, esVideo } from "../util";

export interface EnCamino { clave: string; nombre: string; avance: number; url: string; clase: "video" | "foto" | "sonido"; clip?: Clip; error?: string }
const claseDe = (f: File): EnCamino["clase"] => (/^audio\//.test(f.type) || esSonido(f.name) ? "sonido" : esVideo(f.name) || f.type.startsWith("video/") ? "video" : "foto");

export function useSubida() {
  const { subir, api } = usePanel(); const [camino, setCamino] = useState<EnCamino[]>([]); const urls = useRef<string[]>([]); const vivo = useRef(true);
  useEffect(() => { vivo.current = true; const l = urls.current; return () => { vivo.current = false; l.forEach((u) => URL.revokeObjectURL(u)); }; }, []);
  const poner = (k: string, x: Partial<EnCamino>) => { if (vivo.current) setCamino((c) => c.map((y) => (y.clave === k ? { ...y, ...x } : y))); };
  /** Sube y devuelve los clips que quedaron bien. De a dos: más rápido, sin ahogar el computador. */
  const recibir = useCallback(async (fs: File[], alListo?: (c: Clip) => void): Promise<Clip[]> => {
    const cola = fs.slice(0, 40).map((f, i) => { const url = URL.createObjectURL(f); urls.current.push(url); return { f, x: { clave: `${f.name}-${f.lastModified}-${Date.now()}-${i}`, nombre: f.name.replace(/\.\w+$/, ""), avance: 0, url, clase: claseDe(f) } as EnCamino }; }); const bien: Clip[] = [];
    const nuevos = cola.map((q) => q.x); setCamino((c) => [...c, ...nuevos]); // aparte de la cola: React puede pintar cuando ya salieron los primeros
    const uno = async () => { for (let q = cola.shift(); q; q = cola.shift()) { const { f, x } = q; try { const s = await subir(f, (p) => poner(x.clave, { avance: p })); const clip = await api<Clip>("/material", { archivo: s.nombre, nombre: x.nombre }); bien.push(clip); poner(x.clave, { avance: 1, clip }); alListo?.(clip); } catch (e) { poner(x.clave, { error: (e as Error).message }); } } };
    await Promise.all([uno(), uno()]); return bien;
  }, [subir, api]);
  const quitar = useCallback((clave: string) => setCamino((c) => c.filter((x) => x.clave !== clave)), []);
  return { camino, recibir, quitar, limpiar: useCallback(() => setCamino([]), []), subiendo: camino.some((x) => !x.clip && !x.error) };
}
