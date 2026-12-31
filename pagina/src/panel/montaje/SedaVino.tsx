"use client";
// La seda de la sala: la misma del fondo del panel, pero vinotinto y con más pliegue. Mientras se ve esta, la otra descansa.
import dynamic from "next/dynamic";
import { enPantalla, SiFalla, useSeda } from "../Seda";

const SilkWaves = dynamic(() => import("@/components/silk-waves"), { ssr: false });
const VINOS = ["#6b1630", "#8c2c47", "#4a0e20", "#7c2039", "#5b1227", "#a4435c", "#3d0b1a", "#741c37"].map(enPantalla);
export function SedaVino() { const { listo, quieta } = useSeda(); return <div className="seda-vino" aria-hidden="true">{listo && <div><SiFalla><SilkWaves colors={VINOS} speed={quieta ? 0 : 0.2} scale={1.5} distortion={0.9} curve={1.3} contrast={0.12} rotation={34} complexity={0.9} frequency={0.9} brightness={1} opacity={1} /></SiFalla></div>}</div>; }
