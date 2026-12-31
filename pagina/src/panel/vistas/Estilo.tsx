"use client";
// Lo que saben de ti va en una libreta: la leen todos antes de escribir. Lo que está a lápiz es una suposición; con tu sello, es un hecho.
import { Copy } from "lucide-react";
import { useState } from "react";
import { Cambios, enBlanco, Indice, Parte, TapaAdentro, TapaAtras, type Borrador } from "../archivo/Hojas";
import { Comparador } from "../archivo/Comparador";
import { Libreta, type Hoja } from "../archivo/Libreta";
import { usePanel } from "../estado";
import { Cabecera, Ventana } from "../ui";

const archivo = (nombre: string) => `${(nombre.split(" ")[0] || "yo").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")}.md`;
const MARCA = { confirmado: "sello", por_confirmar: "lapiz", vacio: "blanco" } as const;

export function Estilo() { const { ruta } = usePanel(); return ruta.id === "voz" ? <Comparador /> : <MiLibreta key={ruta.q.get("parte") || ""} />; }

function MiLibreta() {
  const { d, ruta, api, recargar, copiar, pedir } = usePanel(); const donde = (seccion: string) => 2 + d.cerebro.findIndex((s) => s.seccion === seccion); const [en, setEn] = useState(() => { const p = ruta.q.get("parte"); return p && d.cerebro.some((s) => s.seccion === p) ? donde(p) : 0; });
  const [borradores, setBorradores] = useState<Record<string, Borrador>>({}); const [recien, setRecien] = useState<{ s: string; x: string } | null>(null); const [corrido, setCorrido] = useState(false);
  const contar = async (x: string, seccion: string) => {
    if (seccion === "olmo") { await pedir("estilo", `Agrega esto a mi libreta, en la parte que le toque: "${x}"`, { titulo: `Sobre mí: ${x}` }); return; }
    const s = d.cerebro.find((k) => k.seccion === seccion)!; await api(`/cerebro/${s.seccion}`, { contenido: `${s.contenido.trimEnd()}${s.contenido.trim() ? "\n" : ""}- ${x}`, estado: s.estado === "por_confirmar" ? "por_confirmar" : "confirmado" }); await recargar(); setRecien({ s: s.seccion, x }); setEn(donde(s.seccion));
  };
  const hojas: Hoja[] = [
    { clave: "tapa", nombre: "La tapa", guarda: true, separador: false, nodo: <TapaAdentro /> },
    { clave: "indice", nombre: "Índice", rayada: true, nodo: <Indice ir={(s) => setEn(donde(s))} contar={contar} /> },
    ...d.cerebro.map((s): Hoja => ({ clave: s.seccion, nombre: s.titulo, marca: MARCA[s.estado], rayada: true, nodo: <Parte s={s} b={borradores[s.seccion]} poner={(b) => setBorradores((l) => { const x = { ...l }; if (b) x[s.seccion] = b; else delete x[s.seccion]; return x; })} recien={recien?.s === s.seccion ? recien.x : undefined} alSumar={(x) => setRecien({ s: s.seccion, x })} /> })),
    ...(d.cerebro.length % 2 ? [{ clave: "blanca", nombre: "En blanco", rayada: true, separador: false, nodo: enBlanco }] : []),
    { clave: "cambios", nombre: "Qué cambió", rayada: true, nodo: <Cambios /> },
    { clave: "atras", nombre: "La tapa de atrás", guarda: true, separador: false, nodo: <TapaAtras /> },
  ];
  const falta = d.cerebro.find((s) => s.estado === "por_confirmar") || d.cerebro.find((s) => s.estado === "vacio"); const nombre = archivo(d.ajustes.nombre);
  const md = `---\nnombre: ${d.ajustes.nombre || "sin escribir"}\nusuario: ${d.ajustes.usuario ? `@${d.ajustes.usuario.replace(/^@/, "")}` : "sin escribir"}\n---\n\n${d.cerebro.map((s) => `## ${s.titulo}${s.estado === "por_confirmar" ? " (por confirmar)" : ""}\n\n${s.contenido || "_Vacío._"}`).join("\n\n")}\n`;
  return (
    <>
      <Cabecera titulo={<>Tu <span className="gancho">libreta</span></>} sub="Tu equipo la lee antes de escribir. Lo que está a lápiz es una suposición: nadie la da por cierta hasta que le pongas tu sello."><button type="button" className="boton quieto" onClick={() => setCorrido(true)}>Leerla de corrido</button><button type="button" className="boton" onClick={() => void copiar(md, "Copiada. Pégala donde quieras.")}><Copy size={15} />Copiar todo</button></Cabecera>
      <Libreta hojas={hojas} en={en} pasar={setEn} cinta={falta ? { texto: falta.estado === "vacio" ? "Falta escribir" : "Falta tu sello en", titulo: falta.titulo, ir: () => setEn(donde(falta.seccion)) } : undefined} />
      {corrido && <Ventana titulo={nombre} ancho={760} alCerrar={() => setCorrido(false)} pie={<button type="button" className="boton fuerte" onClick={() => void copiar(md, "Copiada. Pégala donde quieras.")}><Copy size={15} />Copiar todo</button>}><pre className="whitespace-pre-wrap text-[14.5px] leading-[1.7]" style={{ fontFamily: "ui-monospace, Consolas, monospace" }}>{md}</pre></Ventana>}
    </>
  );
}
