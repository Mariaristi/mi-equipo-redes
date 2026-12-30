"use client";
// Tu oficina: la primera pantalla. Se ve a todo el equipo, qué hace cada quien y en qué anda. Nadie de aquí publica sin tu OK.
import { ArrowLeft, ArrowRight, Copy, Play, Undo2, Video, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { AGENTES_COLOR, datosOficina } from "../dibujo/oficina";
import { ahoraDe, GRUPOS, puesto, PUESTOS, siguiente } from "../equipo";
import { usePanel } from "../estado";
import { Ficha, Maqueta, ModoCamara, type Letrero } from "../Oficina";
import type { Encargo } from "../tipos";
import { Boton, Cajita, Cara, Interruptor, Marca, useAncho, Ventana } from "../ui";
import { cx, hace, plural } from "../util";

const enlaceDe = (sala: string) => `#/oficina/${puesto(sala)?.agente || sala}`;

function Paso() {
  const { d, abrirIdea } = usePanel(); const s = siguiente(d);
  return (
    <section className="paso" aria-label="Lo que sigue">
      <Cara id={s.quien} tam={52} />
      <div className="min-w-0"><h2 className="t-4 !text-[16.5px]">{s.titulo}</h2><p className="menor mt-0.5 !text-[14px]">{s.detalle}</p>{s.ir ? <a className="boton fuerte chico mt-3" href={s.ir}>{s.boton}</a> : <button type="button" className="boton fuerte chico mt-3" onClick={() => abrirIdea({ texto: s.idea || "" })}>{s.boton}</button>}</div>
    </section>
  );
}

function Escenario() {
  const { d, ruta, ir } = usePanel(); const [caja, ancho] = useAncho<HTMLDivElement>(); const ficha = useRef<HTMLElement>(null); const antes = useRef("");
  const ancha = ancho >= 980; const p = puesto(ruta.id); const sala = p?.sala || ""; const i = p ? PUESTOS.indexOf(p) : -1;
  const equipo = useMemo(() => d.estado.equipo.map((a) => ({ ...a, color: AGENTES_COLOR[a.id] })), [d.estado.equipo]); const datos = useMemo(() => datosOficina(d), [d]);
  const letreros = useMemo(() => Object.fromEntries(PUESTOS.map((x): [string, Letrero] => { const a = ahoraDe(d, x); return [x.sala, { nombre: x.nombre, texto: a.vivo === "trabaja" || a.vivo === "espera" ? a.texto : x.corto, tuyo: !x.agente, vivo: a.vivo, n: a.n }]; })), [d]);
  const abrir = useCallback((s: string) => ir(enlaceDe(s)), [ir]); const cerrar = useCallback(() => ir("#/oficina"), [ir]); const mover = useCallback((k: number) => { const n = PUESTOS[i + k]; if (n) abrir(n.sala); else cerrar(); }, [i, abrir, cerrar]);
  useEffect(() => {
    if (!sala || !ancha) return;
    const t = (e: KeyboardEvent) => { if (/INPUT|TEXTAREA|SELECT/.test((e.target as Element)?.tagName || "") || document.querySelector("dialog[open]")) return; if (e.key === "Escape") cerrar(); if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); };
    document.addEventListener("keydown", t); return () => document.removeEventListener("keydown", t);
  }, [sala, ancha, cerrar, mover]);
  // Al abrir una sala, el foco va a su ficha; al cerrarla, vuelve al letrero de donde saliste.
  useEffect(() => {
    if (!ancha) return; const v = antes.current; antes.current = sala; if (v === sala) return;
    if (sala) { ficha.current?.focus({ preventScroll: true }); const y = caja.current!.getBoundingClientRect(); if (y.top < -40 || y.top > innerHeight * 0.5) caja.current!.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else if (document.activeElement === document.body) caja.current?.querySelectorAll<HTMLButtonElement>("button.letrero")[PUESTOS.findIndex((x) => x.sala === v)]?.focus({ preventScroll: true });
  }, [sala, ancha, caja]);
  const pie = p && <><button type="button" className="boton chico" onClick={() => mover(-1)} disabled={i === 0}><ArrowLeft size={15} />{i > 0 ? PUESTOS[i - 1].nombre : "Anterior"}</button><span className="menor flex-1 text-center tabular-nums">{i + 1} de {PUESTOS.length}</span><button type="button" className="boton fuerte chico" onClick={() => mover(1)}>{i < PUESTOS.length - 1 ? <>{PUESTOS[i + 1].nombre}<ArrowRight size={15} /></> : "Terminar"}</button></>;
  return (
    <div ref={caja} className={cx("escenario", ancha && sala && "con-ficha")}>
      <header className="rotulo"><h1 className="t-1">Tu <b>oficina</b></h1><p>Diez agentes hacen su parte. Tú grabas y apruebas.<span className="toca"> Toca a alguien para ver qué hace.</span></p></header>
      <Maqueta equipo={equipo} datos={datos} sala={ancha ? sala : ""} foco={0.5 - 205 / Math.max(700, ancho)} alto={0.52} letreros={letreros} alTocar={abrir} />
      <div className="leyenda"><p>La línea rosada es el camino de un video: empieza cuando Simón encuentra algo y termina cuando Pipe responde los comentarios.</p><div className="flex flex-wrap gap-2"><button type="button" className="boton" onClick={() => abrir("radar")}><Play size={14} fill="currentColor" />Recorrer la oficina</button><a className="boton quieto" href="#/oficina?ver=camara"><Video size={16} />Modo cámara</a></div></div>
      <Paso />
      {p && ancha && <aside ref={ficha} tabIndex={-1} className="ficha" aria-label={`${p.nombre}: ${p.corto}`}><button type="button" className="redondo chico quieto absolute right-4 top-4 z-10" aria-label="Cerrar" onClick={cerrar}><X size={18} /></button><div key={p.sala} className="cuerpo">{<Ficha p={p} />}</div><footer>{pie}</footer></aside>}
      {p && !ancha && ancho > 0 && <Ventana titulo={p.agente ? p.oficio : "Tu parte"} ancho={520} alCerrar={cerrar} pie={pie}><Ficha key={p.sala} p={p} /></Ventana>}
    </div>
  );
}

function CadaQuien() {
  const { d } = usePanel();
  return (
    <section className="mt-16 max-sm:mt-11" aria-label="Qué hace cada quien">
      <h2 className="t-1 !text-[clamp(30px,3.2vw,46px)]">Qué hace <b>cada quien</b></h2>
      {GRUPOS.map((g) => (
        <div key={g.titulo} className="tramo">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><h3 className="t-3 !text-[21px]">{g.titulo}</h3><p className="text-[15px] text-humo">{g.detalle}</p></div>
          <ul>{g.salas.map((id) => { const p = puesto(id)!; const x = ahoraDe(d, p); return (
            <li key={id}><a href={enlaceDe(id)} className={cx("oficio", !p.agente && "tuyo")}>
              <Cajita sala={id} />
              <span className="grid content-start"><strong>{p.nombre}</strong><em>{p.corto}</em><span className="hace">{p.hace}</span><span className={cx("ahora", x.vivo)}>{x.vivo === "trabaja" ? "Trabajando: " : x.vivo === "espera" ? "En cola: " : x.vivo === "mal" ? "No pudo: " : ""}{x.texto}</span></span>
            </a></li>); })}</ul>
        </div>
      ))}
    </section>
  );
}

function Apartados() {
  const { d, api, recargar, avisar } = usePanel(); const a = d.apartados; if (!a) return null;
  const que = [a.guiones && plural(a.guiones, "guion", "guiones"), a.piezas && plural(a.piezas, "publicación", "publicaciones")].filter(Boolean).join(" y ");
  return <div className="nota fria mt-5 flex flex-wrap items-center justify-between gap-3"><p>Aparté {que} que el equipo había dejado antes de empezar. No se borró nada.</p><Boton tipo="chico" icono={<Undo2 size={15} />} alHacer={async () => { await api("/apartados/traer", {}); await recargar(); avisar("Listo, ya están de vuelta en su sitio."); }}>Traerlos de vuelta</Boton></div>;
}

function Encargos() {
  const { d, ruta, api, recargar, avisar, copiar } = usePanel(); const cola = d.estado.encargos; const m = d.conexiones.motor; const listo = m.instalado && m.conSesion; const ref = useRef<HTMLElement>(null); const pide = ruta.q.get("ver") === "encargos";
  const nombre = (id: string) => puesto(id)?.nombre || "Tu equipo"; useEffect(() => { if (!pide) return; const t = requestAnimationFrame(() => ref.current?.scrollIntoView({ block: "start" })); return () => cancelAnimationFrame(t); }, [pide]);
  const hacer = (f: () => Promise<unknown>) => async () => { try { await f(); await recargar(); } catch (y) { avisar((y as Error).message, { tipo: "mal" }); } };
  const dice = (x: Encargo) => (x.estado === "en_curso" ? `${nombre(x.agente)} lo está haciendo` : x.estado === "error" ? x.resultado || "No salió" : `En cola para ${nombre(x.agente)}, ${hace(x.creado)}`);
  return (
    <section ref={ref} id="encargos" className="mt-14 grid scroll-mt-6 grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] items-start gap-5 max-lg:grid-cols-1 max-sm:mt-10" aria-label="Encargos">
      <div className="tarjeta petalo p-8 max-sm:p-6">
        <h2 className="t-2">Cómo se ponen <b>a trabajar</b></h2>
        <ol className="mt-5 grid gap-4 text-[16px] leading-[1.45]">
          <li><strong className="font-semibold">Toca a alguien y dile qué necesitas.</strong> El pedido queda en su cola.</li>
          {listo ? <li><strong className="font-semibold">Dale a &quot;Trabajar ahora&quot;,</strong> o enciende que trabajen solos.</li> : <li><strong className="font-semibold">Abre un chat de Claude en la carpeta de este proyecto y escribe <code className="rounded-md bg-white/80 px-1.5 py-0.5">/atender</code>.</strong> Ahí cada quien hace lo suyo. <button type="button" className="liga whitespace-nowrap" onClick={() => void copiar("/atender")}><Copy size={13} className="mr-1 inline" />Copiar</button></li>}
          <li><strong className="font-semibold">Revisa el borrador.</strong> Te aviso cuando esté, y no sale nada hasta que lo apruebes.</li>
        </ol>
        {!listo && <a className="liga mt-6 inline-block text-[14.5px]" href="#/conexiones?ver=motor">Que trabajen desde aquí, sin abrir el chat</a>}
        {listo && <div className="mt-5 border-t border-[rgba(141,28,76,.16)] pt-3"><Interruptor texto="Que trabajen solos" detalle="Usa el cupo de tu plan de Claude, sin costo aparte. Solo dejan borradores." valor={m.encendido} cambiar={async (v) => hacer(() => api("/ajustes", { motor: v }))()} /></div>}
      </div>
      <div className="tarjeta relleno !p-7 max-sm:!p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="t-3">{cola.length ? plural(cola.length, "encargo en camino", "encargos en camino") : "Sin encargos por ahora"}</h2>{cola.length > 0 && listo && <Boton tipo="fuerte chico" disabled={m.ocupado} alHacer={async () => { await api("/motor/trabajar", {}); avisar("El equipo se puso a trabajar."); }}>{m.ocupado ? "Trabajando…" : "Trabajar ahora"}</Boton>}</div>
        {cola.length ? <ul className="mt-2">{cola.map((x) => <li key={x.id} className="flex items-center gap-3 border-t border-linea py-3 first:border-0"><Cara id={x.agente} tam={38} /><span className="min-w-0 flex-1"><strong className="line-clamp-2 text-[15px] font-semibold leading-snug">{x.titulo}</strong><span className={cx("menor block !text-[13px]", x.estado === "error" && "!text-rojo")}>{dice(x)}</span></span>{x.estado === "error" && <Boton tipo="chico" alHacer={hacer(() => api(`/encargos/${x.id}/repetir`, {}))}>Repetir</Boton>}<button type="button" className="redondo chico quieto" aria-label={`Cancelar: ${x.titulo}`} onClick={hacer(() => api(`/encargos/${x.id}/cancelar`, {}))}><X size={16} /></button></li>)}</ul> : <p className="menor mt-1.5 !text-[15px]">Lo que pidas aparece aquí mientras alguien lo hace.</p>}
        <h2 className="t-3 mt-8">Lo que ya hicieron</h2>
        {d.hechos.length ? <ul className="mt-2">{d.hechos.slice(0, 6).map((x) => <li key={x.id} className="flex items-start gap-3 border-t border-linea py-3 first:border-0"><Cara id={x.agente} tam={38} /><span className="min-w-0 flex-1"><strong className="line-clamp-2 text-[15px] font-semibold leading-snug">{x.titulo}</strong>{x.resultado && <span className="menor line-clamp-2">{x.resultado}</span>}</span>{x.estado === "cancelado" ? <Marca>Cancelado</Marca> : x.enlace ? <a className="boton chico" href={x.enlace}>Ver</a> : <span className="menor flex-none">{hace(x.cerrado)}</span>}</li>)}</ul> : <p className="menor mt-1.5 !text-[15px]">Todavía nada. Aquí queda el registro de cada encargo terminado.</p>}
      </div>
    </section>
  );
}

export function MiOficina() {
  const { ruta, ir } = usePanel(); const cerrarCamara = useCallback(() => ir("#/oficina"), [ir]);
  return <><Escenario /><CadaQuien /><Encargos /><Apartados />{ruta.q.get("ver") === "camara" && <ModoCamara alCerrar={cerrarCamara} />}</>;
}
