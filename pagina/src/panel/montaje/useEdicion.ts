// Sigue un video en edición y deja que se vea paso a paso.
// Claude trabaja más rápido de lo que se alcanza a mirar: los pasos hacen fila y aparecen uno por uno.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RedVideo } from "../edicion/linea";
import type { DetalleEdicion, Paso } from "../edicion/tipos";
import { ETAPAS } from "../edicion/tipos";
import { usePanel } from "../estado";

const PASO = 720; const DE_AFAN = 260;
export interface EnVivo {
  e: DetalleEdicion | null; perdida: boolean;
  /** Los pasos que ya se mostraron. */
  pasos: Paso[]; ultimo: Paso | null;
  /** Lo que un paso todavía no mostrado acaba de poner: se esconde hasta que le toque. */
  escondido: Set<string>; /** Redes cuya versión propia todavía no se ha mostrado. */ sinVersion: Set<RedVideo>; faltan: number; repitiendo: boolean;
  trabajando: boolean; etapa: number;
  poner(e: DetalleEdicion): void; repetir(): void; alFinal(): void;
}
export function useEdicion(id: number, desdeCero = false): EnVivo {
  const { seguir } = usePanel(); const [e, setE] = useState<DetalleEdicion | null>(null); const [perdida, setPerdida] = useState(false); const [visto, setVisto] = useState<number | null>(null); const [repitiendo, setRepitiendo] = useState(false); const [ahora, setAhora] = useState(() => Date.now()); const primera = useRef(true);
  const poner = useCallback((x: DetalleEdicion) => { setE(x); setAhora(Date.now()); if (primera.current) { primera.current = false; const cero = desdeCero && x.pasos.length > 0; setVisto(cero ? 0 : (x.pasos.at(-1)?.id ?? 0)); setRepitiendo(cero); } }, [desdeCero]);
  useEffect(() => { primera.current = true; return seguir(id, { edicion: poner, perdida: () => setPerdida(true) }); }, [id, seguir, poner]);
  const pendientes = useMemo(() => (e && visto !== null ? e.pasos.filter((p) => p.id > visto) : []), [e, visto]); const que = pendientes[0];
  useEffect(() => {
    if (!que) return; const espera = que.quien === "tú" ? 0 : pendientes.length > 14 && !repitiendo ? DE_AFAN : que.herramienta === "contar_avance" ? PASO * 1.6 : que.datos.nota ? PASO * 1.35 : PASO; const r = setTimeout(() => { setVisto(que.id); if (pendientes.length === 1) setRepitiendo(false); }, espera); return () => clearTimeout(r);
  }, [que, pendientes.length, repitiendo]);
  useEffect(() => { const r = setInterval(() => setAhora(Date.now()), 15e3); return () => clearInterval(r); }, []);

  const pasos = useMemo(() => (e && visto !== null ? e.pasos.filter((p) => p.id <= visto) : []), [e, visto]);
  const escondido = useMemo(() => { const ya = new Set(pasos.flatMap((p) => p.datos.toca || [])); return new Set(pendientes.flatMap((p) => p.datos.toca || []).filter((x) => !ya.has(x))); }, [pasos, pendientes]);
  const sinVersion = useMemo(() => { const de = (l: Paso[]) => l.flatMap((p) => (p.herramienta === "adaptar_red" && p.datos.red ? [p.datos.red] : [])); const ya = new Set(de(pasos)); return new Set(de(pendientes).filter((r) => !ya.has(r))); }, [pasos, pendientes]);
  const ultimo = pasos.at(-1) || null; const deClaude = e?.pasos.findLast((p) => p.quien === "claude"); const trabajando = Boolean(e) && (repitiendo || pendientes.some((p) => p.quien === "claude") || e!.pasos.some((p) => p.estado === "en_curso") || (e!.estado === "editando" && Boolean(deClaude) && ahora - +new Date(deClaude!.cerrado || deClaude!.creado) < 150e3));
  // La etapa sale de lo que ya se hizo, no de un número que alguien guardó.
  const etapa = useMemo(() => { const hechas = new Set(pasos.filter((p) => p.estado === "hecho").map((p) => p.herramienta)); let n = 0; ETAPAS.forEach(([, , h], i) => { if (h.some((x) => hechas.has(x) && x !== "mirar_clip" && x !== "que_funciona" && x !== "mirar_edicion")) n = i + 1; }); return n; }, [pasos]);
  return { e, perdida, pasos, ultimo, escondido, sinVersion, faltan: pendientes.length, repitiendo, trabajando, etapa, poner, repetir: () => { setRepitiendo(true); setVisto(0); }, alFinal: () => { setRepitiendo(false); setVisto(e?.pasos.at(-1)?.id ?? 0); } };
}
