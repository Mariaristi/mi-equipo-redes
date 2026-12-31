"use client";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useGlobal } from "./estado";
import { Ventana } from "./ui";
import { cx } from "./util";

export function Avisos() {
  const { toasts, cerrar, pregunta } = useGlobal();
  return (
    <>
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 grid w-max max-w-[calc(100vw-28px)] -translate-x-1/2 justify-items-center gap-2 max-[760px]:bottom-[96px]">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} transition={{ type: "spring", duration: 0.42, bounce: 0.12 }} role={t.tipo === "mal" ? "alert" : "status"}
              className={cx("pointer-events-auto flex max-w-[560px] items-center gap-3 rounded-[22px] py-2.5 pl-5 pr-2.5 text-[14.5px] font-medium shadow-[0_24px_60px_-20px_rgba(64,22,32,.55)]", t.tipo === "mal" ? "bg-rojo text-white" : "bg-noche text-white")}>
              <span className="min-w-0">{t.texto}</span>
              {t.enlace && <a href={t.enlace} onClick={() => cerrar(t.id)} className="flex-none font-semibold underline underline-offset-4">{t.etiqueta || "Ver"}</a>}
              <button type="button" aria-label="Cerrar aviso" onClick={() => cerrar(t.id)} className="grid size-8 flex-none place-items-center rounded-full hover:bg-white/15"><X size={15} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {pregunta && (
        <Ventana titulo={pregunta.titulo} ancho={440} alCerrar={() => pregunta.responder(false)}>
          {pregunta.detalle && <p className="text-humo">{pregunta.detalle}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="boton quieto" onClick={() => pregunta.responder(false)}>{pregunta.no || "Cancelar"}</button>
            <button type="button" className={cx("boton", pregunta.peligro ? "peligro" : "fuerte")} onClick={() => pregunta.responder(true)}>{pregunta.si || "Sí"}</button>
          </div>
        </Ventana>
      )}
    </>
  );
}
