"use client";
// El juego de la voz: diez parejas de papelitos, cinco rasgos. Encierras en un círculo la que dirías tú.
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { usePanel } from "../estado";
import { Boton, Cabecera } from "../ui";
import { quieto } from "../util";

const PARES: [string, string, string][] = [
  ["cercania", "Te lo muestro, que así se entiende más fácil.", "A continuación, el proceso explicado paso a paso."], ["ritmo", "Abrí Claude. Le pedí un equipo. Me lo armó.", "Abrí Claude una noche, sin mucho plan, y terminé con un equipo entero trabajando para mí."],
  ["entrada", "¿Cuánto tiempo pierdes contestando lo mismo?", "Contesto los mismos diez mensajes todos los días."], ["prueba", "Mira la pantalla: llega el correo y la fila se llena sola.", "La semana pasada perdí dos horas copiando datos. Por eso hice esto."],
  ["humor", "Les puse nombre a mis agentes. Sí, ya les tengo cariño.", "Cada agente tiene un nombre y una sola función."], ["ritmo", "Funciona. A medias. Te digo qué le falta.", "Funciona, aunque todavía le falta una parte que te explico en un momento."],
  ["cercania", "Me equivoqué, y te cuento en qué.", "Estos fueron los errores del proyecto."], ["humor", "Mi agente trabaja los domingos. Yo no.", "El agente también funciona los fines de semana."],
  ["entrada", "¿Y si Instagram hablara otro idioma por ti?", "Instagram ya puede doblar tus videos."], ["prueba", "Esto es lo que hace en ocho segundos.", "Te cuento cómo se me ocurrió."],
];
const RASGOS: Record<string, [string, string, string, string]> = {
  cercania: ["Cercanía", "Habla de tú a tú, como en un audio para alguien de confianza.", "Explica con orden y distancia, sin confianzas.", "De tú a tú al abrir; con orden al explicar."], ritmo: ["Ritmo", "Frases muy cortas. Una idea y punto.", "Frases largas, con hilo, como quien cuenta una historia.", "Alterna: una frase larga y después una corta que remata."],
  entrada: ["Entrada", "Abre con una pregunta que la persona ya se ha hecho.", "Abre afirmando algo concreto, sin preguntar.", "A veces pregunta y a veces afirma: que decida el tema."], prueba: ["Prueba", "Primero muestra la pantalla; la explicación va después.", "Primero cuenta qué pasó; la demostración va después.", "Una línea de historia y enseguida la pantalla."],
  humor: ["Humor", "Se permite un chiste seco, sobre todo de sí.", "Va directo, sin chistes.", "Un guiño de humor por video, no más."],
};
const nuevo = () => ({ i: 0, r: [] as number[], propias: [] as string[], orden: PARES.map(() => Math.random() < 0.5) });
// Un círculo a mano alzada: no cierra perfecto, como los de verdad.
const CIRCULO = "M 16 17 C 40 5, 82 5, 94 21 C 103 38, 102 70, 91 84 C 72 98, 24 98, 8 85 C -3 70, -2 34, 5 22 C 10 12, 24 9, 36 8";

export function Comparador() {
  const { api, recargar, avisar, ir } = usePanel(); const [x, setX] = useState(nuevo); const [propia, setPropia] = useState(""); const [elegida, setElegida] = useState<number | null>(null); const reloj = useRef<ReturnType<typeof setTimeout>>(undefined); useEffect(() => () => clearTimeout(reloj.current), []); const volver = { href: "#/estilo?parte=voz", texto: "Tu libreta" };
  if (x.i >= PARES.length) {
    const p: Record<string, number> = {}; x.r.forEach((v, i) => { p[PARES[i][0]] = (p[PARES[i][0]] || 0) + v; }); const lineas = Object.entries(RASGOS).map(([k, [n, a, b, m]]) => [n, p[k] > 0 ? a : p[k] < 0 ? b : m]); const elegidas = x.r.map((v, i) => (v ? PARES[i][v > 0 ? 1 : 2] : null)).filter(Boolean);
    const contenido = `${lineas.map(([n, t]) => `- ${n}: ${t}`).join("\n")}\n\nFrases que suenan a ti:\n${[...x.propias.map((y) => `- ${y} (la escribiste tú)`), ...elegidas.slice(0, 6).map((y) => `- ${y}`)].join("\n")}`;
    return <><Cabecera volver={volver} titulo={<>Así <b>suenas</b></>} sub="Léelo en voz alta. Si algo no va contigo, lo cambias después en tu libreta." />
      <div className="libreta max-w-[860px]"><div className="lib-tapa"><section className="lib-hoja" data-lado="sola" data-rayada><header className="lib-cabeza"><h2 className="gancho">Cómo suenas</h2></header><dl className="lib-renglones !text-[18px]">{lineas.map(([n, t]) => <div key={n} className="mb-[28px] grid grid-cols-[118px_minmax(0,1fr)] gap-x-4 max-sm:grid-cols-1"><dt className="gancho !leading-[28px] text-[21px] text-rosa-fuerte">{n}</dt><dd>{t}</dd></div>)}</dl><footer className="lib-pie"><Boton tipo="fuerte" alHacer={async () => { await api("/voz", { ejes: p, contenido }); await recargar(); avisar("Guardado con tu sello. Tomás ya escribe así."); ir("#/estilo?parte=voz"); }}>Pegarlo en mi libreta</Boton><button type="button" className="liga" onClick={() => setX(nuevo())}>Jugar otra vez</button></footer></section></div></div></>;
  }
  const [, a, b] = PARES[x.i]; const caras: [string, number][] = x.orden[x.i] ? [[a, 1], [b, -1]] : [[b, -1], [a, 1]]; const elegir = (v: number) => { const mia = propia.trim(); setX({ ...x, i: x.i + 1, r: [...x.r, v], propias: mia ? [...x.propias, mia] : x.propias }); setPropia(""); setElegida(null); };
  const encerrar = (k: number, v: number) => { if (elegida !== null) return; setElegida(k); reloj.current = setTimeout(() => elegir(v), quieto() ? 160 : 620); };
  return (
    <>
      <Cabecera volver={volver} titulo={<>¿Cuál <span className="gancho">dirías tú?</span></>} sub="Elige sin pensarlo mucho. No hay buenas ni malas." />
      <div className="libreta max-w-[1080px]">
        <AnimatePresence mode="wait" initial={false}><motion.div key={x.i} className="papelitos" exit={quieto() ? { opacity: 0 } : { opacity: 0, y: 26 }} transition={{ duration: 0.2 }}>{caras.map(([t, v], k) => (
          <motion.div key={t} initial={quieto() ? { opacity: 0 } : { opacity: 0, y: -70, rotate: k ? 5 : -5 }} animate={{ opacity: elegida !== null && elegida !== k ? 0.45 : 1, y: 0, rotate: k ? 1 : -1.3 }} transition={quieto() ? { duration: 0.15 } : { type: "spring", duration: 0.65, bounce: 0.24, delay: k * 0.07 }}>
            <div className="papel-pegado" style={{ "--cinta": k ? "4deg" : "-5deg" } as React.CSSProperties}><button type="button" className="papelito w-full" aria-pressed={elegida === k} onClick={() => encerrar(k, v)}><span>{t}</span></button>{elegida === k && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><motion.path d={CIRCULO} fill="none" stroke="#8e2644" strokeWidth={4.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: quieto() ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.46, ease: [0.4, 0, 0.3, 1] }} /></svg>}</div>
          </motion.div>))}</motion.div></AnimatePresence>
        <form className="mx-2 mt-4 flex items-end gap-3 border-b-2 border-[#dfc4c5] pb-1.5 focus-within:border-rosa" onSubmit={(e) => { e.preventDefault(); if (propia.trim()) elegir(0); }}><input className="min-h-[42px] min-w-0 flex-1 border-0 bg-transparent text-[18px] outline-none placeholder:text-[#82736f]" aria-label="Escríbela como la dirías" placeholder="¿Ninguna? Escríbela aquí como la dirías" maxLength={200} value={propia} onChange={(e) => setPropia(e.target.value)} />{propia.trim() && <button type="submit" className="boton fuerte chico">Seguir con la mía</button>}</form>
        <div className="mx-2 mt-4 flex items-center gap-5 text-[14.5px]">{x.i > 0 && <button type="button" className="liga" onClick={() => setX({ ...x, i: x.i - 1, r: x.r.slice(0, -1) })}>Volver a la anterior</button>}<button type="button" className="liga" onClick={() => elegir(0)}>Las dos me sirven</button><span className="letra-mano ml-auto text-[20px] text-[#5c1e2c]">{x.i + 1} de {PARES.length}</span></div>
      </div>
    </>
  );
}
