"use client";
import { useCallback, useRef } from "react";
import { usePanel } from "./estado";
import type { Propuesta, Todo } from "./tipos";

export const conectada = (d: Todo, red: string) => Boolean(d.conexiones.buffer.lista || (red === "linkedin" && d.conexiones.linkedin.lista));
// Si empiezas a cambiar algo que iba a salir solo, deja de salir solo.
export function useFreno() {
  const { api, avisar, recargar } = usePanel(); const van = useRef(new Set<string>());
  return useCallback((que: "piezas" | "comentarios", x?: { id: number; sale_solo: string | null } | null) => {
    const k = `${que}-${x?.id}`; if (!x?.sale_solo || van.current.has(k)) return; van.current.add(k);
    api(`/${que}/${x.id}/detener`, {}).then(() => { avisar("Ya no sale sola: espera tu clic."); return recargar(); }).catch((e) => avisar(e.message, { tipo: "mal" })).finally(() => van.current.delete(k));
  }, [api, avisar, recargar]);
}
export const CambioAfuera = ({ alVer }: { alVer: () => void }) => <p className="nota">Tu equipo la cambió mientras la tenías abierta. <button type="button" className="liga" onClick={alVer}>Ver la versión nueva</button></p>;
// Pide el guion de una propuesta y la tacha del radar, para que no vuelva a salir.
export function usePedirGuion() {
  const { api, pedir } = usePanel();
  return useCallback(async (p: Propuesta) => { if (p.radar_id) await api(`/radar/${p.radar_id}`, { estado: "usado" }); await pedir("guion", p.pedido, { titulo: `Guion: ${p.titulo}`, datos: { radar_id: p.radar_id, referencia_id: p.referencia } }); }, [api, pedir]);
}
