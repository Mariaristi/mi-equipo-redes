"use client";
// Audios en tendencia de Instagram: escucharlos y elegir uno para un reel. Vienen del catálogo que Instagram le presta a tu cuenta.
import { Music2, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePanel } from "./estado";
import type { Audio as Tema } from "./tipos";
import { Vacio, Ventana } from "./ui";
import { segundos } from "./util";

export const Disco = ({ a }: { a: Tema }) => a.portada ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.portada} alt="" loading="lazy" className="size-12 flex-none rounded-2xl object-cover" /> : <span aria-hidden="true" className="grid size-12 flex-none place-items-center rounded-2xl bg-petalo text-[#8d1c4c]"><Music2 size={18} /></span>;
export function ElegirAudio({ alElegir, alCerrar }: { alElegir?: (a: Tema) => void; alCerrar: () => void }) {
  const { api, avisar } = usePanel(); const [q, setQ] = useState(""); const [lista, setLista] = useState<Tema[] | null>(null); const [error, setError] = useState(""); const [suena, setSuena] = useState(""); const son = useRef<HTMLAudioElement | null>(null); const pedido = useRef(0);
  const callar = useCallback(() => { son.current?.pause(); setSuena(""); }, []);
  const traer = useCallback(async (t: string) => { const n = ++pedido.current; setLista(null); setError(""); try { const l = await api<Tema[]>(`/audios?q=${encodeURIComponent(t.trim())}`); if (n === pedido.current) setLista(l); } catch (e) { if (n === pedido.current) setError((e as Error).message); } }, [api]);
  useEffect(() => { const a = new Audio(); son.current = a; a.onended = () => setSuena(""); const t = setTimeout(() => void traer("")); return () => { clearTimeout(t); a.pause(); a.src = ""; }; }, [traer]);
  const tocar = async (a: Tema) => { const s = son.current; if (!s) return; if (suena === a.id) return callar(); s.src = a.muestra || ""; setSuena(a.id); try { await s.play(); } catch (e) { setSuena(""); if ((e as Error).name !== "AbortError") avisar("Esa muestra ya venció. Búscalo otra vez.", { tipo: "mal" }); } };
  return (
    <Ventana titulo="Audios en tendencia en Instagram" alCerrar={alCerrar}>
      <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); callar(); void traer(q); }}><input type="search" className="entrada" aria-label="Buscar un audio" placeholder="Canción, artista o cuenta" value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} /><button type="submit" className="boton fuerte">Buscar</button></form>
      {error ? <p className="nota mal mt-4">{error}</p> : !lista ? <p className="menor py-6">Trayendo la lista…</p> : lista.length ? (
        <ul className="mt-3">{lista.map((a) => <li key={a.id} className="flex items-center gap-3 border-t border-linea py-3 first:border-0"><Disco a={a} /><span className="min-w-0 flex-1"><strong className="block truncate text-[15px] font-semibold">{a.titulo}</strong><span className="menor block truncate">{[a.artista, segundos(Math.round(a.duracion / 1000)), a.tipo === "originalSound" && "audio original"].filter(Boolean).join(", ")}</span></span>
          {a.muestra && <button type="button" className="redondo chico" aria-label={suena === a.id ? `Pausar ${a.titulo}` : `Escuchar ${a.titulo}`} onClick={() => void tocar(a)}>{suena === a.id ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</button>}
          {alElegir && <button type="button" className="boton chico" onClick={() => { callar(); alElegir({ id: a.id, titulo: a.titulo, artista: a.artista, tipo: a.tipo, duracion: a.duracion, volumen: 15 }); alCerrar(); }}>Usar</button>}</li>)}</ul>
      ) : <Vacio className="mt-4" titulo="No encontré ese audio" detalle="Prueba con el nombre del artista o de la cuenta que lo creó." />}
    </Ventana>
  );
}
