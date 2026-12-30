"use client";
// Cuando Luna deja el diseño de una historia, el panel la dibuja y guarda la imagen sin que hagas nada.
import { useEffect } from "react";
import { usePanel, type Panel } from "../estado";
import type { Diseno, Pieza } from "../tipos";
import { archivoHistoria } from "./historia";

const intentadas = new Set<string>();
export const yaDibujada = (p: Pieza) => intentadas.add(`${p.id}-${p.actualizado}`);
export async function guardarImagen({ api, subir, d, medio }: Pick<Panel, "api" | "subir" | "d" | "medio">, p: Pieza, dis: Diseno = p.diseno) {
  const f = await subir(await archivoHistoria(dis, d, medio, `historia-${p.id}`)); return api<Pieza>(`/piezas/${p.id}/diseno`, { medio: f.nombre });
}
export function useDisenos() {
  const { d, api, subir, medio, modo } = usePanel();
  useEffect(() => {
    if (modo === "muestra") return;
    void (async () => {
      for (const p of d.piezas) {
        const k = `${p.id}-${p.actualizado}`; if (p.tipo !== "historia" || p.medio || p.estado !== "por_aprobar" || !p.diseno?.plantilla || (p.diseno.plantilla === "foto" && !p.diseno.foto) || intentadas.has(k)) continue;
        intentadas.add(k); await guardarImagen({ api, subir, d, medio }, p).catch((e) => console.warn("historia", p.id, (e as Error).message));
      }
    })();
  }, [d, api, subir, medio, modo]);
}
