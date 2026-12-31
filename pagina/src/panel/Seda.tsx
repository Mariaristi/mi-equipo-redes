"use client";
// El fondo: seda marfil que se mueve despacio. Una sola tela para todas las pantallas.
import dynamic from "next/dynamic";
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";

const SilkWaves = dynamic(() => import("@/components/silk-waves"), { ssr: false });
// La pieza trabaja en luz lineal: se le pasan los tonos ya convertidos para que en pantalla salgan los que elegí.
export const enPantalla = (hex: string) => `#${[1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, "0"); }).join("")}`;
const COLORES = ["#ffffff", "#fcfaf8", "#f6eeeb", "#fefdfc", "#ffffff", "#f9f5f2", "#f2e7e4", "#fdfbfa"].map(enPantalla);

// Si la tarjeta gráfica no puede, queda el fondo suave de CSS y el panel sigue igual.
export class SiFalla extends Component<{ children: ReactNode }, { roto: boolean }> { state = { roto: false }; static getDerivedStateFromError() { return { roto: true }; } render() { return this.state.roto ? null : this.props.children; } }

export function useSeda() {
  const [listo, setListo] = useState(false); const [quieta, setQuieta] = useState(false);
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)"); const ver = () => setQuieta(m.matches); ver(); m.addEventListener("change", ver);
    let puede = false; try { puede = Boolean(document.createElement("canvas").getContext("webgl2")); } catch { /* sin gráfica */ }
    const t = setTimeout(() => setListo(puede), 60);
    return () => { clearTimeout(t); m.removeEventListener("change", ver); };
  }, []);
  return { listo, quieta };
}
// La sala de edición tiene su propia seda. Dos a la vez cansan la tarjeta gráfica: ahí esta se queda en su color de fondo.
const oir = (f: () => void) => { addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }; const enSala = () => /^#\/montaje/.test(location.hash);
export function Seda() {
  const { listo, quieta } = useSeda(); const sala = useSyncExternalStore(oir, enSala, () => false);
  return <div className="seda-fondo" aria-hidden="true">{listo && !sala && <div><SiFalla><SilkWaves colors={COLORES} speed={quieta ? 0 : 0.16} scale={1.15} distortion={0.55} curve={1.1} contrast={0.05} rotation={28} complexity={0.8} frequency={0.75} brightness={1} opacity={1} /></SiFalla></div>}</div>;
}
