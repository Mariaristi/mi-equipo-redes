"use client";
import { Bell } from "lucide-react";
import { useState } from "react";
import { usePanel } from "../estado";
import type { Aviso } from "../tipos";
import { Boton, Cabecera, Cara, Opciones, Vacio } from "../ui";
import { cx, fechaLarga, hace, mismoDia } from "../util";

const GRUPOS: [string, string][] = [["todas", "Todas"], ["sin", "Sin leer"], ["aprobar", "Por aprobar"], ["trabajo", "Del equipo"], ["redes", "De tus redes"], ["problema", "Problemas"]];
const DE: Record<string, string[]> = { aprobar: ["aprobar"], trabajo: ["encargo", "guion", "estilo", "grabar", "conexion"], redes: ["salida", "comentario", "hito"], problema: ["problema"] };

export function FilaAviso({ x, alIr }: { x: Aviso; alIr?: () => void }) {
  const { api, recargar } = usePanel(); const fuera = /^https?:/.test(x.enlace);
  return (
    <a href={x.enlace || "#/notificaciones"} target={fuera ? "_blank" : undefined} rel={fuera ? "noopener noreferrer" : undefined} onClick={() => { alIr?.(); if (!x.leida) api("/notificaciones/leer", { ids: [x.id] }).then(recargar).catch(() => {}); }} className={cx("flex items-start gap-3.5 rounded-[20px] px-3.5 py-3 no-underline transition-colors hover:bg-rubor", !x.leida && "bg-white")}>
      {x.agente ? <Cara id={x.agente} tam={38} /> : <span className="grid size-[38px] flex-none place-items-center rounded-full bg-petalo text-[#7a1c38]"><Bell size={17} /></span>}<span className="min-w-0 flex-1"><strong className={cx("block text-[15px] leading-snug", x.leida ? "font-medium" : "font-semibold")}>{x.titulo}</strong>{x.detalle && <span className="menor mt-0.5 block">{x.detalle}</span>}</span><span className="menor flex flex-none items-center gap-2 pt-0.5 !text-[13px]">{hace(x.creado)}{!x.leida && <i className="size-2 rounded-full bg-rosa" title="Sin leer" />}</span></a>
  );
}
export function Notificaciones() {
  const { d, api, recargar } = usePanel(); const [ver, setVer] = useState("todas"); const [permiso, setPermiso] = useState(() => globalThis.Notification?.permission); const l = d.notificaciones.filter((x) => ver === "todas" || (ver === "sin" ? !x.leida : DE[ver].includes(x.tipo)));
  const dias = l.reduce<Aviso[][]>((a, x) => { const u = a.at(-1); if (u && mismoDia(u[0].creado, x.creado)) u.push(x); else a.push([x]); return a; }, []); const hoy = new Date(); const ayer = new Date(hoy); ayer.setDate(ayer.getDate() - 1);
  return (
    <>
      <Cabecera titulo={<>Todo lo que <b>pasó</b></>} sub="Lo que espera tu OK, lo que terminó tu equipo, lo que salió a tus redes y lo que falló.">{permiso === "default" && <button type="button" className="boton" onClick={async () => { await Notification.requestPermission(); setPermiso(Notification.permission); }}><Bell size={16} />Avisarme en el escritorio</button>}{d.notificaciones.some((x) => !x.leida) && <Boton alHacer={async () => { await api("/notificaciones/leer", { ids: "todas" }); await recargar(); }}>Marcar todo como leído</Boton>}</Cabecera>
      <div className="mb-5 flex max-w-full overflow-x-auto pb-1"><Opciones nombre="Filtrar" valor={ver} lista={GRUPOS} cambiar={setVer} chico /></div>
      {dias.length ? <div className="grid max-w-[900px] gap-7">{dias.map((g) => <section key={g[0].id}><h2 className="t-4 mb-2 px-3.5">{mismoDia(g[0].creado, hoy) ? "Hoy" : mismoDia(g[0].creado, ayer) ? "Ayer" : fechaLarga(g[0].creado)}</h2><ul className="tarjeta grid gap-1 p-2">{g.map((x) => <li key={x.id}><FilaAviso x={x} /></li>)}</ul></section>)}</div> : <Vacio titulo="Nada por aquí" detalle={ver === "todas" ? "Cuando algo pase, lo ves aquí y en el menú." : "No hay notificaciones de este tipo."} />}
      {permiso === "granted" && <p className="menor mt-6">También te avisa en el escritorio cuando el panel está en otra pestaña.</p>}{permiso === "denied" && <p className="menor mt-6">El navegador tiene bloqueados los avisos de este panel.</p>}
    </>
  );
}
